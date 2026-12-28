<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
}

try {
    $pdo = getDbConnection();
    $stmt = $pdo->query('SELECT COUNT(*) AS total_tables FROM information_schema.tables WHERE table_schema = DATABASE()');
    $row = $stmt->fetch();

    sendJson([
        'ok' => true,
        'database' => envValue('DB_NAME', 'lemigas_portal'),
        'tables' => (int) ($row['total_tables'] ?? 0),
        'timestamp' => gmdate('c'),
    ]);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API health error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Koneksi database MySQL gagal. Periksa konfigurasi .env.'], 500);
}
