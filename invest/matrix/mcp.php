<?php
declare(strict_types=1);
if (!defined('UM_MATRIX_CONNECTION'))define('UM_MATRIX_CONNECTION',true);
require_once __DIR__.'/connection.php';
require_once __DIR__.'/toolkit.php';
if (isset($_SERVER['HTTP_ORIGIN']) && !in_array($_SERVER['HTTP_ORIGIN'],['https://chatgpt.com','https://'.$server],true)) {http_response_code(403);exit;}
if (($_SERVER['REQUEST_METHOD']??'')!=='POST') {header('Allow: POST');http_response_code(405);exit;}
if (!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json')||($_SERVER['CONTENT_LENGTH']??0)>65536)connect_json(['error'=>'invalid_request'],400);
$request=json_decode(file_get_contents('php://input',false,null,0,65537),true,32);
$id=$request['id']??null;
function rpc_error(int $n,string $s):void{
    global $id;
    connect_json(['jsonrpc'=>'2.0','id'=>$id,'error'=>['code'=>$n,'message'=>$s]]);
}
function rpc(array $result):void{
    global $id;
    connect_json(['jsonrpc'=>'2.0','id'=>$id,'result'=>$result]);
}
if (($request['jsonrpc']??'')!=='2.0'||!is_string($request['method']??null)||!(is_int($id)||is_string($id)||$id===null))rpc_error(-32600,'Invalid request');
$op=$request['method'];
$auth=$_SERVER['HTTP_AUTHORIZATION']??$_SERVER['REDIRECT_HTTP_AUTHORIZATION']??'';
if ($op==='initialize'){
    $supported=['2025-11-25','2025-06-18','2025-03-26'];
    $v=$request['params']['protocolVersion']??'';
    rpc(['protocolVersion'=>in_array($v,$supported,true)?$v:$supported[0],'capabilities'=>['tools'=>['listChanged'=>false]],'serverInfo'=>['name'=>'Universal Mind Matrix','version'=>'2.0.0']]);
}
if(str_starts_with($op,'notifications/')){http_response_code(202);exit;}
if($op==='ping')rpc([]);
$tools=matrix_tools();
if ($op==='tools/list')rpc(['tools'=>array_values($tools)]);
if ($op!=='tools/call'||$id===null)rpc_error(-32600,'Expected a tool call with an ID');
$name=$request['params']['name']??null;
$args=$request['params']['arguments']??[];
if (!is_string($name)||!isset($tools[$name])||!is_array($args))rpc_error(-32602,'Invalid tool');
$write=in_array($name,MATRIX_WRITES,true);
$requiredScope=$write?MATRIX_EDIT:MATRIX_SCOPE;
if (defined('UM_MATRIX_FIRST_PARTY')) {
    $grant=['subject'=>$_SESSION['invite'],'scope'=>MATRIX_EDIT];
} else {
    if (!preg_match('/\ABearer ([a-f0-9]{64})\z/iD',$auth,$m))connect_deny($requiredScope);
    define('UM_ROOM_ENTRY',true);define('UM_MATRIX_ENTRY',true);define('UM_ROOM_SERVICE',true);define('UM_BEARER_ENTRY',true);
    define('UM_MATRIX_API',true);define('UM_ROOM_AUTHENTICATED',true);
    require dirname(__DIR__).'/room-auth.php';
    connect_boot();
    $grant=connect_read(connection_store(),'access',$m[1]);
    if (!$grant||!connect_identity($grant)) connect_deny($requiredScope);
    $unlocked=true;
    if ($write && $grant['scope']!==MATRIX_EDIT) connect_deny(MATRIX_EDIT,true);
}
define('UM_MATRIX_RPC',true);
try {
    $out=matrix_redact(matrix_execute($name,$args,$grant));
    rpc(['content'=>[['type'=>'text','text'=>json_encode($out,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]],'structuredContent'=>$out]);
} catch(MatrixRecordError $e) {
    $message=$e->getMessage()?:match($e->getCode()){
        409=>'This record changed. Fetch it again and review the new version before editing.',
        422=>'Check the requested fields, dates and amounts.',
        default=>'Unable to complete the request. Refresh Matrix before trying again.'
    };
    rpc(['content'=>[['type'=>'text','text'=>$message]],'isError'=>true,'structuredContent'=>['status'=>$e->getCode(),'message'=>$message]]);
} catch(Throwable $e) {
    error_log('Matrix tool unavailable '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine());
    rpc_error(-32603,'Matrix unavailable. Check the record before retrying.');
}
