<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$allowedCategories = ['bbm', 'pelumas', 'gas', 'reservoir', 'korosi', 'lingkungan', 'kalibrasi'];

try {
    $pdo = getDbConnection();

    // GET /tariffs.php -> Katalog publik tarif BLU
    if ($method === 'GET') {
        $category = strtolower(cleanString($_GET['category'] ?? '', 20));
        $search = cleanString($_GET['q'] ?? '', 100);

        $sql = 'SELECT lab_id, laboratory_name, division, parameter_id, parameter_name, method, price, unit, duration_days, category
                FROM v_lab_tariff_catalog
                WHERE 1=1';
        $params = [];

        if ($category !== '' && $category !== 'all') {
            if (!in_array($category, $allowedCategories, true)) {
                sendJson(['ok' => false, 'error' => 'Kategori tarif tidak valid.'], 400);
            }
            $sql .= ' AND category = :category';
            $params[':category'] = $category;
        }

        if ($search !== '') {
            $sql .= ' AND (parameter_name LIKE :search_name OR method LIKE :search_method)';
            $params[':search_name'] = '%' . $search . '%';
            $params[':search_method'] = '%' . $search . '%';
        }

        $sql .= ' ORDER BY category, parameter_id LIMIT 200';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        sendJson(['ok' => true, 'count' => count($rows), 'data' => $rows]);
    }

    // PATCH /tariffs.php -> Perbarui harga & estimasi hari tarif BLU (wajib X-Admin-Key)
    if ($method === 'PATCH') {
        requireAdminAuth();
        $body = readJsonBody();

        $parameterId = cleanString($body['parameter_id'] ?? '', 16);
        $price = $body['price'] ?? null;
        $durationDays = (int) ($body['duration_days'] ?? 0);

        if (!preg_match('/^[a-z0-9\-]{2,16}$/', $parameterId)) {
            sendJson(['ok' => false, 'error' => 'ID parameter uji tidak valid.'], 400);
        }
        if (!is_numeric($price) || (float) $price < 0 || (float) $price > 1000000000) {
            sendJson(['ok' => false, 'error' => 'Harga tarif tidak valid.'], 400);
        }
        if ($durationDays < 1 || $durationDays > 180) {
            sendJson(['ok' => false, 'error' => 'Estimasi durasi harus 1 sampai 180 hari.'], 400);
        }

        $stmt = $pdo->prepare(
            'UPDATE test_parameters
             SET price = :price, duration_days = :duration_days
             WHERE id = :id'
        );
        $stmt->execute([
            ':price' => round((float) $price, 2),
            ':duration_days' => $durationDays,
            ':id' => $parameterId,
        ]);

        if ($stmt->rowCount() === 0) {
            $check = $pdo->prepare('SELECT id FROM test_parameters WHERE id = :id LIMIT 1');
            $check->execute([':id' => $parameterId]);
            if (!$check->fetch()) {
                sendJson(['ok' => false, 'error' => 'Parameter tarif tidak ditemukan.'], 404);
            }
        }

        sendJson([
            'ok' => true,
            'parameter_id' => $parameterId,
            'price' => round((float) $price, 2),
            'duration_days' => $durationDays,
        ]);
    }

    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API tariffs error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Gagal memproses data tarif BLU.'], 500);
}
