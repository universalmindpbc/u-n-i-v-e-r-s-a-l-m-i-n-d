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
$content=$base.'/.private/releases/'.$commit.'/content';
require_once $content.'/funding-store.php';
try {
    $db=funding_private();
    if ($method==='GET') {
        room_audit('matrix-view', $_SESSION['invite']);
        $rows=funding_rows($db);
        $items=$artists=$edits=$briefs=[];
        $research=['checked'=>$db['checked'],'artists'=>[],'organisations'=>[]];
        foreach ($rows as $id=>$r) {
            $items[]=$r['profile']; $edits[$id]=$r['workflow']; $briefs[$id]=$r['brief'];
            if ($r['artist']) {
                $artists[]=$r['artist'];
                $research['artists'][$r['artist']['name']]=$r['research'];
            } else $research['organisations'][$id]=$r['research'];
        }
        require_once $base.'/room-fx.php';
        $fx=room_fx();
        $budget=['usd'=>array_merge([33000],array_map(static fn($aud)=>(int)round($aud*$fx['rate']),[35150,81300,154450,48000])),'rate'=>$fx['rate'],'date'=>$fx['date'],'source'=>$fx['source']];
        room_json(compact('budget','items','artists','edits','research','briefs')+['csrf'=>$_SESSION['csrf'],'terms'=>FUNDING_TERMS,'links'=>FUNDING_LINKS]);
    }
    if (($_SERVER['CONTENT_LENGTH']??0)>4096 || !str_starts_with($_SERVER['CONTENT_TYPE']??'', 'application/json')) room_json([],400);
    $req=json_decode(file_get_contents('php://input',false,null,0,4097),true);
    if (!is_array($req)) room_json([],400);
    $saved=funding_save($db,$req);
    room_audit('matrix-update',$_SESSION['invite'],$req['id']);
    room_json(['saved'=>$saved]);
} catch (Throwable $e) {
    error_log('Matrix storage failure '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine());
    room_json(['message'=>'The register is temporarily unavailable.'],503);
}
