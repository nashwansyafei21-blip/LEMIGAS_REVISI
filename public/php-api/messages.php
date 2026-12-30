<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$allowedStatuses = ['Baru', 'Diproses', 'Selesai'];

/**
 * Pastikan kolom ticket_code, admin_reply, replied_at, dan replied_by tersedia
 * otomatis pada tabel consultation_messages tanpa perlu impor ulang SQL.
 */
function ensureMessageReplySchema(PDO $pdo): void
{
    static $ready = false;
    if ($ready) {
        return;
    }

    $colStmt = $pdo->query(
        "SELECT COLUMN_NAME
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'consultation_messages'"
    );
    $existingCols = [];
    while ($col = $colStmt->fetchColumn()) {
        $existingCols[strtolower((string) $col)] = true;
    }

    if (!isset($existingCols['ticket_code'])) {
        $pdo->exec('ALTER TABLE `consultation_messages` ADD COLUMN `ticket_code` VARCHAR(24) DEFAULT NULL AFTER `id`');
        $pdo->exec('ALTER TABLE `consultation_messages` ADD UNIQUE KEY `uq_messages_ticket_code` (`ticket_code`)');
    }
    if (!isset($existingCols['admin_reply'])) {
        $pdo->exec('ALTER TABLE `consultation_messages` ADD COLUMN `admin_reply` TEXT DEFAULT NULL AFTER `status`');
    }
    if (!isset($existingCols['replied_at'])) {
        $pdo->exec('ALTER TABLE `consultation_messages` ADD COLUMN `replied_at` DATETIME DEFAULT NULL AFTER `admin_reply`');
    }
    if (!isset($existingCols['replied_by'])) {
        $pdo->exec('ALTER TABLE `consultation_messages` ADD COLUMN `replied_by` VARCHAR(120) DEFAULT NULL AFTER `replied_at`');
    }

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `public_submission_attempts` (
            `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            `ip_address` VARCHAR(45) NOT NULL,
            `endpoint` VARCHAR(32) NOT NULL,
            `created_at` DATETIME NOT NULL,
            PRIMARY KEY (`id`),
            KEY `idx_pub_attempts_ip_ep_time` (`ip_address`, `endpoint`, `created_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $ready = true;
}

function checkMessageRateLimit(PDO $pdo, string $ip): void
{
    $pdo->exec('DELETE FROM public_submission_attempts WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM public_submission_attempts
         WHERE ip_address = :ip
           AND endpoint = :endpoint
           AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)'
    );
    $stmt->execute([
        ':ip' => $ip,
        ':endpoint' => 'messages',
    ]);
    if ((int) $stmt->fetchColumn() >= 10) {
        sendJson([
            'ok' => false,
            'error' => 'Terlalu banyak pengiriman pesan dalam waktu singkat. Silakan coba lagi beberapa menit kemudian.',
        ], 429);
    }
}

function recordMessageAttempt(PDO $pdo, string $ip): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO public_submission_attempts (ip_address, endpoint, created_at)
         VALUES (:ip, :endpoint, NOW())'
    );
    $stmt->execute([
        ':ip' => $ip,
        ':endpoint' => 'messages',
    ]);
}

function generateTicketCode(PDO $pdo): string
{
    $year = date('Y');
    for ($i = 0; $i < 10; $i++) {
        $code = sprintf('PPID-%s-%04d', $year, random_int(1000, 9999));
        $check = $pdo->prepare('SELECT id FROM consultation_messages WHERE ticket_code = :code LIMIT 1');
        $check->execute([':code' => $code]);
        if (!$check->fetch()) {
            return $code;
        }
    }
    return 'PPID-' . $year . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
}

try {
    $pdo = getDbConnection();
    ensureMessageReplySchema($pdo);

    // GET /messages.php?ticket=PPID-...&email=... -> Cek status & balasan publik (wajib cocok tiket + email)
    // GET /messages.php -> Daftar semua pesan PPID (wajib sesi admin / X-Admin-Key)
    if ($method === 'GET') {
        $ticket = strtoupper(cleanString($_GET['ticket'] ?? '', 24));
        $email = strtolower(cleanString($_GET['email'] ?? '', 120));

        if ($ticket !== '' || $email !== '') {
            if (!preg_match('/^PPID-[0-9]{4}-[A-Z0-9]{4,8}$/', $ticket)) {
                sendJson(['ok' => false, 'error' => 'Format kode tiket tidak valid (contoh: PPID-2026-1234).'], 400);
            }
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                sendJson(['ok' => false, 'error' => 'Masukkan alamat email yang sama saat mengirim pesan.'], 400);
            }

            $lookup = $pdo->prepare(
                'SELECT ticket_code, sender_name, message_body, status, submitted_at, admin_reply, replied_at, replied_by
                 FROM consultation_messages
                 WHERE ticket_code = :ticket
                   AND LOWER(sender_email) = :email
                 LIMIT 1'
            );
            $lookup->execute([
                ':ticket' => $ticket,
                ':email' => $email,
            ]);
            $row = $lookup->fetch();

            if (!$row) {
                sendJson(['ok' => false, 'error' => 'Pesan tidak ditemukan. Pastikan kode tiket dan email sesuai.'], 404);
            }

            sendJson(['ok' => true, 'data' => $row]);
        }

        requireAdminAuth();
        $stmt = $pdo->query(
            'SELECT id, ticket_code, sender_name, sender_email, message_body, channel, status,
                    admin_reply, replied_at, replied_by, submitted_at
             FROM consultation_messages
             ORDER BY submitted_at DESC
             LIMIT 100'
        );
        sendJson(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    // POST /messages.php -> Kirim pesan konsultasi PPID dari form website
    if ($method === 'POST') {
        $body = readJsonBody();

        // Honeypot anti-spam: field tersembunyi harus kosong untuk pengguna manusia
        $honeypot = trim((string) ($body['website'] ?? ''));
        if ($honeypot !== '') {
            sendJson([
                'ok' => true,
                'id' => generateUuidV4(),
                'ticket_code' => '',
                'status' => 'Baru',
                'message' => 'Pesan konsultasi berhasil diterima.',
            ], 201);
        }

        $clientIp = substr(trim((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0')), 0, 45);
        checkMessageRateLimit($pdo, $clientIp);

        $senderName = cleanString($body['sender_name'] ?? '', 120);
        $senderEmail = cleanString($body['sender_email'] ?? '', 120);
        $messageBody = cleanString($body['message_body'] ?? '', 1500);

        if (strlen($senderName) < 2) {
            sendJson(['ok' => false, 'error' => 'Nama lengkap / instansi minimal 2 karakter.'], 400);
        }
        if (!filter_var($senderEmail, FILTER_VALIDATE_EMAIL)) {
            sendJson(['ok' => false, 'error' => 'Alamat email tidak valid.'], 400);
        }
        if (strlen($messageBody) < 5) {
            sendJson(['ok' => false, 'error' => 'Isi pesan minimal 5 karakter.'], 400);
        }
        recordMessageAttempt($pdo, $clientIp);

        // Hubungkan otomatis dengan customer jika email sudah terdaftar
        $custStmt = $pdo->prepare('SELECT id FROM customers WHERE contact_email = :email LIMIT 1');
        $custStmt->execute([':email' => $senderEmail]);
        $customer = $custStmt->fetch();
        $customerId = $customer ? (string) $customer['id'] : null;

        $id = generateUuidV4();
        $ticketCode = generateTicketCode($pdo);
        $stmt = $pdo->prepare(
            'INSERT INTO consultation_messages
                (id, ticket_code, customer_id, sender_name, sender_email, message_body, channel, status)
             VALUES
                (:id, :ticket_code, :customer_id, :sender_name, :sender_email, :message_body, :channel, :status)'
        );
        $stmt->execute([
            ':id' => $id,
            ':ticket_code' => $ticketCode,
            ':customer_id' => $customerId,
            ':sender_name' => $senderName,
            ':sender_email' => $senderEmail,
            ':message_body' => $messageBody,
            ':channel' => 'Web Form',
            ':status' => 'Baru',
        ]);

        sendJson([
            'ok' => true,
            'id' => $id,
            'ticket_code' => $ticketCode,
            'status' => 'Baru',
            'message' => 'Pesan konsultasi berhasil disimpan.',
        ], 201);
    }

    // PATCH /messages.php -> Perbarui status dan/atau simpan balasan admin (wajib sesi admin / X-Admin-Key)
    if ($method === 'PATCH') {
        $admin = requireAdminAuth();
        $body = readJsonBody();

        $id = cleanString($body['id'] ?? '', 36);
        $status = cleanString($body['status'] ?? '', 20);
        $hasReplyField = array_key_exists('admin_reply', $body);
        $adminReply = $hasReplyField ? cleanString($body['admin_reply'] ?? '', 2000) : '';

        if (!preg_match('/^[0-9a-fA-F\-]{36}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID pesan tidak valid.'], 400);
        }
        if (!in_array($status, $allowedStatuses, true)) {
            sendJson(['ok' => false, 'error' => 'Status pesan tidak valid.'], 400);
        }

        $checkStmt = $pdo->prepare('SELECT id FROM consultation_messages WHERE id = :id LIMIT 1');
        $checkStmt->execute([':id' => $id]);
        if (!$checkStmt->fetch()) {
            sendJson(['ok' => false, 'error' => 'Pesan tidak ditemukan.'], 404);
        }

        if ($hasReplyField) {
            $repliedBy = is_array($admin)
                ? cleanString((string) ($admin['full_name'] ?? $admin['username'] ?? 'Admin LEMIGAS'), 120)
                : 'Admin LEMIGAS';
            $repliedAt = $adminReply !== '' ? date('Y-m-d H:i:s') : null;

            $stmt = $pdo->prepare(
                'UPDATE consultation_messages
                 SET status = :status,
                     admin_reply = :admin_reply,
                     replied_at = :replied_at,
                     replied_by = :replied_by
                 WHERE id = :id'
            );
            $stmt->execute([
                ':status' => $status,
                ':admin_reply' => $adminReply !== '' ? $adminReply : null,
                ':replied_at' => $repliedAt,
                ':replied_by' => $adminReply !== '' ? $repliedBy : null,
                ':id' => $id,
            ]);

            sendJson([
                'ok' => true,
                'id' => $id,
                'status' => $status,
                'admin_reply' => $adminReply !== '' ? $adminReply : null,
                'replied_at' => $repliedAt,
                'replied_by' => $adminReply !== '' ? $repliedBy : null,
            ]);
        }

        $stmt = $pdo->prepare('UPDATE consultation_messages SET status = :status WHERE id = :id');
        $stmt->execute([':status' => $status, ':id' => $id]);

        sendJson(['ok' => true, 'id' => $id, 'status' => $status]);
    }

    // DELETE /messages.php -> Hapus pesan konsultasi (wajib sesi admin / X-Admin-Key)
    if ($method === 'DELETE') {
        requireAdminAuth();
        $id = cleanString($_GET['id'] ?? '', 36);
        if ($id === '') {
            $body = readJsonBody();
            $id = cleanString($body['id'] ?? '', 36);
        }

        if (!preg_match('/^[0-9a-fA-F\-]{36}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID pesan tidak valid.'], 400);
        }

        $delStmt = $pdo->prepare('DELETE FROM consultation_messages WHERE id = :id');
        $delStmt->execute([':id' => $id]);
        if ($delStmt->rowCount() === 0) {
            sendJson(['ok' => false, 'error' => 'Pesan tidak ditemukan.'], 404);
        }

        sendJson(['ok' => true, 'id' => $id]);
    }

    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API messages error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Terjadi kesalahan saat memproses pesan konsultasi.'], 500);
}
