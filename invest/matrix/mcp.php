<?php
declare(strict_types=1);
define('UM_MATRIX_CONNECTION',true);
require __DIR__.'/connection.php';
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
    rpc(['protocolVersion'=>in_array($v,$supported,true)?$v:$supported[0],'capabilities'=>['tools'=>['listChanged'=>false]],'serverInfo'=>['name'=>'Universal Mind Matrix','version'=>'1.0.0']]);
}
if(str_starts_with($op,'notifications/')){http_response_code(202);exit;}
if($op==='ping')rpc([]);
$definitions=[
 'search'=>['Search active fundraising profiles and actions by name, funding source or topic.',['query'=>['type'=>'string','maxLength'=>160]],['query']],
 'fetch'=>['Read one active opportunity from its search result ID. Includes research, suggested action and proposed terms.',['id'=>['type'=>'string','maxLength'=>80]],['id']],
 'funding_plan'=>['Read the three USD funding targets, proposals, commitments and receipts. Committed includes received.',[],[]],
 'priorities'=>['List up to ten research priorities or open follow-ups. Empty query returns all areas.',['area'=>['type'=>'string','enum'=>['People','Business','Government','DJ','Capital','Philanthropy','Due','AU','US','EU']]],[]]
];
if ($op==='tools/list'){
    $tools=[];
    foreach ($definitions as $name=>[$description,$properties,$required]){
        $security=[['type'=>'oauth2','scopes'=>[MATRIX_SCOPE]]];
        $tools[]=['name'=>$name,'description'=>$description,'inputSchema'=>['type'=>'object','properties'=>(object)$properties,'required'=>$required,'additionalProperties'=>false],
            'annotations'=>['readOnlyHint'=>true,'destructiveHint'=>false,'openWorldHint'=>false,'idempotentHint'=>true],
            'securitySchemes'=>$security,'_meta'=>['securitySchemes'=>$security]];
    }
    rpc(['tools'=>$tools]);
}
if ($op!=='tools/call')rpc_error(-32601,'Unknown method');
if (!preg_match('/\ABearer ([a-f0-9]{64})\z/iD',$auth,$m))connect_deny();
define('UM_ROOM_ENTRY',true);define('UM_MATRIX_ENTRY',true);define('UM_ROOM_SERVICE',true);define('UM_BEARER_ENTRY',true);
define('UM_MATRIX_API',true);define('UM_ROOM_AUTHENTICATED',true);
require dirname(__DIR__).'/room-auth.php';
connect_boot();
$grant=connect_read(connection_store(),'access',$m[1]);
if (!$grant||!connect_identity($grant)) connect_deny();
$unlocked=true;
$name=$request['params']['name']??null;$args=$request['params']['arguments']??[];
if (!is_string($name)||!isset($definitions[$name])||!is_array($args))rpc_error(-32602,'Invalid tool');
[, $props,$needed]=$definitions[$name];
if(array_diff(array_keys($args),array_keys($props))||array_diff($needed,array_keys($args)))rpc_error(-32602,'Invalid arguments');
foreach($args as $k=>$v)if(!is_string($v)||strlen($v)>($props[$k]['maxLength']??200)||isset($props[$k]['enum'])&&!in_array($v,$props[$k]['enum'],true))rpc_error(-32602,'Invalid arguments');
if(!room_state(static function(array &$s) use ($grant){return room_limit($s,'matrix-read-'.$grant['subject'],90,60);})){header('Retry-After: 60');connect_json(['error'=>'rate_limited'],429);}
room_audit('matrix-read',$grant['subject'],$name);
$base=dirname(__DIR__);$commit=json_decode(file_get_contents($base.'/private-release.json'),true)['commit']??'';
if (!preg_match('/\A[a-f0-9]{40}\z/',$commit))rpc_error(-32603,'Register unavailable');
require_once $base.'/.private/releases/'.$commit.'/content/funding-store.php';
$rows=funding_rows(funding_private());
$totals=[];$list=[];
foreach (FUNDING_SOURCES as $label)$totals[$label]=['target'=>185000,'proposed'=>0,'committed'=>0,'received'=>0];
$today=(new DateTimeImmutable('now',new DateTimeZone('Australia/Sydney')))->format('Y-m-d');
$clean=static fn($text)=>preg_replace('/[^\s]+@[^\s]+/u','[private]',$text);
foreach ($rows as $key=>$row){
    $w=$row['workflow'];$p=$row['profile'];$b=$row['brief'];$info=$row['research'];
    foreach(['amount'=>'proposed','committed'=>'committed','received'=>'received'] as $k=>$col)$totals[$w['bucket']][$col]+=$w[$k];
    if ($name==='funding_plan'||$w['held']||!empty($row['artist']['stop']))continue;
    $title=$p['short'];$area=$args['area']??'';
    $due=$w['date']!==''&&!$w['done']&&$w['date']<=$today;
    if ($area==='Due'&&!$due)continue;
    if ($area!==''&&$area!=='Due'&&$area!==$w['bucket']&&$area!==($b['kind']??'')&&!in_array($area,explode(' ',$b['focus']??''),true))continue;
    if ($name==='priorities'&&$area!=='Due'&&(!$w['action']||$w['done'])&&$w['committed'])continue;
    $tip=$w['done']?'Review the outcome and set the next action.':($w['action']?:($b['step']??'Verify remit and introduction.'));
    $meta=['source'=>$w['bucket'],'terms'=>$w['instrument'],'owner'=>$w['owner'],'date'=>$w['date'],'next'=>$clean($tip),'reason'=>$b['why']??$p['alignment'],'relationship'=>$w['relationship']];
    $target=$rows[$w['via']]??null;
    if($target&&!$target['workflow']['held']&&empty($target['artist']['stop']))$meta['via']=$target['profile']['short'];
    elseif(in_array($w['via'],['Jo','Ben'],true))$meta['via']=$w['via'];
    $url=$issuer.'/?profile='.rawurlencode($key);
    if($name==='fetch'){
        if($key!==$args['id'])continue;
        $meta+=['proposedUSD'=>$w['amount'],'committedUSD'=>$w['committed'],'receivedUSD'=>$w['received'],'stage'=>['Research','Introduction','Meeting','Proposal'][$w['stage']],'evidence'=>$b['url']??$p['source'],'facts'=>array_map(static fn($f)=>array_intersect_key($f,array_flip(['label','value','confidence','url'])),$info['facts']??[])];
        if(isset($info['fee'])) $meta+=['bookingEstimate'=>$info['fee'],'currency'=>$info['currency']??'USD','feeSource'=>$info['feeURL']??'','qualification'=>'Gross scenario only. Investment capacity unknown.'];
        $out=['id'=>$key,'title'=>$title,'url'=>$url,'text'=>json_encode($meta,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)];break;
    }
    if ($name==='search'&&stripos(implode(' ',[$p['name'],$title,$p['route'],$p['sector'],implode(' ',$meta),$b['kind']??'']),trim($args['query']))===false)continue;
    $rank=($b['priority']??0)+[0,0,4,12,16][array_search($w['relationship'],FUNDING_LINKS,true)]+[0,2,4,6][$w['stage']];
    $list[]=['rank'=>$rank,'entry'=>['id'=>$key,'title'=>$title,'url'=>$url]+($name==='priorities'?$meta:[])];
}
if($name==='funding_plan'){
    foreach($totals as &$t)$t['remaining']=max(0,$t['target']-$t['committed']);unset($t);
    $out=['currency'=>'USD','target'=>555000,'proposedEquityCapPercent'=>11.1,'sources'=>$totals];
}elseif($name==='fetch'){if(!isset($out))rpc(['content'=>[['type'=>'text','text'=>'No eligible record.']],'isError'=>true]);}
else{
    usort($list,static fn($a,$b)=>(($area??'')==='Due'?strcmp($a['entry']['date'],$b['entry']['date']):0)?:$b['rank']<=>$a['rank']?:strcmp($a['entry']['title'],$b['entry']['title']));
    $out=['results'=>array_slice(array_column($list,'entry'),0,$name==='search'?130:10)];
}
rpc(['content'=>[['type'=>'text','text'=>json_encode($out,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]],'structuredContent'=>$out]);
