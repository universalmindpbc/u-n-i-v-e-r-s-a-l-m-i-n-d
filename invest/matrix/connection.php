<?php
declare(strict_types=1);
if (!defined('UM_MATRIX_CONNECTION')) {http_response_code(404);exit;}
ini_set('display_errors','0');
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
$server=$_SERVER['HTTP_HOST']??'';
if (!in_array($server,['staging.universalmind.tv','invest.universalmind.tv'],true)) {http_response_code(403);exit;}
$issuer='https://'.$server.($server==='staging.universalmind.tv'?'/invest':'').'/matrix';
$resource=$issuer.'/mcp.php';
const MATRIX_CLIENT='https://chatgpt.com/oauth/client.json';
const MATRIX_CALLBACK='https://chatgpt.com/connector_platform_oauth_redirect';
const MATRIX_SCOPE='matrix.read';
const MATRIX_WRITE='matrix.write';
const MATRIX_EDIT=MATRIX_SCOPE.' '.MATRIX_WRITE;
function connect_scope($scope):?string {
    if ($scope===MATRIX_SCOPE) return MATRIX_SCOPE;
    if ($scope===MATRIX_EDIT||$scope===MATRIX_WRITE.' '.MATRIX_SCOPE) return MATRIX_EDIT;
    return null;
}
function connect_json(array $body,int $status=200):void {
    http_response_code($status); header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body,JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR); exit;
}
function connect_deny(string $scope=MATRIX_SCOPE,bool $insufficient=false):void {
    global $issuer;
    header('WWW-Authenticate: Bearer resource_metadata="'.$issuer.'/oauth.php?metadata=resource", scope="'.$scope.'"'.($insufficient?', error="insufficient_scope"':''));
    if ($insufficient) connect_json(['error'=>'insufficient_scope'],403);
    connect_json(['error'=>'invalid_token'],401);
}
function connection_store():PDO {
    static $db;
    if (!$db) {
        $file=dirname(__DIR__).'/.private/matrix-authorisations.sqlite';
        $db=new PDO('sqlite:'.$file,null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
        @chmod($file,0600);
        $db->exec('PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS grants (digest TEXT PRIMARY KEY,kind TEXT,subject TEXT,proof TEXT,challenge TEXT,until INTEGER,family TEXT,scope TEXT NOT NULL DEFAULT \'matrix.read\')');
        // Existing grants retain their original rights during migration.
        if (!in_array('scope',$db->query('PRAGMA table_info(grants)')->fetchAll(PDO::FETCH_COLUMN,1),true)) {
            $db->exec('BEGIN IMMEDIATE');
            if (!in_array('scope',$db->query('PRAGMA table_info(grants)')->fetchAll(PDO::FETCH_COLUMN,1),true))
                $db->exec("ALTER TABLE grants ADD COLUMN scope TEXT NOT NULL DEFAULT 'matrix.read'");
            $db->exec('COMMIT');
        }
    }
    return $db;
}
function connect_issue(PDO $db,string $kind,array $actor,string $challenge,int $life,string $family):string{
    $token=bin2hex(random_bytes(32));
    $db->prepare('INSERT INTO grants(digest,kind,subject,proof,challenge,until,family,scope) VALUES(?,?,?,?,?,?,?,?)')->execute([hash('sha256',$token),$kind,$actor['subject'],$actor['proof'],$challenge,time()+$life,$family,$actor['scope']??MATRIX_SCOPE]);
    return $token;
}
function connect_read(PDO $db,string $kind,string $token):?array{
    if(!preg_match('/\A[a-f0-9]{64}\z/D',$token))return null;
    $q=$db->prepare('SELECT * FROM grants WHERE digest=? AND kind=? AND until>?');
    $q->execute([hash('sha256',$token),$kind,time()]);
    return $q->fetch(PDO::FETCH_ASSOC)?:null;
}
function connect_identity(array $g):bool{
    global $record,$invites;
    $record=active_invite($invites,$g['subject']);
    $cred=room_matrix_credentials();
    return $cred && hash_equals($g['proof'],hash_hmac('sha256',$g['subject'],$cred['hash']));
}
function connect_boot():void {
    global $config,$invites,$record,$host;
    // A bearer request never inherits a browser identity.
    $config=json_decode((string)@file_get_contents(dirname(__DIR__).'/.private/invitations.json'),true);
    if (($config['host']??'')!==$host) connect_deny();
    $invites=$config['invites']??[];$record=null;
}
