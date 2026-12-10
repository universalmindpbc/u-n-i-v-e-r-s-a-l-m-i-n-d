
      (() => {
        const hlsLibrary = "assets/hls-1.6.16.min.js";
        const dialog = document.querySelector("[data-film-dialog]");
        if (!dialog) return;
        const access = dialog.querySelector("[data-film-access]");
        const video = dialog.querySelector("[data-film-video]");
        const opener = document.querySelector("[data-film-open]");
        const centre = dialog.querySelector("[data-film-centre-play]");
        const status = dialog.querySelector("[data-film-status]");
        const retry = dialog.querySelector("[data-film-retry]");
        const remaining = dialog.querySelector("[data-film-remaining]");
        const fullscreen = dialog.querySelector("[data-film-fullscreen]");
        const focusTarget = dialog.querySelector("[data-film-focus]");
        const fullscreenRoot = document.documentElement;
        let hls = null, libraryPromise = null, session = 0;
        let loading = false, failed = false, previousOverflow = "";
        let filmOwnsFullscreen = false, fullscreenPending = null, lastFullscreenElement = null;
        const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;
        const fullscreenRequest = () => (
          document.fullscreenEnabled !== false && fullscreenRoot.requestFullscreen
        ) || (
          document.webkitFullscreenEnabled !== false && fullscreenRoot.webkitRequestFullscreen
        );
        const exitFullscreen = () => {
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          filmOwnsFullscreen = false;
          try { return Promise.resolve(exit?.call(document)).catch(() => {}); }
          catch (_) { return Promise.resolve(); }
        };
        const fullscreenChange = () => {
          const active = fullscreenElement();
          fullscreen.setAttribute("aria-label", active ? "Exit fullscreen" : "Enter fullscreen");
          if (active === fullscreenRoot && filmOwnsFullscreen) {
            if (!dialog.open) { void exitFullscreen(); }
            else if (active !== lastFullscreenElement) {
              // Keep the modal above the page after the fullscreen top-layer change.
              // The media element stays mounted and keeps its current playback position.
              dialog.close(); dialog.showModal();
              focusTarget.focus({ preventScroll: true });
            }
          }
          if (!active && lastFullscreenElement) filmOwnsFullscreen = false;
          lastFullscreenElement = active;
        };
        const enterFullscreen = () => {
          const request = fullscreenRequest();
          if (!request || fullscreenElement() || fullscreenPending) return;
          filmOwnsFullscreen = true;
          try {
            // Invoke in the original click without awaiting playback or other work.
            // HTML dialog elements cannot be fullscreen targets.
            fullscreenPending = Promise.resolve(request.call(fullscreenRoot)).then(() => {
              fullscreenPending = null;
              fullscreenChange();
            }).catch(() => {
              fullscreenPending = null; filmOwnsFullscreen = false;
            });
          } catch (_) { fullscreenPending = null; filmOwnsFullscreen = false; }
        };
        const clock = (seconds) => {
          const value = Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : 0;
          return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
        };
        const updatePlayback = () => {
          centre.setAttribute("aria-label", video.ended ? "Replay film" : "Play film");
          centre.hidden = !video.paused || loading || failed;
        };
        const updateTime = () => {
          const duration = Number.isFinite(video.duration) ? video.duration : 71.46;
          const time = clock(duration - video.currentTime);
          remaining.textContent = time;
          remaining.setAttribute("aria-label", `${time} remaining`);
        };
        const fail = () => {
          if (!dialog.open) return;
          failed = true; loading = false;
          video.pause(); hls?.stopLoad();
          status.textContent = "The film is unavailable right now. Please try again.";
          retry.hidden = false; updatePlayback();
        };
        const play = async () => {
          if (!dialog.open || failed) return;
          if (video.ended) video.currentTime = 0;
          try { await video.play(); }
          catch (error) {
            if (!dialog.open || error.name === "AbortError") return;
            if (error.name === "NotAllowedError") {
              loading = false; status.textContent = "Tap play to begin."; updatePlayback();
            } else fail();
          }
        };
        const loadLibrary = () => {
          if (window.Hls) return Promise.resolve(window.Hls);
          if (libraryPromise) return libraryPromise;
          libraryPromise = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = hlsLibrary; script.crossOrigin = "anonymous";
            script.onload = () => resolve(window.Hls);
            script.onerror = () => { script.remove(); libraryPromise = null; reject(new Error("Player unavailable")); };
            document.head.append(script);
          });
          return libraryPromise;
        };
        const stop = () => {
          session += 1;
          video.pause(); hls?.destroy(); hls = null;
          video.removeAttribute("src"); video.load();
          loading = false; failed = false;
        };
        const start = async () => {
          stop(); const currentSession = session;
          loading = true; retry.hidden = true; access.hidden = true; status.textContent = "Loading the film…";
          updatePlayback(); updateTime();
          try {
            const response = await fetch('film.php', {credentials:'same-origin', cache:'no-store'});
            if (!dialog.open || currentSession !== session) return;
            if (response.status === 403) {
              failed = true; loading = false;
              status.textContent = 'This film requires an authorised invitation.';
              access.hidden = false; updatePlayback(); return;
            }
            if (!response.ok) throw new Error('Private film unavailable');
            const {url: streamUrl} = await response.json();
            if (!dialog.open || currentSession !== session) return;
            if (video.canPlayType("application/vnd.apple.mpegurl")) {
              video.src = streamUrl; void play();
            } else {
              const Hls = await loadLibrary();
              if (!dialog.open || currentSession !== session) return;
              if (!Hls?.isSupported()) { fail(); return; }
              hls = new Hls({ maxBufferLength: 20, maxMaxBufferLength: 40, capLevelToPlayerSize: true, startLevel: -1 });
              hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
                if (currentSession !== session || !dialog.open) return;
                const allowed = data.levels.map((level, index) => ({ level, index })).filter(({level}) => Math.min(level.width, level.height) <= 1080);
                if (allowed.length) hls.autoLevelCapping = allowed.at(-1).index;
                void play();
              });
              hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal && currentSession === session) fail(); });
              hls.loadSource(streamUrl); hls.attachMedia(video);
            }
          } catch (_) { if (currentSession === session) fail(); }
        };
        const close = () => {
          stop();
          dialog.close(); document.body.style.overflow = previousOverflow;
          document.body.classList.remove("film-open");
          if (filmOwnsFullscreen && fullscreenElement() === fullscreenRoot) void exitFullscreen();
          opener.focus({ preventScroll: true });
        };
        const toggleFullscreen = () => {
          if (fullscreenElement()) void exitFullscreen();
          else enterFullscreen();
        };
        opener.addEventListener("click", () => {
          if (dialog.open) return;
          previousOverflow = document.body.style.overflow;
          document.body.style.overflow = "hidden";
          document.body.classList.add("film-open");
          dialog.showModal();
          focusTarget.focus({ preventScroll: true });
          fullscreenChange();
          // Safari starts native HLS playback while the click is still active.
          // Fullscreen can consume that activation, so request it immediately after.
          void start();
          if (matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)").matches) enterFullscreen();
        });
        dialog.querySelector("[data-film-close]").addEventListener("click", close);
        dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
        centre.addEventListener("click", () => void play());
        retry.addEventListener("click", () => void start());
        fullscreen.addEventListener("click", toggleFullscreen);
        if (!fullscreenRequest()) fullscreen.hidden = true;
        for (const event of ["play", "pause", "ended"]) video.addEventListener(event, updatePlayback);
        for (const event of ["timeupdate", "durationchange", "loadedmetadata"]) video.addEventListener(event, updateTime);
        video.addEventListener("waiting", () => { if (dialog.open && !failed) { loading = true; status.textContent = "Loading the film…"; updatePlayback(); } });
        for (const event of ["canplay", "playing"]) video.addEventListener(event, () => { if (!failed) { loading = false; status.textContent = ""; updatePlayback(); } });
        video.addEventListener("error", () => { if (dialog.open && video.getAttribute("src")) fail(); });
        document.addEventListener("fullscreenchange", fullscreenChange);
        document.addEventListener("webkitfullscreenchange", fullscreenChange);
        document.addEventListener("visibilitychange", () => { if (document.hidden && dialog.open) video.pause(); });
        window.addEventListener("pagehide", stop);
      })();
    