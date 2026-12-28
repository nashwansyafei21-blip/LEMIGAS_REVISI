<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$allowedCategories = ['bbm', 'pelumas', 'gas', 'reservoir', 'korosi', 'lingkungan', 'kalibrasi'];
$allowedStatuses = ['Penerimaan', 'Kaji Ulang', 'Pengujian', 'Validasi SHU', 'Selesai'];

try {
    $pdo = getDbConnection();

    // GET /samples.php?code=LMG-... (pelacakan publik tanpa email/telepon)
    // GET /samples.php (daftar semua sampel -> wajib X-Admin-Key)
    if ($method === 'GET') {
        $code = strtoupper(cleanString($_GET['code'] ?? '', 32));

        if ($code !== '') {
            if (!preg_match('/^LMG-[A-Z0-9\-]{2,28}$/', $code)) {
                sendJson(['ok' => false, 'error' => 'Format nomor sampel tidak valid.'], 400);
            }

            $stmt = $pdo->prepare(
                'SELECT tr.sample_code, c.company_name, tr.sample_type, tr.commodity_category,
                        tr.submission_date, tr.estimated_done_date, tr.current_step,
                        tr.status, tr.progress_percent, tr.notes, sc.shu_number, sc.issued_date AS shu_issued_date
                 FROM test_requests tr
                 JOIN customers c ON c.id = tr.customer_id
                 LEFT JOIN shu_certificates sc ON sc.sample_code = tr.sample_code
                 WHERE tr.sample_code = :code
                 LIMIT 1'
            );
            $stmt->execute([':code' => $code]);
            $sample = $stmt->fetch();

            if (!$sample) {
                sendJson(['ok' => false, 'error' => 'Nomor sampel tidak ditemukan.'], 404);
            }

            $paramStmt = $pdo->prepare(
                'SELECT param_name AS name, method_code AS method, result_value AS result,
                        spec_limit AS spec, test_status AS status
                 FROM test_request_parameters
                 WHERE sample_code = :code
                 ORDER BY id ASC'
            );
            $paramStmt->execute([':code' => $code]);
            $sample['parameters'] = $paramStmt->fetchAll();

            sendJson(['ok' => true, 'data' => $sample]);
        }

        // Daftar semua sampel hanya untuk admin
        requireAdminAuth();
        $stmt = $pdo->query(
            'SELECT sample_code, company_name, sample_type, commodity_category,
                    submission_date, estimated_done_date, current_step, status,
                    progress_percent, total_parameters, shu_number
             FROM v_sample_tracking_summary
             ORDER BY submission_date DESC
             LIMIT 100'
        );
        sendJson(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    // POST /samples.php -> Daftarkan permohonan uji sampel baru (FPPU)
    if ($method === 'POST') {
        $body = readJsonBody();

        $companyName = cleanString($body['company_name'] ?? '', 150);
        $sampleType = cleanString($body['sample_type'] ?? '', 180);
        $contactEmail = cleanString($body['contact_email'] ?? '', 120);
        $phoneNumber = cleanString($body['phone_number'] ?? '', 30);
        $category = strtolower(cleanString($body['commodity_category'] ?? 'bbm', 20));
        $notes = cleanString($body['notes'] ?? '', 500);

        if (strlen($companyName) < 2 || strlen($sampleType) < 2) {
            sendJson(['ok' => false, 'error' => 'Nama perusahaan dan identitas sampel wajib diisi.'], 400);
        }
        if (!filter_var($contactEmail, FILTER_VALIDATE_EMAIL)) {
            sendJson(['ok' => false, 'error' => 'Alamat email PIC teknis tidak valid.'], 400);
        }
        if (!in_array($category, $allowedCategories, true)) {
            $category = 'bbm';
        }

        $sampleCode = sprintf('LMG-2026-REQ-%04d', random_int(1000, 9999));
        $today = date('Y-m-d');
        $estimatedDone = date('Y-m-d', strtotime('+7 days'));

        $pdo->beginTransaction();

        // Cari atau buat customer berdasarkan email
        $findCust = $pdo->prepare('SELECT id FROM customers WHERE contact_email = :email LIMIT 1');
        $findCust->execute([':email' => $contactEmail]);
        $existingCustomer = $findCust->fetch();

        if ($existingCustomer) {
            $customerId = (string) $existingCustomer['id'];
        } else {
            $customerId = generateUuidV4();
            $insertCust = $pdo->prepare(
                'INSERT INTO customers (id, company_name, contact_email, phone_number)
                 VALUES (:id, :company_name, :email, :phone)'
            );
            $insertCust->execute([
                ':id' => $customerId,
                ':company_name' => $companyName,
                ':email' => $contactEmail,
                ':phone' => $phoneNumber !== '' ? $phoneNumber : null,
            ]);
        }

        // Insert permohonan uji dengan status awal yang dikunci server
        $insertReq = $pdo->prepare(
            'INSERT INTO test_requests
                (sample_code, customer_id, sample_type, commodity_category,
                 submission_date, estimated_done_date, current_step, status, progress_percent, notes)
             VALUES
                (:sample_code, :customer_id, :sample_type, :category,
                 :submission_date, :estimated_done_date, 2, :status, 30, :notes)'
        );
        $insertReq->execute([
            ':sample_code' => $sampleCode,
            ':customer_id' => $customerId,
            ':sample_type' => $sampleType,
            ':category' => $category,
            ':submission_date' => $today,
            ':estimated_done_date' => $estimatedDone,
            ':status' => 'Kaji Ulang',
            ':notes' => $notes !== '' ? $notes : 'Permohonan berhasil didaftarkan secara online melalui PILT.',
        ]);

        // Parameter awal verifikasi sampel
        $insertParam = $pdo->prepare(
            'INSERT INTO test_request_parameters
                (sample_code, parameter_id, param_name, method_code, spec_limit, result_value, test_status)
             VALUES
                (:sample_code, NULL, :param_name, :method_code, :spec_limit, :result_value, :test_status)'
        );
        $insertParam->execute([
            ':sample_code' => $sampleCode,
            ':param_name' => 'Verifikasi Fisik & Segel Sampel',
            ':method_code' => 'Prosedur PILT',
            ':spec_limit' => 'Sesuai SNI/ASTM',
            ':result_value' => 'Terverifikasi Lengkap',
            ':test_status' => 'Completed',
        ]);
        $insertParam->execute([
            ':sample_code' => $sampleCode,
            ':param_name' => 'Penjadwalan Alat Uji Laboratorium',
            ':method_code' => 'Manajemen Lab',
            ':spec_limit' => 'Kaji Ulang Teknis',
            ':result_value' => 'Dalam Antrean',
            ':test_status' => 'In Progress',
        ]);

        $pdo->commit();

        sendJson([
            'ok' => true,
            'sample_code' => $sampleCode,
            'status' => 'Kaji Ulang',
            'current_step' => 2,
            'progress_percent' => 30,
            'submission_date' => $today,
            'estimated_done_date' => $estimatedDone,
        ], 201);
    }

    // PATCH /samples.php -> Perbarui progres sampel (wajib X-Admin-Key)
    if ($method === 'PATCH') {
        requireAdminAuth();
        $body = readJsonBody();

        $code = strtoupper(cleanString($body['sample_code'] ?? '', 32));
        $status = cleanString($body['status'] ?? '', 20);
        $step = (int) ($body['current_step'] ?? 0);
        $progress = (int) ($body['progress_percent'] ?? -1);
        $notes = cleanString($body['notes'] ?? '', 500);

        if (!preg_match('/^LMG-[A-Z0-9\-]{2,28}$/', $code)) {
            sendJson(['ok' => false, 'error' => 'Nomor sampel tidak valid.'], 400);
        }
        if (!in_array($status, $allowedStatuses, true)) {
            sendJson(['ok' => false, 'error' => 'Status sampel tidak valid.'], 400);
        }
        if ($step < 1 || $step > 5 || $progress < 0 || $progress > 100) {
            sendJson(['ok' => false, 'error' => 'Nilai current_step (1-5) atau progress_percent (0-100) tidak valid.'], 400);
        }

        $stmt = $pdo->prepare(
            'UPDATE test_requests
             SET status = :status, current_step = :step, progress_percent = :progress, notes = :notes
             WHERE sample_code = :code'
        );
        $stmt->execute([
            ':status' => $status,
            ':step' => $step,
            ':progress' => $progress,
            ':notes' => $notes !== '' ? $notes : null,
            ':code' => $code,
        ]);

        if ($stmt->rowCount() === 0) {
            sendJson(['ok' => false, 'error' => 'Sampel tidak ditemukan atau tidak ada perubahan.'], 404);
        }

        sendJson(['ok' => true, 'sample_code' => $code, 'status' => $status]);
    }

    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('LEMIGAS PHP API samples error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Terjadi kesalahan saat memproses data sampel.'], 500);
}
