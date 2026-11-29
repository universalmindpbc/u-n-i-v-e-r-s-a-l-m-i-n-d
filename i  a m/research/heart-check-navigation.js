(() => {
  const intentKey = 'iam.heartCheck.fullscreenIntent.v1';
  const active = doc => Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));
  let pending = null;

  function leaveFullscreen(owner) {
    const doc = owner.document;
    if (!active(doc)) return Promise.resolve(false);
    return new Promise((resolve, reject) => {
      let timer;
      const cleanup = () => {
        window.clearTimeout(timer);
        doc.removeEventListener('fullscreenchange', changed);
        doc.removeEventListener('webkitfullscreenchange', changed);
      };
      const changed = () => {
        if (active(doc)) return;
        cleanup();
        resolve(true);
      };
      const failed = error => { cleanup(); reject(error); };
      doc.addEventListener('fullscreenchange', changed);
      doc.addEventListener('webkitfullscreenchange', changed);
      timer = window.setTimeout(() => failed(new Error('Fullscreen exit timed out.')), 5000);
      try {
        const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
        if (!exit) throw new Error('Fullscreen exit is unavailable.');
        Promise.resolve(exit.call(doc)).then(changed, failed);
      } catch (error) { failed(error); }
    });
  }

  function pauseMedia(owner) {
    try {
      owner.document.querySelectorAll('video,audio').forEach(media => media.pause());
      for (let index = 0; index < owner.frames.length; index += 1) pauseMedia(owner.frames[index]);
    } catch { /* Other origins manage their own media. */ }
  }

  function showRecovery(href, label) {
    const status = document.querySelector('[data-shen-status]') || document.createElement('p');
    status.className = 'shen-heart-rate-status';
    status.style.cssText = 'position:fixed;inset:auto 24px 24px;z-index:1000;padding:16px;background:#111;color:#fff;font:16px/1.5 sans-serif;text-align:center';
    status.setAttribute('role', 'status');
    status.textContent = `Please exit full screen, then continue to ${label}. `;
    const link = document.createElement('a');
    link.href = href;
    link.textContent = `Continue to ${label}`;
    link.addEventListener('click', event => { event.preventDefault(); void navigate(href); });
    status.append(link);
    status.hidden = false;
    if (!status.isConnected) document.body.append(status);
  }

  function navigate(value) {
    if (pending) return pending;
    const destination = new URL(value, location.href);
    const enteringScan = /\/vogue\/iam\/(?:heart-check|research)\.php$/.test(destination.pathname);
    const returningToTv = destination.pathname === '/iam/tv/';
    if (destination.origin !== location.origin
      || !(enteringScan || returningToTv)) {
      return Promise.resolve(false);
    }
    pending = (async () => {
      const owner = window.top;
      try {
        const fullscreen = active(owner.document);
        try {
          if (enteringScan) sessionStorage.setItem(intentKey, JSON.stringify({
              href: destination.href, at: Date.now(), fullscreen,
          }));
        } catch { /* Navigation remains available without storage. */ }
        const exited = await leaveFullscreen(owner);
        // Allow Safari's native exit animation to settle before the COOP process switch.
        if (exited) await wait(500);
        pauseMedia(owner);
        owner.location.assign(destination.href);
        return true;
      } catch {
        showRecovery(destination.href, returningToTv ? 'TV' : 'Heart Check');
        return false;
      } finally { pending = null; }
    })();
    return pending;
  }

  window.HeartCheckNavigation = { navigate };
})();
