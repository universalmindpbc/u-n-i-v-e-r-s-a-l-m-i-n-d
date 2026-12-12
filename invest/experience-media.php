<?php
declare(strict_types=1);define('UM_EXPERIENCE_ENTRY',true);require __DIR__.'/experience-access.php';
header('Content-Type: application/json; charset=UTF-8');
function media_fail(int $status):void{http_response_code($status);echo json_encode(['error'=>'Private background unavailable.']);exit;}
if($method!=='GET'){header('Allow: GET');media_fail(405);}
if($record===null||!$feature||$view!=='defence')media_fail(403);
if(isset($_SERVER['HTTP_ORIGIN'])&&$_SERVER['HTTP_ORIGIN']!=='https://'.$host)media_fail(403);
$film=$config['film']??[];$uid=$feature['video']??'';
if(!is_string($uid)||preg_match('/\A[a-f0-9]{32}\z/D',$uid)!==1)media_fail(503);
$customer=$film['customer']??'';
if(!is_string($customer)||preg_match('/\Acustomer-[a-z0-9]+\.cloudflarestream\.com\z/D',$customer)!==1)media_fail(503);
$expires=min(time()+600,$_SESSION['expires'],$record['expires']);
if($expires<time()+60)media_fail(403);
$cached=$_SESSION['defence_playback']??null;
if(is_array($cached)&&($cached['uid']??'')===$uid&&($cached['expires']??0)>time()+90&&$cached['expires']<=$expires){
    session_write_close();
    echo json_encode(['url'=>$cached['url'],'expires'=>$cached['expires']]);
    exit;
}

// Sign only the approved asset for this invitation. No management token on the server.
$signer=$config['defence_stream']??[];
$kid=$signer['id']??'';
if(!is_string($kid)||preg_match('/\A[a-zA-Z0-9_-]{1,128}\z/D',$kid)!==1||!is_string($signer['pem']??null)||!function_exists('openssl_sign'))media_fail(503);
$pem=base64_decode($signer['pem'],true);
if(!$pem)media_fail(503);
function media_b64url(string $bytes):string {
    return rtrim(strtr(base64_encode($bytes),'+/','-_'),'=');
}
$header=media_b64url(json_encode(['alg'=>'RS256','kid'=>$kid]));
$claims=media_b64url(json_encode(['sub'=>$uid,'kid'=>$kid,'exp'=>$expires,'nbf'=>time()-30,'downloadable'=>false]));
$input=$header.'.'.$claims;
if(!openssl_sign($input,$signature,$pem,OPENSSL_ALGO_SHA256))media_fail(503);
$token=$input.'.'.media_b64url($signature);
$url='https://'.$customer.'/'.$token.'/manifest/video.m3u8';
$_SESSION['defence_playback']=['uid'=>$uid,'url'=>$url,'expires'=>$expires];room_audit('experience-video',(string)$_SESSION['invite'],'defence');session_write_close();echo json_encode(['url'=>$url,'expires'=>$expires]);
