<?php
declare(strict_types=1);
define('UM_ROOM_ENTRY',true);
require __DIR__.'/room-auth.php';
if(!in_array($method,['GET','HEAD'],true)||$record===null||!room_can('section:02')||!room_can('section:05')||!room_can('document:light')){http_response_code(403);exit;}
$asset=$_GET['asset']??'';
if(!is_string($asset)||!in_array($asset,['face','camera'],true)){http_response_code(404);exit;}
$release=json_decode((string)@file_get_contents(__DIR__.'/private-release.json'),true);
$commit=$release['commit']??'';
if(!is_string($commit)||preg_match('/\A[a-f0-9]{40}\z/D',$commit)!==1){http_response_code(503);exit;}
$file=__DIR__.'/.private/releases/'.$commit.'/content/horizon-'.$asset.'.svg';
if(!is_file($file)){http_response_code(404);exit;}
header('Content-Type: image/svg+xml');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'; img-src data:; style-src 'none'; sandbox");
header('Cache-Control: private, no-store, max-age=0');
session_write_close();
if($method!=='HEAD')readfile($file);
