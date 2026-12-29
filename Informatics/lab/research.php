<?php
// One researcher. Only the fitted, encrypted coefficient bundle enters runtime storage.
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json');
header('X-Robots-Tag: noindex, nofollow');
header('Cross-Origin-Resource-Policy: same-origin');
header('Cache-Control: private, no-store');
function finish(int $code, string $body = '{}'): void {
    http_response_code($code);
    echo $body;
    exit;
}
const HOSTS = ['staging.universalmind.tv', 'universalmind.tv'];
const BUNDLE = 'c8a020a012ae77ce3a0901dfca59f10686621dbc7055a855ae38fb7bab7f1399';
$host = $_SERVER['HTTP_HOST'] ?? '';
if (!in_array($host, HOSTS, true) || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST'
    || ($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://'.$host
    || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin') finish(403);
$action = $_SERVER['HTTP_X_CRIMSON'] ?? '';
if (!in_array($action, ['install', 'login', 'resume', 'logout'], true)) finish(400);
umask(0077);
$dir = __DIR__.'/.research';
$path = $dir.'/'.BUNDLE.'.php';
$guard = "<?php http_response_code(404); exit; ?>\n";
// One immutable binary, pinned at release. No filenames or executable data from a request.
if ($action === 'install') {
    if (is_file($path)) finish(409);
    $bundle = file_get_contents('php://input', false, null, 0, 15721);
    if (!is_string($bundle) || strlen($bundle)!==15720 || !hash_equals(BUNDLE, hash('sha256',$bundle))) finish(403);
    if (!is_dir($dir) && !mkdir($dir,0700)) finish(503);
    $tmp = tempnam($dir, 'sealed');
    $data = $guard.base64_encode($bundle);
    if (!$tmp || file_put_contents($tmp,$data,LOCK_EX)!==strlen($data) || !rename($tmp,$path)) finish(503);
    finish(201);
}
ini_set('session.use_strict_mode','1');
ini_set('session.use_only_cookies','1');
session_name('CrimsonResearch');
session_set_cookie_params(['lifetime'=>0,'path'=>'/informatics/lab/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
if ($action==='resume' && empty($_COOKIE[session_name()])) finish(401);
if (!session_start()) finish(503);
function endResearch(): void {
    $_SESSION=[];
    session_destroy();
    setcookie(session_name(), '', ['expires'=>1,'path'=>'/informatics/lab/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
}
if ($action === 'logout') {
    endResearch();
    finish(200);
}
if ($action==='resume' && (($_SESSION['until'] ?? 0)<=time() || ($_SESSION['bundle'] ?? '')!==BUNDLE)) {
    endResearch();
    finish(401);
}
if (!is_file($path)) finish(503);
$bundle = base64_decode(substr((string)file_get_contents($path),strlen($guard)),true);
if (!$bundle || !hash_equals(BUNDLE,hash('sha256',$bundle))) finish(503);
if ($action==='login') {
    $password = file_get_contents('php://input', false, null, 0, 129);
    if (!$password || strlen($password)>128) finish(400);
    // Bound both individual and aggregate attempts before expensive key derivation.
    $lock = fopen($dir.'/limits.php','c+');
    if (!$lock || !flock($lock,LOCK_EX)) finish(503);
    $now=time();
    $ip=hash('sha256',$_SERVER['REMOTE_ADDR'] ?? '');
    $list=json_decode(substr(stream_get_contents($lock),strlen($guard)),true) ?: [];
    $list=array_values(array_filter($list,static function($a) use ($now){return $a[0]>$now-900;}));
    if (count($list)>=32 || count(array_keys(array_column($list,1),$ip,true))>=6) {
        fclose($lock);
        header('Retry-After: 900');
        finish(429);
    }
    $list[]=[$now,$ip];
    rewind($lock);
    $data=$guard.json_encode($list);
    if (!ftruncate($lock,0) || fwrite($lock,$data)!==strlen($data)) finish(503);
    $key=hash_pbkdf2('sha256',$password,substr($bundle,0,16),600000,32,true);
} else {
    $key=$_SESSION['key'];
}
$result=openssl_decrypt(substr($bundle,28,-16),'aes-256-gcm',$key,OPENSSL_RAW_DATA,
    substr($bundle,16,12),substr($bundle,-16),'crimson-hyper-skin-v1');
if ($action==='login') {
    if ($result!==false) {
        array_pop($list);
        rewind($lock);
        ftruncate($lock,0);
        fwrite($lock,$guard.json_encode($list));
    }
    fclose($lock);
}
if ($result===false) finish(401);
if ($action==='login') {
    if (!session_regenerate_id(true)) finish(503);
    $_SESSION=['key'=>$key,'bundle'=>BUNDLE,'until'=>time()+8*3600];
}
$remaining=$_SESSION['until']-time();
session_write_close();
if (($_SERVER['HTTP_X_CRIMSON_LOG'] ?? '')==='login') finish(200);
finish(200,'{"remaining":'.$remaining.',"model":'.$result.'}');
