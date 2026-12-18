<?php
declare(strict_types=1);
if (!defined('UM_MATRIX_ENTRY')) { http_response_code(404); exit; }
define('UM_ROOM_ENTRY', true);
$unlock = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['matrix_password']);
if ($unlock || defined('UM_MATRIX_API')) define('UM_ROOM_SERVICE', true);
require dirname(__DIR__).'/room-auth.php';

$credentials = $record['matrix'] ?? [];
$allowed = room_can('feature:matrix') && room_can('feature:participation')
    && preg_match('/^[0-9a-f]{48}$/D', $credentials['salt'] ?? '')
    && preg_match('/^[0-9a-f]{64}$/D', $credentials['hash'] ?? '');
function matrix_csrf(string $csrf): void {
    global $host;
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://'.$host || !hash_equals($_SESSION['csrf'], $csrf)) {
        room_json(['message'=>'Refresh and try again.'], 403);
    }
}
if ($unlock && $allowed && !defined('UM_MATRIX_API')) {
    matrix_csrf((string)($_POST['csrf'] ?? ''));
    $password = $_POST['matrix_password'];
    $withinLimit = room_state(static function(array &$state): bool {
        $id = 'matrix:'.hash('sha256', $_SESSION['invite']);
        $state['limits'][$id] = $state['limits'][$id] ?? ['n'=>0,'until'=>time()+900];
        return room_limit($state, 'matrix', 8, 900) && ++$state['limits'][$id]['n'] <= 12;
    });
    if (!$withinLimit) {
        http_response_code(429);
        $error = 'Please wait 15 minutes before trying again.';
    } elseif (is_string($password) && strlen($password) <= 128 &&
        hash_equals($credentials['hash'], hash_pbkdf2('sha256', $password, $credentials['salt'], 600000))) {
        if (!session_regenerate_id(true)) { http_response_code(503); exit; }
        $_SESSION['matrix'] = hash_hmac('sha256', $_SESSION['invite'], $credentials['hash']);
        room_audit('matrix-unlock', $_SESSION['invite']);
        room_state(static function(array &$s) {
            unset($s['limits']['matrix:'.hash('sha256', $_SESSION['invite'])]);
        });
        header('Location: ./', true, 303); exit;
    } else {
        room_audit('matrix-denied', $_SESSION['invite']);
        http_response_code(403);
        $error = 'Password not recognised. Please try again.';
    }
}
$unlocked = $allowed && hash_equals(hash_hmac('sha256', $_SESSION['invite'], $credentials['hash']), $_SESSION['matrix'] ?? '');
if ($record && !$allowed) http_response_code(403);
if (defined('UM_MATRIX_API') && !$unlocked) room_json(['message'=>'Sign in again.'],403);
