<?php
declare(strict_types=1);
if (!defined('UM_MATRIX_CONNECTION')) {http_response_code(404);exit;}

final class MatrixRecordError extends RuntimeException {}
const MATRIX_WRITES=['update_opportunity','save_grant','propose_evidence'];

function matrix_tools():array {
    $string=static fn(int $n)=>['type'=>'string','maxLength'=>$n];
    $enum=static fn(array $values)=>['type'=>'string','enum'=>$values];
    $int=static fn(int $max)=>['type'=>'integer','minimum'=>0,'maximum'=>$max];
    $obj=static fn(array $props,array $required=[])=>['type'=>'object','properties'=>(object)$props,'required'=>$required,'additionalProperties'=>false];
    $bool=['type'=>'boolean'];
    $money=$int(100000000);
    $revision=$int(2147483646);
    $patch=$obj([
        'owner'=>$enum(['Jo','Ben','Unassigned']),'action'=>$string(640),'date'=>$string(10)+['description'=>'YYYY-MM-DD or empty to clear'],
        'done'=>$bool,'stage'=>$int(3)+['description'=>'0 Research, 1 Introduction, 2 Meeting, 3 Proposal'],
        'bucket'=>$enum(['People','Business','Government']),
        'instrument'=>$enum(['Shares','Bonds','Grant','PhD sponsorship','Research sponsorship','Scholarship','Gift','Commercial partnership','In-kind support','Introduction','To confirm']),
        'relationship'=>$enum(['Unknown','Shared route','Introduction requested','Confirmed introduction','Direct relationship']),
        'via'=>$string(80)+['description'=>'Active profile ID, Jo, Ben or empty to clear'],
        'amount'=>$money+['description'=>'Proposed USD'],'include'=>$bool+['description'=>'Include proposed amount in plan'],
        'committed'=>$money+['description'=>'Total USD including receipts'],'received'=>$money,'shows'=>$int(366),
        'phaseAmounts'=>['type'=>'array','minItems'=>5,'maxItems'=>5,'description'=>'Pairs of committed and received USD for phases 0 to 3 then optional vision',
            'items'=>['type'=>'array','minItems'=>2,'maxItems'=>2,'items'=>$money]],
        'held'=>$bool+['description'=>'True puts the record on hold and hides it from this connection. Release in Matrix.']
    ]);
    $grant=$obj(['title'=>$string(220),'funder'=>$string(150),'amount'=>$string(100),'deadline'=>$string(10),'eligibility'=>$string(500),
        'action'=>$string(300),'url'=>$string(1024),'stage'=>$enum(['Review','Preparing','Submitted','Awarded','Closed'])]);
    $finding=$obj(['metric'=>$enum(['prototype','validation','stress','connection','repeatability','vision']),
        'outcome'=>$enum(['success','mixed','failure']),'target'=>$string(240),'observed'=>$string(240),'reason'=>$string(300)],
        ['metric','outcome','target','observed','reason']);
    $defs=[
        'search'=>['Find active fundraising profiles by name, source, next action or topic.',$obj(['query'=>$string(160)],['query'])],
        'fetch'=>['Read one active opportunity by exact ID from search. Use its revision before editing.',$obj(['id'=>$string(80)],['id'])],
        'funding_plan'=>['Read USD funding targets, proposals, commitments and receipts. Committed includes received.',$obj([])],
        'priorities'=>['List up to ten priorities or open follow-ups. Omit area for all areas.',$obj(['area'=>$enum(['People','Business','Government','DJ','Capital','Philanthropy','Due','AU','US','EU'])])],
        'list_grants'=>['Find saved grant rounds by title or funder. Omit query for all saved grants.',$obj(['query'=>$string(160)])],
        'research_gates'=>['Read staff evidence and proposed or reviewed outcomes by phase. A proposal is not an approval.',$obj(['phase'=>$int(4)])],
        'update_opportunity'=>['Update one active Matrix opportunity. Show the exact changes for approval first. Use the current fetch ID and revision and only requested fields. Never retry a conflict automatically.',
            $obj(['id'=>$string(80),'revision'=>$revision,'patch'=>$patch],['id','revision','patch'])],
        'save_grant'=>['After confirmation, update one saved grant by ID and revision from list_grants. Send only changed fields. For a new grant omit both ID and revision and supply title and a public HTTPS URL.',
            $obj(['id'=>$string(36),'revision'=>$revision,'patch'=>$grant],['patch'])],
        'propose_evidence'=>['Submit a study link for staff review after confirmation. Phase 4 is optional vision. Only add an explicitly supplied aggregate finding with Synapse or publication evidence. No personal data, approvals or release of funds.',
            $obj(['phase'=>$int(4),'kind'=>$enum(['synapse','registration','protocol','publication','proof']),'link'=>$string(480),'revision'=>$string(32),'finding'=>$finding],['phase','kind','link','revision'])]
    ];
    $tools=[];
    foreach ($defs as $name=>[$description,$schema]) {
        $write=in_array($name,MATRIX_WRITES,true);
        $security=[['type'=>'oauth2','scopes'=>$write?[MATRIX_SCOPE,MATRIX_WRITE]:[MATRIX_SCOPE]]];
        $tools[$name]=['name'=>$name,'description'=>$description,'inputSchema'=>$schema,
            'annotations'=>['readOnlyHint'=>!$write,'destructiveHint'=>$write,'openWorldHint'=>false,'idempotentHint'=>!$write],
            'securitySchemes'=>$security,'_meta'=>['securitySchemes'=>$security]];
    }
    return $tools;
}

function matrix_valid($v,array $schema):bool {
    switch($schema['type']) {
        case 'integer':return is_int($v)&&$v>=$schema['minimum']&&$v<=$schema['maximum'];
        case 'boolean':return is_bool($v);
        case 'string':return is_string($v)&&!preg_match('/[\x00-\x1f]/',$v)
            && (!isset($schema['maxLength'])||preg_match_all('/./us',$v)<=$schema['maxLength'])
            && (!isset($schema['enum'])||in_array($v,$schema['enum'],true));
        case 'array':
            if(!is_array($v)||!array_is_list($v)||count($v)<$schema['minItems']||count($v)>$schema['maxItems'])return false;
            foreach ($v as $item) if (!matrix_valid($item,$schema['items']))return false;
            return true;
        case 'object':
            $props=(array)$schema['properties'];
            if(!is_array($v)||array_diff_key($v,$props)||array_diff($schema['required'],array_keys($v)))return false;
            foreach($v as $key=>$item) if(!matrix_valid($item,$props[$key]))return false;
            return true;
    }
    return false;
}

function matrix_eligible(?array $row):bool {
    return $row && empty($row['workflow']['held']) && empty($row['artist']['stop']);
}
function matrix_redact($value) {
    if (is_array($value))return array_map('matrix_redact',$value);
    return is_string($value)?preg_replace('/[^\s]+@[^\s]+/u','[private]',$value):$value;
}

function matrix_execute(string $name,array $args,array $grant):array {
    global $issuer,$unlocked;
    $write=in_array($name,MATRIX_WRITES,true);
    if ($write && $grant['scope']!==MATRIX_EDIT) throw new MatrixRecordError('Editing requires a new authorisation.',403);
    if (!matrix_valid($args,matrix_tools()[$name]['inputSchema']) || (isset($args['patch']) && !$args['patch']))
        throw new MatrixRecordError('Check the requested fields.',422);
    $subject=$grant['subject'];
    $event=$write?'matrix-write':'matrix-read';
    if (!room_state(static fn(array &$s)=>room_limit($s,$event.'-'.$subject,$write?20:90,60)))
        throw new MatrixRecordError('Please wait a minute before trying again.',429);
    room_audit($event.'-request',$subject,$name);
    $base=dirname(__DIR__);
    $commit=json_decode(file_get_contents($base.'/private-release.json'),true)['commit']??'';
    if (!preg_match('/\A[a-f0-9]{40}\z/',$commit))throw new RuntimeException();
    require_once $base.'/.private/releases/'.$commit.'/content/funding-store.php';
    require_once __DIR__.'/records.php';
    require_once __DIR__.'/grants.php';
    if ($name==='list_grants'||$name==='save_grant') {
        $rows=grant_list();
        if ($rows===null) throw new RuntimeException();
        if ($name==='list_grants') {
            $q=trim($args['query']??'');
            return ['results'=>array_values(array_filter($rows,static fn($r)=>stripos($r['title'].' '.$r['funder'],$q)!==false))];
        }
        if (isset($args['id'])!==isset($args['revision']))throw new MatrixRecordError('Use both grant ID and revision.',422);
        $data=$args['patch'];
        if (isset($args['id'])) {
            $current=array_column($rows,null,'id')[$args['id']]??null;
            if (!$current||$current['revision']!==$args['revision'])throw new MatrixRecordError('',409);
            $data+=$current;
        }
        return ['saved'=>grant_save($data,$subject)];
    }
    if ($name==='research_gates') {
        $filter=static function(?array $rows) use ($args) {
            if ($rows===null)throw new RuntimeException();
            return array_values(array_filter($rows,static fn($r)=>!isset($args['phase'])||(int)$r['phase']===$args['phase']));
        };
        return ['evidence'=>$filter(gate_read()),'assessments'=>$filter(assessment_read())];
    }
    if ($name==='propose_evidence') {
        gate_submit($args,$subject);
        return ['submitted'=>true,'phase'=>$args['phase'],'revision'=>$args['revision'],'status'=>'Submitted for review'];
    }
    $db=funding_private();
    $rows=funding_rows($db);
    if ($name==='update_opportunity') {
        $id=$args['id'];$via=$args['patch']['via']??'';
        if (!matrix_eligible($rows[$id]??null) || (!in_array($via,['','Jo','Ben'],true)&&!matrix_eligible($rows[$via]??null)))
            throw new MatrixRecordError('No eligible record.',404);
        $saved=matrix_save($db,$args,$subject);
        return ['id'=>$id,'title'=>$rows[$id]['profile']['short'],'revision'=>$saved['revision'],'saved'=>array_intersect_key($saved,$args['patch'])];
    }
    return matrix_lookup($name,$args,$rows,$issuer);
}

function matrix_lookup(string $name,array $args,array $rows,string $issuer):array {
    $totals=[];$list=[];
    foreach (FUNDING_SOURCES as $label)$totals[$label]=['target'=>185000,'proposed'=>0,'committed'=>0,'received'=>0];
    $today=(new DateTimeImmutable('now',new DateTimeZone('Australia/Sydney')))->format('Y-m-d');
    $clean=static fn($text)=>preg_replace('/[^\s]+@[^\s]+/u','[private]',$text);
    foreach ($rows as $key=>$row){
        $w=$row['workflow'];$p=$row['profile'];$b=$row['brief'];$info=$row['research'];
        foreach(['amount'=>'proposed','committed'=>'committed','received'=>'received'] as $k=>$col)$totals[$w['bucket']][$col]+=$w[$k];
        if ($name==='funding_plan'||!matrix_eligible($row))continue;
        $title=$p['short'];$area=$args['area']??'';
        $due=$w['date']!==''&&!$w['done']&&$w['date']<=$today;
        if ($area==='Due'&&!$due)continue;
        if ($area!==''&&$area!=='Due'&&$area!==$w['bucket']&&$area!==($b['kind']??'')&&!in_array($area,explode(' ',$b['focus']??''),true))continue;
        if ($name==='priorities'&&$area!=='Due'&&(!$w['action']||$w['done'])&&$w['committed'])continue;
        $tip=$w['done']?'Review the outcome and set the next action.':($w['action']?:($b['step']??'Verify remit and introduction.'));
        $meta=['source'=>$w['bucket'],'terms'=>$w['instrument'],'owner'=>$w['owner'],'date'=>$w['date'],'next'=>$clean($tip),'reason'=>$b['why']??$p['alignment'],'relationship'=>$w['relationship']];
        $target=$rows[$w['via']]??null;
        if(matrix_eligible($target))$meta['via']=$target['profile']['short'];
        elseif(in_array($w['via'],['Jo','Ben'],true))$meta['via']=$w['via'];
        $url=$issuer.'/?profile='.rawurlencode($key);
        if($name==='fetch'){
            if($key!==$args['id'])continue;
            $meta+=['proposedUSD'=>$w['amount'],'committedUSD'=>$w['committed'],'receivedUSD'=>$w['received'],'stage'=>['Research','Introduction','Meeting','Proposal'][$w['stage']],'evidence'=>$b['url']??$p['source'],'facts'=>array_map(static fn($f)=>array_intersect_key($f,array_flip(['label','value','confidence','url'])),$info['facts']??[])];
            if(isset($info['fee'])) $meta+=['bookingEstimate'=>$info['fee'],'currency'=>$info['currency']??'USD','feeSource'=>$info['feeURL']??'','qualification'=>'Gross scenario only. Investment capacity unknown.'];
            $meta+=['done'=>$w['done'],'shows'=>$w['shows'],'include'=>$w['include'],'phaseAmounts'=>$w['phaseAmounts']??null,'action'=>$w['action']];
            $out=['id'=>$key,'title'=>$title,'url'=>$url,'revision'=>$w['revision'],'text'=>json_encode(matrix_redact($meta),JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)];break;
        }
        if ($name==='search'&&stripos(implode(' ',[$p['name'],$title,$p['route'],$p['sector'],implode(' ',$meta),$b['kind']??'']),trim($args['query']))===false)continue;
        $rank=($b['priority']??0)+[0,0,4,12,16][array_search($w['relationship'],FUNDING_LINKS,true)]+[0,2,4,6][$w['stage']];
        $list[]=['rank'=>$rank,'entry'=>['id'=>$key,'title'=>$title,'url'=>$url]+($name==='priorities'?$meta:[])];
    }
    if($name==='funding_plan'){
        foreach($totals as &$t)$t['remaining']=max(0,$t['target']-$t['committed']);unset($t);
        $out=['currency'=>'USD','target'=>555000,'proposedEquityCapPercent'=>11.1,'sources'=>$totals];
    }elseif($name==='fetch'){if(!isset($out))throw new MatrixRecordError('No eligible record.',404);}
    else{
        usort($list,static fn($a,$b)=>(($area??'')==='Due'?strcmp($a['entry']['date'],$b['entry']['date']):0)?:$b['rank']<=>$a['rank']?:strcmp($a['entry']['title'],$b['entry']['title']));
        $out=['results'=>array_slice(array_column($list,'entry'),0,$name==='search'?130:10)];
    }
    return $out;
}
