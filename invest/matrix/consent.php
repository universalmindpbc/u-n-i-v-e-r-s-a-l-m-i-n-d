<?php
declare(strict_types=1);
define('UM_MATRIX_CONNECTION',true);
define('UM_MATRIX_ENTRY',true);
define('UM_ROOM_SERVICE',true);
require __DIR__.'/connection.php';
require __DIR__.'/access.php';
header("Content-Security-Policy: default-src 'none'; style-src 'self'; form-action 'self' https://chatgpt.com; frame-ancestors 'none'; base-uri 'none'");
header('X-Frame-Options: DENY');
$manage=isset($_GET['manage']);
$scope=connect_scope($_GET['scope']??MATRIX_SCOPE);
$edit=$scope===MATRIX_EDIT;
if (!$manage) {
    $valid=($_GET['client_id']??'')===MATRIX_CLIENT && ($_GET['redirect_uri']??'')===MATRIX_CALLBACK &&
        ($_GET['response_type']??'')==='code' && ($_GET['code_challenge_method']??'')==='S256' &&
        ($_GET['resource']??$resource)===$resource && $scope!==null &&
        is_string($_GET['state']??null) && strlen($_GET['state'])<=2048 && $_GET['state']!=='' &&
        is_string($_GET['code_challenge']??null)&&preg_match('/\A[A-Za-z0-9_-]{43}\z/D',$_GET['code_challenge']);
    if (!$valid) {http_response_code(400);exit('Open this connection from ChatGPT.');}
}
if ($method==='POST'){
    matrix_csrf((string)($_POST['csrf']??''));
    if (!$unlocked || !isset($_SESSION['matrix_consent']) || !hash_equals($_SESSION['matrix_consent'],hash('sha256',$_SERVER['REQUEST_URI']))) {http_response_code(403);exit('Refresh to confirm this connection.');}
    unset($_SESSION['matrix_consent']);
    $db=connection_store();$subject=$_SESSION['invite'];
    if ($manage && isset($_POST['disconnect'])){
        $db->prepare('DELETE FROM grants WHERE subject=?')->execute([$subject]);
        room_audit('matrix-disconnect',$subject);
        header('Location: consent.php?manage=1',true,303);exit;
    }
    if ($manage || !isset($_POST['allow'])){http_response_code(400);exit;}
    if ($_POST['allow']!==($edit?'edit':'yes')) {http_response_code(400);exit;}
    $actor=['subject'=>$subject,'proof'=>$_SESSION['matrix'],'scope'=>$scope];
    $code=connect_issue($db,'code',$actor,$_GET['code_challenge'],90,bin2hex(random_bytes(16)));
    room_audit('matrix-consent',$subject,$scope);
    header('Location: '.MATRIX_CALLBACK.'?'.http_build_query(['code'=>$code,'state'=>$_GET['state'],'iss'=>$issuer],'','&',PHP_QUERY_RFC3986),true,303);exit;
}
if ($unlocked) $_SESSION['matrix_consent']=hash('sha256',$_SERVER['REQUEST_URI']);
?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Matrix · ChatGPT</title><link rel="stylesheet" href="matrix.css?v=8"></head>
<body><main id="um-matrix-studio"><div class="studio"><section class="gate">
<p class="kicker">Universal Mind · Matrix</p><h1>ChatGPT<span class="violet">.</span></h1>
<?php if (!$unlocked) { ?>
<p>Open Matrix in a new tab. Sign in and unlock your account, then return here.</p>
<a class="actionLink" target="_blank" rel="noopener noreferrer" href="./">Open Matrix</a>
<a class="actionLink" href="consent.php?<?=escape($_SERVER['QUERY_STRING']??'')?>">Continue after signing in</a>
<?php } else { ?>
<p><?=escape($record['email'])?></p>
<?php if (!$manage) { ?>
<p>ChatGPT can read active fundraising profiles, actions, funding totals, saved grants and research gate summaries in your Matrix workspace.</p>
<?php if ($edit) { ?>
<p>ChatGPT can also change the pipeline, funding amounts and follow-ups, save grants and propose research evidence under your name. Review each change before confirming it.</p>
<?php } else { ?><p>This connection has read-only access.</p><?php } ?>
<p>Contact addresses and blocked profiles stay private. This connection cannot send messages, approve research or release funds.</p>
<?php } ?>
<form method="post"><input type="hidden" name="csrf" value="<?=escape($_SESSION['csrf'])?>">
<?php if ($manage) {
    $q=connection_store()->prepare("SELECT count(*),coalesce(sum(scope='matrix.read matrix.write'),0) FROM grants WHERE subject=? AND kind='refresh_token' AND until>?");
    $q->execute([$_SESSION['invite'],time()]);[$count,$editCount]=$q->fetch(PDO::FETCH_NUM);?>
<p>Connect from your ChatGPT workspace using this Matrix server address.</p>
<code><?=escape($resource)?></code>
<p>Active connections · <?= (int)$count ?>. With editing access · <?= (int)$editCount ?>. Access renews for up to seven days between uses, subject to your invitation. Disconnect here to end access immediately.</p>
<?php if($count){ ?><button class="solid" name="disconnect" value="yes">Disconnect ChatGPT</button><?php } ?>
<?php }else{ ?>
<p>Approve only a connection you started. Access persists after sign-out. Disconnect from Matrix at any time.</p>
<button class="solid" name="allow" value="<?= $edit?'edit':'yes' ?>"><?= $edit?'Allow read and write access':'Allow read-only access' ?></button>
<?php } ?></form><a class="actionLink" href="./">Back to Matrix</a><?php } ?>
</section></div></main></body></html>
