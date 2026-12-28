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

    // POST /tariffs.php -> Tambah parameter tarif BLU baru (wajib X-Admin-Key)
    if ($method === 'POST') {
        requireAdminAuth();
        $body = readJsonBody();

        $defaultLabByCategory = [
            'bbm' => 'lab-bbm',
            'pelumas' => 'lab-pelumas',
            'gas' => 'lab-gas',
            'reservoir' => 'lab-eksploitasi',
            'korosi' => 'lab-korosi',
            'lingkungan' => 'lab-lingkungan',
            'kalibrasi' => 'lab-kalibrasi',
        ];

        $parameterId = strtolower(cleanString($body['parameter_id'] ?? '', 16));
        $name = cleanString($body['parameter_name'] ?? '', 180);
        $methodCode = cleanString($body['method'] ?? '', 60);
        $unit = cleanString($body['unit'] ?? '', 40);
        $category = strtolower(cleanString($body['category'] ?? '', 20));
        $labId = strtolower(cleanString($body['lab_id'] ?? '', 30));
        $price = $body['price'] ?? null;
        $durationDays = (int) ($body['duration_days'] ?? 0);

        if (!in_array($category, $allowedCategories, true)) {
            sendJson(['ok' => false, 'error' => 'Kategori tarif tidak valid.'], 400);
        }
        if ($labId === '') {
            $labId = $defaultLabByCategory[$category];
        }
        if (!preg_match('/^[a-z0-9\-]{2,16}$/', $parameterId)) {
            sendJson(['ok' => false, 'error' => 'ID parameter harus huruf kecil/angka/strip (2-16 karakter), contoh: bbm-09.'], 400);
        }
        if ($name === '' || mb_strlen($name) < 3) {
            sendJson(['ok' => false, 'error' => 'Nama parameter uji wajib diisi (minimal 3 karakter).'], 400);
        }
        if ($methodCode === '') {
            sendJson(['ok' => false, 'error' => 'Metode uji (ASTM/SNI/dll) wajib diisi.'], 400);
        }
        if ($unit === '') {
            $unit = 'Sampel';
        }
        if (!is_numeric($price) || (float) $price < 0 || (float) $price > 1000000000) {
            sendJson(['ok' => false, 'error' => 'Harga tarif tidak valid.'], 400);
        }
        if ($durationDays < 1 || $durationDays > 180) {
            sendJson(['ok' => false, 'error' => 'Estimasi durasi harus 1 sampai 180 hari.'], 400);
        }

        // Pastikan laboratorium ada di database
        $labCheck = $pdo->prepare('SELECT id FROM laboratories WHERE id = :lab_id LIMIT 1');
        $labCheck->execute([':lab_id' => $labId]);
        if (!$labCheck->fetch()) {
            $labId = $defaultLabByCategory[$category];
        }

        $dupCheck = $pdo->prepare('SELECT id FROM test_parameters WHERE id = :id LIMIT 1');
        $dupCheck->execute([':id' => $parameterId]);
        if ($dupCheck->fetch()) {
            sendJson(['ok' => false, 'error' => "ID parameter '{$parameterId}' sudah digunakan."], 409);
        }

        $insert = $pdo->prepare(
            'INSERT INTO test_parameters (id, lab_id, name, method, price, unit, duration_days, category)
             VALUES (:id, :lab_id, :name, :method, :price, :unit, :duration_days, :category)'
        );
        $insert->execute([
            ':id' => $parameterId,
            ':lab_id' => $labId,
            ':name' => $name,
            ':method' => $methodCode,
            ':price' => round((float) $price, 2),
            ':unit' => $unit,
            ':duration_days' => $durationDays,
            ':category' => $category,
        ]);

        sendJson([
            'ok' => true,
            'data' => [
                'parameter_id' => $parameterId,
                'lab_id' => $labId,
                'parameter_name' => $name,
                'method' => $methodCode,
                'price' => round((float) $price, 2),
                'unit' => $unit,
                'duration_days' => $durationDays,
                'category' => $category,
            ],
        ], 201);
    }

    // DELETE /tariffs.php?id=... -> Hapus parameter tarif BLU (wajib X-Admin-Key)
    if ($method === 'DELETE') {
        requireAdminAuth();
        $parameterId = strtolower(cleanString($_GET['id'] ?? '', 16));
        if ($parameterId === '') {
            $body = readJsonBody();
            $parameterId = strtolower(cleanString($body['parameter_id'] ?? '', 16));
        }

        if (!preg_match('/^[a-z0-9\-]{2,16}$/', $parameterId)) {
            sendJson(['ok' => false, 'error' => 'ID parameter uji tidak valid.'], 400);
        }

        try {
            $stmt = $pdo->prepare('DELETE FROM test_parameters WHERE id = :id');
            $stmt->execute([':id' => $parameterId]);
        } catch (PDOException $fkErr) {
            if ($fkErr->getCode() === '23000') {
                sendJson([
                    'ok' => false,
                    'error' => 'Parameter ini tidak dapat dihapus karena masih dirujuk oleh simulasi/penawaran (quotation_items).',
                ], 409);
            }
            throw $fkErr;
        }

        if ($stmt->rowCount() === 0) {
            sendJson(['ok' => false, 'error' => 'Parameter tarif tidak ditemukan.'], 404);
        }

        sendJson(['ok' => true, 'deleted_id' => $parameterId]);
    }

    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API tariffs error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Gagal memproses data tarif BLU.'], 500);
}
