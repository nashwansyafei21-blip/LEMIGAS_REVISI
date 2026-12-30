<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method !== 'POST') {
    sendJson(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
}

requireAdminAuth();

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB
$allowedMimeToExt = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
];

try {
    if (!isset($_FILES['image']) || !is_array($_FILES['image'])) {
        sendJson(['ok' => false, 'error' => 'File gambar tidak ditemukan.'], 400);
    }

    $file = $_FILES['image'];
    $errorCode = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($errorCode !== UPLOAD_ERR_OK) {
        sendJson(['ok' => false, 'error' => 'Gagal mengunggah file gambar.'], 400);
    }

    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > MAX_UPLOAD_BYTES) {
        sendJson(['ok' => false, 'error' => 'Ukuran gambar maksimal 2 MB.'], 400);
    }

    $tmpPath = (string) ($file['tmp_name'] ?? '');
    if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
        sendJson(['ok' => false, 'error' => 'File unggahan tidak valid.'], 400);
    }

    // Periksa tipe MIME asli dari isi file (bukan nama file/header browser)
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmpPath);
    if (!is_string($mime) || !isset($allowedMimeToExt[$mime])) {
        sendJson(['ok' => false, 'error' => 'Format gambar hanya mendukung JPG, PNG, atau WebP.'], 400);
    }

    // Pastikan file benar-benar gambar yang valid
    $imageInfo = @getimagesize($tmpPath);
    if ($imageInfo === false || ($imageInfo[0] ?? 0) <= 0 || ($imageInfo[1] ?? 0) <= 0) {
        sendJson(['ok' => false, 'error' => 'Isi file bukan gambar yang valid.'], 400);
    }

    $uploadDir = __DIR__ . '/uploads';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
        sendJson(['ok' => false, 'error' => 'Direktori unggahan gagal dibuat.'], 500);
    }

    $realBase = realpath($uploadDir);
    if ($realBase === false) {
        sendJson(['ok' => false, 'error' => 'Direktori unggahan tidak dapat diakses.'], 500);
    }

    $ext = $allowedMimeToExt[$mime];
    $safeName = 'news_' . bin2hex(random_bytes(8)) . '.' . $ext;
    $targetPath = $realBase . DIRECTORY_SEPARATOR . $safeName;

    // Pastikan target path tetap berada di dalam folder uploads/
    if (!str_starts_with($targetPath, $realBase . DIRECTORY_SEPARATOR)) {
        sendJson(['ok' => false, 'error' => 'Lokasi penyimpanan tidak valid.'], 400);
    }

    if (!move_uploaded_file($tmpPath, $targetPath)) {
        sendJson(['ok' => false, 'error' => 'Gagal menyimpan file gambar di server.'], 500);
    }
    @chmod($targetPath, 0644);

    // Bangun URL publik relatif terhadap lokasi API PHP
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $scheme = $isHttps ? 'https' : 'http';
    $rawHost = (string) ($_SERVER['HTTP_HOST'] ?? 'localhost');
    $host = preg_match('/^[a-zA-Z0-9.\-:]{1,100}$/', $rawHost) === 1 ? $rawHost : 'localhost';
    $scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/lemigas-api/upload.php')), '/');
    $publicUrl = "{$scheme}://{$host}{$scriptDir}/uploads/{$safeName}";

    sendJson([
        'ok' => true,
        'filename' => $safeName,
        'url' => $publicUrl,
        'mime' => $mime,
        'size' => $size,
    ], 201);
} catch (Throwable $e) {
    error_log('LEMIGAS PHP API upload error: ' . $e->getMessage());
    sendJson(['ok' => false, 'error' => 'Terjadi kesalahan saat mengunggah gambar.'], 500);
}
