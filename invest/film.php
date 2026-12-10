<?php
declare(strict_types=1);
// Staging film access: an existing, active invitation plus an explicit film grant.
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: private, no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
function reject_film(int $status): void {
    http_response_code($status);
    echo json_encode(['error' => 'Private film unavailable.']);
    exit;
}
$host = (string) ($_SERVER['HTTP_HOST'] ?? '');
if ($host !== 'staging.universalmind.tv') reject_film(403);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') { header('Allow: GET'); reject_film(405); }
if (isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== 'https://' . $host) reject_film(403);
$cookiePath = rtrim(str_replace('\\', '/', dirname((string) $_SERVER['SCRIPT_NAME'])), '/') . '/';
session_name('UM_INVESTOR');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_set_cookie_params(['lifetime' => 0, 'path' => $cookiePath, 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
$key = is_string($_SESSION['invite'] ?? null) ? $_SESSION['invite'] : '';
$expiry = $_SESSION['expires'] ?? 0;
if (!is_int($expiry) || $expiry <= time() || preg_match('/\A[a-f0-9]{64}\z/D', $key) !== 1) reject_film(403);
$path = __DIR__ . '/.private/invitations.json';
$config = is_file($path) && filesize($path) < 1048576 ? json_decode((string) file_get_contents($path), true) : null;
if (!is_array($config) || ($config['host'] ?? '') !== $host) reject_film(403);
$invite = $config['invites'][$key] ?? null;
if (!is_array($invite) || !is_int($invite['expires'] ?? null) || $invite['expires'] <= time() || ($invite['film'] ?? false) !== true || !in_array($invite['pathway'] ?? '', ['government','impact','capital'], true)) reject_film(403);
$film = $config['film'] ?? null;
if (!is_array($film) || ($film['enabled'] ?? false) !== true || !is_int($film['credential_expires'] ?? null) || $film['credential_expires'] <= time() || !is_string($film['token'] ?? null) || $film['token'] === '') reject_film(503);
foreach (['account', 'uid'] as $field) if (!is_string($film[$field] ?? null) || preg_match('/\A[a-f0-9]{32}\z/D', $film[$field]) !== 1) reject_film(503);
if (!is_string($film['customer'] ?? null) || preg_match('/\Acustomer-[a-z0-9]+\.cloudflarestream\.com\z/D', $film['customer']) !== 1) reject_film(503);
// Revalidate the grant on every request. A cached token never outlives this check.
$cached = $_SESSION['film_playback'] ?? null;
if (is_array($cached) && ($cached['uid'] ?? '') === $film['uid'] && ($cached['expires'] ?? 0) > time() + 90) {
    session_write_close(); echo json_encode(['url' => $cached['url'], 'expires' => $cached['expires']]); exit;
}
$expires = min(time() + 300, $expiry, $invite['expires'], $film['credential_expires']);
if ($expires <= time() + 10 || !function_exists('curl_init')) reject_film(503);
$curl = curl_init('https://api.cloudflare.com/client/v4/accounts/' . $film['account'] . '/stream/' . $film['uid'] . '/token');
curl_setopt_array($curl, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode(['exp' => $expires, 'downloadable' => false]), CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $film['token'], 'Content-Type: application/json'], CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12, CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS]);
$response = curl_exec($curl); $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE); curl_close($curl);
$data = is_string($response) ? json_decode($response, true) : null;
$signed = is_array($data) ? ($data['result']['token'] ?? null) : null;
if ($status !== 200 || ($data['success'] ?? false) !== true || !is_string($signed) || preg_match('/\A[A-Za-z0-9_.-]+\z/D', $signed) !== 1) reject_film(503);
$url = 'https://' . $film['customer'] . '/' . $signed . '/manifest/video.m3u8';
$_SESSION['film_playback'] = ['uid' => $film['uid'], 'url' => $url, 'expires' => $expires];
// Log grant issuance without credentials, signed links, names or email addresses.
$event = json_encode(['at' => gmdate('c'), 'event' => 'film_playback_granted', 'invitation' => $key, 'expires' => $expires]);
if (file_put_contents(__DIR__ . '/.private/film-audit.jsonl', $event . "\n", FILE_APPEND | LOCK_EX) === false) { unset($_SESSION['film_playback']); reject_film(503); }
session_write_close();
echo json_encode(['url' => $url, 'expires' => $expires]);
