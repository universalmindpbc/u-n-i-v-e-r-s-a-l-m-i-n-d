<?php
declare(strict_types=1);
define('UM_MATRIX_ENTRY', true);
define('UM_MATRIX_API', true);
require __DIR__.'/access.php';
if ($method === 'GET' && ($_GET['route'] ?? '') === 'status') room_json(['active'=>true]);
if (!in_array($method,['GET','POST'],true)) room_json([],405);
if ($method === 'POST') matrix_csrf((string)($_SERVER['HTTP_X_MATRIX_TOKEN'] ?? ''));
define('UM_ROOM_AUTHENTICATED', true);
$base = dirname(__DIR__);
$release = json_decode((string)file_get_contents($base.'/private-release.json'),true);
$commit = $release['commit'] ?? '';
if (!preg_match('/^[a-f0-9]{40}$/D',$commit)) room_json([],503);
$content=$base.'/.private/releases/'.$commit.'/content';
require_once $content.'/funding-store.php';
require_once __DIR__.'/records.php';

try {
    if ($method==='POST' && ($_GET['route']??'')==='evidence') {
        if(($_SERVER['CONTENT_LENGTH']??0)>5000||!str_starts_with($_SERVER['CONTENT_TYPE']??'', 'application/json'))room_json([],400);
        $proposal=json_decode(file_get_contents('php://input',false,null,0,5001),true);
        if(!is_array($proposal))room_json([],400);
        room_json(gate_submit($proposal,$_SESSION['invite']));
    }
    require_once __DIR__.'/grants.php';
    if($method==='POST'&&in_array($_GET['route']??'',['grant-draft','grant-save'],true)){
        if(($_SERVER['CONTENT_LENGTH']??0)>14000||!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'))room_json([],400);
        $request=json_decode(file_get_contents('php://input',false,null,0,14001),true);
        if(!is_array($request))room_json([],400);
        if($_GET['route']==='grant-draft')grant_draft($request);
        room_json(['saved'=>grant_save($request,$_SESSION['invite'])]);
    }
    $db=funding_private();
    if ($method==='GET') {
        room_audit('matrix-view', $_SESSION['invite']);
        $rows=funding_rows($db);
        $items=$artists=$edits=$briefs=[];
        $research=['checked'=>$db['checked'],'artists'=>[],'organisations'=>[]];
        foreach ($rows as $id=>$r) {
            $items[]=$r['profile']; $edits[$id]=$r['workflow']; $briefs[$id]=$r['brief'];
            if ($r['artist']) {
                $artists[]=$r['artist'];
                $research['artists'][$r['artist']['name']]=$r['research'];
            } else $research['organisations'][$id]=$r['research'];
        }
        // The grant agent writes only public-source findings into its own schema.
        // No grant research result can change a workflow or trigger outreach.
        $publications=[];
        try {
            $publications=funding_sql("SELECT DISTINCT ON(provider) provider, status, eligible, to_char(checked_at AT TIME ZONE 'Australia/Sydney','DD Mon HH24:MI') AS checked FROM research_ingest.checks ORDER BY provider,checked_at DESC",[],true);
        } catch (Throwable $err) {error_log('Publication feed status unavailable');}
        $delivery=null;
        try {
            $latest=funding_sql("SELECT to_char(checked_at AT TIME ZONE 'Australia/Sydney','DD Mon HH24:MI') AS checked,successful::text AS sources,failed::text AS failures FROM grant_watch.deliveries WHERE checked_at IS NOT NULL ORDER BY checked_at DESC LIMIT 1",[],true);
            if ($latest) {
                $receipt=$latest[0];
                $ok=json_decode($receipt['sources'],true);
                $feeds=[];
                foreach (['AU'=>'Australia','EU'=>'European Union','US'=>'Grants.gov','Wellcome'=>'Wellcome'] as $code=>$name) {
                    $hosts=['AU'=>['www.health.gov.au','www.nhmrc.gov.au'],'EU'=>['hadea.ec.europa.eu'],'US'=>['api.grants.gov'],'Wellcome'=>['wellcome.org']];
                    $checked=false;
                    foreach ($ok as $url) if(in_array(parse_url($url,PHP_URL_HOST),$hosts[$code],true)) $checked=true;
                    $feeds[]=['name'=>$name,'ok'=>$checked];
                }
                $delivery=['checked'=>$receipt['checked'],'feeds'=>$feeds];
            }
        } catch (Throwable $err) {error_log('Automatic check unavailable');}
        $reviews=[];
        try {
            $days=funding_sql("SELECT review_day::text AS day, status, to_char(checked_at AT TIME ZONE 'Australia/Sydney','HH24:MI') AS checked, jsonb_array_length(sources) AS source_count, findings::text AS entries FROM grant_watch.reviews ORDER BY review_day DESC LIMIT 7",[],true);
            foreach ($days as $day) {
                $notes=[];
                foreach(json_decode($day['entries'],true,16,JSON_THROW_ON_ERROR) as $f) {
                    if(!is_array($f) || !in_array($f['kind']??'', ['New','Deadline','Eligibility','Upcoming','Closed','Changed'],true)) continue;
                    foreach(['title','url','note','action'] as $field) {
                        if(!is_string($f[$field]??null)||trim($f[$field])===''||strlen($f[$field])>1024)continue 2;
                    }
                    $parsed=parse_url($f['url']);
                    if(!filter_var($f['url'],FILTER_VALIDATE_URL)||($parsed['scheme']??'')!=='https'||isset($parsed['user'])||isset($parsed['pass']))continue;
                    $ref=is_string($f['profile']??null)?$f['profile']:'';
                    if (isset($edits[$ref]) && ($edits[$ref]['held']||!empty($rows[$ref]['artist']['stop']))) continue;
                    $notes[]=array_intersect_key($f,array_flip(['kind','title','url','note','action']))+['profile'=>isset($edits[$ref])?$ref:''];
                }
                unset($day['entries']);
                $reviews[]=$day+['notes'=>$notes];
            }
        } catch (Throwable $err) {error_log('Grant review unavailable');}
        require_once $base.'/room-fx.php';
        $fx=room_fx();
        $budget=['usd'=>array_merge([33000],array_map(static fn($aud)=>(int)round($aud*$fx['rate']),[35150,81300,154450,48000])),'rate'=>$fx['rate'],'date'=>$fx['date'],'source'=>$fx['source']];
        $evidence=gate_read();$assessments=assessment_read();$savedGrants=grant_list();
        // ECB 18 December 2026, kept as a dated cross-rate for offline comparison.
        $live=isset($fx['gbpUSD'],$fx['eurUSD'])&&$fx['gbpUSD']>0.5&&$fx['gbpUSD']<3;
        $comparison=['date'=>$live?$fx['date']:'2026-12-18','GBP'=>$live?$fx['gbpUSD']:1.0704/0.83648,'EUR'=>$live?$fx['eurUSD']:1.0704,'USD'=>1];
        room_json(compact('savedGrants','assessments','publications','delivery','comparison','evidence','reviews','budget','items','artists','edits','research','briefs')+['csrf'=>$_SESSION['csrf'],'terms'=>FUNDING_TERMS,'links'=>FUNDING_LINKS]);
    }
    if (($_SERVER['CONTENT_LENGTH']??0)>4096 || !str_starts_with($_SERVER['CONTENT_TYPE']??'', 'application/json')) room_json([],400);
    $req=json_decode(file_get_contents('php://input',false,null,0,4097),true);
    if (!is_array($req)) room_json([],400);
    room_json(['saved'=>matrix_save($db,$req,$_SESSION['invite'])]);
} catch (Throwable $e) {
    error_log('Matrix storage failure '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine());
    room_json(['message'=>'The register is temporarily unavailable.'],503);
}
