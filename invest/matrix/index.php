<?php
declare(strict_types=1);
define('UM_MATRIX_ENTRY',true);
require __DIR__.'/access.php';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="../">
  <title>Matrix — Universal Mind</title>
  <link rel="icon" href="assets/entry-flower.png">
  <link rel="stylesheet" href="experience.css?v=20261212-room-return-2">
  <link rel="stylesheet" href="matrix/matrix.css?v=24">
  <script src="experience.js?v=portal-access-1" defer></script>
  <?php if ($unlocked) { ?>
  <script src="matrix/patterns.js?v=1" defer></script>
  <script src="matrix/global.js?v=1" defer></script>
  <link rel="stylesheet" href="participation.css?v=matrix15">
  <script src="participation.js?v=matrix15" defer></script>
  <script src="matrix/insights.js?v=2" defer></script>
  <script src="matrix/graph.js?v=20" defer></script>
  <script src="matrix/assistant.js?v=2" defer></script>
  <script src="matrix/matrix.js?v=24" defer></script>
  <link rel="stylesheet" href="one-software/realtime-voice-assistant.css?v=1"><link rel="stylesheet" href="one-software/universal-one.css?v=1"><link rel="stylesheet" href="one-preview.css?v=20261212-directory-1"><script src="one-preview.js?v=portal-access-1" defer></script><script src="one-software/universal-one-live.js?v=1" defer></script><script src="one-software/universal-one-waveform.js?v=1" defer></script><script src="one-software/universal-one-character.js?v=1" defer></script><script src="one-software/universal-one-audio.js?v=1" defer></script><script src="one-software/universal-one.js?v=matrix-2" defer></script>
  <?php } ?>
</head>
<body>
<main id="um-matrix-studio" aria-label="Matrix CRM">
  <div class="studio">
    <header class="mast rail">
      <a class="wordmark" href="room.php" aria-label="Universal Mind — Private data room"><img src="assets/entry-flower.png" alt="" width="29" height="29"><span>universal<b>mind</b></span></a>
      <?php if ($record) { ?>
      <div class="cluster">
        <?php if (room_can('feature:participation')) { ?><a class="back" href="experience.php?view=participation">← Strategic participation</a><?php } ?>
        <button type="button" class="experience-fullscreen" data-experience-fullscreen aria-label="Enter fullscreen" title="Enter fullscreen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg><span class="sr-only" data-fullscreen-status role="status"></span></button><form id="matrix-signout" data-experience-logout method="post" action="room.php"><input type="hidden" name="csrf" value="<?=escape($_SESSION['csrf'])?>"><input type="hidden" name="action" value="logout"><button type="submit">Sign out</button></form>
      </div>
      <?php } ?>
    </header>
    <?php if (!$unlocked) { ?>
    <section class="gate">
      <p class="kicker">Universal Mind &nbsp; / &nbsp; Fundraising</p>
      <h1>Matrix<span class="violet">.</span></h1>
      <?php if ($record) { ?>
      <div class="matrix-identity">
        <span>Signed in as <bdi><?=escape((string)($record['email'] ?? 'an invited investor'))?></bdi></span>
        <button type="submit" form="matrix-signout">Switch account</button>
      </div>
      <?php } ?>
      <?php if (!$record) { ?>
      <form data-experience-signin method="post"><input type="hidden" name="csrf" value="<?=escape($_SESSION['csrf'])?>"><input type="hidden" name="action" value="email"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required maxlength="254"><button class="solid" type="submit">Continue <span aria-hidden="true">→</span></button><p role="status"></p></form>
      <?php } elseif (!$allowed) { ?>
      <div class="matrix-request">
        <p>Matrix CRM is Universal Mind’s fundraising workspace. Access requires separate credentials.</p>
        <p>To request access, email <a href="mailto:bk@universalmind.tv?subject=Matrix%20CRM%20access%20request">bk@universalmind.tv</a> from your investor portal address.</p>
        <a class="request-link" href="mailto:bk@universalmind.tv?subject=Matrix%20CRM%20access%20request">Request credentials <span aria-hidden="true">↗</span></a>
        <a class="back" href="room.php">← Private data room</a>
      </div>
      <?php } else { ?>
      <form method="post" action="matrix/">
        <input type="hidden" name="csrf" value="<?=escape($_SESSION['csrf'])?>">
        <input type="hidden" name="return_view" value="<?=in_array($_GET['view']??'',['zen','grants','funding','network','pipeline','directory','strategy','broadcast','task-force'],true)?$_GET['view']:''?>">
        <input type="text" name="username" value="<?=escape($record['email'])?>" autocomplete="username" hidden>
        <label for="matrix-password">Matrix password</label>
        <input id="matrix-password" type="password" name="matrix_password" required maxlength="128" autocomplete="current-password">
        <button class="solid" type="submit">Open Matrix <span aria-hidden="true">→</span></button>
        <p role="alert"><?=escape($error)?></p>
      </form>
      <?php } ?>
    </section>
    <?php } else { ?>
    <div class="hero">
      <canvas class="wave" aria-hidden="true"></canvas>
      <div><p class="kicker">Fundraising</p><h1>Matrix<span class="violet">.</span></h1></div>
    </div>
    <div class="tabs"><nav aria-label="Matrix"></nav><button class="quiet cursor-interaction" data-go="zen" aria-pressed="false"></button></div>
    <p role="status" id="feedback">Opening contacts…</p><div class="work"></div>

    <footer class="end rail"><span class="compact">Prospective participation · No funding commitments implied</span></footer>
    <?php } ?>
  </div>
</main>
</body>
</html>
