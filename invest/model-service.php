<?php
declare(strict_types=1);
if(!defined('UM_ROOM_ENTRY')){http_response_code(404);exit;}
if(!isset($host)||!in_array($host,['staging.universalmind.tv','invest.universalmind.tv'],true)){http_response_code(403);exit;}
// The browser origin remains the investor host. The authenticated PHP service
// uses the Informatics installation in the same Panthur environment.
define('ONE_SERVICE_ORIGIN', $host==='staging.universalmind.tv' ? 'https://staging.universalmind.tv' : 'https://universalmind.tv');
define('ONE_SERVICE_URL', $host==='staging.universalmind.tv' ? 'https://informatics-universal-one-staging.universalmind.workers.dev' : 'https://informatics-universal-one.universalmind.workers.dev');
function one_model(string $operation,array $payload): array {
 $key=trim((string)(getenv('OPENAI_API_KEY')?:($_SERVER['OPENAI_API_KEY']??'')));
 $file=getenv('IAM_OPENAI_API_KEY_FILE');if($key===''&&is_string($file)&&is_readable($file))$key=trim((string)file_get_contents($file));
 $cfg=json_decode((string)@file_get_contents(__DIR__.'/.private/one-ai.json'),true);
 // Share only the local relay credential. Never import another application's API key.
 if(!is_array($cfg)&&$key===''){
  $shared=json_decode((string)@file_get_contents(dirname(__DIR__).'/patent/.private/ai-config.json'),true);
  $cfg=['relay_secret'=>$shared['relay_secret']??''];
 }
 if($key==='')$key=(string)($cfg['api_key']??'');
 if($key!==''){$url='https://api.openai.com/v1/'.$operation;$raw=json_encode($payload,JSON_INVALID_UTF8_SUBSTITUTE);$headers=['Content-Type: application/json','Authorization: Bearer '.$key];}
 else{
  $secret=(string)($cfg['relay_secret']??'');if(strlen($secret)<32)throw new RuntimeException('Universal One is not connected on this environment.');
  $url=ONE_SERVICE_URL.'/patent/model';
  $raw=json_encode(['operation'=>$operation,'payload'=>$payload],JSON_INVALID_UTF8_SUBSTITUTE);$time=(string)time();
  $headers=['Content-Type: application/json','Origin: '.ONE_SERVICE_ORIGIN,'X-Patent-Time: '.$time,'X-Patent-Signature: '.hash_hmac('sha256',$time.'.'.$raw,$secret)];
 }
 $c=curl_init($url);curl_setopt_array($c,[CURLOPT_POST=>true,CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>15,CURLOPT_TIMEOUT=>100,CURLOPT_HTTPHEADER=>$headers,CURLOPT_POSTFIELDS=>$raw]);
 $raw=curl_exec($c);$code=curl_getinfo($c,CURLINFO_HTTP_CODE);curl_close($c);
 if($code===429)throw new RuntimeException('Universal One has reached its research allowance. Please try again later.');
 if($code<200||$code>=300||!is_string($raw))throw new RuntimeException('Universal One did not complete this request. Please retry.');
 $value=json_decode($raw,true);if(!is_array($value))throw new RuntimeException('Universal One returned an unreadable response.');return $value;
}
