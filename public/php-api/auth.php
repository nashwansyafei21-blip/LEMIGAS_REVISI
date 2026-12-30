<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$action = strtolower(cleanString($_GET['action'] ?? '', 20));

const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MINUTES = 15;
const SESSION_HOURS = 8;

function getClientIp(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    return is_string($ip) ? substr(trim($ip), 0, 45) : '0.0.0.0';
}

function countRecentFailures(PDO $pdo, string $ip): int
{
    // Bersihkan catatan lama (> 1 hari) agar tabel tetap ringan
    $pdo->exec('DELETE FROM admin_login_attempts WHERE attempted_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM admin_login_attempts
         WHERE ip_address = :ip
           AND attempted_at > DATE_SUB(NOW(), INTERVAL ' . ATTEMPT_WINDOW_MINUTES . ' MINUTE)'
    );
    $stmt->execute([':ip' => $ip]);
    return (int) $stmt->fetchColumn();
}

function recordFailedAttempt(PDO $pdo, string $ip): void
{
    $stmt = $pdo->prepare('INSERT INTO admin_login_attempts (ip_address, attempted_at) VALUES (:ip, NOW())');
    $stmt->execute([':ip' => $ip]);
}

function clearFailedAttempts(PDO $pdo, string $ip): void
{
    $stmt = $pdo->prepare('DELETE FROM admin_login_attempts WHERE ip_address = :ip');
    $stmt->execute([':ip' => $ip]);
}

function issueAdminSession(PDO $pdo, int $adminId): array
{
    // Bersihkan sesi yang sudah kadaluwarsa
    $pdo->exec('DELETE FROM admin_sessions WHERE expires_at <= NOW()');

    $rawToken = 'lmg_' . bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $expiresTs = time() + (SESSION_HOURS * 3600);
    $expiresAt = date('Y-m-d H:i:s', $expiresTs);

    $stmt = $pdo->prepare(
        'INSERT INTO admin_sessions (token_hash, admin_id, expires_at, last_seen_at)
         VALUES (:token_hash, :admin_id, :expires_at, NOW())'
    );
    $stmt->execute([
        ':token_hash' => $tokenHash,
        ':admin_id' => $adminId,
        ':expires_at' => $expiresAt,
    ]);

    return ['token' => $rawToken, 'expires_at' => $expiresAt, 'expires_ts' => $expiresTs];
}

try {
    $pdo = getDbConnection();
    ensureAdminAuthSchema($pdo);

    // GET /auth.php?action=status -> cek apakah akun admin sudah dibuat & status sesi saat ini
    if ($method === 'GET' && ($action === '' || $action === 'status')) {
        $adminCount = (int) $pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
        $configuredKey = envValue('API_ADMIN_KEY', '');
        $sessionUser = getAuthenticatedAdminSession($pdo);

        sendJson([
            'ok' => true,
            'has_admin_users' => $adminCount > 0,
            'admin_key_configured' => strlen($configuredKey) >= 16,
            'authenticated' => $sessionUser !== null,
            'user' => $sessionUser,
        ]);
    }

    // GET /auth.php?action=me -> profil admin yang sedang login
    if ($method === 'GET' && $action === 'me') {
        $sessionUser = getAuthenticatedAdminSession($pdo);
        if ($sessionUser === null) {
            sendJson(['ok' => false, 'error' => 'Sesi admin tidak valid atau sudah berakhir.'], 401);
        }
        sendJson(['ok' => true, 'user' => $sessionUser]);
    }

    // POST /auth.php?action=setup -> buat akun admin pertama kali (otomatis terkunci jika sudah ada akun)
    if ($method === 'POST' && $action === 'setup') {
        $body = readJsonBody();
        $username = strtolower(cleanString($body['username'] ?? '', 50));
        $fullName = cleanString($body['full_name'] ?? '', 120);
        $email = cleanString($body['email'] ?? '', 120);
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';

        if (!preg_match('/^[a-z0-9._\-]{3,50}$/', $username)) {
            sendJson(['ok' => false, 'error' => 'Username minimal 3 karakter (huruf kecil, angka, titik, garis bawah, atau strip).'], 400);
        }
        if (mb_strlen($fullName) < 2) {
            sendJson(['ok' => false, 'error' => 'Nama lengkap admin wajib diisi.'], 400);
        }
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            sendJson(['ok' => false, 'error' => 'Format email tidak valid.'], 400);
        }
        if (strlen($password) < 10 || strlen($password) > 128) {
            sendJson(['ok' => false, 'error' => 'Password minimal 10 karakter (maksimal 128 karakter).'], 400);
        }

        // Jika API_ADMIN_KEY dikonfigurasi di .env server, wajibkan kunci tersebut untuk klaim admin pertama
        $configuredKey = envValue('API_ADMIN_KEY', '');
        if (strlen($configuredKey) >= 16) {
            $providedKey = $_SERVER['HTTP_X_ADMIN_KEY'] ?? '';
            if (!is_string($providedKey) || $providedKey === '') {
                $providedKey = is_string($body['admin_key'] ?? null) ? $body['admin_key'] : '';
            }
            if (!is_string($providedKey) || !hash_equals($configuredKey, $providedKey)) {
                sendJson([
                    'ok' => false,
                    'error' => 'Server memiliki API_ADMIN_KEY aktif. Masukkan Kunci Admin Server untuk membuat akun admin pertama.',
                ], 403);
            }
        }

        $pdo->beginTransaction();
        // Kunci baris secara atomik agar dua request bersamaan tidak sama-sama membuat admin pertama
        $existingCount = (int) $pdo->query('SELECT COUNT(*) FROM admin_users FOR UPDATE')->fetchColumn();
        if ($existingCount > 0) {
            $pdo->rollBack();
            sendJson(['ok' => false, 'error' => 'Akun admin pertama sudah dibuat. Silakan login menggunakan username dan password.'], 409);
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $insert = $pdo->prepare(
            'INSERT INTO admin_users (username, email, full_name, password_hash, role, is_active)
             VALUES (:username, :email, :full_name, :password_hash, :role, 1)'
        );
        $insert->execute([
            ':username' => $username,
            ':email' => $email !== '' ? $email : null,
            ':full_name' => $fullName,
            ':password_hash' => $hash,
            ':role' => 'admin',
        ]);
        $adminId = (int) $pdo->lastInsertId();
        $session = issueAdminSession($pdo, $adminId);
        $pdo->commit();
        setAdminSessionCookie($session['token'], $session['expires_ts']);

        sendJson([
            'ok' => true,
            'token' => $session['token'],
            'expires_at' => $session['expires_at'],
            'user' => [
                'id' => $adminId,
                'username' => $username,
                'email' => $email !== '' ? $email : null,
                'full_name' => $fullName,
                'role' => 'admin',
            ],
        ], 201);
    }

    // POST /auth.php?action=login -> login akun admin dengan batas percobaan (rate limit)
    if ($method === 'POST' && $action === 'login') {
        $ip = getClientIp();
        $failures = countRecentFailures($pdo, $ip);
        if ($failures >= MAX_FAILED_ATTEMPTS) {
            sendJson([
                'ok' => false,
                'error' => 'Terlalu banyak percobaan login gagal. Coba lagi dalam 15 menit.',
            ], 429);
        }

        $body = readJsonBody();
        $username = strtolower(cleanString($body['username'] ?? '', 50));
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';

        if ($username === '' || $password === '') {
            sendJson(['ok' => false, 'error' => 'Username dan password wajib diisi.'], 400);
        }

        $stmt = $pdo->prepare(
            'SELECT id, username, email, full_name, password_hash, role, is_active
             FROM admin_users
             WHERE username = :username
             LIMIT 1'
        );
        $stmt->execute([':username' => $username]);
        $user = $stmt->fetch();

        if (!$user || (int) $user['is_active'] !== 1 || !password_verify($password, (string) $user['password_hash'])) {
            recordFailedAttempt($pdo, $ip);
            sendJson(['ok' => false, 'error' => 'Username atau password salah.'], 401);
        }

        clearFailedAttempts($pdo, $ip);
        $session = issueAdminSession($pdo, (int) $user['id']);
        setAdminSessionCookie($session['token'], $session['expires_ts']);

        sendJson([
            'ok' => true,
            'token' => $session['token'],
            'expires_at' => $session['expires_at'],
            'user' => [
                'id' => (int) $user['id'],
                'username' => (string) $user['username'],
                'email' => $user['email'],
                'full_name' => (string) $user['full_name'],
                'role' => (string) $user['role'],
            ],
        ]);
    }

    // POST /auth.php?action=logout -> hapus sesi admin dari server & bersihkan cookie
    if ($method === 'POST' && $action === 'logout') {
        $session = getSessionToken();
        $token = $session['token'];
        if ($token !== '' && preg_match('/^lmg_[a-f0-9]{64}$/', $token)) {
            $tokenHash = hash('sha256', $token);
            $del = $pdo->prepare('DELETE FROM admin_sessions WHERE token_hash = :token_hash');
            $del->execute([':token_hash' => $tokenHash]);
        }
        clearAdminSessionCookie();
        sendJson(['ok' => true]);
    }

    sendJson(['ok' => false, 'error' => 'Endpoint autentikasi tidak ditemukan.'], 404);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('LEMIGAS PHP API auth error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Terjadi kesalahan saat memproses autentikasi.'], 500);
}
