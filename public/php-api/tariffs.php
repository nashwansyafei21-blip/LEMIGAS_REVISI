<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
}

$allowedCategories = ['bbm', 'pelumas', 'gas', 'reservoir', 'korosi', 'lingkungan', 'kalibrasi'];
$category = strtolower(cleanString($_GET['category'] ?? '', 20));
$search = cleanString($_GET['q'] ?? '', 100);

try {
    $pdo = getDbConnection();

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
        $sql .= ' AND (parameter_name LIKE :search OR method LIKE :search)';
        $params[':search'] = '%' . $search . '%';
    }

    $sql .= ' ORDER BY category, parameter_id LIMIT 200';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    sendJson(['ok' => true, 'count' => count($rows), 'data' => $rows]);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API tariffs error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Gagal memuat katalog tarif BLU.'], 500);
}
