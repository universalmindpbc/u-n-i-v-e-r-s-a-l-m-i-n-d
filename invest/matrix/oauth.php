<?php
declare(strict_types=1);
define('UM_MATRIX_CONNECTION',true);
require __DIR__.'/connection.php';
$method=$_SERVER['REQUEST_METHOD']??'';
if ($method==='GET'&&isset($_GET['metadata'])){
    if ($_GET['metadata']==='resource') connect_json(['resource'=>$resource,'authorization_servers'=>[$issuer],'scopes_supported'=>[MATRIX_SCOPE,MATRIX_WRITE],'bearer_methods_supported'=>['header']]);
    if ($_GET['metadata']==='issuer') connect_json(['issuer'=>$issuer,'authorization_endpoint'=>$issuer.'/consent.php','token_endpoint'=>$issuer.'/oauth.php',
        'response_types_supported'=>['code'],'grant_types_supported'=>['authorization_code','refresh_token'],'token_endpoint_auth_methods_supported'=>['none'],
        'authorization_response_iss_parameter_supported'=>true,'client_id_metadata_document_supported'=>true,
        'scopes_supported'=>[MATRIX_SCOPE,MATRIX_WRITE],'code_challenge_methods_supported'=>['S256']]);
}
if ($method!=='POST'||!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/x-www-form-urlencoded')||($_SERVER['CONTENT_LENGTH']??0)>8192)connect_json(['error'=>'invalid_request'],400);
define('UM_ROOM_ENTRY',true);define('UM_MATRIX_ENTRY',true);define('UM_ROOM_SERVICE',true);define('UM_BEARER_ENTRY',true);
require dirname(__DIR__).'/room-auth.php';
connect_boot();
$p=$_POST;
$refresh=($p['grant_type']??'')==='refresh_token';
$bad=static function(){connect_json(['error'=>'invalid_grant'],400);};
if (($p['client_id']??null)!==MATRIX_CLIENT||($p['resource']??$resource)!==$resource) $bad();
if (!$refresh&&(($p['grant_type']??'')!=='authorization_code'||($p['redirect_uri']??null)!==MATRIX_CALLBACK)) $bad();
$kind=$refresh?'refresh_token':'code';
if (!is_string($p[$kind]??null))$bad();
$db=connection_store();$db->exec('BEGIN IMMEDIATE');
$grant=connect_read($db,$kind,$p[$kind]);
if (!$grant||!connect_identity($grant))$bad();
$scope=connect_scope($p['scope']??$grant['scope']);
if (!$scope||($scope!==$grant['scope'] && !($refresh && $scope===MATRIX_SCOPE))) $bad();
$grant['scope']=$scope;
if (!$refresh) {
    $v=$p['code_verifier']??'';
    if (!is_string($v)||!preg_match('/\A[A-Za-z0-9._~-]{43,128}\z/',$v)||!hash_equals($grant['challenge'],rtrim(strtr(base64_encode(hash('sha256',$v,true)),'+/','-_'),'='))) $bad();
}
$db->prepare('DELETE FROM grants WHERE family=? OR until<=?')->execute([$grant['family'],time()]);
$access=connect_issue($db,'access',$grant,'',900,$grant['family']);
$renew=connect_issue($db,'refresh_token',$grant,'',604800,$grant['family']);
$db->exec('COMMIT');
connect_json(['access_token'=>$access,'token_type'=>'Bearer','expires_in'=>900,'refresh_token'=>$renew,'scope'=>$scope]);
