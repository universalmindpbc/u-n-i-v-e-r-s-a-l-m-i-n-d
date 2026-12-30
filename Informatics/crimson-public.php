<?php
declare(strict_types=1);
ini_set('display_errors','0');
require_once __DIR__.'/lab/public-summaries.php';
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'self'; script-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");
$host=$_SERVER['HTTP_HOST']??'';
$format=$_GET['format']??'';
$mime=['html'=>'text/html','json'=>'application/json','csv'=>'text/csv','md'=>'text/markdown'];
if (!in_array($host,['staging.universalmind.tv','universalmind.tv'],true) || !is_string($format) || !isset($mime[$format])) {
    http_response_code(404); exit;
}
if (!in_array($_SERVER['REQUEST_METHOD']??'',['GET','HEAD'],true)) {
    header('Allow: GET, HEAD'); http_response_code(405); exit;
}
$base=__DIR__.'/exports/crimson/journal.';
$html=__DIR__.'/read/crimson/index.html';
try {
    $items=approved_summaries($host);
    $doc=json_decode(file_get_contents($base.'json'),true,8,JSON_THROW_ON_ERROR);
    if (($doc['schema']??'')!=='crimson.public.v1') throw new RuntimeException();
} catch (Throwable $e) { http_response_code(503); exit; }
header('Content-Type: '.$mime[$format].'; charset=utf-8');
if ($format!=='html') header('Content-Disposition: attachment; filename="journal.'.$format.'"');
if ($_SERVER['REQUEST_METHOD']==='HEAD') exit;
if ($format==='html') {
    $page=file_get_contents($html);
    // The public hypothesis is available independently of the Lab log.
    if (!is_file(__DIR__.'/lab/journal.js') || !is_file(__DIR__.'/lab/journal.php')) {
        $page=preg_replace('~<section class="end"><h2>Contribute a research note</h2>.*?</section>~s','',$page);
        $page=str_replace('/informatics/lab/#research-log','/informatics/lab/',$page);
    }
}
if (!$items) {
    if ($format==='html') echo $page;
    else readfile($base.$format);
    exit;
}
function esc_journal(string $v): string {
    return htmlspecialchars($v,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
}
function md_journal(string $v): string {
    return preg_replace('/([\\\\\x60*_{}\[\]()#!|~>])/u','\\\\$1',$v);
}
$rows=[];
$insert=[];
$md=['# '.$doc['title'],$doc['definition'],'**Opening hypothesis** '.$doc['hypothesis'],$doc['links']['html']];
$latest=$doc['updated'];
foreach ($doc['stages'] as $index=>$name) {
    $stage=$index+1;
    $marker='<!--stage-'.$stage.'-->';
    $insert[$marker]='';
    $md[]='## '.$stage.'. '.$name;
    foreach (array_reverse($items) as $row) {
        if ($row['stage']!==$stage) continue;
        $latest=max($latest,$row['date']);
        $row['stage_name']=$name;
        $rows[]=$row;
        $r=array_map('esc_journal',array_map('strval',$row));
        $insert[$marker].='<article id="'.$r['id'].'"><p class="meta">'.$r['date'].' · '.$r['type'].'</p><h3>'.$r['question'].'</h3><p>'.$r['progress'].'</p><p class="limit"><strong>Limit</strong> '.$r['limit'].'</p><p class="next"><strong>Next</strong> '.$r['next'].'</p></article>';
    }
    foreach ($doc['entries'] as $seed) if ($seed['stage']===$stage) $rows[]=$seed;
    foreach ($rows as $r) if ($r['stage']===$stage) {
        array_push($md,'### '.md_journal($r['question']),$r['date'].' · '.$r['type'],md_journal($r['progress']),'**Limit** '.md_journal($r['limit']),'**Next** '.md_journal($r['next']));
    }
}
if ($format==='html') {
    $insert['<time id="updated">'.$doc['updated'].'</time>']='<time id="updated">'.$latest.'</time>';
    echo strtr($page,$insert);
} elseif ($format==='json') {
    $doc['updated']=$latest;
    $doc['entries']=$rows;
    echo json_encode($doc,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_PRETTY_PRINT)."\n";
} elseif ($format==='md') {
    echo implode("\n\n",$md)."\n";
} else {
    $keys=array_keys($doc['entries'][0]);
    $keys[]='definition';
    $out=fopen('php://output','w');
    fputcsv($out,$keys,',','"','');
    foreach ($rows as $r) {
        $r['definition']=$doc['definition'];
        fputcsv($out,array_map(static fn($k)=>$r[$k],$keys),',','"','');
    }
}
