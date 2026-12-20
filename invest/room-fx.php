<?php
if (!defined('UM_ROOM_AUTHENTICATED')) { http_response_code(404); exit; }
function room_fx():array {
 $path=__DIR__.'/.private/usd-reference.json'; $saved=is_file($path)?json_decode((string)file_get_contents($path),true):null;
 $valid=static function($r):bool{return is_array($r)&&is_numeric($r['rate']??null)&&$r['rate']>.1&&$r['rate']<2&&preg_match('/\A\d{4}-\d{2}-\d{2}\z/D',$r['date']??'')===1;};
 if($valid($saved)&&isset($saved['gbpUSD'])&&($saved['checked']??0)>time()-21600)return $saved;
 $body=false;
 if(function_exists('curl_init')){$c=curl_init('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml');curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>3,CURLOPT_TIMEOUT=>5,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_USERAGENT=>'UniversalMind-Investor-Reporting/1.0']);$body=curl_exec($c);if(curl_getinfo($c,CURLINFO_RESPONSE_CODE)!==200)$body=false;curl_close($c);}
 if(is_string($body)&&strlen($body)<100000&&preg_match('/time=[\'\"](\d{4}-\d{2}-\d{2})[\'\"]/',$body,$date)&&preg_match('/currency=[\'\"]USD[\'\"]\s+rate=[\'\"]([0-9.]+)[\'\"]/',$body,$usd)&&preg_match('/currency=[\'\"]AUD[\'\"]\s+rate=[\'\"]([0-9.]+)[\'\"]/',$body,$aud)&&((float)$aud[1])>0){
  $r=['rate'=>(float)$usd[1]/(float)$aud[1],'date'=>$date[1],'checked'=>time(),'source'=>'ECB reference rate','fallback'=>false];
  if(preg_match('/currency=[\'"]GBP[\'"]\s+rate=[\'"]([0-9.]+)[\'"]/',$body,$gbp)&&(float)$gbp[1]>0){
   $r['gbpUSD']=(float)$usd[1]/(float)$gbp[1];$r['eurUSD']=(float)$usd[1];
  }
  if($valid($r)&&strtotime($r['date'].' UTC')<=time()+86400&&strtotime($r['date'].' UTC')>time()-86400*10){@file_put_contents($path,json_encode($r),LOCK_EX);@chmod($path,0600);return $r;}
 }
 if($valid($saved)&&strtotime($saved['date'].' UTC')>time()-86400*10){$saved['source']='Last available ECB reference rate';return $saved;}
 return ['rate'=>.65,'date'=>'2026-12-11','checked'=>time(),'source'=>'Management-approved planning rate','fallback'=>true];
}
function room_usd(float $amount):string{return 'US$'.number_format($amount,0,'.',',');}
function room_fx_note(array $fx):void{echo '<p class="qualification">USD reporting · '.escape($fx['source']).' · '.escape($fx['date']).' · US$'.number_format($fx['rate'],6).' per A$1. '.($fx['fallback']?'Live reference unavailable; the approved 0.65 planning fallback is in use. ':''). 'Source estimates remain in their original currency in the supporting PDF. Reference conversion for information, not a transaction quote. '.external_link('https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html','Exchange-rate source').'</p>';}
