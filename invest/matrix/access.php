<?php
declare(strict_types=1);
if (!defined('UM_MATRIX_ENTRY')) { http_response_code(404); exit; }
define('UM_ROOM_ENTRY', true);
$unlock = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['matrix_password']);
if ($unlock || defined('UM_MATRIX_API')) define('UM_ROOM_SERVICE', true);
require dirname(__DIR__).'/room-auth.php';

// During a rolling upload the previous portal helper may still be active.
if (!function_exists('room_matrix_credentials')) {
    if (defined('UM_MATRIX_API')) room_json(['message'=>'Please refresh in a moment.'], 503);
    http_response_code(503);
    header('Retry-After: 30');
    exit('Matrix is updating. Please refresh in a moment.');
}
$credentials = room_matrix_credentials();
$allowed = $credentials !== null;
function matrix_csrf(string $csrf): void {
    global $host;
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://'.$host || !hash_equals($_SESSION['csrf'], $csrf)) {
        room_json(['message'=>'Refresh and try again.'], 403);
    }
}
if ($unlock && $allowed && !defined('UM_MATRIX_API')) {
    matrix_csrf((string)($_POST['csrf'] ?? ''));
    $password = $_POST['matrix_password'];
    // Reserve attempts under the shared lock. Separate colleagues on the same network.
    $attempt = room_state(static function(array &$state) use ($credentials): ?array {
        $id = 'matrix:'.hash('sha256', $credentials['hash']);
        $peer = $id.':'.hash_hmac('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'), $state['salt']);
        $limits = [$id=>12, $peer=>6];
        foreach ($limits as $key=>$max) {
            if (($state['limits'][$key]['n'] ?? 0) >= $max) return null;
        }
        $reservation = [];
        foreach ($limits as $key=>$max) {
            $state['limits'][$key] = $state['limits'][$key] ?? ['n'=>0, 'until'=>time()+900];
            $state['limits'][$key]['n']++;
            $reservation[$key] = $state['limits'][$key]['until'];
        }
        return $reservation;
    });
    if (!$attempt) {
        http_response_code(429);
        $error = 'Please wait 15 minutes before trying again.';
    } elseif (is_string($password) && strlen($password) <= 128 &&
        hash_equals($credentials['hash'], hash_pbkdf2('sha256', $password, $credentials['salt'], 600000))) {
        if (!session_regenerate_id(true)) { http_response_code(503); exit; }
        $_SESSION['matrix'] = hash_hmac('sha256', $_SESSION['invite'], $credentials['hash']);
        room_audit('matrix-unlock', $_SESSION['invite']);
        room_state(static function(array &$s) use ($attempt) {
            foreach ($attempt as $key=>$expiry) {
                if (($s['limits'][$key]['until'] ?? 0) !== $expiry) continue;
                if (--$s['limits'][$key]['n'] <= 0) unset($s['limits'][$key]);
            }
        });
        $returnView=$_POST['return_view']??'';
        header('Location: ./'.(in_array($returnView,['zen','grants','funding','network','pipeline','directory','strategy','broadcast','task-force'],true)?'?view='.$returnView:''), true, 303); exit;
    } else {
        room_audit('matrix-denied', $_SESSION['invite']);
        http_response_code(403);
        $error = 'Password not recognised. Please try again.';
    }
}
$unlocked = $allowed && hash_equals(hash_hmac('sha256', $_SESSION['invite'], $credentials['hash']), $_SESSION['matrix'] ?? '');
if ($record && !$allowed && $method === 'POST') http_response_code(403);
if (defined('UM_MATRIX_API') && !$unlocked) room_json(['message'=>'Sign in again.'],403);
