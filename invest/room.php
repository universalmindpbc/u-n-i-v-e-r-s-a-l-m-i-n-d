<?php
declare(strict_types=1);

header('Cache-Control: no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: same-origin');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'");

$host = (string) ($_SERVER['HTTP_HOST'] ?? '');
if (!in_array($host, ['staging.universalmind.tv', 'invest.universalmind.tv'], true)) {
    http_response_code(403);
    exit('Access unavailable.');
}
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
function active_invite(array $invites, string $key): ?array {
    $record = $invites[$key] ?? null;
    if (!is_array($record) || !is_int($record['expires'] ?? null) || $record['expires'] <= time()) return null;
    if (!in_array($record['pathway'] ?? '', ['government', 'impact', 'capital'], true)) return null;
    return $record;
}
function escape(string $value): string { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
$error = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 2048) { http_response_code(413); exit('Request too large.'); }
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    $csrf = is_string($_POST['csrf'] ?? null) ? $_POST['csrf'] : '';
    if ($origin !== 'https://' . $host || !hash_equals($_SESSION['csrf'], $csrf)) {
        http_response_code(403); exit('Request not accepted. Return to Investor Access and try again.');
    }
    if (($_POST['action'] ?? '') === 'logout') {
        $_SESSION = [];
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $cookiePath, 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
        session_destroy();
        header('Location: room.php', true, 303); exit;
    }
    $attempts = array_filter(is_array($_SESSION['attempts'] ?? null) ? $_SESSION['attempts'] : [], static function ($at) { return is_int($at) && $at > time() - 600; });
    if (count($attempts) >= 10) {
        http_response_code(429); header('Retry-After: 600');
        $error = 'Please wait ten minutes before trying this invitation again.';
    } else {
        $attempts[] = time(); $_SESSION['attempts'] = $attempts;
        $code = is_string($_POST['invitation'] ?? null) ? trim($_POST['invitation']) : '';
        $key = hash('sha256', $code);
        $record = preg_match('/\A[a-f0-9]{64}\z/D', $code) === 1 ? active_invite($invites, $key) : null;
        if ($record !== null) {
            session_regenerate_id(true);
            $_SESSION = ['csrf' => bin2hex(random_bytes(32)), 'invite' => $key, 'expires' => min(time() + 3600, $record['expires'])];
            header('Location: room.php', true, 303); exit;
        }
        http_response_code(403);
        $error = 'This invitation is unavailable or has expired. Contact Ben to arrange access.';
    }
} elseif (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET' && ($_SERVER['REQUEST_METHOD'] ?? '') !== 'HEAD') {
    header('Allow: GET, HEAD, POST'); http_response_code(405); exit;
}
$record = active_invite($invites, is_string($_SESSION['invite'] ?? null) ? $_SESSION['invite'] : '');
if (!is_int($_SESSION['expires'] ?? null) || $_SESSION['expires'] <= time()) $record = null;
if ($record === null) unset($_SESSION['invite'], $_SESSION['expires']);
$documents = $record !== null && is_array($record['documents'] ?? null) ? $record['documents'] : [];

if (isset($_GET['document'])) {
    $id = is_string($_GET['document']) ? $_GET['document'] : '';
    $doc = preg_match('/\A[a-z0-9-]{1,80}\z/D', $id) === 1 ? ($documents[$id] ?? null) : null;
    if ($record === null || !is_array($doc) || !is_string($doc['file'] ?? null) || preg_match('/\A[a-zA-Z0-9_-]+\.pdf\z/D', $doc['file']) !== 1) {
        http_response_code(404); exit('Document unavailable.');
    }
    $base = realpath(__DIR__ . '/.private/documents');
    $file = $base !== false ? realpath($base . '/' . $doc['file']) : false;
    if ($base === false || $file === false || strpos($file, $base . DIRECTORY_SEPARATOR) !== 0 || !is_file($file)) {
        http_response_code(404); exit('Document unavailable.');
    }
    header('Content-Type: application/pdf');
    header('Content-Disposition: attachment; filename="' . $doc['file'] . '"');
    header('Content-Length: ' . filesize($file));
    session_write_close(); readfile($file); exit;
}
header('Content-Type: text/html; charset=UTF-8');
?>
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Private access — Universal Mind</title><link rel="icon" href="assets/mark.svg" type="image/svg+xml"><link rel="stylesheet" href="portal.css?v=20261210-1"></head>
<body class="room-page">
  <header class="room-top"><a class="wordmark" href="./#access">universal<span>/</span>mind</a>
  <?php if ($record !== null): ?><form method="post"><input type="hidden" name="csrf" value="<?= escape($_SESSION['csrf']) ?>"><input type="hidden" name="action" value="logout"><button class="text-button" type="submit">Sign out</button></form><?php endif; ?></header>
  <main class="room-shell">
  <?php if ($record === null): ?>
    <p class="eyebrow">Investor Access</p><h1 class="room-title">A private<br>conversation.</h1>
    <p class="lead">Enter the invitation code provided by Universal Mind.</p>
    <?php if ($error !== ''): ?><p class="error" role="alert"><?= escape($error) ?></p><?php endif; ?>
    <form class="invite-form" method="post" action="room.php">
      <input type="hidden" name="csrf" value="<?= escape($_SESSION['csrf']) ?>">
      <label for="invitation">Invitation code</label><input id="invitation" name="invitation" type="password" required maxlength="64" minlength="64" autocomplete="off" spellcheck="false" aria-describedby="invitation-note">
      <button class="primary-button" type="submit">Enter data room</button>
    </form>
    <p id="invitation-note" class="note">Access is individual, time-limited and revocable. No confidential documents are available without an authorised invitation.</p>
    <a class="chapter-next" href="./#access">Request an invitation</a>
  <?php else: ?>
    <p class="eyebrow">Private data room · <?= escape(ucfirst($record['pathway'])) ?></p><h1 class="room-title">Welcome inside.</h1><p class="lead">Materials released for your agreed due diligence pathway.</p>
    <?php if (count($documents) === 0): ?><div class="room-empty"><h3>No documents released yet.</h3><p>Your invitation is active. Ben will confirm the materials available for your review.</p></div>
    <?php else: ?><ul class="document-list"><?php foreach ($documents as $id => $doc): if (!is_array($doc) || !is_string($doc['title'] ?? null) || !is_string($id) || preg_match('/\A[a-z0-9-]{1,80}\z/D', $id) !== 1) continue; ?><li><a href="room.php?document=<?= escape(rawurlencode($id)) ?>"><?= escape($doc['title']) ?></a><span class="micro">Private PDF · available for this invitation</span></li><?php endforeach; ?></ul><?php endif; ?>
    <p class="note">Please keep your invitation and any released materials private. This session expires within one hour. Access also ends when the invitation expires or is revoked.</p>
  <?php endif; ?>
  </main>
</body></html>
