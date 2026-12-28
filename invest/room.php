<?php
declare(strict_types=1);
define('UM_ROOM_ENTRY', true);
require __DIR__.'/room-auth.php';
$section = is_string($_GET['section'] ?? null) ? $_GET['section'] : '';
$item = is_string($_GET['item'] ?? null) ? $_GET['item'] : '';
$document = is_string($_GET['document'] ?? null) ? $_GET['document'] : '';
$partial = isset($_GET['fragment']);
function room_can_download(string $id, array $doc):bool {
 // A chapter attachment inherits its parent's complete grant. Standalone files retain their individual grants.
 return isset($doc['accessItem']) ? room_can_item($id) : room_can('document:'.$id);
}
if ($record === null && ($document !== '' || $partial)) { http_response_code(403); exit('Please sign in to continue.'); }
if ($record !== null) {
 define('UM_ROOM_AUTHENTICATED',true);
 $release=json_decode((string)@file_get_contents(__DIR__.'/private-release.json'),true);
 $commit=is_array($release)?($release['commit']??''):'';
 if(!is_string($commit)||preg_match('/\A[a-f0-9]{40}\z/D',$commit)!==1){http_response_code(503);exit('Documentation is temporarily unavailable.');}
 $roomRoot=__DIR__.'/.private/releases/'.$commit;
 if(!is_file($roomRoot.'/content/room-catalog.php')){http_response_code(503);exit('Documentation is temporarily unavailable.');}
 require $roomRoot.'/content/room-catalog.php';
 if ($document !== '') {
  $doc = preg_match('/\A[a-z0-9-]{1,80}\z/D',$document)===1 ? ($catalog[$document]??null) : null;
  if (!$doc || !isset($doc['file']) || !room_can_download($document,$doc)) {room_audit('document-denied',(string)$_SESSION['invite']);http_response_code(404);exit('Document unavailable.');}
  $base=realpath($roomRoot.'/documents');$file=$base!==false?realpath($base.'/'.$doc['file']):false;
  if (!$base || !$file || strpos($file,$base.DIRECTORY_SEPARATOR)!==0 || !is_file($file) || filesize($file)!==$doc['bytes']){http_response_code(404);exit('Document unavailable.');}
  room_audit(isset($_GET['inline'])?'document-view':'document-download',(string)$_SESSION['invite'],$document);
  header('Content-Type: '.$doc['mime']);header('Content-Disposition: '.(isset($_GET['inline'])?'inline':'attachment').'; filename="'.$doc['file'].'"');
  header('Content-Length: '.filesize($file));session_write_close();if($method!=='HEAD')readfile($file);exit;
 }
 require $roomRoot.'/content/room-content.php';require $roomRoot.'/content/room-graphics.php';require $roomRoot.'/content/room-components.php';require $roomRoot.'/content/room-methodology.php';require __DIR__.'/room-fx.php';require $roomRoot.'/content/room-items.php';
 if ($section!=='' && (!isset($sections[$section]) || !room_can('section:'.$section))) {http_response_code(403);exit('This section is not shared with your invitation.');}
 $commercial=$item==='light' && ($section==='' || $section==='05');
 if ($item!=='' && (!room_can_item($item) || (!$commercial && $catalog[$item]['section']!==$section) || isset($catalog[$item]['file']))) {http_response_code(403);exit('This document is not shared with your invitation.');}
 room_audit($item!==''?'item-view':($section!==''?'section-view':'room-index'),(string)$_SESSION['invite'],$item?:$section);
 if(in_array($item,['clinical','genomic'],true)){header('Location: https://universalmind.tv/iam/research/',true,302);exit;}
}
function render_room_main():void {global $record,$section,$item,$sections,$error;
 if($record===null){ ?>
 <section class="room-signin"><p class="eyebrow">Private access</p><h1 tabindex="-1">Invitation sign-in</h1>
 <p>Sign in using your authorised email address.</p><form data-room-email method="post" action="room.php"><input type="hidden" name="csrf" value="<?=escape($_SESSION['csrf'])?>"><input type="hidden" name="action" value="email"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" maxlength="254" required><button type="submit">Continue →</button><p role="status"></p></form><p class="qualification">Access is by invitation only.</p><p class="qualification">We record the email provided and document activity for investor follow-up.</p><p role="alert" class="access-error"><?=escape($error)?></p></section>
 <?php return; }
 if($item==='light'){
  $finance=$section==='05' || ($_GET['from']??null)==='financials';
  echo '<a class="room-back" data-room-link href="room.php'.($finance?'?section=05':'').'">← '.($finance?'Back to '.escape($sections['05'][0]):'Back to private data room').'</a>';
  room_item('light');
 }
 elseif($item==='light-research' && ($_GET['from']??null)==='room'){ ?>
  <a class="room-back" data-room-link href="room.php"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg> Back to private data room</a>
  <?php room_item($item);
 }
 elseif($section===''){ ?><header class="room-heading index-heading"><p class="eyebrow">Authorised access</p><h1 tabindex="-1">Private data room</h1><p>Documentation shared with you.</p></header><?php room_featured_light(); ?>
 <a class="room-matrix" href="matrix/">
   <svg class="matrix-mark" width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><?php foreach([3,9,15] as $x)foreach([3,9,15] as $y){?><circle cx="<?=$x?>" cy="<?=$y?>" r="1.5"/><?php }?></svg>
   <span>Matrix CRM</span><span class="matrix-purpose">Fundraising workspace</span>
   <span class="matrix-action"><?=room_matrix_credentials()?'Open':'Request credentials'?>
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>
   </span>
 </a>
 <h2 class="eyebrow documentation-label">Investor documentation</h2><nav class="documentation-index" aria-label="Private documentation"><?php foreach($sections as $n=>$s){if(room_can('section:'.$n))echo '<a data-room-link href="room.php?section='.$n.'"><span class="index-number">'.$n.'</span><span>'.escape($s[0]).'</span><span aria-hidden="true">↗</span></a>';else echo '<div class="unshared"><span>'.$n.' / '.escape($s[0]).'</span><small>Not shared with this invitation</small></div>';}?></nav><?php }
 else{echo '<a class="room-back" data-room-link href="room.php'.($item!==''?'?section='.$section:'').'">← '.($item!==''?'Back to '.escape($sections[$section][0]):'All documentation').'</a>';if($item!=='')room_item($item);else room_section($section);}
 echo '<footer class="room-footer">Confidential · Authorised recipients only</footer>';
}
header('Content-Type: text/html; charset=UTF-8');
if($partial){render_room_main();exit;}
?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><title>Private data room — Universal Mind</title><link rel="icon" type="image/png" sizes="32x32" href="/vogue/iam/favicon.png?v=iam-favicon-3"><link rel="shortcut icon" type="image/png" href="/vogue/iam/favicon.png?v=iam-favicon-3"><link rel="apple-touch-icon" sizes="180x180" href="/vogue/iam/apple-touch-icon.png?v=iam-favicon-3"><link rel="stylesheet" href="room.css?v=20261211-private-1"><link rel="stylesheet" href="team-component.css?v=20261211-private-1"><link rel="stylesheet" href="recommendations.css?v=20261211-private-1"><link rel="stylesheet" href="room-component-values.css?v=20261211-private-1"><link rel="stylesheet" href="room-refinement.css?v=20261212-layout-proof-1"><link rel="stylesheet" href="room-navigation.css?v=camera-research-2"><link rel="stylesheet" href="horizon.css?v=crimson-2"><script src="room.js?v=crimson-2" defer></script><link rel="stylesheet" href="one-software/realtime-voice-assistant.css?v=1"><link rel="stylesheet" href="one-software/universal-one.css?v=1"><link rel="stylesheet" href="one-preview.css?v=20261212-directory-1"><script src="one-preview.js?v=portal-access-1" defer></script><script src="one-software/universal-one-live.js?v=1" defer></script><script src="one-software/universal-one-waveform.js?v=1" defer></script><script src="one-software/universal-one-character.js?v=1" defer></script><script src="one-software/universal-one-audio.js?v=1" defer></script><script src="one-software/universal-one.js?v=portal-access-1" defer></script>
</head>
<body data-authenticated="<?=$record!==null?'true':'false'?>" class="<?=$record!==null?'room-refined':''?>" data-room-layout="<?=$record!==null?(in_array($item,['light','light-research'],true)?'light':($item!==''?'document':($section===''?'index':(['01'=>'corporate','05'=>'financial'][$section]??'section-'.$section)))):''?>"><a class="skip-link" href="#room-main">Skip to documentation</a><header class="room-masthead"><a class="brand" href="./#access" aria-label="Universal Mind — Investor Access"><img class="brand-flower" src="assets/entry-flower.png" alt="" width="36" height="36"><span class="wordmark" data-wordmark aria-hidden="true"><span class="wordmark-language is-visible" lang="en" dir="ltr">universal<strong>mind</strong></span><span class="wordmark-language" lang="zh" dir="ltr">宇宙之心</span><span class="wordmark-language" lang="ar" dir="rtl">العقل الكلي</span></span></a><div class="room-header-right"><a data-room-link href="room.php">Private data room</a><button class="icon-button" type="button" data-fullscreen aria-label="Enter fullscreen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg></button><?php if($record!==null){?><form data-room-logout method="post" action="room.php"><input type="hidden" name="csrf" value="<?=escape($_SESSION['csrf'])?>"><input type="hidden" name="action" value="logout"><button class="signout" type="submit">Sign out</button></form><?php }?></div></header>
<main id="room-main" data-private-view><?php render_room_main(); ?></main>
<dialog id="document-viewer" aria-labelledby="document-title"><header><h2 id="document-title"></h2><div class="viewer-tools"><button type="button" data-zoom="out" aria-label="Zoom out">−</button><button type="button" data-zoom="reset">Fit</button><button type="button" data-zoom="in" aria-label="Zoom in">+</button><a id="document-download" download>Download ↗</a><button type="button" data-close-viewer aria-label="Close document viewer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button></div></header><p id="document-context"></p><div class="viewer-stage" tabindex="0" aria-label="Document. Scroll to pan or use the zoom controls."></div></dialog>
<?php if($record!==null){$meta=[];foreach($catalog as $id=>$d)if(isset($d['file'])&&room_can_download($id,$d))$meta[$id]=['title'=>$d['title'],'context'=>$d['context']??'','mime'=>$d['mime']];echo '<script type="application/json" id="document-metadata">'.json_encode($meta,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).'</script>';}?>
</body></html>
