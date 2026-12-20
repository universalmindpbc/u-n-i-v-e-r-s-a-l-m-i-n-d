<?php
declare(strict_types=1);
if (($_SERVER['REQUEST_METHOD']??'')!=='GET') { http_response_code(405);exit; }
$_GET['metadata']='issuer';
require dirname(__DIR__,2).'/oauth.php';
