<?php
declare(strict_types=1);
// Staging grant service. Fixed official Australian calendar, public listing metadata only.
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
if(($_SERVER['HTTP_HOST']??'')!=='staging.universalmind.tv'||($_SERVER['REQUEST_METHOD']??'')!=='GET'||$_GET) {http_response_code(404);exit;}
$cache=dirname(__DIR__).'/.private/mrff-public-calls.json';
$lock=fopen($cache.'.lock','c');
if(!$lock||!flock($lock,LOCK_EX)){http_response_code(503);exit;}
clearstatcache();
if(is_file($cache)&&filemtime($cache)>time()-3600){readfile($cache);exit;}
if(is_file($cache.'.retry')&&filemtime($cache.'.retry')>time()-120){http_response_code(503);exit;}
touch($cache.'.retry');
$c=curl_init('https://www.health.gov.au/our-work/mrff/grant-opportunities-calendar');
curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>12,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_USERAGENT=>'UniversalMind-GrantCalendar/1.0']);
$html=curl_exec($c);
if(curl_getinfo($c,CURLINFO_RESPONSE_CODE)!==200||!is_string($html)||strlen($html)>3000000){http_response_code(503);exit;}
preg_match_all('~<tr\b[^>]*>.*?</tr>~is',$html,$blocks);
$calls=[];
foreach($blocks[0] as $row){
 if(!preg_match('~href="https://www\.grants\.gov\.au/Go/Show\?GoUuid=([0-9a-f-]{36})"~i',$row,$id))continue;
 preg_match_all('~<td\b[^>]*>(.*?)</td>~is',$row,$cells);
 if(count($cells[1])!==6)continue;
 $values=array_map(static fn($v)=>trim(preg_replace('/\s+/u',' ',html_entity_decode(strip_tags($v),ENT_QUOTES|ENT_HTML5,'UTF-8'))),$cells[1]);
 if(in_array($values[4],['Open','Closed','Forthcoming'],true))$calls[]=[$id[1],$values[0],$values[3],$values[4]];
}
if(!$calls){http_response_code(503);exit;}
$body=json_encode($calls,JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE);
if(file_put_contents($cache.'.tmp',$body)!==false)rename($cache.'.tmp',$cache);
echo $body;
