<?php
declare(strict_types=1);
define('UM_MATRIX_ENTRY', true);
define('UM_MATRIX_API', true);
require __DIR__.'/access.php';
if ($method === 'GET' && ($_GET['route'] ?? '') === 'status') room_json(['active'=>true]);
if (!in_array($method,['GET','POST'],true)) room_json([],405);
if ($method === 'POST') matrix_csrf((string)($_SERVER['HTTP_X_MATRIX_TOKEN'] ?? ''));
define('UM_ROOM_AUTHENTICATED', true);
$base = dirname(__DIR__);
$release = json_decode((string)file_get_contents($base.'/private-release.json'),true);
$commit = $release['commit'] ?? '';
if (!preg_match('/^[a-f0-9]{40}$/D',$commit)) room_json([],503);
$items = (require $base.'/.private/releases/'.$commit.'/content/participation-data.php')['items'];
$artists = $config['matrix_import'] ?? null;
if (!$items || !is_array($artists) || !$artists) room_json(['message'=>'The contact register is unavailable.'],503);
$ids = array_column($items,'id');
foreach ($artists as $artist) $ids[] = 'rm-'.$artist['key'];
$path = $base.'/.private/matrix-fundraising.json';
$lock = fopen($path.'.lock','c');
if (!$lock || !flock($lock, $method==='GET' ? LOCK_SH : LOCK_EX)) room_json([],503);
$edits = is_file($path) ? json_decode((string)file_get_contents($path),true) : [];
if (!is_array($edits)) room_json([],503);
if ($method === 'GET') {
    room_audit('matrix-view', $_SESSION['invite']);
    // Only reached after the invitation and Matrix password checks in access.php.
    $file = $base.'/.private/releases/'.$commit.'/content/matrix-research.php';
    $research = is_file($file) ? require $file : [];
    room_json(['items'=>$items,'artists'=>$artists,'edits'=>$edits,'csrf'=>$_SESSION['csrf'],
        'research'=>$research]);
}
// Only Universal Mind workflow fields are editable. Contact imports are read-only.
if (($_SERVER['CONTENT_LENGTH'] ?? 0)>4096 || strpos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')!==0) room_json([],400);
$req = json_decode(file_get_contents('php://input',false,null,0,4097),true);
$id = $req['id'] ?? '';
if (!in_array($id,$ids,true)) room_json([],422);
$entry = $edits[$id] ?? [];
if (($req['revision'] ?? null)!==($entry['revision'] ?? 0)) room_json(['message'=>'This record changed. Refresh to see the latest version.'],409);
$patch = $req['patch'] ?? null;
if (!is_array($patch) || !$patch) room_json([],422);
foreach ($patch as $field=>$v) {
    $valid = false;
    switch ((string)$field) {
        case 'amount': $valid = is_int($v) && $v>=0 && $v<=100000000; break;
        case 'stage': $valid = is_int($v) && $v>=0 && $v<=3; break;
        case 'owner': $valid = in_array($v,['Unassigned','Jo','Ben'],true); break;
        case 'action': $valid = is_string($v) && strlen($v)<=640; break;
        case 'date': $valid = is_string($v) && ($v==='' || (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D',$v,$d) && checkdate((int)$d[2],(int)$d[3],(int)$d[1]))); break;
        case 'done': case 'held': case 'include': $valid=is_bool($v); break;
    }
    if (!$valid) room_json([],422);
    $entry[$field]=$v;
}
$entry['revision']=$req['revision']+1;
$edits[$id]=$entry;
$tmp=tempnam(dirname($path),'mx-');
if (!$tmp || !file_put_contents($tmp,json_encode($edits,JSON_THROW_ON_ERROR)) || !rename($tmp,$path)) room_json([],503);
room_audit('matrix-update',$_SESSION['invite'],$id);
room_json(['saved'=>$entry]);
