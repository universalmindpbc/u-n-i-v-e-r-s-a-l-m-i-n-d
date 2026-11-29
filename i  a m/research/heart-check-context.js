(() => {
  const intentKey = 'iam.heartCheck.fullscreenIntent.v1';
  const hasFullscreen = doc => Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  const parentDocuments = () => {
    const documents = [document];
    try {
      let owner = window;
      while (owner.parent !== owner) {
        owner = owner.parent;
        documents.push(owner.document);
      }
    } catch { /* Cross-origin parents retain control of their own document. */ }
    return documents;
  };
  let resumeFullscreen = parentDocuments().some(hasFullscreen);
  const context = { redirecting: false };
  window.HeartCheckContext = context;

  // A scan iframe cannot isolate itself inside an ordinary portal document.
  // Promote before camera access or SDK startup, including on a fresh visit.
  if (window.top !== window && !window.crossOriginIsolated) {
    try {
      sessionStorage.setItem(intentKey, JSON.stringify({
        href: location.href, at: Date.now(), fullscreen: resumeFullscreen,
      }));
    } catch { /* Isolation recovery also works when storage is unavailable. */ }
    try {
      context.redirecting = true;
      window.top.location.replace(location.href);
      return;
    } catch { context.redirecting = false; }
  }

  try {
    const intent = JSON.parse(sessionStorage.getItem(intentKey));
    sessionStorage.removeItem(intentKey);
    if (intent?.href === location.href && Date.now() - intent.at < 60000) {
      resumeFullscreen ||= intent.fullscreen === true;
    }
  } catch { /* The scan is independent of session storage. */ }

  let cameraReady = false;
  const sync = () => {
    const button = document.querySelector('[data-heart-check-fullscreen]');
    const root = document.documentElement;
    if (button) button.hidden = !cameraReady || !resumeFullscreen
      || parentDocuments().some(hasFullscreen)
      || !(root.requestFullscreen || root.webkitRequestFullscreen);
  };
  context.beforeCamera = () => { resumeFullscreen ||= parentDocuments().some(hasFullscreen); };
  context.afterCamera = () => { cameraReady = true; sync(); };
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('[data-heart-check-fullscreen]')?.addEventListener('click', async () => {
      const root = document.documentElement;
      const enter = root.requestFullscreen || root.webkitRequestFullscreen;
      try { await enter?.call(root); } catch { /* Keep the recovery control available. */ }
      sync();
    });
    parentDocuments().forEach(doc => {
      doc.addEventListener('fullscreenchange', sync);
      doc.addEventListener('webkitfullscreenchange', sync);
    });
    sync();
  }, { once: true });
})();
