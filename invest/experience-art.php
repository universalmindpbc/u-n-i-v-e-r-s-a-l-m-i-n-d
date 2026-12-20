<?php
declare(strict_types=1);define('UM_EXPERIENCE_ENTRY',true);require __DIR__.'/experience-access.php';
if($method!=='GET'||$record===null||!$feature||$view!=='participation'){http_response_code(403);exit;}
$id=$_GET['id']??'';if(!is_string($id)||preg_match('/\AUM-[0-9]{3}\z/D',$id)!==1){http_response_code(404);exit;}
$data=require $experienceRoot.'/participation-directory.php';$entry=null;
foreach($data['items'] as $item)if($item['id']===$id){$entry=$item;break;}
if(!$entry){http_response_code(404);exit;}
$brand=$entry['brand'];if(preg_match('/\A[a-z0-9-]+\z/D',$brand)!==1){http_response_code(404);exit;}
$file=$experienceRoot.'/participation-mark-'.$brand.'.svg';if(!is_file($file)){http_response_code(404);exit;}
header('Content-Type: image/svg+xml');header('X-Content-Type-Options: nosniff');header("Content-Security-Policy: default-src 'none'; img-src data:; style-src 'none'; sandbox");header('Cache-Control: private, no-store');session_write_close();readfile($file);
