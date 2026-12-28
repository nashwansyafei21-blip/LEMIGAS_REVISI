<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$allowedJournals = ['LPMGB', 'SCOG', 'Prosiding'];

function syncPublicationAuthors(PDO $pdo, string $publicationId, array $rawAuthors): array
{
    $cleanAuthors = [];
    foreach ($rawAuthors as $entry) {
        $name = cleanString($entry, 120);
        if ($name !== '' && !in_array($name, $cleanAuthors, true)) {
            $cleanAuthors[] = $name;
        }
    }
    if (count($cleanAuthors) === 0) {
        $cleanAuthors[] = 'Tim Peneliti LEMIGAS';
    }

    $del = $pdo->prepare('DELETE FROM publication_authors WHERE publication_id = :pub_id');
    $del->execute([':pub_id' => $publicationId]);

    $findAuthor = $pdo->prepare('SELECT id FROM authors WHERE full_name = :name LIMIT 1');
    $insertAuthor = $pdo->prepare('INSERT INTO authors (full_name) VALUES (:name)');
    $linkAuthor = $pdo->prepare(
        'INSERT INTO publication_authors (publication_id, author_id, author_order)
         VALUES (:pub_id, :author_id, :author_order)'
    );

    $order = 1;
    foreach ($cleanAuthors as $name) {
        $findAuthor->execute([':name' => $name]);
        $row = $findAuthor->fetch();
        if ($row) {
            $authorId = (int) $row['id'];
        } else {
            $insertAuthor->execute([':name' => $name]);
            $authorId = (int) $pdo->lastInsertId();
        }
        $linkAuthor->execute([
            ':pub_id' => $publicationId,
            ':author_id' => $authorId,
            ':author_order' => $order,
        ]);
        $order++;
    }

    return $cleanAuthors;
}

try {
    $pdo = getDbConnection();

    // GET /publications.php -> Daftar publikasi ilmiah lengkap beserta abstrak & penulis
    if ($method === 'GET') {
        $journal = cleanString($_GET['journal'] ?? '', 20);
        $sql = 'SELECT p.id, p.title, p.journal, p.volume, p.year, p.abstract, p.doi, p.download_count,
                       GROUP_CONCAT(a.full_name ORDER BY pa.author_order SEPARATOR \'||\') AS authors_joined
                FROM publications p
                LEFT JOIN publication_authors pa ON pa.publication_id = p.id
                LEFT JOIN authors a ON a.id = pa.author_id
                WHERE 1=1';
        $params = [];

        if ($journal !== '' && $journal !== 'all') {
            if (!in_array($journal, $allowedJournals, true)) {
                sendJson(['ok' => false, 'error' => 'Nama jurnal tidak valid.'], 400);
            }
            $sql .= ' AND p.journal = :journal';
            $params[':journal'] = $journal;
        }

        $sql .= ' GROUP BY p.id, p.title, p.journal, p.volume, p.year, p.abstract, p.doi, p.download_count
                  ORDER BY p.year DESC, p.id DESC
                  LIMIT 100';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $formatted = array_map(static function (array $row): array {
            $joined = $row['authors_joined'] ?? '';
            $authors = is_string($joined) && $joined !== ''
                ? array_values(array_filter(array_map('trim', explode('||', $joined))))
                : [];
            return [
                'id' => $row['id'],
                'title' => $row['title'],
                'journal' => $row['journal'],
                'volume' => $row['volume'],
                'year' => (int) $row['year'],
                'abstract' => $row['abstract'],
                'doi' => $row['doi'],
                'download_count' => (int) $row['download_count'],
                'authors' => $authors,
            ];
        }, $rows);

        sendJson(['ok' => true, 'count' => count($formatted), 'data' => $formatted]);
    }

    // POST /publications.php -> Tambah publikasi baru (wajib X-Admin-Key)
    if ($method === 'POST') {
        requireAdminAuth();
        $body = readJsonBody();

        $id = strtolower(cleanString($body['id'] ?? '', 20));
        if ($id === '') {
            $id = 'pub-' . substr(bin2hex(random_bytes(4)), 0, 8);
        }
        $title = cleanString($body['title'] ?? '', 500);
        $journal = cleanString($body['journal'] ?? 'LPMGB', 20);
        $volume = cleanString($body['volume'] ?? '', 40);
        $year = (int) ($body['year'] ?? date('Y'));
        $abstract = cleanString($body['abstract'] ?? '', 4000);
        $doi = cleanString($body['doi'] ?? '', 100);
        $authorsRaw = is_array($body['authors'] ?? null) ? $body['authors'] : [];
        $downloadCount = max(0, (int) ($body['download_count'] ?? 0));

        if (!preg_match('/^[a-z0-9\-]{2,20}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID publikasi tidak valid.'], 400);
        }
        if (mb_strlen($title) < 5) {
            sendJson(['ok' => false, 'error' => 'Judul publikasi minimal 5 karakter.'], 400);
        }
        if (!in_array($journal, $allowedJournals, true)) {
            sendJson(['ok' => false, 'error' => 'Jurnal harus LPMGB, SCOG, atau Prosiding.'], 400);
        }
        if ($volume === '') {
            sendJson(['ok' => false, 'error' => 'Volume/edisi publikasi wajib diisi.'], 400);
        }
        if ($year < 1965 || $year > 2100) {
            sendJson(['ok' => false, 'error' => 'Tahun publikasi tidak valid.'], 400);
        }
        if ($abstract === '' || $doi === '') {
            sendJson(['ok' => false, 'error' => 'Abstrak dan DOI wajib diisi.'], 400);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO publications (id, title, journal, volume, year, abstract, doi, download_count)
                 VALUES (:id, :title, :journal, :volume, :year, :abstract, :doi, :download_count)'
            );
            $stmt->execute([
                ':id' => $id,
                ':title' => $title,
                ':journal' => $journal,
                ':volume' => $volume,
                ':year' => $year,
                ':abstract' => $abstract,
                ':doi' => $doi,
                ':download_count' => $downloadCount,
            ]);
            $savedAuthors = syncPublicationAuthors($pdo, $id, $authorsRaw);
            $pdo->commit();
        } catch (PDOException $ex) {
            $pdo->rollBack();
            if ($ex->getCode() === '23000') {
                sendJson(['ok' => false, 'error' => 'ID publikasi atau DOI sudah terdaftar di database.'], 409);
            }
            throw $ex;
        }

        sendJson([
            'ok' => true,
            'data' => [
                'id' => $id,
                'title' => $title,
                'journal' => $journal,
                'volume' => $volume,
                'year' => $year,
                'abstract' => $abstract,
                'doi' => $doi,
                'download_count' => $downloadCount,
                'authors' => $savedAuthors,
            ],
        ], 201);
    }

    // PATCH /publications.php -> Perbarui publikasi (wajib X-Admin-Key)
    if ($method === 'PATCH') {
        requireAdminAuth();
        $body = readJsonBody();

        $id = strtolower(cleanString($body['id'] ?? '', 20));
        $title = cleanString($body['title'] ?? '', 500);
        $journal = cleanString($body['journal'] ?? 'LPMGB', 20);
        $volume = cleanString($body['volume'] ?? '', 40);
        $year = (int) ($body['year'] ?? date('Y'));
        $abstract = cleanString($body['abstract'] ?? '', 4000);
        $doi = cleanString($body['doi'] ?? '', 100);
        $authorsRaw = is_array($body['authors'] ?? null) ? $body['authors'] : [];

        if (!preg_match('/^[a-z0-9\-]{2,20}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID publikasi tidak valid.'], 400);
        }
        if (mb_strlen($title) < 5) {
            sendJson(['ok' => false, 'error' => 'Judul publikasi minimal 5 karakter.'], 400);
        }
        if (!in_array($journal, $allowedJournals, true)) {
            sendJson(['ok' => false, 'error' => 'Jurnal harus LPMGB, SCOG, atau Prosiding.'], 400);
        }
        if ($volume === '' || $abstract === '' || $doi === '') {
            sendJson(['ok' => false, 'error' => 'Volume, abstrak, dan DOI wajib diisi.'], 400);
        }
        if ($year < 1965 || $year > 2100) {
            sendJson(['ok' => false, 'error' => 'Tahun publikasi tidak valid.'], 400);
        }

        $check = $pdo->prepare('SELECT id FROM publications WHERE id = :id LIMIT 1');
        $check->execute([':id' => $id]);
        if (!$check->fetch()) {
            sendJson(['ok' => false, 'error' => 'Publikasi tidak ditemukan.'], 404);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'UPDATE publications
                 SET title = :title,
                     journal = :journal,
                     volume = :volume,
                     year = :year,
                     abstract = :abstract,
                     doi = :doi
                 WHERE id = :id'
            );
            $stmt->execute([
                ':id' => $id,
                ':title' => $title,
                ':journal' => $journal,
                ':volume' => $volume,
                ':year' => $year,
                ':abstract' => $abstract,
                ':doi' => $doi,
            ]);
            $savedAuthors = syncPublicationAuthors($pdo, $id, $authorsRaw);
            $pdo->commit();
        } catch (PDOException $ex) {
            $pdo->rollBack();
            if ($ex->getCode() === '23000') {
                sendJson(['ok' => false, 'error' => 'DOI tersebut sudah digunakan publikasi lain.'], 409);
            }
            throw $ex;
        }

        sendJson(['ok' => true, 'id' => $id, 'authors' => $savedAuthors]);
    }

    // DELETE /publications.php?id=... -> Hapus publikasi (wajib X-Admin-Key)
    if ($method === 'DELETE') {
        requireAdminAuth();
        $id = strtolower(cleanString($_GET['id'] ?? '', 20));
        if ($id === '') {
            $body = readJsonBody();
            $id = strtolower(cleanString($body['id'] ?? '', 20));
        }

        if (!preg_match('/^[a-z0-9\-]{2,20}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID publikasi tidak valid.'], 400);
        }

        $stmt = $pdo->prepare('DELETE FROM publications WHERE id = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            sendJson(['ok' => false, 'error' => 'Publikasi tidak ditemukan.'], 404);
        }

        sendJson(['ok' => true, 'deleted_id' => $id]);
    }

    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API publications error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Gagal memproses data publikasi.'], 500);
}
