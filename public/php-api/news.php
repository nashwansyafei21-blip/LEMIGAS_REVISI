<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$allowedCategories = ['Berita', 'Siaran Pers', 'Kegiatan', 'Pengumuman'];

function isSafeImageUrl(string $url): bool
{
    if ($url === '') {
        return true;
    }
    return str_starts_with($url, '/') ||
        preg_match('/^https?:\/\//i', $url) === 1;
}

function isValidIsoDate(string $date): bool
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        return false;
    }
    $parts = explode('-', $date);
    return checkdate((int) $parts[1], (int) $parts[2], (int) $parts[0]);
}

try {
    $pdo = getDbConnection();

    // GET /news.php -> Daftar artikel berita publik
    if ($method === 'GET') {
        $category = cleanString($_GET['category'] ?? '', 30);
        $sql = 'SELECT id, title, category, published_date, summary, content, author_name, image_url, read_time
                FROM news_articles
                WHERE 1=1';
        $params = [];

        if ($category !== '' && $category !== 'all') {
            if (!in_array($category, $allowedCategories, true)) {
                sendJson(['ok' => false, 'error' => 'Kategori berita tidak valid.'], 400);
            }
            $sql .= ' AND category = :category';
            $params[':category'] = $category;
        }

        $sql .= ' ORDER BY published_date DESC, id DESC LIMIT 100';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        sendJson(['ok' => true, 'count' => count($rows), 'data' => $rows]);
    }

    // POST /news.php -> Tambah berita baru (wajib X-Admin-Key)
    if ($method === 'POST') {
        requireAdminAuth();
        $body = readJsonBody();

        $id = strtolower(cleanString($body['id'] ?? '', 20));
        if ($id === '') {
            $id = 'news-' . substr(bin2hex(random_bytes(4)), 0, 8);
        }
        $title = cleanString($body['title'] ?? '', 220);
        $category = cleanString($body['category'] ?? 'Berita', 30);
        $publishedDate = cleanString($body['published_date'] ?? date('Y-m-d'), 20);
        $summary = cleanString($body['summary'] ?? '', 1200);
        $content = cleanString($body['content'] ?? '', 6000);
        $authorName = cleanString($body['author_name'] ?? 'Tim Humas LEMIGAS', 120);
        $imageUrl = cleanString($body['image_url'] ?? '', 255);
        $readTime = cleanString($body['read_time'] ?? '3 menit baca', 30);

        if (!preg_match('/^[a-z0-9\-]{2,20}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID berita tidak valid (huruf kecil/angka/strip, 2-20 karakter).'], 400);
        }
        if (mb_strlen($title) < 5) {
            sendJson(['ok' => false, 'error' => 'Judul berita wajib diisi (minimal 5 karakter).'], 400);
        }
        if (!in_array($category, $allowedCategories, true)) {
            sendJson(['ok' => false, 'error' => 'Kategori berita tidak valid.'], 400);
        }
        if (!isValidIsoDate($publishedDate)) {
            sendJson(['ok' => false, 'error' => 'Format tanggal terbit harus YYYY-MM-DD.'], 400);
        }
        if ($summary === '' || $content === '') {
            sendJson(['ok' => false, 'error' => 'Ringkasan dan isi berita wajib diisi.'], 400);
        }
        if (!isSafeImageUrl($imageUrl)) {
            sendJson(['ok' => false, 'error' => 'URL gambar harus diawali /, http://, atau https://.'], 400);
        }

        $dup = $pdo->prepare('SELECT id FROM news_articles WHERE id = :id LIMIT 1');
        $dup->execute([':id' => $id]);
        if ($dup->fetch()) {
            sendJson(['ok' => false, 'error' => "ID berita '{$id}' sudah digunakan."], 409);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO news_articles (id, title, category, published_date, summary, content, author_name, image_url, read_time)
             VALUES (:id, :title, :category, :published_date, :summary, :content, :author_name, :image_url, :read_time)'
        );
        $stmt->execute([
            ':id' => $id,
            ':title' => $title,
            ':category' => $category,
            ':published_date' => $publishedDate,
            ':summary' => $summary,
            ':content' => $content,
            ':author_name' => $authorName !== '' ? $authorName : 'Tim Humas LEMIGAS',
            ':image_url' => $imageUrl !== '' ? $imageUrl : null,
            ':read_time' => $readTime !== '' ? $readTime : '3 menit baca',
        ]);

        sendJson([
            'ok' => true,
            'data' => [
                'id' => $id,
                'title' => $title,
                'category' => $category,
                'published_date' => $publishedDate,
                'summary' => $summary,
                'content' => $content,
                'author_name' => $authorName !== '' ? $authorName : 'Tim Humas LEMIGAS',
                'image_url' => $imageUrl !== '' ? $imageUrl : null,
                'read_time' => $readTime !== '' ? $readTime : '3 menit baca',
            ],
        ], 201);
    }

    // PATCH /news.php -> Perbarui berita (wajib X-Admin-Key)
    if ($method === 'PATCH') {
        requireAdminAuth();
        $body = readJsonBody();

        $id = strtolower(cleanString($body['id'] ?? '', 20));
        $title = cleanString($body['title'] ?? '', 220);
        $category = cleanString($body['category'] ?? 'Berita', 30);
        $publishedDate = cleanString($body['published_date'] ?? '', 20);
        $summary = cleanString($body['summary'] ?? '', 1200);
        $content = cleanString($body['content'] ?? '', 6000);
        $authorName = cleanString($body['author_name'] ?? 'Tim Humas LEMIGAS', 120);
        $imageUrl = cleanString($body['image_url'] ?? '', 255);
        $readTime = cleanString($body['read_time'] ?? '3 menit baca', 30);

        if (!preg_match('/^[a-z0-9\-]{2,20}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID berita tidak valid.'], 400);
        }
        if (mb_strlen($title) < 5) {
            sendJson(['ok' => false, 'error' => 'Judul berita minimal 5 karakter.'], 400);
        }
        if (!in_array($category, $allowedCategories, true)) {
            sendJson(['ok' => false, 'error' => 'Kategori berita tidak valid.'], 400);
        }
        if (!isValidIsoDate($publishedDate)) {
            sendJson(['ok' => false, 'error' => 'Format tanggal terbit harus YYYY-MM-DD.'], 400);
        }
        if ($summary === '' || $content === '') {
            sendJson(['ok' => false, 'error' => 'Ringkasan dan isi berita wajib diisi.'], 400);
        }
        if (!isSafeImageUrl($imageUrl)) {
            sendJson(['ok' => false, 'error' => 'URL gambar tidak valid.'], 400);
        }

        $check = $pdo->prepare('SELECT id FROM news_articles WHERE id = :id LIMIT 1');
        $check->execute([':id' => $id]);
        if (!$check->fetch()) {
            sendJson(['ok' => false, 'error' => 'Artikel berita tidak ditemukan.'], 404);
        }

        $stmt = $pdo->prepare(
            'UPDATE news_articles
             SET title = :title,
                 category = :category,
                 published_date = :published_date,
                 summary = :summary,
                 content = :content,
                 author_name = :author_name,
                 image_url = :image_url,
                 read_time = :read_time
             WHERE id = :id'
        );
        $stmt->execute([
            ':id' => $id,
            ':title' => $title,
            ':category' => $category,
            ':published_date' => $publishedDate,
            ':summary' => $summary,
            ':content' => $content,
            ':author_name' => $authorName !== '' ? $authorName : 'Tim Humas LEMIGAS',
            ':image_url' => $imageUrl !== '' ? $imageUrl : null,
            ':read_time' => $readTime !== '' ? $readTime : '3 menit baca',
        ]);

        sendJson(['ok' => true, 'id' => $id]);
    }

    // DELETE /news.php?id=... -> Hapus berita (wajib X-Admin-Key)
    if ($method === 'DELETE') {
        requireAdminAuth();
        $id = strtolower(cleanString($_GET['id'] ?? '', 20));
        if ($id === '') {
            $body = readJsonBody();
            $id = strtolower(cleanString($body['id'] ?? '', 20));
        }

        if (!preg_match('/^[a-z0-9\-]{2,20}$/', $id)) {
            sendJson(['ok' => false, 'error' => 'ID berita tidak valid.'], 400);
        }

        $stmt = $pdo->prepare('DELETE FROM news_articles WHERE id = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            sendJson(['ok' => false, 'error' => 'Artikel berita tidak ditemukan.'], 404);
        }

        sendJson(['ok' => true, 'deleted_id' => $id]);
    }

    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API news error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Gagal memproses data berita.'], 500);
}
