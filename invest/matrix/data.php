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
// Record links may include a proposed aggregate finding. No individual participant data.
function gate_link(string $kind,string $url): bool {
    if(strlen($url)>480 || !filter_var($url,FILTER_VALIDATE_URL))return false;
    $p=parse_url($url);
    if(!$p || $p['scheme']!=='https' || array_intersect(['user','pass','port','fragment'],array_keys($p)))return false;
    $path=$p['path']??'';
    if(strlen($path)<2 || preg_match('~(?:\.\.|%|\\\\)~',$path))return false;
    $host=strtolower($p['host']);
    if(isset($p['query'])&&!(in_array($host,['www.anzctr.org.au','anzctr.org.au'],true)&&preg_match('/\A(?:id|ACTRN)=[0-9A-Z]+\z/iD',$p['query'])))return false;
    $synapse=($host==='www.synapse.org'||$host==='synapse.org') && preg_match('#^/Synapse:syn[0-9]+(?:[./][a-zA-Z0-9._/-]+)?$#D',$path);
    $registry=($host==='clinicaltrials.gov'&&preg_match('#^/study/NCT[0-9]{8}/?$#D',$path)) ||
       (in_array($host,['www.anzctr.org.au','anzctr.org.au'],true)&&preg_match('~^/Trial/(?:Registration|RegistrationPreview)/~i',$path) && isset($p['query']));
    $doi=$host==='doi.org'&&preg_match('~^/10\.[0-9]{4,9}/.+$~D',$path);
    $archive=$host==='publish.desci.com' || ($host==='universalmind.tv'&&str_starts_with($path,'/informatics/read/'));
    return match($kind) {
      'synapse'=>(bool)$synapse,'registration'=>(bool)$registry,
      'protocol'=>$doi||$synapse||$registry||$archive||$host==='osf.io',
      'publication'=>$doi||$host==='publish.desci.com'||$host==='pubmed.ncbi.nlm.nih.gov',
      'proof'=>$archive||$doi, default=>false
    };
}
function gate_read(): ?array {
    try {
        $out=[];
        foreach(funding_sql("SELECT phase,kind,link,revision,status,recorded::date::text AS day,shared FROM research_gate.staff ORDER BY recorded DESC",[],true) as $row){
            if($row['kind']==='decision'||gate_link($row['kind'],$row['link']))$out[]=$row;
        }
        return $out;
    }catch(Throwable $e){error_log('Matrix evidence unavailable');return null;}
}
function assessment_read(): ?array {
    try {
        return funding_sql("SELECT phase,kind,link,revision,metric,outcome,target,observed,reason,
            assessed::date::text AS assessed FROM research_gate.staff_assessments
            ORDER BY staff_assessments.assessed DESC NULLS LAST, proposed_at DESC, id DESC",[],true);
    } catch(Throwable $e){error_log('Matrix assessments unavailable');return null;}
}
function gate_submit(array $req): void {
    $phase=$req['phase']??null;$kind=$req['kind']??null;$link=$req['link']??null;$revision=$req['revision']??null;
    if(!is_int($phase)||$phase<0||$phase>4||!is_string($kind)||!is_string($link)||!is_string($revision)||
       !preg_match('/\A[A-Za-z0-9._-]{1,32}\z/D',$revision)||!gate_link($kind,$link)||
       array_diff(array_keys($req),['phase','kind','link','revision','finding']))room_json(['message'=>'Use a study record link and a version number.'],422);
    $params=[$phase,$kind,$link,$revision];
    $record='INSERT INTO research_gate.records(phase,kind,link,revision) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING';
    if(array_key_exists('finding',$req)) {
        $f=$req['finding'];
        $allowed=[['prototype'],['validation','stress','connection'],['stress','connection'],['repeatability','stress','connection'],['vision']];
        if(!is_array($f)||array_diff(array_keys($f),['metric','outcome','target','observed','reason'])||
            !in_array($kind,['synapse','publication'],true)||!in_array($f['metric']??null,$allowed[$phase],true)||
            !in_array($f['outcome']??null,['success','mixed','failure'],true))room_json([],422);
        foreach(['target'=>240,'observed'=>240,'reason'=>300] as $key=>$max){
            if(!is_string($f[$key]??null)||!trim($f[$key])||preg_match('/[\x00-\x1f]/',$f[$key])||
               preg_match_all('/./us',$f[$key])>$max)room_json([],422);
        }
        // One transaction. No caller can mark a result reviewed, publish it or release funds.
        funding_sql("WITH linked AS ($record) INSERT INTO research_gate.assessments
            (phase,kind,link,revision,metric,outcome,target,observed,reason)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING",
            array_merge($params,[$f['metric'],$f['outcome'],$f['target'],$f['observed'],$f['reason']]),true);
        $matches=funding_sql('SELECT outcome,target,observed,reason FROM research_gate.staff_assessments WHERE phase=$1 AND kind=$2 AND link=$3 AND revision=$4 AND metric=$5',array_merge($params,[$f['metric']]),true);
        if(!$matches||array_diff_assoc($matches[0],$f))room_json(['message'=>'This version already has a different assessment or is retired. Check the record version.'],409);
    }else funding_sql($record,$params,true);
    room_audit('matrix-evidence',$_SESSION['invite'],'phase-'.$phase);
    room_json(['evidence'=>gate_read(),'assessments'=>assessment_read()]);
}


// Keep the split in the profile's existing versioned workflow, saved in the same write as its totals.
function matrix_phase_split(array &$db, array &$req): void {
    $id=$req['id']??null;
    if (!is_string($id)||!isset($db['rows'][$id])||!is_array($req['patch']??null))room_json([],422);
    $w=$db['rows'][$id]['workflow'];
    if (($req['revision']??null)!==$w['revision'])room_json([],409);
    $patch=&$req['patch'];
    $explicit=array_key_exists('phaseAmounts',$patch);
    if(!$explicit&&!isset($w['phaseAmounts']))return;
    $split=$explicit?$patch['phaseAmounts']:$w['phaseAmounts'];
    $committed=$patch['committed']??$w['committed'];
    $received=$patch['received']??$w['received'];
    if(!is_array($split)||!array_is_list($split)||count($split)!==5||!is_int($committed)||!is_int($received))room_json([],422);
    $c=$r=0;
    foreach($split as $pair){
        if(!is_array($pair)||!array_is_list($pair)||count($pair)!==2||!is_int($pair[0])||!is_int($pair[1])
            ||$pair[1]<0||$pair[1]>$pair[0]||$pair[0]>100000000)room_json([],422);
        $c+=$pair[0];$r+=$pair[1];
    }
    // The unallocated cash and the unpaid balance also have to reconcile.
    if($r>$received||$c>$committed||$c-$r>$committed-$received)room_json([],422);
    if($explicit){
        $db['rows'][$id]['workflow']['phaseAmounts']=$split;
        unset($patch['phaseAmounts']);
        if(!$patch)$patch['committed']=$committed;
    }
}


try {
    if ($method==='POST' && ($_GET['route']??'')==='evidence') {
        if(($_SERVER['CONTENT_LENGTH']??0)>5000||!str_starts_with($_SERVER['CONTENT_TYPE']??'', 'application/json'))room_json([],400);
        $proposal=json_decode(file_get_contents('php://input',false,null,0,5001),true);
        if(!is_array($proposal))room_json([],400);
        gate_submit($proposal);
    }
    require_once __DIR__.'/grants.php';
    if($method==='POST'&&in_array($_GET['route']??'',['grant-draft','grant-save'],true)){
        if(($_SERVER['CONTENT_LENGTH']??0)>14000||!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'))room_json([],400);
        $request=json_decode(file_get_contents('php://input',false,null,0,14001),true);
        if(!is_array($request))room_json([],400);
        if($_GET['route']==='grant-draft')grant_draft($request);
        grant_save($request);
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
    matrix_phase_split($db,$req);
    $saved=funding_save($db,$req);
    room_audit('matrix-update',$_SESSION['invite'],$req['id']);
    room_json(['saved'=>$saved]);
} catch (Throwable $e) {
    error_log('Matrix storage failure '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine());
    room_json(['message'=>'The register is temporarily unavailable.'],503);
}
