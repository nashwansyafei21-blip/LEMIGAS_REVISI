<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

const ADMIN_SESSION_COOKIE = 'lmg_admin_session';

function getAllowedOrigins(): array
{
    $allowedRaw = envValue('ALLOWED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000');
    return array_values(array_filter(array_map('trim', explode(',', $allowedRaw))));
}

function isHttpsRequest(): bool
{
    $https = $_SERVER['HTTPS'] ?? '';
    if (is_string($https) && $https !== '' && strtolower($https) !== 'off') {
        return true;
    }
    $port = (string) ($_SERVER['SERVER_PORT'] ?? '');
    return $port === '443';
}

function setAdminSessionCookie(string $token, int $expiresTimestamp): void
{
    setcookie(ADMIN_SESSION_COOKIE, $token, [
        'expires' => $expiresTimestamp,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function clearAdminSessionCookie(): void
{
    setcookie(ADMIN_SESSION_COOKIE, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

/**
 * Konfigurasi header keamanan dasar & CORS allowlist
 */
function applyApiHeaders(): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');

    $allowedList = getAllowedOrigins();
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    if ($origin !== '' && in_array($origin, $allowedList, true)) {
        header("Access-Control-Allow-Origin: {$origin}");
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }

    header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Key');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function sendJson(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        sendJson(['ok' => false, 'error' => 'Body JSON kosong.'], 400);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        sendJson(['ok' => false, 'error' => 'Format JSON tidak valid.'], 400);
    }
    return $decoded;
}

function generateUuidV4(): string
{
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

function cleanString(mixed $value, int $maxLength): string
{
    if (!is_string($value)) {
        return '';
    }
    $trimmed = trim($value);
    if (function_exists('mb_substr')) {
        return mb_substr($trimmed, 0, $maxLength, 'UTF-8');
    }
    return substr($trimmed, 0, $maxLength);
}

/**
 * Pastikan tabel autentikasi admin tersedia otomatis tanpa migrasi manual
 */
function ensureAdminAuthSchema(PDO $pdo): void
{
    static $ready = false;
    if ($ready) {
        return;
    }

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `admin_users` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `username` VARCHAR(50) NOT NULL,
            `email` VARCHAR(120) DEFAULT NULL,
            `full_name` VARCHAR(120) NOT NULL,
            `password_hash` VARCHAR(255) NOT NULL,
            `role` ENUM('admin', 'editor') NOT NULL DEFAULT 'admin',
            `is_active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_admin_username` (`username`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `admin_sessions` (
            `token_hash` CHAR(64) NOT NULL,
            `admin_id` INT UNSIGNED NOT NULL,
            `expires_at` DATETIME NOT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `last_seen_at` DATETIME NOT NULL,
            PRIMARY KEY (`token_hash`),
            KEY `idx_admin_sessions_expires` (`expires_at`),
            CONSTRAINT `fk_admin_sessions_user`
                FOREIGN KEY (`admin_id`) REFERENCES `admin_users` (`id`)
                ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `admin_login_attempts` (
            `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            `ip_address` VARCHAR(45) NOT NULL,
            `attempted_at` DATETIME NOT NULL,
            PRIMARY KEY (`id`),
            KEY `idx_login_attempts_ip_time` (`ip_address`, `attempted_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $ready = true;
}

function getBearerToken(): string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('apache_request_headers')) {
        $all = apache_request_headers();
        if (is_array($all)) {
            foreach ($all as $k => $v) {
                if (strcasecmp((string) $k, 'Authorization') === 0) {
                    $header = (string) $v;
                    break;
                }
            }
        }
    }
    if (!is_string($header) || !preg_match('/^Bearer\s+(.+)$/i', trim($header), $m)) {
        return '';
    }
    return trim($m[1]);
}

function getSessionToken(): array
{
    $bearer = getBearerToken();
    if ($bearer !== '') {
        return ['token' => $bearer, 'source' => 'bearer'];
    }
    $cookieToken = $_COOKIE[ADMIN_SESSION_COOKIE] ?? '';
    if (is_string($cookieToken) && trim($cookieToken) !== '') {
        return ['token' => trim($cookieToken), 'source' => 'cookie'];
    }
    return ['token' => '', 'source' => 'none'];
}

function verifyCookieOriginIfMutating(): void
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (!in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        return;
    }
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && !in_array($origin, getAllowedOrigins(), true)) {
        sendJson(['ok' => false, 'error' => 'Origin request tidak diizinkan.'], 403);
    }
}

function getAuthenticatedAdminSession(PDO $pdo): ?array
{
    $session = getSessionToken();
    $token = $session['token'];
    if ($token === '' || !preg_match('/^lmg_[a-f0-9]{64}$/', $token)) {
        return null;
    }

    if ($session['source'] === 'cookie') {
        verifyCookieOriginIfMutating();
    }

    ensureAdminAuthSchema($pdo);
    $tokenHash = hash('sha256', $token);

    $stmt = $pdo->prepare(
        'SELECT u.id, u.username, u.email, u.full_name, u.role, s.expires_at
         FROM admin_sessions s
         JOIN admin_users u ON u.id = s.admin_id
         WHERE s.token_hash = :token_hash
           AND s.expires_at > NOW()
           AND u.is_active = 1
         LIMIT 1'
    );
    $stmt->execute([':token_hash' => $tokenHash]);
    $user = $stmt->fetch();

    if (!$user) {
        return null;
    }

    $touch = $pdo->prepare('UPDATE admin_sessions SET last_seen_at = NOW() WHERE token_hash = :token_hash');
    $touch->execute([':token_hash' => $tokenHash]);

    return $user;
}

/**
 * Verifikasi akses admin:
 * 1) Utamakan sesi akun admin (Authorization: Bearer lmg_... atau HttpOnly cookie)
 * 2) Tetap dukung fallback kunci server X-Admin-Key (constant-time hash_equals)
 */
function requireAdminAuth(): ?array
{
    $session = getSessionToken();
    if ($session['token'] !== '') {
        try {
            $pdo = getDbConnection();
            $sessionUser = getAuthenticatedAdminSession($pdo);
            if ($sessionUser !== null) {
                return $sessionUser;
            }
        } catch (Throwable $e) {
            error_log('LEMIGAS session auth error: ' . $e->getMessage());
            sendJson(['ok' => false, 'error' => 'Gagal memverifikasi sesi admin.'], 500);
        }
        if ($session['source'] === 'cookie') {
            clearAdminSessionCookie();
        }
        sendJson(['ok' => false, 'error' => 'Sesi admin tidak valid atau sudah berakhir. Silakan login kembali.'], 401);
    }

    $configuredKey = envValue('API_ADMIN_KEY', '');
    if (strlen($configuredKey) < 16) {
        sendJson([
            'ok' => false,
            'error' => 'Silakan login menggunakan akun admin (atau konfigurasi API_ADMIN_KEY minimal 16 karakter di .env).',
        ], 401);
    }

    $providedKey = $_SERVER['HTTP_X_ADMIN_KEY'] ?? '';
    if (!is_string($providedKey) || !hash_equals($configuredKey, $providedKey)) {
        sendJson(['ok' => false, 'error' => 'Akses ditolak. Kredensial admin tidak valid.'], 401);
    }

    return [
        'id' => 0,
        'username' => 'server-key',
        'email' => null,
        'full_name' => 'Administrator Server',
        'role' => 'admin',
    ];
}

applyApiHeaders();
