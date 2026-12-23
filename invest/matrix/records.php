<?php
declare(strict_types=1);
if (!defined('UM_MATRIX_API') || empty($unlocked)) {http_response_code(404);exit;}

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
function gate_submit(array $req,string $subject): array {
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
    room_audit('matrix-evidence',$subject,'phase-'.$phase);
    return ['evidence'=>gate_read(),'assessments'=>assessment_read()];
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

function matrix_save(array $db,array $req,string $subject):array {
    matrix_phase_split($db,$req);
    $saved=funding_save($db,$req);
    room_audit('matrix-update',$subject,$req['id']);
    return $saved;
}
