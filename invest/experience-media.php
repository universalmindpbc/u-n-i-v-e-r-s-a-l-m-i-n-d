<?php
declare(strict_types=1);define('UM_EXPERIENCE_ENTRY',true);require __DIR__.'/experience-access.php';
header('Content-Type: application/json; charset=UTF-8');
function media_fail(int $status):void{http_response_code($status);echo json_encode(['error'=>'Private background unavailable.']);exit;}
if($method!=='GET'){header('Allow: GET');media_fail(405);}
if($record===null||!$feature||$view!=='defence')media_fail(403);
if(isset($_SERVER['HTTP_ORIGIN'])&&$_SERVER['HTTP_ORIGIN']!=='https://'.$host)media_fail(403);
$film=$config['film']??[];$uid=$feature['video']??'';
if(!is_string($uid)||preg_match('/\A[a-f0-9]{32}\z/D',$uid)!==1)media_fail(503);
foreach(['account','token','customer','credential_expires'] as $field)if(empty($film[$field]))media_fail(503);
if(!is_int($film['credential_expires'])||$film['credential_expires']<=time()+60)media_fail(503);
if(preg_match('/\A[a-f0-9]{32}\z/D',$film['account'])!==1||preg_match('/\Acustomer-[a-z0-9]+\.cloudflarestream\.com\z/D',$film['customer'])!==1)media_fail(503);
$cached=$_SESSION['defence_playback']??null;
if(is_array($cached)&&($cached['uid']??'')===$uid&&($cached['expires']??0)>time()+90){session_write_close();echo json_encode(['url'=>$cached['url'],'expires'=>$cached['expires']]);exit;}
$expires=min(time()+600,$_SESSION['expires'],$record['expires'],$film['credential_expires']);
if($expires<time()+60||!function_exists('curl_init'))media_fail(503);
$curl=curl_init('https://api.cloudflare.com/client/v4/accounts/'.$film['account'].'/stream/'.$uid.'/token');
curl_setopt_array($curl,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>json_encode(['exp'=>$expires,'downloadable'=>false]),CURLOPT_HTTPHEADER=>['Authorization: Bearer '.$film['token'],'Content-Type: application/json'],CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>12,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS]);
$response=curl_exec($curl);$status=curl_getinfo($curl,CURLINFO_RESPONSE_CODE);curl_close($curl);$data=is_string($response)?json_decode($response,true):null;$token=$data['result']['token']??null;
if($status!==200||($data['success']??false)!==true||!is_string($token)||preg_match('/\A[A-Za-z0-9_.-]+\z/D',$token)!==1)media_fail(503);
$url='https://'.$film['customer'].'/'.$token.'/manifest/video.m3u8';
$_SESSION['defence_playback']=['uid'=>$uid,'url'=>$url,'expires'=>$expires];room_audit('experience-video',(string)$_SESSION['invite'],'defence');session_write_close();echo json_encode(['url'=>$url,'expires'=>$expires]);
