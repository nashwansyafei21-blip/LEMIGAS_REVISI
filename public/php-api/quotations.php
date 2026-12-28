<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';

try {
    $pdo = getDbConnection();

    // GET /quotations.php?number=QUO-BLU/... atau list semua (wajib X-Admin-Key)
    if ($method === 'GET') {
        $number = strtoupper(cleanString($_GET['number'] ?? '', 40));

        if ($number !== '') {
            if (!preg_match('/^[A-Z0-9\/\-]{4,40}$/', $number)) {
                sendJson(['ok' => false, 'error' => 'Format nomor penawaran tidak valid.'], 400);
            }
            $stmt = $pdo->prepare(
                'SELECT id, quotation_number, total_amount, estimated_days, created_at
                 FROM quotations
                 WHERE quotation_number = :number
                 LIMIT 1'
            );
            $stmt->execute([':number' => $number]);
            $quotation = $stmt->fetch();

            if (!$quotation) {
                sendJson(['ok' => false, 'error' => 'Penawaran tidak ditemukan.'], 404);
            }

            $itemStmt = $pdo->prepare(
                'SELECT qi.parameter_id, tp.name AS parameter_name, tp.method,
                        qi.quantity, qi.unit_price, qi.subtotal
                 FROM quotation_items qi
                 JOIN test_parameters tp ON tp.id = qi.parameter_id
                 WHERE qi.quotation_id = :qid'
            );
            $itemStmt->execute([':qid' => $quotation['id']]);
            $quotation['items'] = $itemStmt->fetchAll();

            sendJson(['ok' => true, 'data' => $quotation]);
        }

        requireAdminAuth();
        $stmt = $pdo->query(
            'SELECT id, quotation_number, total_amount, estimated_days, created_at
             FROM quotations
             ORDER BY created_at DESC
             LIMIT 100'
        );
        sendJson(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    // POST /quotations.php -> Simpan simulasi tarif BLU (harga dihitung ulang di server)
    if ($method === 'POST') {
        $body = readJsonBody();
        $parameterIds = $body['parameter_ids'] ?? [];
        $quantity = max(1, min(500, (int) ($body['sample_quantity'] ?? 1)));

        if (!is_array($parameterIds) || count($parameterIds) === 0 || count($parameterIds) > 30) {
            sendJson(['ok' => false, 'error' => 'Pilih 1 hingga 30 parameter uji.'], 400);
        }

        $cleanIds = [];
        foreach ($parameterIds as $rawId) {
            $id = cleanString($rawId, 16);
            if ($id !== '' && preg_match('/^[a-z0-9\-]+$/', $id)) {
                $cleanIds[$id] = $id;
            }
        }
        $cleanIds = array_values($cleanIds);

        if (count($cleanIds) === 0) {
            sendJson(['ok' => false, 'error' => 'ID parameter uji tidak valid.'], 400);
        }

        // Ambil tarif resmi langsung dari tabel test_parameters (tidak mempercayai harga dari browser)
        $placeholders = implode(',', array_fill(0, count($cleanIds), '?'));
        $paramStmt = $pdo->prepare(
            "SELECT id, price, duration_days FROM test_parameters WHERE id IN ({$placeholders})"
        );
        $paramStmt->execute($cleanIds);
        $dbParams = $paramStmt->fetchAll();

        if (count($dbParams) === 0) {
            sendJson(['ok' => false, 'error' => 'Parameter uji tidak ditemukan di katalog database.'], 404);
        }

        $totalAmount = 0.0;
        $estimatedDays = 1;
        foreach ($dbParams as $row) {
            $totalAmount += ((float) $row['price']) * $quantity;
            $estimatedDays = max($estimatedDays, (int) $row['duration_days']);
        }

        $quotationId = generateUuidV4();
        $quotationNumber = sprintf('QUO-BLU/LMG/2026/%04d', random_int(1000, 9999));

        $pdo->beginTransaction();

        $insertQuot = $pdo->prepare(
            'INSERT INTO quotations (id, quotation_number, customer_id, total_amount, estimated_days)
             VALUES (:id, :number, NULL, :total_amount, :estimated_days)'
        );
        $insertQuot->execute([
            ':id' => $quotationId,
            ':number' => $quotationNumber,
            ':total_amount' => $totalAmount,
            ':estimated_days' => $estimatedDays,
        ]);

        $insertItem = $pdo->prepare(
            'INSERT INTO quotation_items (quotation_id, parameter_id, quantity, unit_price, subtotal)
             VALUES (:quotation_id, :parameter_id, :quantity, :unit_price, :subtotal)'
        );
        foreach ($dbParams as $row) {
            $unitPrice = (float) $row['price'];
            $subtotal = $unitPrice * $quantity;
            $insertItem->execute([
                ':quotation_id' => $quotationId,
                ':parameter_id' => $row['id'],
                ':quantity' => $quantity,
                ':unit_price' => $unitPrice,
                ':subtotal' => $subtotal,
            ]);
        }

        $pdo->commit();

        sendJson([
            'ok' => true,
            'id' => $quotationId,
            'quotation_number' => $quotationNumber,
            'sample_quantity' => $quantity,
            'total_amount' => $totalAmount,
            'estimated_days' => $estimatedDays,
        ], 201);
    }

    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('LEMIGAS PHP API quotations error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Terjadi kesalahan saat menyimpan simulasi tarif.'], 500);
}
