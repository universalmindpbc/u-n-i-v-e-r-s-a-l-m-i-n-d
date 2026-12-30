<?php
// Only short, aggregate notes. No attachment or raw data endpoint.
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Cross-Origin-Resource-Policy: same-origin');
function reply(int $code, array $result=[]): void {
    http_response_code($code);
    echo json_encode($result,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
    exit;
}
$host=$_SERVER['HTTP_HOST']??'';
if (!in_array($host,['staging.universalmind.tv','universalmind.tv'],true)
    || ($_SERVER['REQUEST_METHOD']??'')!=='POST'
    || ($_SERVER['HTTP_ORIGIN']??'')!=='https://'.$host
    || ($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin') reply(403);
$action=$_SERVER['HTTP_X_CRIMSON_LOG']??'';
if (!in_array($action,['list','add','publish','withdraw'],true)) reply(400);
// Staging only. This separate permission cannot open the model or establish a session.
$agent=($host==='staging.universalmind.tv' && hash_equals(
    '52618613e5e6422384dd79008d69b6edbbec953014085f0251f5501aa9fbf4d4',hash('sha256',$_SERVER['HTTP_X_LOG_CLIENT']??'')));
if ($agent && !in_array($action,['list','add'],true)) reply(403);
require_once __DIR__.'/public-summaries.php';
$remaining=0;
if (!$agent) {
    ini_set('session.use_strict_mode','1');
    ini_set('session.use_only_cookies','1');
    session_name('CrimsonResearch');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/informatics/lab/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
    if (empty($_COOKIE[session_name()]) || !session_start(['read_and_close'=>true])) reply(401);
    $remaining=(int)($_SESSION['until']??0)-time();
    if ($remaining<=0 || empty($_SESSION['key']) ||
        ($_SESSION['bundle']??'')!=='c8a020a012ae77ce3a0901dfca59f10686621dbc7055a855ae38fb7bab7f1399') reply(401);
}
umask(0077);
$dir=__DIR__.'/.research';
if (!is_dir($dir) && !mkdir($dir,0700) && !is_dir($dir)) reply(503);
$prefix="<?php http_response_code(404); exit; ?>\n";
$file=$dir.'/journal-'.($host==='staging.universalmind.tv'?'staging':'live').'.php';
$lock=fopen($dir.'/journal-lock.php','c');
if (!$lock || !flock($lock,$action==='list'?LOCK_SH:LOCK_EX)) reply(503);
$entries=[];
if (is_file($file)) {
    $saved=file_get_contents($file);
    if (!$saved || substr($saved,0,strlen($prefix))!==$prefix) reply(503);
    $entries=json_decode((string)base64_decode(substr($saved,strlen($prefix)),true),true);
    if (!is_array($entries) || !$entries) reply(503);
}
if (!$agent && $action!=='add') {
    try { $published=approved_summaries($host); } catch (Throwable $e) { reply(503); }
}
if ($action==='list') {
    $result=['schema'=>'crimson.log.v1','remaining'=>$remaining,'entries'=>array_values($entries)];
    if (!$agent) {
        $result['published']=[];
        foreach ($entries as $id=>$entry) if (isset($published[public_key($id)])) $result['published'][]=$id;
    }
    reply(200,$result);
}
$raw=file_get_contents('php://input',false,null,0,16385);
if (!$raw || strlen($raw)>16384) reply(413);
$row=json_decode($raw,true,5);
if ($action==='publish' || $action==='withdraw') {
    if (!is_array($row) || ($row['approved']??false)!==true || !is_string($row['id']??null)
        || !isset($entries[$row['id']])) reply(422);
    $original=$entries[$row['id']];
    $key=public_key($row['id']);
    $summary=['id'=>$key,'date'=>gmdate('Y-m-d'),'stage'=>$original['stage'],'type'=>$original['type']];
    $limits=$action==='publish'?public_limits():[];
    if (array_diff(array_keys($row),array_merge(['id','approved'],array_keys($limits)))) reply(422);
    foreach ($limits as $field=>$max) {
        if (!public_text($row[$field]??null,$max)) reply(422);
        $summary[$field]=trim($row[$field]);
    }
    if ($action==='publish') {
        if (isset($published[$key])) reply(409);
        $published[$key]=$summary;
    } else {
        if (!isset($published[$key])) reply(409);
        unset($published[$key]);
    }
    $payload=public_prefix().base64_encode(json_encode($published,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
    if (strlen($payload)>8*1024*1024) reply(507);
    $tmp=$dir.'/summary-'.bin2hex(random_bytes(12)).'.php';
    if (file_put_contents($tmp,$payload,LOCK_EX)!==strlen($payload) || !rename($tmp,journal_path($host))) {
        @unlink($tmp);
        reply(503);
    }
    reply(200,['published'=>$action==='publish']);
}
$limits=['question'=>220,'source'=>360,'method'=>600,'result'=>1000,'limit'=>600,'next'=>420];
$keys=array_merge(['id','stage','type','parent'],array_keys($limits));
if (!is_array($row) || array_diff(array_keys($row),$keys) || array_diff($keys,array_keys($row))) reply(422);
if (!is_string($row['id']) || !preg_match('/^[a-f0-9]{32}$/D',$row['id'])
    || !is_int($row['stage']) || $row['stage']<1 || $row['stage']>4
    || !is_string($row['parent']) || ($row['parent']!=='' && !isset($entries[$row['parent']]))
    || !in_array($row['type'],['Plan','Observation','Comparison','Decision','Correction','Limitation'],true)
    || ($row['type']==='Correction' && $row['parent']==='')) reply(422);
foreach ($limits as $field=>$max) {
    $s=$row[$field];
    if (!is_string($s) || !trim($s) || preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$s)
        || preg_match_all('/./us',$s)>$max) reply(422);
    $row[$field]=trim($s);
}
$id=$row['id'];
$row['author']=$agent?'Research pilot':'Lab owner';
if (isset($entries[$id])) {
    $old=$entries[$id];
    unset($old['at']);
    foreach ($row as $k=>$value) if ($old[$k]!==$value) reply(409);
    reply(200,['entry'=>$entries[$id]]);
}
$row['at']=gmdate('Y-m-d\TH:i:s\Z');
$entries[$id]=$row;
$data=$prefix.base64_encode(json_encode($entries,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
if (strlen($data)>8*1024*1024) reply(507);
// Guard the entire file before it becomes visible, even on an interrupted write.
$tmp=$dir.'/log-'.bin2hex(random_bytes(12)).'.php';
if (file_put_contents($tmp,$data,LOCK_EX)!==strlen($data) || !rename($tmp,$file)) {
    @unlink($tmp);
    reply(503);
}
reply(201,['entry'=>$row]);
