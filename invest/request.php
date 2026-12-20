<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
function reply(int $status, array $body): void { http_response_code($status); echo json_encode($body, JSON_UNESCAPED_SLASHES); exit; }
$host = (string) ($_SERVER['HTTP_HOST'] ?? '');
if (!in_array($host, ['staging.universalmind.tv', 'invest.universalmind.tv'], true)) reply(403, ['ok' => false, 'message' => 'Access unavailable.']);
$cookiePath = rtrim(str_replace('\\', '/', dirname((string) $_SERVER['SCRIPT_NAME'])), '/') . '/';
session_name('UM_INVESTOR');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_set_cookie_params(['lifetime' => 0, 'path' => $cookiePath, 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
if (!isset($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
$method = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($method === 'GET') reply(200, ['csrf' => $_SESSION['csrf']]);
if ($method !== 'POST') { header('Allow: GET, POST'); reply(405, ['ok' => false, 'message' => 'Request unavailable.']); }
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://' . $host) reply(403, ['ok' => false, 'message' => 'Please reload the page and try again.']);
if (stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) reply(415, ['ok' => false, 'message' => 'Request unavailable.']);
$raw = (string) file_get_contents('php://input', false, null, 0, 8193);
if (strlen($raw) > 8192) reply(413, ['ok' => false, 'message' => 'Please shorten your request.']);
$input = json_decode($raw, true);
if (!is_array($input) || !is_string($input['csrf'] ?? null) || !hash_equals($_SESSION['csrf'], $input['csrf'])) reply(403, ['ok' => false, 'message' => 'Please reload the page and try again.']);
$name = is_string($input['name'] ?? null) ? trim($input['name']) : '';
$email = is_string($input['email'] ?? null) ? trim($input['email']) : '';
$organisation = is_string($input['organisation'] ?? null) ? trim($input['organisation']) : '';
$message = is_string($input['message'] ?? null) ? trim($input['message']) : '';
$pathway = is_string($input['pathway'] ?? null) ? $input['pathway'] : '';
if ($name === '' || strlen($name) > 480 || strlen($organisation) > 640 || strlen($message) > 6000 || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n\x00]/', $name . $email . $organisation) || !in_array($pathway, ['people', 'business', 'government'], true) || ($input['consent'] ?? '') !== 'yes' || ($input['website'] ?? '') !== '') reply(422, ['ok' => false, 'message' => 'Please check your name, email and participation pathway, and confirm permission to respond.']);

// Staging verification can suppress notifications only with a short-lived secret in private configuration.
$qa = false;
$configFile = __DIR__ . '/.private/invitations.json';
if ($host === 'staging.universalmind.tv' && is_file($configFile) && filesize($configFile) < 1048576) {
    $config = json_decode((string) file_get_contents($configFile), true);
    $qaConfig = is_array($config) && ($config['host'] ?? '') === $host ? ($config['request_qa'] ?? null) : null;
    $qaHeader = (string) ($_SERVER['HTTP_X_INVESTOR_QA'] ?? '');
    $qa = is_array($qaConfig) && is_int($qaConfig['expires'] ?? null) && $qaConfig['expires'] > time() && is_string($qaConfig['token_hash'] ?? null) && preg_match('/\A[a-f0-9]{64}\z/D', $qaHeader) === 1 && hash_equals($qaConfig['token_hash'], hash('sha256', $qaHeader));
}
if (!$qa && preg_match('/@(example\.(com|net|org|invalid)|[^@]+\.invalid)$/i', $email)) reply(422, ['ok' => false, 'message' => 'Please use an email address where we can contact you.']);
$directory = __DIR__ . '/.private/requests';
if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) reply(503, ['ok' => false, 'message' => 'Unable to receive your request. Please contact bk@universalmind.tv.']);
$prefix = $qa ? 'qa-' : '';
$lock = @fopen($directory . '/' . $prefix . 'lock', 'c');
if ($lock === false || !flock($lock, LOCK_EX)) reply(503, ['ok' => false, 'message' => 'Please try again shortly.']);
$log = $directory . '/' . $prefix . 'access-requests.jsonl';
$now = time();
$peer = hash('sha256', (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
$fingerprint = hash('sha256', strtolower($email) . "\n" . $pathway . "\n" . $name . "\n" . $organisation . "\n" . $message);
$recentPeer = 0; $recentTotal = 0;
if (is_file($log)) {
    if (filesize($log) > 8388608) { flock($lock, LOCK_UN); fclose($lock); reply(503, ['ok' => false, 'message' => 'Please contact bk@universalmind.tv to request access.']); }
    $lines = file($log, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    foreach ($lines as $line) {
        $previous = json_decode($line, true);
        if (!is_array($previous) || !is_int($previous['time'] ?? null)) continue;
        if ($previous['time'] > $now - 86400) $recentTotal++;
        if ($previous['time'] > $now - 900) {
            if (($previous['fingerprint'] ?? '') === $fingerprint) { flock($lock, LOCK_UN); fclose($lock); reply(200, ['ok' => true, 'reference' => $previous['reference']]); }
            if (($previous['peer'] ?? '') === $peer) $recentPeer++;
        }
    }
}
if ($recentPeer >= 5 || $recentTotal >= 100) { flock($lock, LOCK_UN); fclose($lock); header('Retry-After: 900'); reply(429, ['ok' => false, 'message' => 'Please wait before sending another request, or contact bk@universalmind.tv.']); }
$reference = 'UM-' . strtoupper(bin2hex(random_bytes(5)));
$record = ['reference' => $reference, 'time' => $now, 'name' => $name, 'email' => $email, 'organisation' => $organisation, 'pathway' => $pathway, 'message' => $message, 'consent' => true, 'peer' => $peer, 'fingerprint' => $fingerprint];
$line = json_encode($record, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE) . "\n";
$written = @file_put_contents($log, $line, FILE_APPEND | LOCK_EX);
@chmod($log, 0600);
flock($lock, LOCK_UN); fclose($lock);
if ($written !== strlen($line)) reply(503, ['ok' => false, 'message' => 'Unable to receive your request. Please contact bk@universalmind.tv.']);
session_write_close();
if (!$qa) {
    $body = "Investor access request: $reference\n\nName: $name\nEmail: $email\nOrganisation: $organisation\nPathway: $pathway\n\n$message\n\nConsent to review and respond: yes\n";
    $accepted = function_exists('mail') && @mail('bk@universalmind.tv', '=?UTF-8?B?' . base64_encode('Universal Mind investor access —') . '?= ' . $reference, $body, ['From' => 'Universal Mind <bk@universalmind.tv>', 'Reply-To' => $email, 'MIME-Version' => '1.0', 'Content-Type' => 'text/plain; charset=UTF-8', 'Content-Transfer-Encoding' => '8bit']);
    @file_put_contents($directory . '/notification-status.jsonl', json_encode(['reference' => $reference, 'time' => time(), 'accepted' => $accepted]) . "\n", FILE_APPEND | LOCK_EX);
    @chmod($directory . '/notification-status.jsonl', 0600);
}
reply(201, ['ok' => true, 'reference' => $reference]);
