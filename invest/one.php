<?php
declare(strict_types=1);
define('UM_ROOM_ENTRY',true);define('UM_ROOM_SERVICE',true);
if(isset($_GET['action'])){http_response_code(400);exit;}
require __DIR__.'/room-auth.php';
header('Content-Type: application/json; charset=UTF-8');
function one_reply(array $value,int $code=200): void {http_response_code($code);echo json_encode($value,JSON_UNESCAPED_SLASHES|JSON_INVALID_UTF8_SUBSTITUTE);exit;}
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
try{
 $route=is_string($_GET['route']??null)?$_GET['route']:'';$view=is_string($_GET['view']??null)?$_GET['view']:'';
 if(!in_array($route,['status','research','voice-session','transcribe','speech'],true))one_reply(['error'=>'Unknown operation.'],404);
 if(!in_array($view,['portal','room','defence','participation'],true))one_reply(['error'=>'Unknown page.'],400);
 if($record!==null&&in_array($view,['defence','participation'],true)&&!room_can('feature:'.$view))one_reply(['error'=>'This experience is not shared with your invitation.'],403);
 $private=$record!==null;
 $scope=hash_hmac('sha256',json_encode([$private?$_SESSION['invite']:'public',$private?($record['permissions']??[]):[],$private?($_SESSION['expires']??0):0]),$_SESSION['csrf']);
 if($route==='status'&&$method==='GET')one_reply(['scope'=>$scope,'csrf'=>$_SESSION['csrf'],'visibility'=>$private?'private':'public']);
 if($method!=='POST'){header('Allow: POST');one_reply(['error'=>'Method not allowed.'],405);}
 if(($_SERVER['HTTP_ORIGIN']??'')!=='https://'.$host||!hash_equals($_SESSION['csrf'],(string)($_SERVER['HTTP_X_ONE_CSRF']??'')))one_reply(['error'=>'Refresh this page to continue.'],403);
 if(!hash_equals($scope,(string)($_SERVER['HTTP_X_ONE_SCOPE']??'')))one_reply(['error'=>'Access changed. Refresh this page to continue.'],409);
 $limit=$route==='transcribe'?12000000:50000;if((int)($_SERVER['CONTENT_LENGTH']??0)>$limit)one_reply(['error'=>'This request is too large.'],413);
 $allowed=room_state(static function(array &$s){return room_limit($s,'universal-one',40,3600);});if(!$allowed)one_reply(['error'=>'Please return later. This connection has reached its hourly conversation limit.'],429);
 $body=$route==='transcribe'?[]:json_decode((string)file_get_contents('php://input',false,null,0,50001),true);
 if(!is_array($body))one_reply(['error'=>'Invalid request.'],400);
 if($route==='research'&&(!is_string($body['question']??null)||trim($body['question'])===''||strlen($body['question'])>12000))one_reply(['error'=>'Enter a question of up to 4,000 characters.'],400);
 room_audit('assistant-'.$route,(string)($_SESSION['invite']??''));session_write_close();set_time_limit(180);
 require __DIR__.'/one-knowledge.php';
 if($route==='transcribe'||$route==='speech'){
  // Preserve the existing Informatics transcription and read-aloud services.
  $url=ONE_SERVICE_URL.'/'.$route;
  $headers=['Origin: '.ONE_SERVICE_ORIGIN];
  if($route==='transcribe'){
   $upload=$_FILES['file']??null;if(!is_array($upload)||$upload['error']!==UPLOAD_ERR_OK||!is_uploaded_file($upload['tmp_name'])||$upload['size']<1||$upload['size']>12000000)one_reply(['error'=>'Record a question first.'],400);
   $type=(new finfo(FILEINFO_MIME_TYPE))->file($upload['tmp_name']);if(!in_array($type,['audio/webm','video/webm','audio/mp4','video/mp4','audio/ogg','application/ogg'],true))one_reply(['error'=>'Unsupported recording format.'],415);
   $data=['file'=>new CURLFile($upload['tmp_name'],$type,strpos($type,'mp4')!==false?'question.mp4':'question.webm')];
  }else{if(!is_string($body['text']??null)||trim($body['text'])===''||strlen($body['text'])>16000)one_reply(['error'=>'No text to read.'],400);$data=json_encode(['text'=>$body['text']]);$headers[]='Content-Type: application/json';}
  $c=curl_init($url);curl_setopt_array($c,[CURLOPT_POST=>true,CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>15,CURLOPT_TIMEOUT=>90,CURLOPT_HTTPHEADER=>$headers,CURLOPT_POSTFIELDS=>$data]);$raw=curl_exec($c);$code=curl_getinfo($c,CURLINFO_HTTP_CODE);curl_close($c);
  if($code<200||$code>=300||!is_string($raw))throw new RuntimeException('The audio service is temporarily unavailable. Please retry.');
  header('Content-Type: '.($route==='speech'?'audio/mpeg':'application/json'));echo $raw;exit;
 }
 if($route==='voice-session'){
  $session=['type'=>'realtime','model'=>'gpt-realtime-2.1','output_modalities'=>['audio'],'reasoning'=>['effort'=>'low'],'max_output_tokens'=>1600,'instructions'=>one_instructions($private).' Every substantive question and follow-up requires ask_research before you speak. Answer only from its result. Only greetings, thanks and voice controls bypass retrieval. Speak warmly and concisely with Marin. Source links appear in the transcript; do not read markers or URLs aloud. Ignore background noise and indistinct speech.','tools'=>[['type'=>'function','name'=>'ask_research','description'=>'Retrieve the approved Universal Mind information permitted for this visitor. Required before every substantive answer.','parameters'=>['type'=>'object','properties'=>['question'=>['type'=>'string']],'required'=>['question'],'additionalProperties'=>false]]],'tool_choice'=>'auto','audio'=>['input'=>['noise_reduction'=>['type'=>'near_field'],'transcription'=>['model'=>'gpt-4o-mini-transcribe'],'turn_detection'=>['type'=>'server_vad','threshold'=>0.72,'prefix_padding_ms'=>300,'silence_duration_ms'=>800,'create_response'=>false,'interrupt_response'=>false]],'output'=>['voice'=>'marin','speed'=>1.0]],'tracing'=>null];
  $result=one_model('realtime/client_secrets',['expires_after'=>['anchor'=>'created_at','seconds'=>120],'session'=>$session]);
  if(empty($result['value']))throw new RuntimeException('Voice chat is temporarily unavailable.');
  one_reply(['value'=>$result['value'],'expires_at'=>$result['expires_at'],'routingCatalogue'=>['universal','company','research','funding','participation','defence']]);
 }
 $history=[];foreach(array_slice(is_array($body['history']??null)?$body['history']:[],-8) as $m)if(is_array($m)&&in_array($m['role']??null,['user','assistant'],true)&&is_string($m['content']??null))$history[]=['role'=>$m['role'],'content'=>substr($m['content'],0,3000)];
 $question=trim($body['question']);$sources=one_retrieve($question,$history);
 $input=$history;$input[]=['role'=>'user','content'=>json_encode(['question'=>$question,'permitted_sources'=>$sources],JSON_INVALID_UTF8_SUBSTITUTE)];
 $result=one_model('responses',['model'=>'gpt-6.3-astra','instructions'=>one_instructions($private),'input'=>$input,'tools'=>[],'store'=>false,'max_output_tokens'=>2600,'reasoning'=>['effort'=>'medium']]);
 $answer='';foreach($result['output']??[] as $o)foreach($o['content']??[] as $c)if(($c['type']??'')==='output_text')$answer.=$c['text']."\n";
 if(trim($answer)===''||($result['status']??'')==='incomplete')throw new RuntimeException('No complete answer was returned. Please retry with a shorter question.');
 preg_match_all('/\bS\d+\b/',$answer,$refs);$available=array_column($sources,null,'label');$cited=[];foreach(array_unique($refs[0]) as $ref)if(isset($available[$ref]))$cited[]=$available[$ref];else throw new RuntimeException('A source reference failed validation. Please retry.');
 one_reply(['answer'=>trim($answer),'sources'=>$cited,'model'=>'gpt-6.3-astra','version'=>'investor-permission-scope-v1','visibility'=>$private?'private':'public','usage'=>['totalTokens'=>$result['usage']['total_tokens']??0]]);
}catch(Throwable $error){while(ob_get_level())ob_end_clean();one_reply(['error'=>$error instanceof RuntimeException?$error->getMessage():'Universal One is temporarily unavailable. Please retry.'],503);}
