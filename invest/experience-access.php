<?php
declare(strict_types=1);
if (!defined('UM_EXPERIENCE_ENTRY')) { http_response_code(404); exit; }
define('UM_ROOM_ENTRY',true);
require __DIR__.'/room-auth.php';
$view=is_string($_GET['view']??null)?$_GET['view']:'';
if(!in_array($view,['defence','participation'],true)){http_response_code(404);exit('Experience unavailable.');}
$feature=null;
if($record!==null){
 if(!room_can('feature:'.$view)){http_response_code(403);exit('This experience is not shared with your invitation.');}
 define('UM_ROOM_AUTHENTICATED',true);
 $release=json_decode((string)@file_get_contents(__DIR__.'/private-release.json'),true);
 $commit=$release['commit']??'';
 if(!is_string($commit)||preg_match('/\A[a-f0-9]{40}\z/D',$commit)!==1){http_response_code(503);exit('Experience unavailable.');}
 $experienceRoot=__DIR__.'/.private/releases/'.$commit.'/content';
 if(!is_file($experienceRoot.'/experience-registry.php')){http_response_code(503);exit('Experience unavailable.');}
 $registry=require $experienceRoot.'/experience-registry.php';$feature=$registry[$view]??null;
 if(!$feature||!is_file($experienceRoot.'/'.$feature['file'])){http_response_code(503);exit('Experience unavailable.');}
}
