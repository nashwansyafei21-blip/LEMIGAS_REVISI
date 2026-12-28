<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

/**
 * Konfigurasi header keamanan dasar & CORS allowlist
 */
function applyApiHeaders(): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');

    $allowedRaw = envValue('ALLOWED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000');
    $allowedList = array_filter(array_map('trim', explode(',', $allowedRaw)));
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    if ($origin !== '' && in_array($origin, $allowedList, true)) {
        header("Access-Control-Allow-Origin: {$origin}");
        header('Vary: Origin');
    }

    header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Admin-Key');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function sendJson(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        sendJson(['ok' => false, 'error' => 'Body JSON kosong.'], 400);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        sendJson(['ok' => false, 'error' => 'Format JSON tidak valid.'], 400);
    }
    return $decoded;
}

function generateUuidV4(): string
{
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

function cleanString(mixed $value, int $maxLength): string
{
    if (!is_string($value)) {
        return '';
    }
    $trimmed = trim($value);
    if (function_exists('mb_substr')) {
        return mb_substr($trimmed, 0, $maxLength, 'UTF-8');
    }
    return substr($trimmed, 0, $maxLength);
}

/**
 * Verifikasi header X-Admin-Key menggunakan perbandingan constant-time (hash_equals)
 */
function requireAdminAuth(): void
{
    $configuredKey = envValue('API_ADMIN_KEY', '');
    if (strlen($configuredKey) < 16) {
        sendJson([
            'ok' => false,
            'error' => 'API_ADMIN_KEY belum dikonfigurasi (minimal 16 karakter) di file .env server.',
        ], 503);
    }

    $providedKey = $_SERVER['HTTP_X_ADMIN_KEY'] ?? '';
    if (!is_string($providedKey) || !hash_equals($configuredKey, $providedKey)) {
        sendJson(['ok' => false, 'error' => 'Akses ditolak. Kunci admin tidak valid.'], 401);
    }
}

applyApiHeaders();
