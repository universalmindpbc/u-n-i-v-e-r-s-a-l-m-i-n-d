<?php
declare(strict_types=1);
// Public playback, approved 10 December 2026. Stream configuration remains server-side.
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: private, no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
function reject_film(int $status): void {
    http_response_code($status);
    echo json_encode(['error' => 'Film unavailable.']);
    exit;
}
$host = (string) ($_SERVER['HTTP_HOST'] ?? '');
if (!in_array($host, ['staging.universalmind.tv', 'invest.universalmind.tv'], true)) reject_film(403);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') { header('Allow: GET'); reject_film(405); }
if (isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== 'https://' . $host) reject_film(403);
$path = __DIR__ . '/.private/invitations.json';
$config = is_file($path) && filesize($path) < 1048576 ? json_decode((string) file_get_contents($path), true) : null;
if (!is_array($config) || ($config['host'] ?? '') !== $host) reject_film(403);
$film = $config['film'] ?? null;
if (!is_array($film) || ($film['enabled'] ?? false) !== true) reject_film(503);
if (!is_string($film['uid'] ?? null) || preg_match('/\A[a-f0-9]{32}\z/D', $film['uid']) !== 1) reject_film(503);
if (!is_string($film['customer'] ?? null) || preg_match('/\Acustomer-[a-z0-9]+\.cloudflarestream\.com\z/D', $film['customer']) !== 1) reject_film(503);
// Public Stream playback has no investor session or temporary API-token dependency.
echo json_encode(['url' => 'https://' . $film['customer'] . '/' . $film['uid'] . '/manifest/video.m3u8']);
