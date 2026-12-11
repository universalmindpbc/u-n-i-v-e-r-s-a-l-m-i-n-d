<?php
declare(strict_types=1);
ini_set('display_errors','0');
if (!defined('UM_ROOM_ENTRY')) { http_response_code(404); exit; }
header('Cache-Control: private, no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
$host = (string) ($_SERVER['HTTP_HOST'] ?? '');
if (!in_array($host, ['staging.universalmind.tv', 'invest.universalmind.tv'], true)) { http_response_code(403); exit; }
$cookiePath = rtrim(str_replace('\\', '/', dirname((string) $_SERVER['SCRIPT_NAME'])), '/') . '/';
session_name('UM_INVESTOR');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_set_cookie_params(['lifetime' => 0, 'path' => $cookiePath, 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
if (!isset($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
$config = [];
$configPath = __DIR__ . '/.private/invitations.json';
if (is_file($configPath) && filesize($configPath) < 1048576) {
    $decoded = json_decode((string) file_get_contents($configPath), true);
    if (is_array($decoded) && ($decoded['host'] ?? '') === $host) $config = $decoded;
}
$invites = is_array($config['invites'] ?? null) ? $config['invites'] : [];
function escape(string $v): string { return htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function room_json(array $data, int $status = 200): void { http_response_code($status); header('Content-Type: application/json; charset=UTF-8'); echo json_encode($data); exit; }
function active_invite(array $invites, string $key): ?array {
    $r = $invites[$key] ?? null;
    if (!is_array($r) || ($r['revoked'] ?? false) || !is_int($r['expires'] ?? null) || $r['expires'] <= time()) return null;
    return in_array($r['pathway'] ?? '', ['government', 'impact', 'capital'], true) ? $r : null;
}
function room_audit(string $event, string $subject = '', string $object = ''): void {
    $line = json_encode(['at' => gmdate('c'), 'event' => $event, 'subject' => $subject === '' ? '' : substr(hash('sha256', $subject), 0, 24), 'object' => $object], JSON_UNESCAPED_SLASHES) . "\n";
    if (@file_put_contents(__DIR__ . '/.private/room-audit.jsonl', $line, FILE_APPEND | LOCK_EX) === false) { http_response_code(503); exit('Access is temporarily unavailable. Please try again.'); }
    @chmod(__DIR__ . '/.private/room-audit.jsonl', 0600);
}
// Server-persisted limits remain effective across fresh cookies and sessions.
function room_state(callable $callback) {
    $path = __DIR__ . '/.private/room-auth-state.json';
    $f = @fopen($path, 'c+');
    if (!$f || !flock($f, LOCK_EX)) { room_json(['message' => 'Access is temporarily unavailable. Please try again.'], 503); }
    @chmod($path, 0600);
    $raw = stream_get_contents($f, 2097152); $state = json_decode($raw ?: '{}', true);
    if (!is_array($state)) $state = [];
    $state['salt'] = $state['salt'] ?? bin2hex(random_bytes(32));
    $state['limits'] = array_filter($state['limits'] ?? [], static function($r) { return is_array($r) && ($r['until'] ?? 0) > time(); });
    $state['codes'] = array_filter($state['codes'] ?? [], static function($r) { return is_array($r) && ($r['until'] ?? 0) > time(); });
    $result = $callback($state);
    rewind($f); ftruncate($f, 0); fwrite($f, json_encode($state)); fflush($f); flock($f, LOCK_UN); fclose($f);
    return $result;
}
function room_limit(array &$s, string $scope, int $max, int $seconds): bool {
    $peer = hash_hmac('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'), $s['salt']);
    $key = $scope . ':' . $peer;
    $r = $s['limits'][$key] ?? ['until' => time() + $seconds, 'n' => 0];
    $r['n']++; $s['limits'][$key] = $r;
    return $r['n'] <= $max;
}
function room_login(string $key, array $record): void {
    session_regenerate_id(true);
    $_SESSION = ['csrf' => bin2hex(random_bytes(32)), 'invite' => $key, 'expires' => min(time() + 3600, $record['expires']), 'last_seen' => time()];
    room_audit('sign-in', $key);
}
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = is_string($_GET['action'] ?? null) ? $_GET['action'] : '';
if ($method === 'GET' && $action === 'csrf') room_json(['csrf' => $_SESSION['csrf']]);
$error = '';
if ($method === 'POST') {
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 4096) room_json(['message' => 'Unable to verify. Please try again.'], 413);
    $input = $_POST;
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') === 0) $input = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($input)) room_json(['message' => 'Unable to verify. Please try again.'], 400);
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://' . $host || !is_string($input['csrf'] ?? null) || !hash_equals($_SESSION['csrf'], $input['csrf'])) room_json(['message' => 'Unable to verify. Refresh and try again.'], 403);
    $action = is_string($input['action'] ?? null) ? $input['action'] : 'invitation';
    if ($action === 'logout') {
        room_audit('sign-out', (string)($_SESSION['invite'] ?? ''));
        $_SESSION = []; session_destroy();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $cookiePath, 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
        header('Location: ./#access?view=sign-in', true, 303); exit;
    }
    if ($action === 'email') {
        $email = strtolower(trim(is_string($input['email'] ?? null) ? $input['email'] : ''));
        if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) room_json(['message' => 'Enter a valid email address.'], 422);
        $key = ''; foreach ($invites as $k => $r) { if (active_invite($invites, (string)$k) && isset($r['email']) && strtolower($r['email']) === $email) { $key = (string)$k; break; } }
        $nonce = bin2hex(random_bytes(32)); $code = (string)random_int(100000, 999999);
        $allowed = room_state(static function(array &$s) use ($email, $key, $nonce, $code) {
            if (!room_limit($s, 'email', 5, 3600)) return false;
            $recipient = 'recipient:' . hash_hmac('sha256', $email, $s['salt']);
            $r = $s['limits'][$recipient] ?? ['until' => time() + 3600, 'n' => 0]; $r['n']++; $s['limits'][$recipient] = $r;
            if ($r['n'] > 5) return false;
            $s['codes'][hash('sha256', $nonce)] = ['key' => $key, 'hash' => hash_hmac('sha256', $code, $nonce), 'until' => time() + 600, 'attempts' => 0];
            return true;
        });
        if (!$allowed) { header('Retry-After: 3600'); room_json(['message' => 'Please wait before requesting another sign-in code.'], 429); }
        $_SESSION['challenge'] = $nonce;
        if ($key !== '') {
            $body = "Your Universal Mind private data room sign-in code is: " . $code . "\n\nThis code expires in 10 minutes and can be used once, in the browser that requested it.\nIf you did not request this code, ignore this email.\n";
            $sent = mail($email, 'Universal Mind — private data room sign-in', $body, "From: Universal Mind <bk@universalmind.tv>\r\nContent-Type: text/plain; charset=UTF-8\r\n", '-fbk@universalmind.tv');
            room_audit($sent ? 'code-requested' : 'code-mail-failed', $key);
        }
        room_json(['message' => 'If your email has an active invitation, a sign-in code is on its way. The code expires in 10 minutes.', 'next' => 'room.php?verify=1']);
    }
    if ($action === 'verify') {
        $code = is_string($input['code'] ?? null) ? trim($input['code']) : '';
        $nonce = (string)($_SESSION['challenge'] ?? '');
        $key = room_state(static function(array &$s) use($code, $nonce) {
            if (!room_limit($s, 'verify', 30, 600)) return '';
            $id = hash('sha256', $nonce); $r = $s['codes'][$id] ?? null;
            if (!is_array($r) || $r['until'] <= time() || $r['attempts'] >= 5) return '';
            $s['codes'][$id]['attempts']++;
            if (preg_match('/\A[0-9]{6}\z/D', $code) !== 1 || !hash_equals($r['hash'], hash_hmac('sha256', $code, $nonce))) return '';
            unset($s['codes'][$id]); return $r['key'];
        });
        $candidate = active_invite($invites, $key);
        if ($candidate) { room_login($key, $candidate); header('Location: room.php', true, 303); exit; }
        http_response_code(403); $error = 'Unable to verify this code. Request a new code or try again.';
    } elseif ($action === 'invitation') {
        $allowed = room_state(static function(array &$s) { return room_limit($s, 'invitation', 10, 600); });
        $code = is_string($input['invitation'] ?? null) ? trim($input['invitation']) : '';
        $key = hash('sha256', $code);
        $candidate = $allowed && preg_match('/\A[a-f0-9]{64}\z/D', $code) === 1 ? active_invite($invites, $key) : null;
        if ($candidate) { room_login($key, $candidate); header('Location: room.php', true, 303); exit; }
        http_response_code($allowed ? 403 : 429); $error = 'Invitation code not recognised or expired.';
    } else { room_json(['message' => 'Unable to verify. Please try again.'], 400); }
} elseif (!in_array($method, ['GET','HEAD'], true)) { header('Allow: GET, HEAD, POST'); http_response_code(405); exit; }
$record = active_invite($invites, is_string($_SESSION['invite'] ?? null) ? $_SESSION['invite'] : '');
if (!is_int($_SESSION['expires'] ?? null) || $_SESSION['expires'] <= time() || ($_SESSION['last_seen'] ?? 0) < time() - 1200) $record = null;
if ($record === null) unset($_SESSION['invite'], $_SESSION['expires'], $_SESSION['last_seen']);
else $_SESSION['last_seen'] = time();
function room_can(string $permission): bool { global $record; return $record !== null && in_array($permission, is_array($record['permissions'] ?? null) ? $record['permissions'] : [], true); }
