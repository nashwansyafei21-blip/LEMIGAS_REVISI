<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$allowedStatuses = ['Baru', 'Diproses', 'Selesai'];

try {
    $pdo = getDbConnection();

    // GET /messages.php -> Daftar pesan PPID (data pribadi, wajib X-Admin-Key)
    if ($method === 'GET') {
        requireAdminAuth();
        $stmt = $pdo->query(
            'SELECT id, sender_name, sender_email, message_body, channel, status, submitted_at
             FROM consultation_messages
             ORDER BY submitted_at DESC
             LIMIT 100'
        );
        sendJson(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    // POST /messages.php -> Kirim pesan konsultasi PPID dari form website
    if ($method === 'POST') {
        $body = readJsonBody();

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

        // Hubungkan otomatis dengan customer jika email sudah terdaftar
        $custStmt = $pdo->prepare('SELECT id FROM customers WHERE contact_email = :email LIMIT 1');
        $custStmt->execute([':email' => $senderEmail]);
        $customer = $custStmt->fetch();
        $customerId = $customer ? (string) $customer['id'] : null;

        $id = generateUuidV4();
        $stmt = $pdo->prepare(
            'INSERT INTO consultation_messages
                (id, customer_id, sender_name, sender_email, message_body, channel, status)
             VALUES
                (:id, :customer_id, :sender_name, :sender_email, :message_body, :channel, :status)'
        );
        $stmt->execute([
            ':id' => $id,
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
            'status' => 'Baru',
            'message' => 'Pesan konsultasi berhasil disimpan.',
        ], 201);
    }

    // PATCH /messages.php -> Perbarui status tindak lanjut pesan (wajib X-Admin-Key)
    if ($method === 'PATCH') {
        requireAdminAuth();
        $body = readJsonBody();

        $id = cleanString($body['id'] ?? '', 36);
        $status = cleanString($body['status'] ?? '', 20);

        if (!preg_match('/^[0-9a-fA-F\-]{36}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID pesan tidak valid.'], 400);
        }
        if (!in_array($status, $allowedStatuses, true)) {
            sendJson(['ok' => false, 'error' => 'Status pesan tidak valid.'], 400);
        }

        $stmt = $pdo->prepare('UPDATE consultation_messages SET status = :status WHERE id = :id');
        $stmt->execute([':status' => $status, ':id' => $id]);

        if ($stmt->rowCount() === 0) {
            sendJson(['ok' => false, 'error' => 'Pesan tidak ditemukan atau tidak ada perubahan.'], 404);
        }

        sendJson(['ok' => true, 'id' => $id, 'status' => $status]);
    }

    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API messages error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Terjadi kesalahan saat memproses pesan konsultasi.'], 500);
}
