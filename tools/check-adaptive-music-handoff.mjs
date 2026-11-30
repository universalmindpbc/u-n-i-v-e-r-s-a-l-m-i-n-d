import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IAM_DIR = path.join(ROOT, 'i  a m');
const controllerPath = path.join(IAM_DIR, 'adaptive-environment-television.js');
const emdrThreeArtPath = path.join(IAM_DIR, 'emdr-three-art.js');
const emdrShaderPath = path.join(IAM_DIR, 'emdr-shader.js');
const globeControllerPath = path.join(IAM_DIR, 'globe.js');
const streamControllerPath = path.join(IAM_DIR, 'cloudflare-stream-controller.js');
const streamCataloguePath = path.join(IAM_DIR, 'cloudflare-stream-catalogue.js');
const shellControllerPath = path.join(IAM_DIR, 'script.js');
const globalNavigationControllerPath = path.join(IAM_DIR, 'global-navigation.js');
const globalNavigationCssPath = path.join(IAM_DIR, 'global-navigation.css');
const adaptiveEnvironmentPath = path.join(IAM_DIR, 'adaptive-environment.js');
const aboutControllerPath = path.join(IAM_DIR, 'about.js');
const frameContextPath = path.join(IAM_DIR, 'music-television-frame-context.js');
const sharedStylesPath = path.join(IAM_DIR, 'styles.css');
const privacyCssPath = path.join(IAM_DIR, 'privacy-first.css');
const aboutCssPath = path.join(IAM_DIR, 'about.css');
const technologyCitizenNeedsCssPath = path.join(IAM_DIR, 'technology-citizen-needs.css');
const technologyInferenceEngineCssPath = path.join(IAM_DIR, 'technology-inference-engine.css');
const shopCssPath = path.join(IAM_DIR, 'shop.css');
const scienceControllerPath = path.join(IAM_DIR, 'science.js');
const scienceCssPath = path.join(IAM_DIR, 'science.css');
const djSetManifestPath = path.join(ROOT, 'cloudflare-stream-djset-upload-manifest.json');
const televisionCssPath = path.join(IAM_DIR, 'adaptive-environment-television.css');
const musicTrackCataloguePath = path.join(IAM_DIR, 'music-track-catalogue-v1.js');
const programmeGuidePath = path.join(IAM_DIR, 'programme-guide.js');
const programmeGuideCssPath = path.join(IAM_DIR, 'programme-guide.css');
const broadcastSchedulePath = path.join(IAM_DIR, 'broadcast-schedule-v1.json');
const adaptiveCataloguePath = path.join(IAM_DIR, 'adaptive-music-video-catalogue-v1.11.json');
const radioStationTensorPath = path.join(IAM_DIR, 'radio-station-tensor-notion-export-v1.0.json');
const realtimeVoiceControllerPath = path.join(IAM_DIR, 'realtime-voice-assistant.js');
const realtimeVoiceCssPath = path.join(IAM_DIR, 'realtime-voice-assistant.css');
const realtimeVoiceEndpointPath = path.join(IAM_DIR, 'api', 'realtime-client-secret.php');
const realtimeVoicePortalGuidePath = path.join(IAM_DIR, 'universal-one-portal-guide-v1.txt');
const realtimeVoiceWellbeingGuidePath = path.join(IAM_DIR, 'universal-one-wellbeing-support-guide-v1.txt');
const mantraSamplerPath = path.join(IAM_DIR, 'mantra-sampler.js');
const mantraSamplerCssPath = path.join(IAM_DIR, 'mantra-sampler.css');
const mantraAudioFxPath = path.join(IAM_DIR, 'mantra-audio-fx.js');
const mantraSamplesPath = path.join(IAM_DIR, 'mantra-samples-v1.json');
const mantraLibraryPath = path.join(IAM_DIR, 'api', 'mantra-library.json');
const mantraLibraryEndpointPath = path.join(IAM_DIR, 'api', 'mantra-library.php');
const mantraVoiceEndpointPath = path.join(IAM_DIR, 'api', 'mantra-voice.php');
const mantraStudioPagePath = path.join(IAM_DIR, 'mantra-studio.html');
const mantraStudioScriptPath = path.join(IAM_DIR, 'mantra-studio.js');
const mantraVoiceDspPath = path.join(IAM_DIR, 'mantra-voice-dsp.js');
const mantraStudioCssPath = path.join(IAM_DIR, 'mantra-studio.css');
const originalLogoPath = path.join(IAM_DIR, 'a s s e t s', 'Universal Mind [ I o H ] Logo.PNG');
const atomicLogoPath = path.join(IAM_DIR, 'a s s e t s', 'Universal Mind [ I o H ] Logo 512.png');
const citizenNeedsWorkerPath = path.join(ROOT, 'cloudflare', 'iam-citizen-needs-worker.js');
const citizenNeedsWorkerConfigPath = path.join(ROOT, 'cloudflare', 'wrangler.toml');
const inductionPagePath = path.join(IAM_DIR, 'induction.html');
const quantumTreeControlPagePath = path.join(IAM_DIR, 'quantum-tree-control.html');
const quantumTreeControlScriptPath = path.join(IAM_DIR, 'quantum-tree-control.js');
const quantumTreeAudioPath = path.join(IAM_DIR, 'a s s e t s', 'q u a n t u m [ t r e e ].m4a');
const quantumTreeSettingsEndpointPath = path.join(IAM_DIR, 'api', 'quantum-tree-settings.php');
const quantumTreeSettingsDataPath = path.join(IAM_DIR, 'api', 'quantum-tree-settings.json');
const pagePaths = [
  path.join(IAM_DIR, 'index.html'),
  path.join(IAM_DIR, 'adaptive-environment-television.html'),
];
const televisionCssTokenPagePaths = [
  path.join(IAM_DIR, 'index.html'),
  path.join(IAM_DIR, 'index-alt.html'),
  path.join(IAM_DIR, 'adaptive-environment-television.html'),
];
const globeScriptPagePaths = [
  path.join(IAM_DIR, 'index.html'),
  path.join(IAM_DIR, 'vogue-self-report.html'),
  path.join(IAM_DIR, 'globe.html'),
  path.join(IAM_DIR, 'community-globe.html'),
];
const sharedNavigationPagePaths = [
  path.join(IAM_DIR, 'index.html'),
  path.join(IAM_DIR, 'adaptive-environment-television.html'),
  path.join(IAM_DIR, 'adaptive-music-video.html'),
  path.join(IAM_DIR, 'cafe-del-mar-home.html'),
  path.join(IAM_DIR, 'globe.html'),
  path.join(IAM_DIR, 'our-team.html'),
  path.join(IAM_DIR, 'science.html'),
  path.join(IAM_DIR, 'about.html'),
];
const adaptiveEnvironmentPagePaths = [
  path.join(IAM_DIR, 'index.html'),
  path.join(IAM_DIR, 'adaptive-environment-television.html'),
  path.join(IAM_DIR, 'adaptive-music-video.html'),
  path.join(IAM_DIR, 'cafe-del-mar-home.html'),
  path.join(IAM_DIR, 'globe.html'),
  path.join(IAM_DIR, 'our-team.html'),
  path.join(IAM_DIR, 'technology-citizen-needs.html'),
  path.join(IAM_DIR, 'vogue-self-report.html'),
];
const aboutLinkPagePaths = [
  path.join(IAM_DIR, 'index.html'),
  path.join(IAM_DIR, 'adaptive-environment-television.html'),
  path.join(IAM_DIR, 'adaptive-music-video.html'),
  path.join(IAM_DIR, 'cafe-del-mar-home.html'),
  path.join(IAM_DIR, 'our-team.html'),
  path.join(IAM_DIR, 'science.html'),
  path.join(IAM_DIR, 'technology-citizen-needs.html'),
  path.join(IAM_DIR, 'about.html'),
];
const singleShellNavigationPagePaths = [
  path.join(IAM_DIR, 'index.html'),
  path.join(IAM_DIR, 'adaptive-environment-television.html'),
  path.join(IAM_DIR, 'adaptive-music-video.html'),
  path.join(IAM_DIR, 'cafe-del-mar-home.html'),
  path.join(IAM_DIR, 'our-team.html'),
  path.join(IAM_DIR, 'science.html'),
  path.join(IAM_DIR, 'technology-citizen-needs.html'),
  path.join(IAM_DIR, 'technology-inference-engine.html'),
  path.join(IAM_DIR, 'about.html'),
];
const globalNavigationPagePaths = [
  path.join(IAM_DIR, 'index.html'),
  path.join(IAM_DIR, 'adaptive-environment-television.html'),
  path.join(IAM_DIR, 'adaptive-music-video.html'),
  path.join(IAM_DIR, 'cafe-del-mar-home.html'),
  path.join(IAM_DIR, 'about.html'),
  path.join(IAM_DIR, 'science.html'),
  path.join(IAM_DIR, 'our-team.html'),
  path.join(IAM_DIR, 'our-team-concept.html'),
  path.join(IAM_DIR, 'privacy-first.html'),
  path.join(IAM_DIR, 'technology-citizen-needs.html'),
  path.join(IAM_DIR, 'technology-inference-engine.html'),
  path.join(IAM_DIR, 'shop.html'),
  path.join(IAM_DIR, 'wallet.html'),
  path.join(IAM_DIR, 'business-model.html'),
  path.join(IAM_DIR, 'traction.html'),
  path.join(IAM_DIR, 'impact.html'),
];

function requireCondition(condition, message) {
  if (!condition) throw new Error(`Adaptive music handoff preflight failed: ${message}`);
}

const controller = await fs.readFile(controllerPath, 'utf8');
const emdrThreeArt = await fs.readFile(emdrThreeArtPath, 'utf8');
const emdrShader = await fs.readFile(emdrShaderPath, 'utf8');
const emdrNeo = await fs.readFile(path.join(IAM_DIR, 'emdr-neo.js'), 'utf8');
const globeController = await fs.readFile(globeControllerPath, 'utf8');
const streamController = await fs.readFile(streamControllerPath, 'utf8');
const streamCatalogue = await fs.readFile(streamCataloguePath, 'utf8');
const shellController = await fs.readFile(shellControllerPath, 'utf8');
const globalNavigationController = await fs.readFile(globalNavigationControllerPath, 'utf8');
const globalNavigationCss = await fs.readFile(globalNavigationCssPath, 'utf8');
const adaptiveEnvironment = await fs.readFile(adaptiveEnvironmentPath, 'utf8');
const aboutController = await fs.readFile(aboutControllerPath, 'utf8');
const frameContext = await fs.readFile(frameContextPath, 'utf8');
const sharedStyles = await fs.readFile(sharedStylesPath, 'utf8');
const privacyCss = await fs.readFile(privacyCssPath, 'utf8');
const aboutCss = await fs.readFile(aboutCssPath, 'utf8');
const technologyCitizenNeedsCss = await fs.readFile(technologyCitizenNeedsCssPath, 'utf8');
const technologyInferenceEngineCss = await fs.readFile(technologyInferenceEngineCssPath, 'utf8');
const shopCss = await fs.readFile(shopCssPath, 'utf8');
const scienceController = await fs.readFile(scienceControllerPath, 'utf8');
const scienceCss = await fs.readFile(scienceCssPath, 'utf8');
const djSetManifest = JSON.parse(await fs.readFile(djSetManifestPath, 'utf8'));
const televisionCss = await fs.readFile(televisionCssPath, 'utf8');
const musicTrackCatalogue = await fs.readFile(musicTrackCataloguePath, 'utf8');
const programmeGuide = await fs.readFile(programmeGuidePath, 'utf8');
const programmeGuideCss = await fs.readFile(programmeGuideCssPath, 'utf8');
const broadcastScheduleSource = await fs.readFile(broadcastSchedulePath, 'utf8');
const adaptiveCatalogueSource = await fs.readFile(adaptiveCataloguePath, 'utf8');
const radioStationTensorSource = await fs.readFile(radioStationTensorPath, 'utf8');
const broadcastSchedule = JSON.parse(broadcastScheduleSource);
const realtimeVoiceController = await fs.readFile(realtimeVoiceControllerPath, 'utf8');
const realtimeVoiceCss = await fs.readFile(realtimeVoiceCssPath, 'utf8');
const realtimeVoiceEndpoint = await fs.readFile(realtimeVoiceEndpointPath, 'utf8');
const realtimeVoicePortalGuide = await fs.readFile(realtimeVoicePortalGuidePath, 'utf8');
const realtimeVoiceWellbeingGuide = await fs.readFile(realtimeVoiceWellbeingGuidePath, 'utf8');
const mantraSampler = await fs.readFile(mantraSamplerPath, 'utf8');
const mantraSamplerCss = await fs.readFile(mantraSamplerCssPath, 'utf8');
const mantraAudioFx = await fs.readFile(mantraAudioFxPath, 'utf8');
const mantraSamples = JSON.parse(await fs.readFile(mantraSamplesPath, 'utf8'));
const mantraLibrary = JSON.parse(await fs.readFile(mantraLibraryPath, 'utf8'));
const mantraLibraryEndpoint = await fs.readFile(mantraLibraryEndpointPath, 'utf8');
const mantraVoiceEndpoint = await fs.readFile(mantraVoiceEndpointPath, 'utf8');
const mantraStudioPage = await fs.readFile(mantraStudioPagePath, 'utf8');
const mantraStudioScript = await fs.readFile(mantraStudioScriptPath, 'utf8');
const mantraVoiceDsp = await fs.readFile(mantraVoiceDspPath, 'utf8');
const mantraStudioCss = await fs.readFile(mantraStudioCssPath, 'utf8');
const originalLogoStat = await fs.stat(originalLogoPath);
const atomicLogoStat = await fs.stat(atomicLogoPath);
const atomicLogo = await fs.readFile(atomicLogoPath);
const citizenNeedsWorker = await fs.readFile(citizenNeedsWorkerPath, 'utf8');
const citizenNeedsWorkerConfig = await fs.readFile(citizenNeedsWorkerConfigPath, 'utf8');
const inductionPage = await fs.readFile(inductionPagePath, 'utf8');
const quantumTreeControlPage = await fs.readFile(quantumTreeControlPagePath, 'utf8');
const quantumTreeControlScript = await fs.readFile(quantumTreeControlScriptPath, 'utf8');
const quantumTreeSettingsEndpoint = await fs.readFile(quantumTreeSettingsEndpointPath, 'utf8');
const quantumTreeSettingsData = JSON.parse(await fs.readFile(quantumTreeSettingsDataPath, 'utf8'));
const quantumTreeAudioStat = await fs.stat(quantumTreeAudioPath);
const pages = await Promise.all(pagePaths.map(async (pagePath) => ({
  pagePath,
  source: await fs.readFile(pagePath, 'utf8'),
})));
const televisionCssTokenPages = await Promise.all(televisionCssTokenPagePaths.map(async (pagePath) => ({
  pagePath,
  source: await fs.readFile(pagePath, 'utf8'),
})));
const globeScriptPages = await Promise.all(globeScriptPagePaths.map(async (pagePath) => ({
  pagePath,
  source: await fs.readFile(pagePath, 'utf8'),
})));
const sharedNavigationPages = await Promise.all(sharedNavigationPagePaths.map(async (pagePath) => ({
  pagePath,
  source: await fs.readFile(pagePath, 'utf8'),
})));
const adaptiveEnvironmentPages = await Promise.all(adaptiveEnvironmentPagePaths.map(async (pagePath) => ({
  pagePath,
  source: await fs.readFile(pagePath, 'utf8'),
})));
const aboutLinkPages = await Promise.all(aboutLinkPagePaths.map(async (pagePath) => ({
  pagePath,
  source: await fs.readFile(pagePath, 'utf8'),
})));
const singleShellNavigationPages = await Promise.all(singleShellNavigationPagePaths.map(async (pagePath) => ({
  pagePath,
  source: await fs.readFile(pagePath, 'utf8'),
})));
const globalNavigationPages = await Promise.all(globalNavigationPagePaths.map(async (pagePath) => ({
  pagePath,
  source: await fs.readFile(pagePath, 'utf8'),
})));

const expectedCacheToken = `music-tv-${createHash('sha256').update(controller).digest('hex').slice(0, 12)}`;
const expectedEmdrThreeArtToken = `emdr-three-${createHash('sha256').update(emdrThreeArt).digest('hex').slice(0, 12)}`;
const expectedEmdrShaderToken = `emdr-shader-${createHash('sha256').update(emdrShader).digest('hex').slice(0, 12)}`;
const expectedGlobeCacheToken = `globe-${createHash('sha256').update(globeController).digest('hex').slice(0, 12)}`;
const expectedCssCacheToken = `music-tv-css-${createHash('sha256').update(televisionCss).digest('hex').slice(0, 12)}`;
const expectedMusicTrackCatalogueToken = `music-track-catalogue-${createHash('sha256').update(musicTrackCatalogue).digest('hex').slice(0, 12)}`;
const expectedProgrammeToken = `programme-guide-${createHash('sha256').update(programmeGuide).digest('hex').slice(0, 12)}`;
const expectedProgrammeCssToken = `programme-guide-css-${createHash('sha256').update(programmeGuideCss).digest('hex').slice(0, 12)}`;
const expectedBroadcastScheduleToken = `broadcast-schedule-${createHash('sha256').update(broadcastScheduleSource).digest('hex').slice(0, 12)}`;
const expectedAdaptiveCatalogueToken = `music-video-catalogue-${createHash('sha256').update(adaptiveCatalogueSource).digest('hex').slice(0, 12)}`;
const expectedRadioStationTensorToken = `radio-stations-${createHash('sha256').update(radioStationTensorSource).digest('hex').slice(0, 12)}`;
const expectedRealtimeVoiceToken = `realtime-voice-${createHash('sha256').update(realtimeVoiceController).digest('hex').slice(0, 12)}`;
const expectedRealtimeVoiceCssToken = `realtime-voice-css-${createHash('sha256').update(realtimeVoiceCss).digest('hex').slice(0, 12)}`;
const expectedMantraSamplerToken = `mantra-sampler-${createHash('sha256').update(mantraSampler).digest('hex').slice(0, 12)}`;
const expectedMantraSamplerCssToken = `mantra-sampler-css-${createHash('sha256').update(mantraSamplerCss).digest('hex').slice(0, 12)}`;
const expectedMantraAudioFxToken = `mantra-audio-fx-${createHash('sha256').update(mantraAudioFx).digest('hex').slice(0, 12)}`;
const expectedMantraStudioToken = `mantra-studio-${createHash('sha256').update(mantraStudioScript).digest('hex').slice(0, 12)}`;
const expectedMantraVoiceDspToken = `mantra-voice-dsp-${createHash('sha256').update(mantraVoiceDsp).digest('hex').slice(0, 12)}`;
const expectedMantraStudioCssToken = `mantra-studio-css-${createHash('sha256').update(mantraStudioCss).digest('hex').slice(0, 12)}`;
const expectedStreamCatalogueToken = `stream-catalogue-${createHash('sha256').update(streamCatalogue).digest('hex').slice(0, 12)}`;
const expectedStreamControllerToken = `stream-controller-${createHash('sha256').update(streamController).digest('hex').slice(0, 12)}`;

const rolloverFunctionSource = controller.match(
  /  async function synchronizeBroadcastRollover\(previousProgrammeInstanceId = ""\) \{[\s\S]*?\n  \}(?=\n\n  function discardPreloadedMusicVideo)/
)?.[0];
requireCondition(rolloverFunctionSource, 'the shared-video rollover function cannot be exercised');
const runRolloverHarness = new Function(`
  return async function runRolloverHarness() {
    let simulatedNow = 0;
    let stateReads = 0;
    let synchronizeCalls = 0;
    let broadcastChannelId = "videos-inner-planes";
    let broadcastRolloverPromise = null;
    let broadcastRolloverFromInstanceId = "";
    const BROADCAST_ROLLOVER_WAIT_MS = 5000;
    const BROADCAST_ROLLOVER_POLL_MS = 80;
    const document = { body: { dataset: {} } };
    const previousState = { channelId: broadcastChannelId, programmeInstanceId: "programme-a" };
    const nextState = { channelId: broadcastChannelId, programmeInstanceId: "programme-b" };
    const window = {
      performance: { now: () => simulatedNow },
      IAMBroadcastClock: {
        stateAt() {
          stateReads += 1;
          return stateReads < 3 ? previousState : nextState;
        },
      },
    };
    function wait(ms) {
      simulatedNow += ms;
      return Promise.resolve();
    }
    async function synchronizeBroadcastPlayback() {
      synchronizeCalls += 1;
      return nextState;
    }
    ${rolloverFunctionSource}
    const results = await Promise.all([
      synchronizeBroadcastRollover(previousState.programmeInstanceId),
      synchronizeBroadcastRollover(previousState.programmeInstanceId),
    ]);
    return { results, stateReads, synchronizeCalls, dataset: document.body.dataset };
  };
`)();
const rolloverHarness = await runRolloverHarness();
requireCondition(rolloverHarness.results.every((state) => state?.programmeInstanceId === 'programme-b'), 'the rollover wait did not resolve to the next programme');
requireCondition(rolloverHarness.stateReads === 3, `the rollover wait read the live clock ${rolloverHarness.stateReads} times instead of polling to the next programme`);
requireCondition(rolloverHarness.synchronizeCalls === 1, 'simultaneous ended and scheduled handoffs can switch the next programme twice');
requireCondition(rolloverHarness.dataset.broadcastRolloverState === 'complete', 'the rollover wait did not publish a complete diagnostic state');
const directRadioDiagnosticsSource = controller.match(
  /  function bindDirectRadioPlaybackDiagnostics\(audio, source\) \{[\s\S]*?\n  \}(?=\n\n  function destroyContinuationHls)/
)?.[0];
requireCondition(directRadioDiagnosticsSource, 'the direct-stream diagnostic function cannot be exercised');
const runDirectRadioResumeHarness = new Function(`
  return function runDirectRadioResumeHarness() {
    const document = { body: { dataset: {}, classList: { contains: () => true } } };
    const clearedTimeouts = [];
    let intervalCallback = null;
    const window = {
      clearTimeout: (timer) => { if (timer) clearedTimeouts.push(timer); },
      setTimeout: () => 41,
      setInterval: (callback) => { intervalCallback = callback; return 73; },
    };
    class FakeAudio {
      constructor() {
        this.currentTime = 0;
        this.paused = false;
        this.error = null;
        this.listeners = new Map();
      }
      addEventListener(type, listener) { this.listeners.set(type, listener); }
      removeEventListener(type) { this.listeners.delete(type); }
      emit(type) { this.listeners.get(type)?.(); }
      pause() { this.paused = true; }
      load() {}
      play() { this.paused = false; return Promise.resolve(); }
    }
    const audio = new FakeAudio();
    const source = "https://example.test/live.mp3";
    let continuationAudio = audio;
    let continuationAudioSource = source;
    let continuationDecision = null;
    let broadcastChannelId = "radio-champagne-bohemia";
    let radioRecoveryTimer = 0;
    let radioBufferMonitor = 0;
    let radioPlaybackCleanup = null;
    let radioWaitingCount = 0;
    let radioStalledCount = 0;
    let radioRecoveryCount = 0;
    let radioLastRecoveryAt = 0;
    const RADIO_DIRECT_STALL_MS = 6000;
    const clearRadioPlaybackDiagnostics = () => {};
    const updateRadioBufferDiagnostics = () => 0;
    const fallbackStationFor = () => null;
    const startScheduledRadioFallback = () => Promise.resolve();
    ${directRadioDiagnosticsSource}
    bindDirectRadioPlaybackDiagnostics(audio, source);
    audio.emit("playing");
    audio.emit("waiting");
    const pendingTimer = radioRecoveryTimer;
    audio.currentTime = 1;
    intervalCallback();
    return {
      pendingTimer,
      recoveryTimer: radioRecoveryTimer,
      playbackState: document.body.dataset.radioPlaybackState,
      clearedTimeouts,
      waitingCount: radioWaitingCount,
    };
  };
`)();
const directRadioResumeHarness = runDirectRadioResumeHarness();
requireCondition(directRadioResumeHarness.pendingTimer === 41, 'a direct-stream waiting event did not schedule its guarded reconnect');
requireCondition(directRadioResumeHarness.recoveryTimer === 0 && directRadioResumeHarness.clearedTimeouts.includes(41), 'resumed direct-stream advancement left a stale reconnect armed');
requireCondition(directRadioResumeHarness.playbackState === 'playing', 'resumed direct-stream advancement remained latched in buffering');
requireCondition(directRadioResumeHarness.waitingCount === 1, 'the direct-stream recovery diagnostic lost its waiting event count');
const expectedShellControllerToken = `adaptive-env-stream-${createHash('sha256').update(shellController).digest('hex').slice(0, 12)}`;
const expectedAdaptiveEnvironmentToken = `adaptive-env-${createHash('sha256').update(adaptiveEnvironment).digest('hex').slice(0, 12)}`;
const expectedAboutControllerToken = `about-briefing-${createHash('sha256').update(aboutController).digest('hex').slice(0, 12)}`;
const expectedFrameContextToken = `music-tv-frame-${createHash('sha256').update(frameContext).digest('hex').slice(0, 12)}`;
const explicitSelectionMarker = 'params.get("selected_track_id")';
const syncCallPosition = controller.lastIndexOf('syncSelectedTrackCopy();');
const introCallPosition = controller.lastIndexOf('runIntro();');
const roomOpenPosition = controller.indexOf('document.body.classList.add("television-room-open");');
const pointerCountdownPosition = controller.indexOf('startReactionWalletPointerUnlockCountdown();');
const settlingWalletRule = televisionCss.match(/body\.television-wallet-settling \.adaptive-television-reaction-wallet(?:\[data-wallet-view="closed"\])?,[\s\S]*?\{([\s\S]*?)\}/)?.[1] ?? '';
const safariLiveTextRule = televisionCss.match(/\.adaptive-television-player video,\s*\.adaptive-television-sex-ed-episode,[\s\S]*?\.jbh-ethics__video\s*\{([\s\S]*?)\}/)?.[1] ?? '';
const safariFullscreenLiveTextRule = televisionCss.match(/\.site-shell:fullscreen,\s*\.site-shell:-webkit-full-screen,\s*body\.television-is-fullscreen \.site-shell\s*\{([\s\S]*?)\}/)?.[1] ?? '';
const walletOnboardingWelcomeRule = televisionCss.match(/\.adaptive-television-wallet-onboarding__welcome\s*\{([\s\S]*?)\}/)?.[1] ?? '';
const nowPlayingCssStart = televisionCss.indexOf('/* Fixed primary wallet with a quiet, readable programme ticker. */');
const nowPlayingCss = televisionCss.slice(
  nowPlayingCssStart,
  televisionCss.indexOf('.adaptive-television-wallet-category {', nowPlayingCssStart)
);
const indexPage = pages.find(({ pagePath }) => pagePath === path.join(IAM_DIR, 'index.html'))?.source || '';
const emdrThreeArtMatch = indexPage.match(/emdr-three-art\.js\?v=([^"']+)/);
const emdrShaderMatch = indexPage.match(/emdr-shader\.js\?v=([^"']+)/);
requireCondition(emdrThreeArtMatch?.[1] === expectedEmdrThreeArtToken, `the Stellar artwork token does not match ${expectedEmdrThreeArtToken}`);
requireCondition(emdrShaderMatch?.[1] === expectedEmdrShaderToken, `the EMDR shader token does not match ${expectedEmdrShaderToken}`);
const expectedNeoToken = `emdr-neo-${createHash('sha256').update(emdrNeo).digest('hex').slice(0, 12)}`;
for (const neoEntry of ['index.html', 'index-alt.html']) {
  const markup = await fs.readFile(path.join(IAM_DIR, neoEntry), 'utf8');
  requireCondition(markup.includes(`emdr-neo.js?v=${expectedNeoToken}`), `${neoEntry} does not reference the current Neo renderer`);
}

requireCondition(controller.includes(explicitSelectionMarker), 'the home controller no longer reads selected_track_id from the URL');
requireCondition(indexPage.includes(`programme-guide.css?v=${expectedProgrammeCssToken}`), 'the live I AM app Program stylesheet cache token is stale');
requireCondition(indexPage.includes(`programme-guide.js?v=${expectedProgrammeToken}`), 'the live I AM app Program controller cache token is stale');
requireCondition(indexPage.includes(`music-track-catalogue-v1.js?v=${expectedMusicTrackCatalogueToken}`), 'the live I AM app shared music catalogue cache token is stale');
requireCondition(indexPage.indexOf('music-track-catalogue-v1.js') < indexPage.indexOf('adaptive-environment-television.js'), 'the shared music catalogue no longer loads before the television runtime');
requireCondition(controller.includes('Array.isArray(window.IAMTrackCatalogue?.tracks)') && controller.includes('window.IAMTrackCatalogue.tracks.map((track) => ({ ...track }))'), 'the television runtime no longer reads the shared music catalogue');
requireCondition(indexPage.includes('class="adaptive-television-program-button"') && indexPage.includes('data-program-open') && indexPage.includes('>PROGRAM</button>'), 'the Music wallet no longer exposes the uppercase Program control');
requireCondition(indexPage.includes('class="adaptive-television-home-program-button"') && indexPage.includes('>program</button>'), 'the primary wallet no longer exposes the lowercase one-click program pill');
requireCondition(indexPage.includes('data-wallet-category="video" data-wallet-tooltip="tv" aria-label="TV — open television options"') && indexPage.includes('src="a s s e t s/TV icon.png?v=tv-wallet-1"') && !indexPage.includes('data-wallet-tooltip="mix"'), 'the wallet no longer exposes the approved tv label and icon');
requireCondition((indexPage.match(/data-program-mode="(?:videos|parties|radio)"/g) || []).length === 3, 'the Program popup no longer exposes contextual Videos, Parties and Radio guides');
requireCondition(indexPage.includes('data-program-channel-rail') && indexPage.includes('data-program-history') && indexPage.includes('data-program-channels'), 'the Program popup has lost its live cards, video history or Explore Channels route');
requireCondition((indexPage.match(/data-zone="(?:local|Australia\/Sydney|America\/Los_Angeles|Europe\/Madrid)"/g) || []).length === 4, 'the Program popup no longer exposes Local, Sydney, Los Angeles and Ibiza time');
requireCondition(programmeGuideCss.includes('top: var(--program-top-inset);') && programmeGuideCss.includes('bottom: var(--program-top-inset);'), 'the Program casing no longer keeps an even full-height browser margin');
requireCondition(programmeGuideCss.includes('max-height: calc(100dvh - (var(--program-top-inset) * 2));'), 'the Program casing can no longer use the full readable browser height');
requireCondition(programmeGuideCss.includes('body.television-program-open .adaptive-television-reaction-wallet {') && programmeGuideCss.includes('visibility: hidden;'), 'the primary wallet can still compete with the focused Program destination');
requireCondition(programmeGuideCss.includes('grid-auto-columns: minmax(240px, 22.5%);') && programmeGuideCss.includes('overflow-x: auto;') && programmeGuideCss.includes('scroll-snap-type: x proximity;'), 'the Program channel cards no longer present four readable cards with a navigable fifth');
requireCondition(programmeGuideCss.includes('font: 650 15px/1.2 var(--program-sans);') && programmeGuideCss.includes('font: 450 13px/1.2 var(--program-sans);') && programmeGuideCss.includes('font: italic 450 13px/1.15 var(--program-editorial);'), 'the Program card and schedule copy has fallen below the approved readable scale');
requireCondition(programmeGuideCss.includes('.program-scroll {') && programmeGuideCss.includes('min-height: 0;') && programmeGuideCss.includes('overflow-y: auto;'), 'the Program schedule no longer scrolls inside its fixed casing');
requireCondition(programmeGuideCss.includes('justify-content: center;') && programmeGuideCss.includes('min-height: 36px;'), 'the More / View 24 Hours label is no longer vertically centred');
requireCondition(programmeGuideCss.includes('border: 1px solid rgba(255, 255, 255, 0.22);') && programmeGuideCss.includes('color: rgba(255, 255, 255, 0.62);') && programmeGuideCss.includes('text-transform: uppercase;'), 'the Program control no longer matches the neutral Music-button casing and typography');
requireCondition(programmeGuideCss.includes('.adaptive-television-program-button:hover,') && programmeGuideCss.includes('background: rgba(255, 255, 255, 0.08);') && !programmeGuideCss.includes('border: 1px solid rgba(173, 255, 118, 0.55);'), 'the Program control has lost its standard neutral rollover or regained green emphasis');
requireCondition(walletOnboardingWelcomeRule.includes('font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;') && walletOnboardingWelcomeRule.includes('font-size: clamp(18px, 2vw, 30px);') && walletOnboardingWelcomeRule.includes('font-weight: 300;'), 'the multilingual wallet welcome no longer preserves its approved Helvetica Neue Light typography and size');
requireCondition(televisionCss.includes('.adaptive-television-home-program-button,\n.adaptive-television-sex-ed-link {') && televisionCss.includes('display: grid;') && televisionCss.includes('height: 21px;') && televisionCss.includes('margin-top: 6px;') && televisionCss.includes('place-items: center;') && televisionCss.includes('font: 400 10px/1 "Helvetica Neue", Helvetica, Arial, sans-serif;') && televisionCss.includes('text-transform: lowercase;'), 'the one-click program control no longer shares the exact sex-ed pill casing and typography');
requireCondition(televisionCss.includes('.adaptive-television-home-program-button {') && televisionCss.includes('width: 56px;') && televisionCss.includes('padding: 0;') && televisionCss.includes('.adaptive-television-sex-ed-link {\n  width: 46px;'), 'the program pill is no longer only ten pixels longer than the otherwise identical sex-ed pill');
requireCondition(programmeGuide.includes(`fetch("broadcast-schedule-v1.json?v=${expectedBroadcastScheduleToken}"`) && programmeGuide.includes('cache: "no-store"'), 'the Program popup no longer reads the content-versioned live no-cache broadcast schedule');
requireCondition(programmeGuide.includes(`fetch("adaptive-music-video-catalogue-v1.11.json?v=${expectedAdaptiveCatalogueToken}"`) && programmeGuide.includes(`fetch("radio-station-tensor-notion-export-v1.0.json?v=${expectedRadioStationTensorToken}"`), 'the Videos, Parties and Radio guides no longer read content-versioned canonical catalogues');
requireCondition(controller.includes(`fetch("adaptive-music-video-catalogue-v1.11.json?v=${expectedAdaptiveCatalogueToken}"`) && controller.includes(`fetch("radio-station-tensor-notion-export-v1.0.json?v=${expectedRadioStationTensorToken}"`), 'the television runtime no longer reads content-versioned canonical catalogues');
requireCondition(programmeGuide.includes('window.IAMCueSheet?.metadataAt?.(trackId, 0)'), 'the Program schedule no longer resolves playback-catalogue metadata before using the Universal Mind fallback');
const runtimeTrackMetadata = new Map(Array.from(musicTrackCatalogue.matchAll(/\{ id: "([^"]+)", artist: "([^"]+)", title: "([^"]+)"/g))
  .map((match) => [match[1], { artist: match[2], title: match[3] }]));
const safetyCushionSchedule = broadcastSchedule.channels
  .find((channel) => channel.id === 'video-safety-cushion')?.schedule || [];
requireCondition(safetyCushionSchedule.length === 21, 'the Safety Cushion schedule no longer contains its complete 21-video programme');
safetyCushionSchedule.forEach(({ track_id: trackId }) => {
  const metadata = runtimeTrackMetadata.get(trackId);
  requireCondition(metadata?.artist && metadata.artist !== 'Universal Mind' && metadata?.title, `Safety Cushion track ${trackId} has no canonical artist/title metadata`);
});
requireCondition(programmeGuide.includes('window.IAMBroadcastClock?.nowMs?.()'), 'Program is no longer aligned to the shared live clock');
requireCondition(!indexPage.includes('data-clock-source') && !indexPage.includes('LIVE CLOCK') && !programmeGuide.includes('data-clock-source') && programmeGuide.includes('live.textContent = "LIVE";') && !programmeGuide.includes('LIVE RADIO'), 'the Program guide has regained internal clock jargon or lost its consistent LIVE label');
requireCondition(programmeGuide.includes('activeMode === "videos" ? 24 : (programmeMode ? 12 : (expanded ? 24 : 6))') && programmeGuide.includes('previousEvents(currentChannel, nowMs, 3)') && programmeGuide.includes('(television || window).IAMSexEdProgramme?.openShelf?.()'), 'Program no longer supports the video day view, complete Comedy wheel, on-demand Sex-Ed catalogue, Just Played history and 6-to-24-hour live guides');
requireCondition(programmeGuide.includes('previewStart + 10') && programmeGuide.includes('window.IAMStreamController?.attach?.(video'), 'live cards no longer provide the bounded ten-second Stream preview');
requireCondition(programmeGuide.includes('return window.IAMMusicChannels?.programmeItems?.(mode) || [];') && programmeGuide.includes('const liveItems = liveProgrammeItems(activeMode);') && controller.includes('programmeItems(mode = musicChannelMode)'), 'Program cards no longer receive the canonical live room metadata');
requireCondition(programmeGuide.includes('state.activeItemId || document.body.dataset.musicChannelItem') && programmeGuide.includes('activeRooms[activeMode] = roomIdForChannel(activeItemChannel);'), 'the main-wallet Program entry can forget the room that is visibly playing');
requireCondition(controller.includes('const liveItems = musicItems(mode)') && programmeGuide.includes('renderTimer = window.setInterval(() =>') && programmeGuide.includes('renderCards();\n      renderSchedule();'), 'Program cards can go stale instead of following the same live clock as the schedule');
requireCondition(controller.includes('async function synchronizeBroadcastRollover(previousProgrammeInstanceId = "")'), 'shared Videos no longer wait for the broadcast clock to roll before changing programme');
requireCondition(controller.includes('state.programmeInstanceId !== previousInstanceId') && controller.includes('await wait(BROADCAST_ROLLOVER_POLL_MS);'), 'shared Videos can retry only the ended programme instead of polling for the next one');
requireCondition(controller.includes('synchronizeBroadcastRollover(state.programmeInstanceId).catch((error) => {'), 'the scheduled video handoff no longer waits for the next programme instance');
requireCondition(controller.includes('document.body.dataset.broadcastProgrammeInstanceId || musicHandoffProgrammeInstanceId'), 'an ended shared video can no longer enter the rollover-safe continuation path while Shop is open');
requireCondition(controller.includes('if (track.id !== scheduledTrack.id || programmeChanged)') && controller.includes('"same_track_programme_rollover"'), 'consecutive programmes using the same video can stop instead of explicitly restarting');
requireCondition(programmeGuide.includes('(television || window).IAMMusicChannels?.openChannels?.(activeMode)') && controller.includes('openChannels(mode = musicChannelMode)'), 'Program no longer returns to the full visual channel explorer');
requireCondition(programmeGuide.includes('(television || window).IAMMusicChannels?.setMode?.(activeMode);') && programmeGuide.includes('joinRequest = (television || window).IAMMusicChannels?.joinBroadcast?.(channelId);') && programmeGuide.includes('closeProgram(null, { restoreFocus: false });'), 'Enter Live no longer joins the inspected Videos, Parties or Radio room and closes Program into playback');
requireCondition(programmeGuide.includes('programPanel.addEventListener("click", (event) => event.stopPropagation());'), 'using Program can once again collapse the Music wallet underneath it');
requireCondition(controller.includes('const programOpenButtons = Array.from(document.querySelectorAll("[data-program-open]"));') && controller.includes('button.addEventListener("click", () => closeMusicShelf(false), true);'), 'Program no longer closes the Videos, Parties or Radio shared-channels overlay before opening');
requireCondition(controller.includes('document.body.classList.contains("television-program-open")') && controller.includes('window.IAMProgrammeGuide?.close?.(null, { restoreFocus: false });'), 'opening the Videos, Parties or Radio shared-channels overlay no longer closes Program first');
requireCondition(shellController.includes('function bindStandaloneAboutNavigation()'), 'the shared navigation no longer forces About into a complete top-level document');
requireCondition(shellController.includes('window.top.location.href = url.href;'), 'embedded global navigation can no longer escape to the complete About page');
requireCondition(shellController.includes('document.body.classList.contains("television-room-open")'), 'About can still bypass the persistent television page layer');
requireCondition(shellController.includes('currentParams.get("musicTelevisionFrame") === "1"'), 'About links inside the television page layer no longer preserve the continuous environment');
requireCondition(shellController.includes('window.__iamMusicTelevisionFrame === true'), 'About loses its television-frame identity after cleaning routing parameters');
requireCondition(shellController.includes('url.searchParams.set("musicTelevisionFrame", "1");'), 'About cannot remain inside the playing television frame during internal navigation');
requireCondition(adaptiveEnvironment.includes('const standalonePages = new Set(["about.html"]);'), 'About is no longer classified as a standalone destination');
requireCondition(!adaptiveEnvironment.match(/const framePages = new Set\([^;]*about\.html/), 'About can still be rendered inside the undersized adaptive frame');
requireCondition(adaptiveEnvironment.includes('!standalonePages.has(pageName)'), 'standalone destinations are no longer recognised by shared navigation');
requireCondition(adaptiveEnvironment.includes('const isCurrentPageLink = url.pathname === currentUrl.pathname && !url.search && !url.hash;') && adaptiveEnvironment.includes('if (isCurrentPageLink) {\n        event.preventDefault();\n        closeGlobalNav();\n        return;\n      }'), 'the active navigation destination can still create an undersized nested frame');
requireCondition(aboutController.includes('window.top.location.replace(routingUrl.href);'), 'a framed About page can no longer promote itself to the full browser window');
requireCondition(aboutController.includes('const musicTelevisionFrame = window.self !== window.top'), 'About no longer distinguishes the persistent television frame from broken generic frames');
requireCondition(aboutController.includes('window.__iamMusicTelevisionFrame = true;'), 'About no longer retains television continuity after cleaning its URL');
requireCondition(aboutController.includes('const invalidEmbeddedRoute = !musicTelevisionFrame'), 'About can still escape the active television player');
requireCondition(aboutController.includes('["adaptiveFrame", "musicTelevisionFrame", "aboutTopLevel"]'), 'About no longer removes its temporary routing parameters');
requireCondition(musicTrackCatalogue.includes('id: "the-prodigy-everybody-in-the-place"'), 'the Prodigy track is missing from the shared television catalogue');
requireCondition(controller.includes('document.body.dataset.adaptiveTrackId = track.id;'), 'the resolved track is not exposed for staging verification');
requireCondition(!controller.includes('const DEFAULT_TRACK_ID = "madonna-frozen";'), 'the no-check-in experience still defaults to Madonna - Frozen');
requireCondition(controller.includes('const NO_CHECKIN_RANDOM_EXCLUDED_TRACK_IDS = new Set(["madonna-frozen"]);'), 'Madonna - Frozen has not been removed from the no-check-in random pool');
requireCondition(controller.includes('function resolveRandomNoCheckinTrack()'), 'the no-check-in experience has no random song resolver');
requireCondition(controller.includes('function beginTopLevelCheckIn(link)'), 'repeat check-in no longer has a dedicated top-level handoff');
requireCondition(controller.includes('document.body.dataset.repeatCheckinHandoff = "top-level";'), 'repeat check-in does not expose its hard handoff for browser verification');
requireCondition(controller.includes('["adaptiveFrame", "musicTelevisionFrame", "navigationShell"].forEach'), 'repeat check-in can retain stale frame routing parameters');
requireCondition(controller.includes('stopTelevisionMedia();\n    window.location.assign(destination.href);'), 'repeat check-in does not stop the current programme before replacing the television shell');
requireCondition(/if \(navItemName === "check-in"\)[\s\S]*?openInVideoPageLayer\(link\);/.test(controller), 'opening Check In must retain the television while the visitor browses the form');
requireCondition(!controller.includes('stopBroadcastProgrammeTicker();') && controller.includes('setSoundResearchEnabled(false, { persist: false });'), 'the hard media stop can throw before repeat check-in navigation or leave Sound Research playing');
requireCondition(!controller.includes('iamRepeatCheckinResumeV1') && !controller.includes('resumeTelevisionAfterRepeatCheckIn'), 'repeat check-in can still enter Music Television without the existing expand-room click');
requireCondition(controller.includes('function openRoom(event)') && controller.includes('requestViewingFullscreen(video);\n    playLocalVideo(video);'), 'the existing expand-room click no longer owns fullscreen and playback together');
requireCondition(controller.includes('candidate.presentation !== "live_dj_set"') && controller.includes('!candidate.cuePoints'), 'the no-check-in random pool can include long-form DJ sets or programmes');
requireCondition(controller.includes('candidate.id !== lastTrackId'), 'the no-check-in random pool can immediately repeat the previous song');
requireCondition(controller.includes('resolvedSelectionSource = "no_checkin_random";'), 'the no-check-in random source is not exposed for browser verification');
requireCondition(controller.includes('resolvedSelectionSource = "stored_checkin";'), 'a stored check-in selection can no longer remain authoritative');
requireCondition(controller.includes('function assignedNoCheckinContinuationFormat()'), 'the no-check-in journey has no extended-session format assignment');
requireCondition(controller.includes('if (draw < .8) return "parties";') && controller.includes('if (draw < .9) return "radio";') && controller.includes('return "videos";'), 'the no-check-in continuation no longer follows the existing 80/10/10 Parties, Radio and Videos policy');
requireCondition(controller.includes('selectedRoom === "safety-cushion" ? "videos" : assignedFormat'), 'Safety Cushion can escape its Videos-only continuation rule');
requireCondition(controller.includes('selectionSource = "no_checkin_80_10_10";'), 'the no-check-in continuation source is not exposed for browser verification');
requireCondition(controller.includes('const fallbackFormats = selectedRoom === "safety-cushion"') && controller.includes('[selectedFormat, ...["parties", "radio", "videos"].filter'), 'a no-check-in continuation cannot recover through another ready live format');
requireCondition(controller.includes('await openBroadcastEntry(sharedChannel, { source: "automatic_continuation" });'), 'the no-check-in session no longer opens the existing live-channel invitation after the video');
requireCondition(controller.includes('function showRecommendationUnavailable()'), 'selector failures can silently present the default track again');
requireCondition(!controller.includes('useRecommendationFallback'), 'selector failures still use a default-track fallback');
requireCondition(globeController.includes('const persistedSelection = persistMusicTelevisionSelection(selection);'), 'the check-in pipeline does not validate persisted selector output');
requireCondition(globeController.includes('request_nonce: createMusicSelectionRequestNonce(),'), 'fresh selector requests have lost their privacy-safe rotation nonce');
requireCondition(globeController.includes('const isAdaptiveFrame = currentParams.get("adaptiveFrame") === "1";'), 'embedded repeat check-ins no longer detect their frame context');
requireCondition(globeController.includes('(isAdaptiveFrame || isMusicTelevisionFrame)'), 'embedded repeat check-ins no longer return to the top-level homepage');
requireCondition(!globeController.includes('if (window.location.hostname === "staging.universalmind.tv") return null;'), 'staging can still turn selector errors into a successful default-track result');
requireCondition(syncCallPosition >= 0 && introCallPosition > syncCallPosition, 'track copy must resolve before the animated intro starts');
requireCondition(controller.includes('const REACTION_WALLET_POINTER_LOCK_MS = 10000;'), 'the flower wallet no longer ignores mouse activation for a full ten seconds');
requireCondition(controller.includes('const REACTION_WALLET_POINTER_MOVE_PX = 2;'), 'the flower wallet no longer requires physical pointer travel');
requireCondition(controller.includes('armReactionWalletPointerLock(event);'), 'room expansion no longer records the pointer position while arming the lock');
requireCondition(roomOpenPosition >= 0 && pointerCountdownPosition > roomOpenPosition, 'the ten-second mouse lock must begin only after the room becomes visibly open');
requireCondition(controller.includes('document.body.classList.add("television-wallet-pointer-locked");'), 'room expansion no longer locks the stylesheet hover state');
requireCondition(controller.includes('document.body.classList.remove("television-wallet-pointer-locked");'), 'the stylesheet hover lock no longer releases after ten seconds');
requireCondition(controller.includes('openReactionWalletFromPointerMove(event);'), 'the flower wallet no longer checks the new pointer coordinates before opening');
requireCondition(controller.includes('const physicalDistance = Math.hypot('), 'the flower wallet no longer distinguishes real movement from Safari layout events');
requireCondition(controller.includes('reactionWallet?.addEventListener("focusin", () => {\n    setAudioWalletInteracting(true);\n  });'), 'passive focus can open the flower wallet again');
requireCondition(controller.includes('reactionWalletTrigger?.addEventListener("click", openReactionWalletFromTrigger, true);'), 'keyboard click activation no longer opens the flower immediately');
requireCondition(controller.includes('if (!document.body.classList.contains("television-room-open")) return;'), 'the room launch gesture can open the flower before the room is visibly open');
requireCondition(controller.includes('hasOpened = true;\n    setReactionWalletOpen(false);\n    armReactionWalletPointerLock(event);'), 'room expansion no longer resets the wallet to the single closed flower');
requireCondition(settlingWalletRule.includes('pointer-events: auto !important;'), 'the settling animation blocks deliberate flower clicks');
requireCondition(televisionCss.includes('body:not(.television-wallet-pointer-locked) .adaptive-television-reaction-wallet:not([data-wallet-view="closed"]):hover'), 'the stylesheet hover state no longer respects the ten-second lock and closed wallet state');
requireCondition(!/\.adaptive-television-reaction-wallet:(?:hover|focus-within)/.test(televisionCss), 'passive hover or focus can expand an empty closed wallet');
requireCondition(!/^\s*\.adaptive-television-reaction-wallet:(?:hover|focus-within)/m.test(televisionCss), 'an ungated stylesheet hover path can still open the flower early');
requireCondition(!/^\s*\.adaptive-television-reaction-wallet\[data-wallet-view="closed"\]:(?:hover|focus-within)/m.test(televisionCss), 'a later wallet hierarchy rule can still expand the closed flower during the ten-second lock');
requireCondition(televisionCss.includes('body.television-wallet-pointer-locked .adaptive-television-reaction-wallet[data-wallet-view="closed"] .adaptive-television-reaction-trigger'), 'the locked room entry no longer guarantees one visible flower');
requireCondition(televisionCss.includes('body.television-page-view-open .global-nav-trigger,\nbody.television-page-view-open .brand {\n  z-index: 30;\n}'), 'the persistent television navigation is no longer available above framed site pages');
requireCondition(televisionCss.includes('body.television-page-view-open .brand-lockup {\n  display: flex;\n}'), 'framed pages no longer retain the canonical television navigation identity');
requireCondition(frameContext.includes('document.documentElement.dataset.musicTelevisionFrame = "embedded";'), 'framed pages no longer share one early television context marker');
requireCondition(frameContext.includes('destination.searchParams.set("adaptiveFrame", "1");') && frameContext.includes('destination.searchParams.set("musicTelevisionFrame", "1");') && frameContext.includes('destination.searchParams.set("navigationShell", "1");'), 'internal framed navigation no longer preserves the continuous television shell');
requireCondition(frameContext.includes('window.parent.postMessage({ type: "iam:return-to-television" }'), 'framed Home navigation no longer returns to the playing television room');
requireCondition(frameContext.includes('document.documentElement.dataset.adaptiveFrame = "embedded";'), 'framed pages can render a competing local navigation before the television shell appears');
requireCondition(sharedStyles.includes('html[data-adaptive-frame="embedded"] .about-brand,'), 'About can render a competing navigation flower inside the television shell');
requireCondition(scienceCss.includes('html[data-adaptive-frame="embedded"] .science-brand,'), 'Science can render a competing navigation flower inside the television shell');
requireCondition(!scienceController.includes('bindEmbeddedHome'), 'Science still owns a page-specific Home handler instead of the persistent television shell');
requireCondition(controller.includes('if (link.dataset.navItem === "home") {') && controller.includes('returnToTelevisionRoom();'), 'Home no longer returns to the existing playing television room');
requireCondition(controller.includes('url.searchParams.set("navigationShell", "1");'), 'framed destinations can reuse stale page-local navigation markup');
requireCondition(!controller.includes('REACTION_WALLET_OPEN_DELAY_MS'), 'the flower wallet still has an automatic hover timer');
requireCondition(controller.includes('window.IAMNowPlaying = {'), 'the primary wallet has no Now Playing diagnostic state');
requireCondition(controller.includes('hourCycle: "h23"'), 'the Now Playing clock is no longer fixed to local 24-hour time');
requireCondition(controller.includes('openNowPlayingRecommendations'), 'the Now Playing rail no longer opens the active Music shelf');
requireCondition(controller.includes('nowPlayingInteractiveAt = Date.now() + 420;'), 'the opening flower can activate Now Playing during the same pointer gesture');
requireCondition(controller.includes('nowPlaying.setAttribute("aria-hidden", String(!active));'), 'the hidden Now Playing rail remains in the accessibility tree');
requireCondition(controller.includes('nowPlayingResizeObserver = new ResizeObserver(updateNowPlayingOverflow);'), 'the Now Playing rail measures overflow before the wallet settles');
requireCondition(controller.includes('reactionWalletTrigger?.addEventListener("pointerdown", beginReactionWalletOpenGesture, true);'), 'the taller primary wallet can activate a category during its opening pointer gesture');
requireCondition(controller.includes('reactionWallet?.addEventListener("pointerenter", (event) => {') && controller.includes('openReactionWallet();'), 'the wallet can still reveal an empty casing before its hierarchy is populated');
requireCondition(controller.includes('nowPlayingInteractiveAt = Date.now() + 1400;'), 'the primary wallet opening gesture is not guarded for its full expansion transition');
requireCondition(controller.includes('requestedVideoBlend < 99.5'), 'the Now Playing rail no longer reports the visible Fashion layer');
requireCondition(controller.includes('function setNowPlayingTickerView(nextView)'), 'the music and Fashion labels no longer share a rotating ticker slot');
requireCondition(controller.includes('}, 7000);'), 'the quiet Now Playing ticker cadence has changed');
requireCondition(controller.includes('nowPlayingTickerViews[(currentIndex + 1) % nowPlayingTickerViews.length]'), 'the Now Playing ticker cannot rotate through content, Fashion and channel states');
requireCondition(controller.includes('const preserveCadence = nextContentKey === nowPlayingTickerContentKey') && controller.includes('if (preserveCadence) return;'), 'unchanged Radio metadata can reset the ticker before its channel state');
requireCondition(controller.includes('nowPlayingViewport.style.width = stableWidth > 0'), 'the clock and rotating ticker no longer retain a stable centred width');
requireCondition(controller.includes('tickerStatuses.channel = "CHANNEL";'), 'the ticker no longer teaches the active editorial channel');
requireCondition(controller.includes('tickerStatuses.visual = secondaryLabel;') && controller.includes('const secondaryLabel = sexEdProgramme ? "MUSIC" : "FASHION";'), 'the Radio ticker no longer identifies its visible Fashion programme');
requireCondition(controller.includes('"safety-cushion": "Safety Cushion"') && !controller.includes('"safety-cushion": "The Safety Cushion"'), 'Safety Cushion no longer uses the approved two-word channel name');
requireCondition(controller.includes('broadcastState?.channelName || MUSIC_CHANNEL_NAMES[editorialId]'), 'the ticker channel label is no longer metadata-driven');
requireCondition(controller.includes('announceNowPlaying(') && controller.includes('message === nowPlayingAnnouncementText'), 'visual ticker cycling can repeatedly interrupt assistive technology');
requireCondition(televisionCss.includes('.adaptive-television-now-playing.is-overflowing .adaptive-television-now-playing__item.is-active .adaptive-television-now-playing__content'), 'long Now Playing titles no longer receive overflow-only movement');
requireCondition(televisionCss.includes('@media (prefers-reduced-motion: reduce)'), 'the Now Playing movement no longer respects reduced-motion preferences');
requireCondition(nowPlayingCss.includes('.adaptive-television-now-playing__announcement {') && nowPlayingCss.includes('clip-path: inset(50%);'), 'genuine programme changes have no screen-reader-only announcement');
requireCondition(nowPlayingCss.includes('.adaptive-television-now-playing__channel {') && nowPlayingCss.includes('justify-content: flex-start;'), 'channel identity no longer shares the artist and song left edge');
requireCondition(nowPlayingCss.includes('min-width: 72px;') && nowPlayingCss.includes('justify-content: center;'), 'the rotating context label and shorter channel names can make the ticker jump');
requireCondition(nowPlayingCss.includes('width: min(590px, calc(100vw - 48px));'), 'the primary wallet no longer holds the slightly wider Program and Now Playing line');
requireCondition(nowPlayingCss.includes('.adaptive-television-home-program-button {') && nowPlayingCss.includes('width: 56px;') && nowPlayingCss.includes('width: 52px;'), 'the primary-wallet program pill no longer preserves its sex-ed-matched desktop and mobile casing');
requireCondition(nowPlayingCss.includes('margin: 6px 9px 0;') && nowPlayingCss.includes('margin-right: 6px;') && nowPlayingCss.includes('margin-left: 6px;') && !nowPlayingCss.includes('margin: 6px 11px 0 7px;'), 'the programme and sex-ed pill gaps are no longer equal on both sides of their dividers');
requireCondition(nowPlayingCss.includes('min-height: 106px;'), 'the primary wallet no longer holds the approved compact Sex-ed height');
requireCondition(nowPlayingCss.includes('padding: 2px 24px 8px;'), 'the primary wallet no longer holds the approved compact side and lower buffer');
requireCondition(nowPlayingCss.includes('background: rgba(12, 12, 14, 0.1);'), 'the primary wallet casing has not retained its original translucent opacity');
requireCondition(nowPlayingCss.includes('backdrop-filter: none;'), 'the primary wallet casing has regained the rejected dark frosting');
requireCondition(nowPlayingCss.includes('text-align: center;'), 'the Now Playing line is no longer centred');
requireCondition((nowPlayingCss.match(/#54ae32/g) || []).length === 0, 'green has returned to the Now Playing ticker');
requireCondition(nowPlayingCss.includes('.adaptive-television-now-playing__time {') && nowPlayingCss.includes('color: #fff;'), 'the 24-hour clock is no longer white');
requireCondition(nowPlayingCss.includes('.adaptive-television-now-playing__status {') && nowPlayingCss.includes('color: #fff;'), 'Now Playing is no longer white');
requireCondition((nowPlayingCss.match(/font-weight: 400;/g) || []).length >= 2, 'the time and Now Playing label are no longer as light as the active title');
requireCondition(controller.includes('preloadTargetSeconds: 12'), 'fashion no longer preloads toward a twelve-second buffer');
requireCondition(controller.includes('const FASHION_REVEAL_BUFFER_SECONDS = 8;'), 'fashion reveal no longer requires an eight-second buffer floor');
requireCondition(controller.includes('const RADIO_FASHION_REVEAL_BUFFER_SECONDS = 4;') && controller.includes('revealMinimumSeconds: RADIO_FASHION_REVEAL_BUFFER_SECONDS'), 'Radio no longer receives its faster Fashion-first visual handoff');
requireCondition(controller.includes('const resumeOutgoingVideoOnFailure = Boolean(localVideo && !localVideo.paused);') && controller.includes('window.IAMStreamController?.suspend?.(localVideo, "radio_visual_handoff");'), 'the outgoing music stream can still starve a constrained Radio Fashion startup');
requireCondition(controller.includes('window.IAMStreamController?.suspend?.(video, "radio_visual_handoff");') && controller.includes('window.IAMStreamController?.suspend?.(backgroundVideo, "television_room_open");'), 'inactive Fashion and background streams can still compete with Radio visual startup');
requireCondition(controller.includes('const radioFashionPreloadPool = new Map();') && controller.includes('releaseUnusedRadioFashionRunways'), 'Radio Fashion no longer retains only the active or imminent visual');
requireCondition(controller.includes('let radioVisualVideo = null;') && controller.includes('function createRadioVisualVideo(runwayIndex)'), 'Radio no longer owns an independent visual layer beneath public Fashion');
requireCondition(controller.includes('video.dataset.streamPriority = "primary";') && controller.includes('Boolean(radioVisualBroadcastChannelId && radioVisualVideo)'), 'the imminent Radio Fashion visual can still be suspended behind the outgoing music video');
requireCondition(controller.includes('async function joinRadioVisualBroadcastChannel(channelId, options = {})') && controller.includes('await joinRadioVisualBroadcastChannel(state.visualChannelId'), 'Radio can once again replace the public Fashion broadcast layer');
requireCondition(controller.includes('async function synchronizeRadioVisualBroadcastPlayback(forceSeek = false)') && controller.includes('synchronizeBroadcastMedia(radioVisualVideo, targetSeconds'), 'the Radio visual no longer uses the rate-locked controlled rejoin policy');
requireCondition(controller.includes('const radioVisualVisible = Boolean(radioActive && radioRunway && requestedVideoBlend >= 99.5);'), 'Now Playing can still report the paused opening music video at the Radio endpoint');
requireCondition(controller.includes('radioIsActiveProgramme ? "radio-visual" : "music"'), 'the crossfader right endpoint can still resolve to the opening music video during Radio');
requireCondition(!controller.includes('const preloadedEntry = radioFashionPreloadPool.get(nextRunway.assetKey);'), 'public Fashion can still steal a preloaded Radio visual element');
requireCondition(televisionCss.includes('.adaptive-television-radio-visual-video') && televisionCss.includes('body.television-radio-continuation .adaptive-television-fashion-video {\n  z-index: 3;'), 'Radio and public Fashion no longer retain independent stacked visual layers');
requireCondition(safariLiveTextRule.includes('-webkit-user-select: none;') && safariLiveTextRule.includes('user-select: none;') && safariLiveTextRule.includes('-webkit-user-drag: none;') && safariLiveTextRule.includes('-webkit-touch-callout: none;'), 'Safari Live Text can cover the full-screen broadcast media');
requireCondition(safariFullscreenLiveTextRule.includes('-webkit-user-select: none;') && safariFullscreenLiveTextRule.includes('user-select: none;') && safariFullscreenLiveTextRule.includes('-webkit-user-drag: none;') && safariFullscreenLiveTextRule.includes('-webkit-touch-callout: none;'), 'Safari Live Text can reappear on the full-screen viewing root');
requireCondition(televisionCss.includes('padding-top: 5px;'), 'the recommended-channel label can be clipped by the shelf rollover');
requireCondition(controller.includes('firstFallbackMs: 1250'), 'fashion reveal no longer falls to 480p after 1.25 seconds');
requireCondition(controller.includes('secondFallbackMs: 2000'), 'fashion reveal no longer falls progressively to 360p');
requireCondition(controller.includes('window.IAMStreamController?.noteFashionReveal(video);'), 'fashion crossfade telemetry is missing');
requireCondition(televisionCss.includes('transition: opacity 300ms cubic-bezier(0.22, 0.72, 0.18, 1);'), 'fashion crossfade is no longer 300 milliseconds');
requireCondition(controller.includes('const SOUND_RESEARCH_DEFAULT_MAX_VOLUME = 0.055;'), 'the approved 5.5 percent Quantum Tree default ceiling has changed');
requireCondition(controller.includes('const SOUND_RESEARCH_SETTINGS_ENDPOINT = "api/quantum-tree-settings.php";'), 'the Quantum Tree player no longer reads the platform-wide setting');
requireCondition(controller.includes('async function loadSoundResearchSettings()'), 'the Quantum Tree platform setting loader is missing');
requireCondition(!controller.includes('iamQuantumTreePeakVolume'), 'a browser-specific Quantum Tree peak override has returned');
requireCondition(controller.includes('const radioIsAudible = continuationAudio && !continuationAudio.paused'), 'the Quantum Tree layer no longer detects active radio playback');
requireCondition(controller.includes('media: videoIsAudible ? localVideo : (radioIsAudible ? continuationAudio : null),'), 'the Quantum Tree layer no longer selects the audible video or radio source');
requireCondition(controller.includes('"https://streams.radiomast.io/052d2e3c-389c-44cf-a91a-8f5e1854f4c6"'), 'the canonical NTS Poolside Radio Mast mount is missing');
requireCondition((controller.match(/stream_transport: "Buffered HLS scheduler"/g) || []).length === 4, 'the four NTS stations are not all using the buffered scheduler');
requireCondition(controller.includes('id: "worldwide-fm"') && controller.includes('"https://worldwide-fm.radiocult.fm/stream"'), 'the official Worldwide FM closed-beta live relay is missing');
requireCondition(controller.includes('fallback_station_id: "cafe-del-mar-chill"'), 'Worldwide FM no longer declares the approved Café del Mar Chill fallback');
requireCondition(controller.includes('async function startScheduledRadioFallback') && controller.includes('radioRecoveryCount >= 3 && fallbackStationFor(continuationDecision)'), 'scheduled direct-stream fallback no longer covers startup and repeated recovery failures');
requireCondition(controller.includes('const RADIO_SEGMENT_BUFFER_TARGET_SECONDS = 48;') && controller.includes('const RADIO_SEGMENT_CROSSFADE_SECONDS = .035;'), 'the NTS scheduler has lost its local reservoir or gap-masking crossfade');
requireCondition(controller.includes('async function refreshBufferedNtsSegments') && controller.includes('context.decodeAudioData(encoded.slice(0))'), 'NTS segments are no longer fetched and decoded ahead of playback');
requireCondition(controller.includes('scheduleDecodedRadioSegment(player, decoded, segmentUrl);') && controller.includes('audio.dataset.radioTransport = "buffered-hls-scheduler";'), 'the buffered NTS scheduler is no longer attached to the radio audio element');
requireCondition(controller.includes('document.body.dataset.radioRecoveryReason = "segment_buffer_underrun";'), 'buffered NTS playback no longer records a genuine underrun');
requireCondition(controller.includes('bindDirectRadioPlaybackDiagnostics(audio, source);') && controller.includes('const RADIO_DIRECT_STALL_MS = 6000;'), 'generic direct-stream diagnostics have regressed');
requireCondition(controller.includes('const RADIO_READY_BUFFER_SECONDS = 24;') && controller.includes('const RADIO_LIVE_SYNC_SEGMENTS = 4;'), 'the generic HLS radio fallback has lost its safety reservoir');
requireCondition(controller.includes('hlsConfig.liveSyncDurationCount = RADIO_LIVE_SYNC_SEGMENTS') && controller.includes('fragLoadingMaxRetry: 8'), 'the generic HLS radio fallback has lost live-window or retry protection');
const continuationPrimeSource = controller.slice(
  controller.indexOf('async function primeContinuationAudio'),
  controller.indexOf('function selectRadioContinuation')
);
const audioPartyStartSource = controller.slice(
  controller.indexOf('async function startAudioLedPartyAttempt'),
  controller.indexOf('function bestRadioStationForTrack')
);
const audioPartyCoordinatorSource = controller.match(
  /  async function startAudioLedParty\(nextTrack, options = \{\}\) \{[\s\S]*?\n  \}(?=\n\n  async function startAudioLedPartyAttempt)/
)?.[0];
requireCondition(audioPartyCoordinatorSource, 'the scheduled audio-party startup coordinator cannot be exercised');
const runAudioPartyCoordinatorHarness = new Function(`
  return async function runAudioPartyCoordinatorHarness(outcomes) {
    let activeAudioPartyStart = null;
    let audioPartyStartSequence = 0;
    let musicSwitching = false;
    let channelLoadingGeneration = 0;
    let attemptCalls = 0;
    let unavailableCalls = 0;
    let stopCalls = 0;
    const stages = [];
    const document = { body: { dataset: {} } };
    const window = {
      IAMBroadcastClock: {
        stateAt: () => ({
          trackId: "scheduled-party-item",
          programmeInstanceId: "programme-instance-42",
        }),
      },
      setTimeout,
      clearTimeout,
    };
    const AUDIO_PARTY_START_TIMEOUT_MS = 60000;
    const AUDIO_PARTY_MIN_START_TIMEOUT_MS = 12000;
    const AUDIO_PARTY_MAX_START_ATTEMPTS = 2;
    const AUDIO_PARTY_RETRY_DELAY_MS = 0;
    function setAudioPartyStartupStage(stage) { stages.push(stage); }
    function stopContinuationAudioImmediately() { stopCalls += 1; }
    function cancelActiveAudioPartyStart() { return false; }
    function markAudioLedPartyUnavailable(_track, _loading, _error, context) {
      unavailableCalls += 1;
      document.body.dataset.audioPartyStartupExhaustedProgrammeInstanceId = context.programmeInstanceId;
    }
    async function startAudioLedPartyAttempt() {
      const outcome = outcomes[attemptCalls] || "failure";
      attemptCalls += 1;
      if (outcome === "failure") throw new Error("simulated recoverable startup failure");
      return outcome === "success";
    }
    ${audioPartyCoordinatorSource}
    const started = await startAudioLedParty({ id: "scheduled-party-item", audioOnly: true }, {
      broadcastChannelId: "parties-james-bondage",
      channelLoadingGeneration: 7,
    });
    return {
      started,
      attemptCalls,
      unavailableCalls,
      stopCalls,
      stages,
      exhaustedProgrammeInstanceId: document.body.dataset.audioPartyStartupExhaustedProgrammeInstanceId || "",
    };
  };
`)();
const recoveredAudioParty = await runAudioPartyCoordinatorHarness(['failure', 'success']);
requireCondition(recoveredAudioParty.started, 'a scheduled party item cannot recover on its immediate second startup attempt');
requireCondition(recoveredAudioParty.attemptCalls === 2 && recoveredAudioParty.unavailableCalls === 0, 'a recovered scheduled party item is incorrectly declared unavailable');
const exhaustedAudioParty = await runAudioPartyCoordinatorHarness(['failure', 'failure']);
requireCondition(!exhaustedAudioParty.started, 'a twice-failed scheduled party item is incorrectly reported as playing');
requireCondition(exhaustedAudioParty.attemptCalls === 2 && exhaustedAudioParty.unavailableCalls === 1, 'scheduled party unavailability is not deferred until both startup attempts are exhausted');
requireCondition(exhaustedAudioParty.exhaustedProgrammeInstanceId === 'programme-instance-42', 'the exhausted scheduled programme instance is not guarded against hidden focus retries');
const scheduledPartyPrewarmSource = controller.slice(
  controller.indexOf('async function prewarmScheduledAudioParty'),
  controller.indexOf('function parseHlsSegmentUrls')
);
requireCondition(
  scheduledPartyPrewarmSource.includes('state.programmeInstanceId') &&
    scheduledPartyPrewarmSource.includes('nextTrack.id') &&
    scheduledPartyPrewarmSource.includes('resolveScheduledAudioPartySource(nextTrack)') &&
    !scheduledPartyPrewarmSource.includes('zip-perlon') &&
    !scheduledPartyPrewarmSource.includes('zip-sammy'),
  'party prewarming is not derived generically from the item currently selected by the broadcast schedule'
);
requireCondition(
  controller.includes('const AUDIO_PARTY_START_TIMEOUT_MS = 60000;') &&
    controller.includes('const AUDIO_PARTY_MAX_START_ATTEMPTS = 2;') &&
    controller.includes('audioPartyStartupExhaustedProgrammeInstanceId === state.programmeInstanceId') &&
    controller.includes('if (!musicSwitching && !activeAudioPartyStart) {'),
  'scheduled parties have lost their bounded readiness window, immediate retry, or exhausted-instance focus guard'
);
const audioBroadcastJoinSource = controller.slice(
  controller.indexOf('async function joinBroadcastChannel'),
  controller.indexOf('async function switchMusicTrack')
);
requireCondition(
  audioBroadcastJoinSource.indexOf('const visualStartupPromise = sexEdOwnsVisuals') < audioBroadcastJoinSource.indexOf('const started = await startAudioLedParty') &&
    audioBroadcastJoinSource.includes('visualStartupPromise,') &&
    audioBroadcastJoinSource.includes('synchronizeBroadcastPlayback(state.mediaType !== "audio")'),
  'scheduled party audio no longer prepares concurrently with its independent visual layer'
);
requireCondition(
  controller.includes('const RECORDED_PROGRAMME_PRIME_BUFFER_SECONDS = 4;') &&
    controller.includes('const RECORDED_PROGRAMME_READY_BUFFER_SECONDS = 4;') &&
    controller.includes('const RECORDED_PROGRAMME_BACKGROUND_BUFFER_SECONDS = 30;') &&
    controller.includes('const RECORDED_PROGRAMME_FAST_ENTRY_DRIFT_SECONDS = 8;') &&
    controller.includes('maxBufferLength: recordedProgramme ? RECORDED_PROGRAMME_BACKGROUND_BUFFER_SECONDS : 60,'),
  'recorded audio parties no longer start from a four-second playable reservoir while HLS fills thirty seconds in the background'
);
requireCondition(
  continuationPrimeSource.indexOf('if (options.recordedProgramme && continuationAudio.paused)') < continuationPrimeSource.indexOf('const initialBufferSeconds = await waitForRadioBuffer'),
  'recorded HLS can remain paused with only one fragment while its startup reservoir wait expires'
);
requireCondition(
  continuationPrimeSource.includes('initialBufferSeconds + .15 < readyBufferSeconds') &&
    continuationPrimeSource.includes('could not build a safe startup buffer'),
  'recorded HLS can reveal after its startup buffer times out shallow'
);
requireCondition(
  audioPartyStartSource.includes('Math.abs(entryDriftSeconds) > RECORDED_PROGRAMME_FAST_ENTRY_DRIFT_SECONDS') &&
    audioPartyStartSource.includes('audioPartyEntryAlignment = "fast_start_tolerance"') &&
    audioPartyStartSource.includes('audioPartyEntryDriftSeconds = entryDriftSeconds.toFixed(3)') &&
    audioPartyStartSource.indexOf('const revealBufferSeconds = await waitForRadioBuffer') < audioPartyStartSource.indexOf('continuationAudio.muted = false;') &&
    audioPartyStartSource.includes('audioPartyRevealBufferSeconds') &&
    audioPartyStartSource.includes('could not rebuild its reveal buffer') &&
    audioPartyStartSource.indexOf('window.clearTimeout(radioRecoveryTimer);') < audioPartyStartSource.indexOf('continuationAudio.muted = false;'),
  'James Bondage no longer preserves its playable first span or short safe buffer before immediate playback'
);
const hlsPlaybackDiagnosticsSource = controller.slice(
  controller.indexOf('function bindRadioPlaybackDiagnostics'),
  controller.indexOf('function waitForRadioBuffer')
);
requireCondition(
  hlsPlaybackDiagnosticsSource.includes('audio.dataset.radioTransport === "recorded-hls-vod"') &&
    hlsPlaybackDiagnosticsSource.indexOf('window.clearTimeout(radioRecoveryTimer);') < hlsPlaybackDiagnosticsSource.indexOf('document.body.dataset.radioPlaybackState = "playing";'),
  'recorded HLS can fire a stale scheduled recovery after genuine playing resumes'
);
requireCondition(
  controller.includes('function resolveHlsAudioRendition(playlist, masterUrl)') &&
    controller.includes('document.body.dataset.radioRecordedRendition = "audio_only";') &&
    controller.includes('hls.loadSource(playbackSource)') &&
    controller.includes('throw new Error("The recorded programme has no audio rendition.")'),
  'recorded audio parties can regress to downloading the combined video ladder through an audio element'
);
requireCondition(controller.includes('continuationAudioSource !== source') && controller.includes('const previousAudio = continuationAudio;'), 'radio source changes can once again inherit stale playback state from the previous station');
requireCondition(controller.includes('measuredLevel * activeMedia.volume'), 'the Quantum Tree layer no longer follows the measured level of the active media source');
requireCondition(!controller.includes('return radioLevel * SOUND_RESEARCH_MAX_VOLUME;'), 'radio playback has returned to a fixed Quantum Tree gain');
requireCondition(controller.includes('window.IAMQuantumTree = {'), 'the live Quantum Tree diagnostic interface is missing');
requireCondition(controller.includes('soundResearchParams.get("quantumTreeMonitor") === "1"'), 'the stakeholder live monitor can no longer be opened');
requireCondition(controller.includes('const verifiedOutput = verifiedPlaying && diagnostics.currentVolume > 0.0001;'), 'the live monitor can report success at zero Quantum Tree gain');
requireCondition(controller.includes('data-quantum-monitor-toggle'), 'the live monitor has no Quantum Tree A/B control');
requireCondition(controller.includes('data-quantum-monitor-audition'), 'the live monitor has no silence-gate audition control');
requireCondition(controller.includes('soundResearchTestMode || soundResearchAuditionMode'), 'the administrator cannot audition the configured peak through the live monitor');
requireCondition(controller.includes('q u a n t u m [ t r e e ].m4a'), 'the live Quantum Tree layer is not wired to the AAC source');
requireCondition(controller.includes('soundResearchMediaInterrupted(activeMedia)'), 'the active EMDR session has no Quantum Tree media-interruption continuity');
requireCondition(controller.includes('return soundResearchMaxVolume;'), 'the Quantum Tree interruption continuity no longer respects the platform peak');
requireCondition(quantumTreeControlPage.includes('data-quantum-preview'), 'the owner dashboard has no isolated Quantum Tree player');
requireCondition(quantumTreeControlPage.includes('q u a n t u m [ t r e e ].m4a'), 'the owner dashboard isolated test is not wired to the same AAC source');
requireCondition(quantumTreeAudioStat.size > 900000 && quantumTreeAudioStat.size < 1200000, 'the Quantum Tree AAC asset does not match the expected 192 kbps build size');
requireCondition(quantumTreeControlPage.includes('id="quantum-peak-slider"'), 'the owner dashboard has no peak slider');
requireCondition(quantumTreeControlPage.includes('data-owner-login'), 'the administrator dashboard is not access-controlled');
requireCondition(quantumTreeControlScript.includes('action: "save"'), 'the administrator dashboard no longer publishes the platform peak');
requireCondition(quantumTreeControlScript.includes('credentials: "same-origin"'), 'the administrator dashboard no longer uses its protected server session');
requireCondition(quantumTreeControlScript.includes('const verified = fileReady && playing && advancing && audio.volume > 0;'), 'the owner dashboard no longer verifies decoded and advancing playback');
requireCondition(quantumTreeSettingsEndpoint.includes('QUANTUM_TREE_OWNER_KEY_HASH'), 'the platform settings endpoint has no owner authentication');
requireCondition(quantumTreeSettingsEndpoint.includes('hash_equals($_SESSION[\'quantum_tree_csrf\'], $csrf)'), 'the platform settings endpoint has no CSRF verification');
requireCondition(quantumTreeSettingsEndpoint.includes('file_put_contents($temporaryPath, $json, LOCK_EX)'), 'the platform setting is not written atomically');
requireCondition(quantumTreeSettingsData.peak_volume === 0.055, 'the deployed Quantum Tree platform setting is not 5.5 percent');
requireCondition(realtimeVoiceController.includes('<strong>I am here.</strong>'), 'the voice planet has lost its approved I am here invitation');
requireCondition(realtimeVoiceController.includes('<span>Need help or want to chat?</span>'), 'the voice planet has lost its approved chat invitation');
requireCondition(realtimeVoiceController.includes('realtime-staging-iam-citizen-needs-inference.universalmind.workers.dev/realtime-client-secret'), 'staging no longer requests credentials from the undeployed Realtime Worker preview');
requireCondition(realtimeVoiceController.includes('iam-citizen-needs-inference.universalmind.workers.dev/realtime-client-secret'), 'the production Realtime endpoint is no longer reserved for the approved Worker release');
requireCondition(!realtimeVoiceController.includes('OPENAI_API_KEY'), 'the browser voice controller contains a server credential name');
requireCondition(realtimeVoiceController.includes('navigator.mediaDevices.getUserMedia'), 'voice activation no longer requests the microphone after an explicit click');
requireCondition(!realtimeVoiceController.includes('Voice features are available') && !realtimeVoiceController.includes('allow microphone') && !realtimeVoiceController.includes('enter without voice'), 'the removed room-entry microphone preflight has returned');
requireCondition(realtimeVoiceController.includes('function shouldPreflightEntry() {\n    return false;') && realtimeVoiceController.includes('function showEntryPreflight() {\n    return false;'), 'direct room entry no longer explicitly bypasses the app-authored microphone preflight');
requireCondition(controller.includes('shouldPreflightEntry?.()') && controller.includes('enterFromVoicePreflight()'), 'the television controller compatibility path for the removed preflight has changed unexpectedly');
requireCondition(realtimeVoiceController.includes('installPermissionRecoveryCoordinator') && realtimeVoiceController.includes('returnToFullscreen(activationId)'), 'the shared permission/fullscreen recovery coordinator is missing');
requireCondition(
  realtimeVoiceController.includes('document.addEventListener("fullscreenchange", handleFullscreenLifecycle)')
    && realtimeVoiceController.includes('document.addEventListener("webkitfullscreenchange", handleFullscreenLifecycle)')
    && realtimeVoiceController.includes('document.webkitIsFullScreen === true'),
  'permission recovery no longer observes standard and Safari fullscreen restoration',
);
requireCondition(realtimeVoiceController.includes('startupInputGate = true') && !realtimeVoiceController.includes('releaseStartupInputAfterGreeting'), 'the startup microphone gate has regressed to the unsafe greeting-timer implementation');
requireCondition(realtimeVoiceController.includes('case "response.created":\n        engageAssistantOutputGate();') && realtimeVoiceController.includes('case "output_audio_buffer.started":') && realtimeVoiceController.includes('case "output_audio_buffer.stopped":') && realtimeVoiceController.includes('releaseInputAfterAssistantAudio();'), 'every assistant response is no longer gated until the WebRTC output buffer drains');
requireCondition(realtimeVoiceController.includes('const enabled = active && !muted && !startupInputGate && !assistantOutputGate;'), 'assistant output can once again leave the microphone track enabled');
requireCondition(realtimeVoiceController.includes('const soundGateQaMode = qaMode && qaScenario === "sound-gate";') && realtimeVoiceController.includes('startStagingSoundGateCheck: soundGateQaMode') && realtimeVoiceController.includes('sendStagingSoundGateTurn: soundGateQaMode'), 'staging can no longer prove the sound gate across a second assistant turn with a fake microphone');
requireCondition(realtimeVoiceController.includes('setVoiceConversationActive?.(true)') && realtimeVoiceController.indexOf('setVoiceConversationActive?.(true)') < realtimeVoiceController.indexOf('microphoneStream = await navigator.mediaDevices.getUserMedia'), 'programme audio is no longer ducked before conversation microphone activation');
requireCondition(controller.includes('const radioIsActiveProgramme = document.body.classList.contains("television-radio-continuation")') && controller.includes('if (radioIsActiveProgramme) programmeMedia.push(continuationAudio)'), 'voice ducking can once again raise the hidden radio preloader alongside video');
requireCondition(controller.includes('const restoreBaseVolume = voiceAssistantDuckActive') && controller.includes('? (voiceAssistantBaseVolumes.get(media) ?? originalVolume)') && controller.includes('if (shouldFade) setVoiceAssistantProgramVolume(media, restoreBaseVolume, BROADCAST_REJOIN_FADE_IN_MS);'), 'broadcast rejoin can double-apply or bypass the approved Universal One programme reduction');
requireCondition(controller.includes('const target = programmeFixedMixLevel ?? .68;') && controller.includes('setVoiceAssistantProgramVolume(continuationAudio, target, 420);'), 'the fixed programme mix can bypass the approved Universal One reduction or restore the wrong baseline');
requireCondition(controller.includes('if (sexEdEpisodeVideo && !sexEdEpisodeVideo.paused) programmeMedia.push(sexEdEpisodeVideo);') && controller.includes('setVoiceAssistantProgramVolume(sexEdEpisodeVideo, 1, voiceAssistantDuckActive ? 260 : 0);'), 'an active sex-ed episode can bypass the approved Universal One reduction');
requireCondition(controller.includes('document.body.dataset.radioPlaybackState = "primed-muted"') && controller.includes('continuationAudio.muted = true;'), 'the future radio handoff is no longer hard-muted while the selected video plays');
requireCondition(controller.includes('document.body.dataset.voiceDuckedMedia') && controller.includes('document.body.dataset.voiceProgrammeDucked = String(nextActive);'), 'the live browser can no longer prove which programme source Universal One is ducking');
requireCondition(realtimeVoiceController.includes('track.contentHint = "speech"'), 'the microphone track is no longer identified as speech input');
requireCondition(realtimeVoiceController.includes('data-voice-waveform') && realtimeVoiceController.includes('createMediaStreamSource(stream)') && realtimeVoiceController.includes('getByteTimeDomainData'), 'the Universal One panel no longer renders a live local microphone waveform');
requireCondition(realtimeVoiceCss.includes('.iam-realtime-voice__waveform') && realtimeVoiceCss.includes('[data-input-active="true"]'), 'the microphone waveform has lost its circular live-input treatment');
requireCondition(realtimeVoiceController.includes('qaScenario === "portal"') && realtimeVoiceController.includes('how to find Radio'), 'staging can no longer verify Universal One portal guidance without a microphone');
requireCondition(realtimeVoiceController.includes('qaScenario === "wellbeing"') && realtimeVoiceController.includes('I consent to a short EFT tapping round') && realtimeVoiceController.includes('opening Even though setup statement'), 'staging can no longer verify Universal One wellbeing guidance without a microphone');
requireCondition(realtimeVoiceController.includes('qaScenario === "crisis"') && realtimeVoiceController.includes('might hurt myself tonight'), 'staging can no longer verify Universal One crisis routing without a microphone');
requireCondition(realtimeVoiceController.includes('conversation.item.input_audio_transcription.completed'), 'voice captions no longer receive completed visitor transcripts');
requireCondition(realtimeVoiceController.includes('response.output_audio_transcript.delta'), 'voice captions no longer receive live assistant transcripts');
requireCondition(realtimeVoiceController.includes('transcriptFromRealtimePayload(event.response)'), 'voice captions no longer recover the final completed-response transcript');
requireCondition(realtimeVoiceController.includes('staging.universalmind.tv') && realtimeVoiceController.includes('staging voice check · no microphone'), 'the microphone-free Realtime QA path is not restricted to staging');
requireCondition(realtimeVoiceCss.includes('right: max(clamp(20px, 2.5vw, 42px), env(safe-area-inset-right));'), 'the assistant is no longer anchored to the lower right safe area');
requireCondition(realtimeVoiceCss.includes('@media (prefers-reduced-motion: reduce)'), 'the assistant has no reduced-motion treatment');
requireCondition(realtimeVoiceEndpoint.includes("getenv('OPENAI_API_KEY')"), 'the Realtime endpoint no longer reads its standard API key server-side');
requireCondition(realtimeVoiceEndpoint.includes("'model' => 'gpt-realtime-2.1'"), 'the Realtime endpoint no longer uses gpt-realtime-2.1');
requireCondition(realtimeVoiceEndpoint.includes("'voice' => 'marin'"), 'the Realtime endpoint no longer uses Marin');
requireCondition(realtimeVoiceEndpoint.includes("'reasoning' => ['effort' => 'low']"), 'the Realtime endpoint no longer uses low reasoning effort');
requireCondition(realtimeVoiceEndpoint.includes("'type' => 'server_vad'") && realtimeVoiceEndpoint.includes("'threshold' => 0.72") && realtimeVoiceEndpoint.includes("'silence_duration_ms' => 800"), 'the Realtime endpoint no longer rejects quieter background noise before creating a turn');
requireCondition(realtimeVoiceEndpoint.includes("'noise_reduction' => ['type' => 'near_field']"), 'the Realtime endpoint no longer filters near-field microphone noise before VAD');
requireCondition(realtimeVoiceEndpoint.includes('universal-one-portal-guide-v1.txt'), 'the Realtime endpoint no longer loads the maintained portal guide');
requireCondition(realtimeVoiceEndpoint.includes('universal-one-wellbeing-support-guide-v1.txt') && realtimeVoiceEndpoint.includes('wellbeing_support_guide_version'), 'the Realtime endpoint no longer loads and versions the maintained wellbeing support guide');
requireCondition(realtimeVoiceEndpoint.includes('OpenAI-Safety-Identifier:'), 'the Realtime endpoint no longer sends a privacy-preserving safety identifier');
requireCondition(citizenNeedsWorker.includes('handleRealtimeClientSecret(request, env)'), 'the Cloudflare Worker no longer mints Realtime client secrets');
requireCondition(citizenNeedsWorker.includes('https://api.openai.com/v1/realtime/client_secrets'), 'the Cloudflare Worker no longer uses the official Realtime client-secret endpoint');
requireCondition(citizenNeedsWorker.includes('model: "gpt-realtime-2.1"') && citizenNeedsWorker.includes('voice: "marin"'), 'the Worker Realtime session no longer locks the approved model and voice');
requireCondition(citizenNeedsWorker.includes('reasoning: { effort: "low" }'), 'the Worker Realtime session no longer uses low reasoning effort');
requireCondition(citizenNeedsWorker.includes('type: "server_vad"') && citizenNeedsWorker.includes('threshold: 0.72') && citizenNeedsWorker.includes('silence_duration_ms: 800'), 'the Worker Realtime session no longer rejects quieter background noise before creating a turn');
requireCondition(citizenNeedsWorker.includes('noise_reduction: { type: "near_field" }'), 'the Worker Realtime session no longer filters microphone noise before VAD');
requireCondition(citizenNeedsWorker.includes('UNIVERSAL_ONE_PORTAL_GUIDE'), 'the Worker Realtime session no longer receives the maintained portal guide');
requireCondition(citizenNeedsWorker.includes('UNIVERSAL_ONE_WELLBEING_SUPPORT_GUIDE') && citizenNeedsWorker.includes('wellbeing_support_guide_version'), 'the Worker Realtime session no longer receives and versions the maintained wellbeing support guide');
requireCondition(citizenNeedsWorker.includes('env.REALTIME_RATE_LIMITER.limit'), 'the Worker no longer rate-limits Realtime client-secret requests');
requireCondition(citizenNeedsWorkerConfig.includes('preview_urls = true'), 'the staging-only Worker preview URL is not explicitly enabled');
requireCondition(citizenNeedsWorkerConfig.includes('required = [ "OPENAI_API_KEY" ]'), 'the Worker does not declare its required encrypted OpenAI key');
requireCondition(citizenNeedsWorkerConfig.includes('name = "REALTIME_RATE_LIMITER"'), 'the Worker has no native Realtime rate-limit binding');
requireCondition(citizenNeedsWorkerConfig.includes('type = "Text"') && citizenNeedsWorkerConfig.includes('globs = [ "**/*.txt" ]'), 'the Worker no longer bundles the Universal One portal guide');
requireCondition(realtimeVoicePortalGuide.includes('GLOBAL NAVIGATION') && realtimeVoicePortalGuide.includes('TELEVISION ROOM'), 'the Universal One portal guide no longer covers the site and player journeys');
requireCondition(realtimeVoicePortalGuide.includes('Privacy first opens the Privacy First page') && realtimeVoicePortalGuide.includes('Business model opens the live stakeholder summary'), 'Universal One can misdescribe Privacy First or Business Model');
requireCondition(globalNavigationController.includes('const VERSION = "global-navigation-canonical-14"'), 'the canonical global navigation version is missing');
const expectedGlobalNavigationCssToken = createHash('sha256').update(globalNavigationCss).digest('hex').slice(0, 12);
const expectedGlobalNavigationControllerToken = createHash('sha256').update(globalNavigationController).digest('hex').slice(0, 12);
requireCondition(globalNavigationController.includes(`global-navigation.css?v=${expectedGlobalNavigationCssToken}`), `the canonical navigation stylesheet cache token does not match ${expectedGlobalNavigationCssToken}`);
requireCondition(globalNavigationController.includes('href="/iam/tv/" data-nav-item="home"${shopReturn}>tv</a>'), 'the canonical global navigation does not label the default television experience as tv');
requireCondition(globalNavigationController.includes('href="/iam/privacy-first/" data-nav-item="privacy-first"'), 'the canonical global navigation does not expose Privacy First');
requireCondition(globalNavigationController.includes('href="/iam/shop/" data-nav-item="shop"'), 'the canonical global navigation does not expose Shop');
requireCondition(globalNavigationController.includes('data-nav-submenu="shop"') && globalNavigationController.includes('data-nav-subitem="shop-james-bondage-health">james bondage health - now open</a>'), 'the canonical global navigation does not contextualise Shop as James Bondage Health');
const globalNavigationShopIndex = globalNavigationController.indexOf('href="/iam/shop/" data-nav-item="shop"');
const globalNavigationShopSubmenuIndex = globalNavigationController.indexOf('data-nav-submenu="shop"');
const globalNavigationContactIndex = globalNavigationController.indexOf('data-nav-item="contact"');
requireCondition(globalNavigationShopIndex >= 0 && globalNavigationShopSubmenuIndex > globalNavigationShopIndex && globalNavigationContactIndex > globalNavigationShopSubmenuIndex, 'the canonical global navigation does not place Shop and its submenu immediately before the final Contact item');
requireCondition(!globalNavigationController.includes('shop-accessories-health') && !globalNavigationController.includes('shop.html#catalogue/accessories'), 'the canonical global navigation must not elevate the internal Accessories | Health subsection');
requireCondition(globalNavigationController.includes('function keepExpandedSubmenuVisible(navItem)') && globalNavigationController.includes('menu.scrollTop += bottomOverflow'), 'expanded global navigation destinations can be clipped below the visible menu area');
requireCondition(globalNavigationCss.includes('padding: 0 34px 32px 0;') && globalNavigationCss.includes('scroll-padding-bottom: 32px;'), 'the global navigation lacks enough scroll clearance to reveal an expanded destination');
requireCondition(globalNavigationCss.includes('.global-nav-submenu {\n  flex-shrink: 0;'), 'the global navigation can shrink an expanded submenu to zero height');
requireCondition(globalNavigationController.includes('href="/iam/business-model/" data-nav-item="business-model">business model</a>'), 'the canonical global navigation does not expose Business Model');
requireCondition(globalNavigationController.includes('href="/iam/business-model/" data-nav-item="business-model">business model</a>\n<a class="global-nav-item" href="/iam/traction/" data-nav-item="traction">traction</a>\n<a class="global-nav-item" href="/iam/impact/" data-nav-item="impact">impact</a>'), 'the canonical global navigation does not expose Traction between Business Model and Impact');
requireCondition(globalNavigationCss.includes('font-size: clamp(26.446px, 2.125125vw, 43.447px);') && globalNavigationCss.includes('font-weight: 700;') && globalNavigationCss.includes('letter-spacing: 0.43447em;'), 'the canonical global navigation 5.55% type reduction has drifted');
requireCondition(globalNavigationCss.includes('--global-nav-row-gap: clamp(17.001px, 2.125125vh, 28.335px);') && globalNavigationCss.includes('--global-nav-sub-gap: clamp(13.223px, 1.41675vh, 20.779px);'), 'the canonical global navigation 5.55% desktop spacing reduction has drifted');
requireCondition(globalNavigationCss.includes('font-size: clamp(22.668px, 6.6115vw, 32.113px);') && globalNavigationCss.includes('letter-spacing: 0.24557em;'), 'the canonical global navigation 5.55% mobile type reduction has drifted');
requireCondition(globalNavigationCss.includes('font-size: clamp(20.779px, 6.0448vw, 28.335px);') && globalNavigationCss.includes('letter-spacing: 0.20779em;'), 'the canonical global navigation 5.55% compact-height type reduction has drifted');
requireCondition(globalNavigationCss.includes('animation: global-navigation-flower-spin 3s linear infinite;'), 'the opened canonical navigation flower no longer matches the homepage three-second rotation');
requireCondition(privacyCss.includes('animation: privacy-clockwise-turn 3s linear infinite;'), 'the Privacy First flower no longer matches the canonical three-second rotation');
requireCondition(aboutCss.includes('animation: about-mark-spin 3s linear infinite;'), 'the About navigation flower no longer matches the homepage three-second rotation');
requireCondition(technologyCitizenNeedsCss.includes('animation: mark-spin 3s linear infinite;'), 'the Citizen Needs navigation flower no longer matches the homepage three-second rotation');
requireCondition(technologyInferenceEngineCss.includes('animation: engine-mark-spin 3s linear infinite;'), 'the Adaptive Content Matrix navigation flower no longer matches the homepage three-second rotation');
requireCondition((shopCss.match(/animation: shop-universal-flower-spin 3s linear infinite;/g) || []).length >= 2, 'the Shop navigation flowers no longer match the homepage three-second rotation');
requireCondition(controller.includes('const HOMEPAGE_NAV_FLOWER_ROTATION_MS = 3000;') && controller.includes('function enforcePageLayerNavigationOwnership()'), 'Music Television no longer enforces the homepage flower speed and single outer navigation owner');
requireCondition(controller.includes('frameDocument.querySelectorAll("[data-global-nav]")') && controller.includes('enforcePageLayerNavigationOwnership();'), 'embedded pages can reopen a competing local navigation layer');
requireCondition(televisionCss.includes('body.television-page-view-open .global-nav-trigger {\n  width: clamp(64px, 4.35vw, 90px);\n  height: clamp(64px, 4.35vw, 90px);'), 'the persistent page-layer navigation trigger no longer matches the approved compact flower control');
for (const { pagePath, source } of globalNavigationPages) {
  const label = path.relative(ROOT, pagePath);
  requireCondition((source.match(/data-global-nav-host/g) || []).length === 1, `${label} does not contain exactly one canonical global-navigation host`);
  requireCondition((source.match(/global-navigation\.js\?v=global-navigation-canonical-14/g) || []).length === 1, `${label} does not load exactly one canonical global-navigation component`);
  const globalNavigationAssetMatch = source.match(/global-navigation\.js\?v=global-navigation-canonical-14-([a-f0-9]{12})/);
  requireCondition(globalNavigationAssetMatch?.[1] === expectedGlobalNavigationControllerToken, `${label} global-navigation asset token does not match ${expectedGlobalNavigationControllerToken}`);
  requireCondition(!source.includes('data-nav-item='), `${label} still contains a copied global-navigation menu`);
  requireCondition(!source.includes('data-global-nav aria-hidden='), `${label} still contains copied global-navigation markup`);
}
requireCondition(realtimeVoicePortalGuide.includes('Bloom, TV, Circle, Care and Collect') && realtimeVoicePortalGuide.includes('TV opens five current controls: MUSIC, FASHION, EMDR, SOUND and MANTRA') && realtimeVoicePortalGuide.includes('10-minute Nervous System Reset research feature'), 'Universal One no longer knows the television wallet and research feature');
requireCondition(realtimeVoicePortalGuide.includes('Partner lists are invitations or proposed ideal partners'), 'Universal One can misstate proposed partnerships as confirmed');
requireCondition(realtimeVoiceWellbeingGuide.includes('Even though I\'m feeling [the visitor\'s own words], I choose to be kind to myself right now.'), 'Universal One no longer has the approved default Even though EFT setup statement');
requireCondition(realtimeVoiceWellbeingGuide.includes('https://headspace.org.au/services/') && realtimeVoiceWellbeingGuide.includes('1800 650 890') && realtimeVoiceWellbeingGuide.includes('young people aged 12 to 25'), 'Universal One no longer has the source-grounded headspace service and contact guide');
requireCondition(realtimeVoiceWellbeingGuide.includes('call 13 11 14') && realtimeVoiceWellbeingGuide.includes('text 0477 13 11 14') && realtimeVoiceWellbeingGuide.includes('https://www.lifeline.org.au/crisis-chat/'), 'Universal One no longer has the approved Australian Lifeline pathway');
requireCondition(realtimeVoiceWellbeingGuide.includes('Triple Zero on 000') && realtimeVoiceWellbeingGuide.includes('Universal One cannot call emergency services'), 'Universal One no longer has a clear immediate-danger boundary');
requireCondition(realtimeVoiceWellbeingGuide.includes('This is curated source-grounded knowledge, not live browsing.'), 'Universal One can no longer distinguish curated headspace knowledge from live website access');
requireCondition(controller.includes('const VOICE_ASSISTANT_PROGRAMME_MIX_LEVEL = .15;') && !controller.includes('const VOICE_ASSISTANT_PROGRAMME_MIX_LEVEL = 0;') && controller.includes('setVoiceAssistantProgramVolume(media, voiceAssistantBaseVolumes.get(media), 800)'), 'the television programme no longer uses the approved fifteen-percent Universal One reduction');
requireCondition(controller.includes('setVoiceAssistantProgramVolume(media, baseline, 1000)') && controller.includes('const duckFactor = voiceAssistantDuckActive ? VOICE_ASSISTANT_PROGRAMME_MIX_LEVEL : 1;'), 'the television programme no longer restores smoothly after voice');

for (const { pagePath, source } of globeScriptPages) {
  const label = path.relative(ROOT, pagePath);
  const globeScriptMatch = source.match(/globe\.js\?v=([^"']+)/);
  requireCondition(globeScriptMatch, `${label} has no versioned check-in controller`);
  requireCondition(globeScriptMatch[1] === expectedGlobeCacheToken, `${label} check-in cache token ${globeScriptMatch[1]} does not match ${expectedGlobeCacheToken}`);
}

for (const { pagePath, source } of sharedNavigationPages) {
  const label = path.relative(ROOT, pagePath);
  const sharedNavigationMatch = source.match(/script\.js\?v=([^"']+)/);
  requireCondition(sharedNavigationMatch, `${label} has no versioned shared navigation controller`);
  requireCondition(sharedNavigationMatch[1] === expectedShellControllerToken, `${label} shared-navigation cache token ${sharedNavigationMatch[1]} does not match ${expectedShellControllerToken}`);
}

for (const { pagePath, source } of singleShellNavigationPages) {
  const label = path.relative(ROOT, pagePath);
  const frameContextMatch = source.match(/music-television-frame-context\.js\?v=([^"']+)/);
  requireCondition(frameContextMatch, `${label} has no early television-frame context controller`);
  requireCondition(frameContextMatch[1] === expectedFrameContextToken, `${label} frame-context cache token ${frameContextMatch[1]} does not match ${expectedFrameContextToken}`);
}

for (const { pagePath, source } of adaptiveEnvironmentPages) {
  const label = path.relative(ROOT, pagePath);
  const adaptiveEnvironmentMatch = source.match(/adaptive-environment\.js\?v=([^"']+)/);
  requireCondition(adaptiveEnvironmentMatch, `${label} has no versioned adaptive navigation controller`);
  requireCondition(adaptiveEnvironmentMatch[1] === expectedAdaptiveEnvironmentToken, `${label} adaptive-navigation cache token ${adaptiveEnvironmentMatch[1]} does not match ${expectedAdaptiveEnvironmentToken}`);
}

for (const { pagePath, source } of aboutLinkPages) {
  const label = path.relative(ROOT, pagePath);
  requireCondition(source.includes('global-navigation.js?v=global-navigation-canonical-14'), `${label} does not load the canonical About navigation handoff`);
}
requireCondition(globalNavigationController.includes('href="/iam/about/" data-nav-item="about"'), 'the canonical navigation has lost the direct About chapter');

const aboutPage = aboutLinkPages.find(({ pagePath }) => pagePath.endsWith('about.html'))?.source || '';
const aboutControllerMatch = aboutPage.match(/about\.js\?v=([^"']+)/);
requireCondition(aboutControllerMatch, 'About has no versioned page controller');
requireCondition(aboutControllerMatch[1] === expectedAboutControllerToken, `About controller cache token ${aboutControllerMatch[1]} does not match ${expectedAboutControllerToken}`);

const homePage = pages.find(({ pagePath }) => pagePath.endsWith('index.html'))?.source || '';
requireCondition(homePage.includes('data-now-playing'), 'the primary wallet has no Now Playing rail');
requireCondition(homePage.includes('data-now-playing-time'), 'the primary wallet has no 24-hour Now Playing clock');
requireCondition(homePage.includes('data-now-playing-visual-title'), 'the primary wallet cannot name the visible Fashion runway');
requireCondition(homePage.includes('data-now-playing-audio'), 'the primary wallet has no dedicated music ticker item');
requireCondition(homePage.includes('data-now-playing-channel-title'), 'the primary wallet cannot name the active editorial channel');
requireCondition(homePage.includes('data-now-playing-announcement') && homePage.includes('data-now-playing-track aria-hidden="true"'), 'the rotating ticker can repeatedly interrupt assistive technology');
requireCondition(homePage.includes('adaptive-television-now-playing__separator--content'), 'the compact divider between Now Playing and the active title is missing');
for (const layer of ['Sound', 'Mantra', 'EMDR']) {
  requireCondition(homePage.includes(`data-video-tooltip="Open the ${layer} research layer."`), `the ${layer} TV tooltip is not unified`);
}
requireCondition(inductionPage.includes('Universal Mind is livestream electronic music television for mental health.'), 'the canonical Induction headline is missing');
requireCondition(inductionPage.includes('13 Stations. One World') && inductionPage.includes('ambient. balearic. rave. electro. nu wave. hyper pop. minimal. ebm. future bass +++'), 'the canonical Induction product story is missing');
requireCondition(inductionPage.includes('This portal proposes a music and fashion partnership with Vogue for mental health.'), 'the canonical Induction Vogue context is missing');

for (const pagePath of [path.join(IAM_DIR, 'index.html'), path.join(IAM_DIR, 'vogue-self-report.html')]) {
  const source = await fs.readFile(pagePath, 'utf8');
  const label = path.relative(ROOT, pagePath);
  requireCondition(source.includes('content="/vogue/iam/api/adaptive-music-video-selection.php"'), `${label} does not use the working PHP selector route`);
  requireCondition(!source.includes('content="/vogue/iam/api/adaptive-music-video-selection.py"'), `${label} still points at the failing Python CGI selector route`);
}

const musicBufferManager = streamController.slice(
  streamController.indexOf('function manageFashionQualityFromMusic'),
  streamController.indexOf('function beginFreeze')
);
requireCondition(musicBufferManager.includes('setAuxiliaryLoadingSuspended(state, true'), 'low primary buffer no longer suspends optional Fashion loading');
requireCondition(streamController.includes('state.video.dataset.streamPriority === "primary"'), 'visible primary Fashion can be suspended as optional media');
requireCondition(streamController.includes('(suspended && state.video.dataset.streamPriority === "primary")'), 'promoting a previously suspended Fashion stream can no longer resume it');
requireCondition(!streamController.includes('outside_viewport') && !streamController.includes('document_hidden'), 'a visibility change can still automatically pause fashion');
requireCondition(streamController.includes('const FASHION_PRELOAD_TARGET_SECONDS = 12;'), 'stream controller preload target is no longer twelve seconds');
requireCondition(streamController.includes('const FASHION_REVEAL_MINIMUM_SECONDS = 8;'), 'stream controller reveal floor is no longer eight seconds');
requireCondition(streamController.includes('maxBufferLength: role === "fashion" ? 24 : 30'), 'fashion playback no longer carries its expanded twenty-four-second buffer window');
requireCondition(streamController.includes('function manageFashionBuffer(state, trigger = "fashion_buffer_sample")'), 'fashion playback no longer responds to its own buffer depth');
requireCondition(streamController.includes('manageFashionBuffer(state, "waiting")'), 'fashion waiting events no longer trigger immediate buffer recovery');
requireCondition(streamController.includes('bufferedAhead(video) + 0.15 >= state.preloadTargetSeconds'), 'fashion preload no longer stops on the fragment that reaches its target');
requireCondition(streamController.includes('state.bufferedSegments.size >= 2'), 'two completed fashion segments no longer unlock reveal');
requireCondition(streamController.includes('setFashionQualityCap(state, 480'), 'the progressive 480p fashion fallback is missing');
requireCondition(streamController.includes('setFashionQualityCap(state, 360'), 'the progressive 360p fashion fallback is missing');
requireCondition(streamController.includes('setFashionQualityCap(state, 720'), 'the 720p fashion recovery path is missing');
requireCondition(streamController.includes('buffer_depth: bufferedAhead(state.video)'), 'buffer-depth telemetry is missing');
requireCondition(streamController.includes('pause_source: pauseSource'), 'pause-source telemetry is missing');
requireCondition(streamController.includes('freeze_duration_ms:'), 'freeze-duration telemetry is missing');
requireCondition(streamController.includes('const HLS_ERROR_TELEMETRY_THROTTLE_MS = 15000;'), 'repeating HLS errors can flood Cloudflare telemetry');
requireCondition(streamController.includes('hls.js@1.6.16') && streamController.includes('maxLiveSyncPlaybackRate: 1'), 'HLS.js is not on the rate-locked maintenance version');
requireCondition(streamController.includes('playback_rate:') && streamController.includes('hidden_loading_media_count') && streamController.includes('controller_seek_count'), 'broadcast correction and inactive-media telemetry is incomplete');
requireCondition(streamController.includes('if (video.hasAttribute("data-stream-deferred")) return;'), 'deferred hidden media can still auto-attach at page load');
requireCondition(streamController.includes('window.location.hostname !== "staging.universalmind.tv"'), 'the deliberate network throttle is not restricted to staging');
requireCondition(streamController.includes('hlsConfig.fLoader = createQaThrottledFragmentLoader'), 'the staging throttle no longer controls HLS fragment delivery');
requireCondition(streamController.includes('video.dataset.streamStartupMs'), 'music startup timing diagnostics are missing');
requireCondition(streamController.includes('video.dataset.streamWaitingCount'), 'music waiting diagnostics are missing');
requireCondition(streamController.includes('video.dataset.streamStalledCount'), 'music stalled diagnostics are missing');
requireCondition(streamController.includes('video.dataset.streamLastFreezeDurationMs'), 'music freeze-duration diagnostics are missing');
requireCondition(streamController.includes('function setMaxHeight(video, maximumHeight = null'), 'the stream controller has no runtime quality cap');
requireCondition(streamController.includes('function suspend(video, reason = "inactive_media")') && streamController.includes('state.loadingSuspended = true;') && streamController.includes('stream_loading_suspended'), 'inactive streams can no longer explicitly stop HLS fragment loading');
requireCondition(streamController.includes('const loadingSuspended = video.dataset.streamLoadingState === "suspended";') && streamController.includes('!state.loadingSuspended'), 'a suspension requested during asynchronous Stream attachment can still be lost');
requireCondition(controller.includes('controller.setMaxHeight(localVideo, 360, "emdr_gif_active")'), 'GIF mode no longer caps the hidden music stream at 360p');
requireCondition(controller.includes('video.dataset.streamMaxHeight = "720";'), 'the fashion runway no longer retains its 720p ceiling');
requireCondition(shellController.includes(`cloudflare-stream-catalogue.js?v=${expectedStreamCatalogueToken}`), 'the shared script does not cache-bust the current Stream catalogue');
requireCondition(shellController.includes(`cloudflare-stream-controller.js?v=${expectedStreamControllerToken}`), 'the shared script does not cache-bust the current Stream controller');

const djSetFiles = Object.values(djSetManifest.files || {});
requireCondition(djSetFiles.length === 7, `expected seven DJ Stream records, found ${djSetFiles.length}`);
for (const djSet of djSetFiles) {
  requireCondition(djSet.readyToStream === true, `${djSet.fileName} is not marked readyToStream`);
  requireCondition(Boolean(djSet.uid), `${djSet.fileName} has no Cloudflare Stream UID`);
  requireCondition(
    streamCatalogue.includes(`${JSON.stringify(djSet.fileName)}: ${JSON.stringify(djSet.uid)}`),
    `${djSet.fileName} is not connected to its Cloudflare Stream UID`
  );
  requireCondition(musicTrackCatalogue.includes(djSet.fileName), `${djSet.fileName} is not selectable in the shared television catalogue`);
}
requireCondition(
  streamCatalogue.includes('"Max Richter live at Cercle Odyssey, Paris, France.mp4": "2519e10718345a02e793736dde912307"'),
  "Max Richter is not connected to the verified Cloudflare Stream UID"
);
requireCondition(musicTrackCatalogue.includes('id: "max-richter-cercle-odyssey-paris"'), "Max Richter is not selectable in Inner Planes Parties");
requireCondition(
  streamCatalogue.includes('"Ólafur Arnalds live from Hafursey, in Iceland for Cercle.mp4": "ab3bad1d63041842c5a485b0e6f04381"'),
  "Ólafur Arnalds is not connected to the verified Cloudflare Stream UID"
);
requireCondition(musicTrackCatalogue.includes('id: "olafur-arnalds-hafursey-iceland-cercle"'), "Ólafur Arnalds is not selectable in Inner Planes Parties");
requireCondition(
  streamCatalogue.includes('"ISS - The Blue Pearl.mp4": "08d6983ef6584f2b8659ceaf0cfa248a"'),
  "Pearl is not connected to the verified Cloudflare Stream UID"
);
requireCondition(controller.includes('assetKey: "inner-planes-radio-blue-pearl"'), "Pearl is not available to the private Inner Planes Radio visual channel");
requireCondition(controller.includes('privateVisual: true'), "Pearl is not marked private from the public Fashion experience");
requireCondition(controller.includes('if (runway.privateVisual) return;'), "Private Radio visuals can leak into persisted public Fashion selection");

for (const { pagePath, source } of televisionCssTokenPages) {
  const label = path.relative(ROOT, pagePath);
  const cssMatch = source.match(/adaptive-environment-television\.css\?v=([^"']+)/);
  requireCondition(cssMatch, `${label} has no versioned television stylesheet`);
  requireCondition(cssMatch[1] === expectedCssCacheToken, `${label} stylesheet cache token ${cssMatch[1]} does not match stylesheet content ${expectedCssCacheToken}`);
}

for (const { pagePath, source } of pages) {
  const label = path.relative(ROOT, pagePath);
  const scriptMatch = source.match(/adaptive-environment-television\.js\?v=([^"']+)/);
  const shellScriptMatch = source.match(/script\.js\?v=([^"']+)/);
  const cssMatch = source.match(/adaptive-environment-television\.css\?v=([^"']+)/);
  const realtimeVoiceMatch = source.match(/realtime-voice-assistant\.js\?v=([^"']+)/);
  const realtimeVoiceCssMatch = source.match(/realtime-voice-assistant\.css\?v=([^"']+)/);
  const sourceLine = source.match(/class="adaptive-environment__source[^"]*"[^>]*>([^<]*)<\/p>/)?.[1] ?? null;
  const titleLine = source.match(/class="adaptive-environment__station[^"]*"[^>]*>([^<]*)<\/p>/)?.[1] ?? null;

  requireCondition(scriptMatch, `${label} has no versioned television controller`);
  requireCondition(shellScriptMatch, `${label} has no versioned shared controller`);
  requireCondition(shellScriptMatch[1] === expectedShellControllerToken, `${label} shared-controller cache token ${shellScriptMatch[1]} does not match ${expectedShellControllerToken}`);
  requireCondition(scriptMatch[1] === expectedCacheToken, `${label} cache token ${scriptMatch[1]} does not match controller content ${expectedCacheToken}`);
  requireCondition(cssMatch, `${label} has no versioned television stylesheet`);
  requireCondition(cssMatch[1] === expectedCssCacheToken, `${label} stylesheet cache token ${cssMatch[1]} does not match stylesheet content ${expectedCssCacheToken}`);
  requireCondition(realtimeVoiceMatch, `${label} has no versioned Realtime voice controller`);
  requireCondition(realtimeVoiceMatch[1] === expectedRealtimeVoiceToken, `${label} Realtime voice cache token ${realtimeVoiceMatch[1]} does not match ${expectedRealtimeVoiceToken}`);
  requireCondition(realtimeVoiceCssMatch, `${label} has no versioned Realtime voice stylesheet`);
  requireCondition(realtimeVoiceCssMatch[1] === expectedRealtimeVoiceCssToken, `${label} Realtime voice stylesheet token ${realtimeVoiceCssMatch[1]} does not match ${expectedRealtimeVoiceCssToken}`);
  requireCondition(sourceLine === '' && titleLine === '', `${label} contains stale hard-coded track copy`);
  requireCondition(!source.includes('data-adaptive-typewriter-text="Charli XCX"'), `${label} can still display Charli XCX before selection resolves`);
  requireCondition(source.includes('name="iam-playback-telemetry-endpoint"'), `${label} does not publish playback telemetry to Cloudflare`);
  requireCondition(source.includes('<strong>explore</strong>') && source.includes('<span>learn about Universal Mind</span>'), `${label} has lost the approved global navigation hover label`);
  requireCondition(source.includes('Universal Mind [ I o H ] Logo 512.png') && source.includes('data-atomic-logo data-logo-ready="false"'), `${label} no longer uses the decoded 512px navigation flower`);
  requireCondition(source.includes('if (logo.decode) await logo.decode();') && source.includes('logo.dataset.logoReady = "true";'), `${label} can reveal a partially decoded navigation flower`);
}

requireCondition(atomicLogo.readUInt32BE(16) === 512 && atomicLogo.readUInt32BE(20) === 512, 'the optimized navigation flower is not exactly 512 by 512 pixels');
requireCondition(atomicLogoStat.size < originalLogoStat.size * 0.25, 'the optimized navigation flower is not materially lighter than the approved master PNG');
requireCondition(sharedStyles.includes('.brand-mark[data-logo-ready="false"]') && sharedStyles.includes('visibility: hidden;'), 'the navigation flower can paint before its full decode completes');
requireCondition(controller.includes('await flower.decode();') && controller.includes('let flowerCanvasStarting = false;'), 'the rotating navigation canvas can start from a partially decoded flower');
requireCondition(televisionCss.includes('@media (hover: hover) and (pointer: fine)') && televisionCss.includes('.global-nav-trigger:hover .global-nav-trigger__label'), 'the global navigation label is no longer restricted to intentional computer hover');

const televisionPage = pages.find(({ pagePath }) => pagePath.endsWith('index.html'))?.source || '';
const restoredEmdrPanelStart = televisionPage.indexOf('<div class="adaptive-television-emdr-controls" data-wallet-panel="emdr"');
const restoredEmdrPanelEnd = televisionPage.indexOf('<div class="adaptive-television-audio-controls"', restoredEmdrPanelStart);
const restoredEmdrPanel = restoredEmdrPanelStart >= 0 && restoredEmdrPanelEnd > restoredEmdrPanelStart
  ? televisionPage.slice(restoredEmdrPanelStart, restoredEmdrPanelEnd)
  : '';
const tvChoicePositions = [
  'data-video-mode="music"',
  'data-video-mode="fashion"',
  'data-video-mode="emdr"',
  'data-video-sound-open',
  'data-video-mantra-open',
].map((marker) => televisionPage.indexOf(marker));
requireCondition(tvChoicePositions.every((position) => position >= 0) && tvChoicePositions.every((position, index) => index === 0 || position > tvChoicePositions[index - 1]), 'the TV wallet no longer presents MUSIC, FASHION, EMDR, SOUND and MANTRA in the approved order');
requireCondition(televisionPage.includes('<span>MUSIC</span>') && televisionPage.includes('<span>FASHION</span>') && televisionPage.includes('<span>SOUND</span>') && televisionPage.includes('<span>MANTRA</span>'), 'the five TV choices no longer preserve their approved uppercase labels');
requireCondition((televisionPage.match(/adaptive-television-video-choice--trinity/g) || []).length === 3, 'the EMDR, SOUND and MANTRA trinity no longer shares one visual treatment');
requireCondition(controller.includes('const videoSoundOpen = document.querySelector("[data-video-sound-open]");') && controller.includes('window.dispatchEvent(new CustomEvent("iam:adaptive-sound-open"));'), 'the early SOUND shortcut no longer opens the existing adaptive Sound panel');
requireCondition(controller.includes('const videoMantraOpen = document.querySelector("[data-video-mantra-open]");') && controller.includes('mantraReturnWalletView = "video";') && controller.includes('window.IAMMantraSampler?.open?.();'), 'the early MANTRA shortcut no longer opens the existing sampler independently of EMDR');
requireCondition(controller.includes('const returnView = mantraReturnWalletView;') && controller.includes('setWalletView(returnView);'), 'Mantra no longer returns to the wallet branch that opened it');
requireCondition(televisionCss.includes('grid-template-areas: "home music fashion emdr sound mantra";') && televisionCss.includes('grid-template-columns: 48px repeat(5, minmax(0, 1fr));'), 'the wide TV wallet no longer gives all five choices equal space');
requireCondition(televisionCss.includes('"home music fashion"') && televisionCss.includes('"emdr sound mantra"'), 'the compact TV wallet no longer keeps the trinity together on its own row');
requireCondition(televisionCss.includes('color: #54ae32;') && televisionCss.includes('font-weight: 500;'), 'the trinity no longer uses the wallet army green and lighter label weight');
requireCondition((televisionPage.match(/data-wallet-home/g) || []).length === 8, 'every secondary wallet branch must retain its wallet-home flower');
requireCondition((televisionPage.match(/data-wallet-tooltip="wallet home"/g) || []).length === 8, 'the wallet-home flowers no longer expose the approved rollover');
requireCondition((televisionPage.match(/aria-label="Return to wallet home"/g) || []).length === 8, 'the wallet-home flowers no longer expose the approved accessible label');
requireCondition(televisionPage.includes('data-wallet-resume-view="categories"'), 'the wallet no longer exposes its session resume state for verification');
requireCondition(!televisionPage.includes('adaptive-television-audio-back'), 'Circle still uses the superseded close symbol instead of wallet home');
requireCondition(televisionPage.includes('data-audio-wallet-leave'), 'Circle no longer exposes its dedicated leave control');
requireCondition(controller.includes('audioWalletLeave?.addEventListener("click", leaveAudioWalletCircle);'), 'the dedicated Circle leave control is not wired');
requireCondition(controller.includes('const WALLET_RESUMABLE_VIEWS = new Set(["categories", "emoji", "video", "video-mix", "music", "emdr", "audio", "support", "collect"]);'), 'the safe wallet hierarchy is no longer resumable');
requireCondition(controller.includes('let walletResumeView = "categories";') && controller.includes('function restoreReactionWalletView()'), 'the wallet no longer remembers and restores the last meaningful panel');
requireCondition(controller.includes('setWalletView("closed", { remember: false });'), 'closing the wallet can overwrite its remembered panel');
requireCondition(controller.includes('function closeReactionWalletAfterBloom(button, event)') && controller.includes('closeReactionWalletSoftly();'), 'sending a Bloom no longer uses the shared one-step wallet close while preserving the saved Bloom panel');
requireCondition(controller.includes('releaseBloomWalletCloseGuard();\n    if (walletView === "emoji") scheduleReactionWalletCollapse(3000);'), 'the Bloom close guard no longer waits for the pointer to leave before hover can reopen the saved panel');
requireCondition(controller.includes('function releaseBloomWalletCloseGuardFromPointerMove(event)') && controller.includes('releaseBloomWalletCloseGuardFromPointerMove(event);\n    researchRolloverHosts.forEach'), 'the Bloom close guard can remain locked when the collapsing wallet moves out from under the pointer');
requireCondition(televisionCss.includes('opacity 1250ms ease,') && televisionCss.includes('transform 1250ms cubic-bezier(0.22, 0.72, 0.18, 1),'), 'the shared cinematic wallet close rhythm has changed');
requireCondition(!controller.includes('television-wallet-bloom-closing') && !controller.includes('BLOOM_WALLET_CLOSE_MS') && !televisionCss.includes('television-wallet-bloom-closing'), 'Bloom has regained a separate close timing instead of inheriting the screen-click wallet close');
requireCondition(!controller.includes('television-wallet-bloom-snapping') && !controller.includes('bloomWalletSnapTimer') && !televisionCss.includes('television-wallet-bloom-snapping'), 'Bloom has regained a separate close speed instead of inheriting the signed-off wallet rhythm');
requireCondition(controller.includes('walletHomeButtons.forEach((button) => button.addEventListener("click", returnToWalletHome));'), 'the wallet-home flowers no longer share one state-preserving route home');
requireCondition(controller.includes('window.clearTimeout(reactionWalletCollapseTimer);\n    reactionWalletCollapseTimer = 0;') && controller.includes('setWalletView("categories");\n    event?.currentTarget?.blur?.();'), 'wallet home can still inherit the Bloom collapse timer or retain focus in its hidden panel');
requireCondition(controller.includes('if (walletResumeView === "categories") setReactionWalletOpen(true);'), 'a resumed panel can open during pointer-down and inherit the flower click');
requireCondition(controller.includes('reactionWallet?.addEventListener("click", blockRestoredWalletClickThrough, true);'), 'a restored panel can inherit the completed flower click');
requireCondition(!controller.includes('WALLET_RESUME_TIMEOUT'), 'wallet resume has regained an arbitrary time expiry');
requireCondition(televisionCss.includes('.adaptive-television-wallet-home::after {\n  content: attr(data-wallet-tooltip) !important;'), 'the wallet-home rollover is no longer rendered from its metadata');
requireCondition((televisionPage.match(/data-emdr-style-index=/g) || []).length === 7, 'the EMDR wallet does not expose CB, M8, JBH i, JBH ii, JBH iii, Stella and Neo');
requireCondition(televisionPage.includes('data-emdr-tooltip="Champagne Bohemia — Xaviera Lopez’s animated GIF experience."'), 'the Champagne Bohemia rollover has not been preserved');
requireCondition(televisionPage.includes('data-emdr-tooltip="modul8 infinity — Hexeosis animated GIF experience."'), 'the M8 rollover does not use the approved Hexeosis description');
requireCondition(televisionPage.includes('data-emdr-tooltip="James Bondage Health — Bordelle animated GIF experience."'), 'the JBH rollover does not use the approved description');
requireCondition(televisionPage.includes('data-emdr-tooltip="James Bondage Health — Pirelli 2010 and Shashi Solana — healing sexual trauma in nature."'), 'the JBH ii rollover does not use the provisional editorial description');
requireCondition(televisionPage.includes('data-emdr-tooltip="James Bondage Health — Karl Lagerfeld and Shashi Solana — dissolving toxic masculinity."'), 'the JBH iii rollover does not use the provisional editorial description');
requireCondition(televisionPage.includes('data-emdr-tooltip="Stella geometric experience."'), 'the Stella rollover does not use the approved description');
requireCondition(televisionPage.includes('data-emdr-preset="neo" data-emdr-tooltip="Enter the matrix."') && televisionPage.includes('data-emdr-neo-canvas'), 'Neo must retain its transparent overlay and approved tooltip');
requireCondition(!televisionPage.includes('data-emdr-tooltip="modul8 infinity — Rave animated GIF experience."') && !/data-emdr-tooltip="[^"]*Rave animated GIF experience\.?"/i.test(televisionPage), 'the superseded M8 Rave description is still present');
requireCondition(!/data-emdr-tooltip="[^"]*video experience\.?"/.test(televisionPage), 'an EMDR rollover still uses the rejected video-experience wording');
requireCondition(televisionPage.includes('data-wallet-panel="emdr" data-emdr-controls') && !televisionPage.includes('data-wallet-panel="emdr-active"'), 'the approved single-panel EMDR hierarchy has not been restored');
requireCondition(!televisionPage.includes('adaptive-television-emdr-menu') && !televisionPage.includes('nothing starts until you choose'), 'the superseded neutral EMDR hierarchy is still present');
requireCondition(restoredEmdrPanel.includes('data-wallet-home') && restoredEmdrPanel.includes('aria-label="Return to wallet home"'), 'the restored EMDR wallet has lost its mandatory home flower');
requireCondition(restoredEmdrPanel.includes('data-emdr-toggle') && restoredEmdrPanel.includes('data-emdr-react') && restoredEmdrPanel.includes('data-emdr-automate') && restoredEmdrPanel.includes('data-emdr-intensity'), 'the EMDR wallet no longer contains its power, visual and movement controls');
requireCondition(restoredEmdrPanel.indexOf('data-wallet-home') < restoredEmdrPanel.indexOf('data-emdr-toggle') && restoredEmdrPanel.indexOf('data-emdr-toggle') < restoredEmdrPanel.indexOf('data-emdr-style-index="0"'), 'the direct EMDR power control is no longer between wallet home and the seven preset choices');
requireCondition(!restoredEmdrPanel.includes('data-emdr-mantra-open'), 'the superseded MANTRA control is still exposed inside the EMDR submenu');
requireCondition(restoredEmdrPanel.includes('data-sound-research-source') && restoredEmdrPanel.includes('data-emdr-sound-research') && /data-sound-research-source[^>]*hidden/.test(restoredEmdrPanel), 'the removed EMDR SOUND control no longer preserves its non-visual research-modal source');
requireCondition(restoredEmdrPanel.includes('data-emdr-style-index="0" data-emdr-preset="cb"') && restoredEmdrPanel.includes('data-emdr-style-index="5" data-emdr-preset="stella"') && (restoredEmdrPanel.match(/aria-pressed="false"/g) || []).length >= 6, 'an EMDR preset is selected before the citizen chooses one');
requireCondition(restoredEmdrPanel.includes('data-emdr-react data-emdr-tooltip="React to the music." aria-pressed="false"'), 'music reaction no longer starts off');
requireCondition(restoredEmdrPanel.includes('data-emdr-automate data-emdr-tooltip="Automate the movement." aria-pressed="false"'), 'automatic movement no longer starts off');
requireCondition(restoredEmdrPanel.includes('value="80" step="1" data-emdr-intensity'), 'the Stellar manual baseline is no longer 80 percent');
requireCondition(televisionPage.includes('adaptive-television-research-tooltip-host--sound') && televisionPage.includes('adaptive-television-research-tooltip--sound'), 'the approved Sound research modal source has not been preserved');
requireCondition(televisionCss.includes('min-width: 64px;') && televisionCss.includes('min-height: 48px;') && televisionCss.includes('font-size: 15px;'), 'the six EMDR preset controls no longer use the compact wallet-button scale');
requireCondition(televisionCss.includes('stroke: rgba(255, 255, 255, 0.98);') && televisionCss.includes('fill: rgba(255, 255, 255, 0.98);'), 'the primary EMDR eye icon is no longer white');
requireCondition(controller.includes('let emdrStyleIndex = -1;') && controller.includes('let emdrAutomateEnabled = false;') && controller.includes('let emdrUserIntensity = .8;'), 'the controller no longer keeps a neutral EMDR entry with a manual 80 percent Stellar baseline');
const emdrNavigationStart = controller.indexOf('if (mode === "emdr")');
const emdrNavigationEnd = controller.indexOf('if (mode === "music")', emdrNavigationStart);
const emdrNavigation = controller.slice(emdrNavigationStart, emdrNavigationEnd);
requireCondition(emdrNavigation.includes('if (!syncActiveEmdrControls()) syncEmdrStyleButtons();') && emdrNavigation.includes('setWalletView("emdr");') && !emdrNavigation.includes('setActive(false') && !emdrNavigation.includes('emdrStyleIndex = -1'), 'opening EMDR can still stop or forget the running visual instead of navigating');
requireCondition(!controller.includes('emdrDefaultStarted') && !controller.includes('applyEmdrAdaptation(1);'), 'opening EMDR can still auto-launch Stellar');
requireCondition(controller.includes('behavior: "fixed_manual_baseline_with_cinematic_choreography"') && !controller.includes('updateEmdrIntensityJourney'), 'automation can move the manual intensity baseline again');
requireCondition(emdrThreeArt.includes('function automationComposition(automated, beatPosition)') && emdrThreeArt.includes('["gather", "open", "orbit", "resolve"]') && emdrThreeArt.includes('STELLA_AUTOMATION_PHRASE_BEATS = 64'), 'Stellar automation no longer has its four-scene phrase choreography');
requireCondition(emdrThreeArt.includes('state.motionEnvelope.kick = settle') && emdrThreeArt.includes('state.motionEnvelope.snare = settle') && emdrThreeArt.includes('state.motionEnvelope.accent = settle'), 'Stellar music reaction no longer uses damped kick, snare, and accent gestures');
requireCondition(emdrShader.includes('reactionEnabled: false') && emdrShader.includes('style: 5') && emdrShader.includes('intensity: 0.8'), 'the EMDR runtime defaults no longer match Stellar 80 with reaction off');
requireCondition(controller.includes('localStorage.getItem("iamSoundResearchLayer") !== "off"'), 'the established Sound persistence behavior has not been restored');
requireCondition(televisionPage.includes('Isochronic tone: 7.38088 Hz, carried on a 111.011 Hz sine wave, plus a separate constant 528.088 Hz sine wave, together as one.'), 'the Sound research lightbox no longer describes the approved frequencies exactly');
requireCondition(!televisionPage.includes('constant 528.08 Hz sine wave'), 'the Sound research lightbox has regressed to the superseded 528.08 Hz value');
requireCondition(televisionPage.includes('To learn more about the scientific research behind these selected frequencies, [<a href="science.html#research-sound"'), 'the Sound research lightbox no longer links to its Science evidence');
requireCondition(controller.includes('researchDialogFrequency.hidden = !frequency;') && controller.includes('researchDialogScience.hidden = !scienceHref;'), 'the shared research dialog no longer keeps frequency evidence exclusive to Sound');
requireCondition(controller.includes('researchDialogScienceLink?.addEventListener("click"') && controller.includes('openInVideoPageLayer(researchDialogScienceLink);'), 'the Sound research Science link no longer preserves the full-screen television page layer');
requireCondition(scienceController.includes('function openLayerFromHash()') && scienceController.includes('toggleLayer(layerId, true);'), 'the Science page no longer opens a directly linked research layer');
requireCondition(televisionCss.includes('border-top: 1px solid rgba(211, 216, 222, 0.3);') && televisionCss.includes('border-bottom: 1px solid rgba(211, 216, 222, 0.3);'), 'the Sound frequency evidence is no longer framed by the approved grey hairlines');

const mantraScriptMatch = televisionPage.match(/mantra-sampler\.js\?v=([^"']+)/);
const mantraCssMatch = televisionPage.match(/mantra-sampler\.css\?v=([^"']+)/);
const mantraAudioFxMatch = televisionPage.match(/mantra-audio-fx\.js\?v=([^"']+)/);
requireCondition(mantraScriptMatch, 'the television page no longer loads the mantra sampler');
requireCondition(mantraScriptMatch[1] === expectedMantraSamplerToken, `the mantra sampler cache token ${mantraScriptMatch[1]} does not match ${expectedMantraSamplerToken}`);
requireCondition(mantraCssMatch, 'the television page no longer loads the mantra sampler design');
requireCondition(mantraCssMatch[1] === expectedMantraSamplerCssToken, `the mantra sampler stylesheet token ${mantraCssMatch[1]} does not match ${expectedMantraSamplerCssToken}`);
requireCondition(mantraAudioFxMatch?.[1] === expectedMantraAudioFxToken, `the shared Mantra FX token does not match ${expectedMantraAudioFxToken}`);
requireCondition(televisionPage.includes('data-video-mantra-open'), 'the primary TV wallet no longer opens the mantra sampler');
requireCondition(televisionPage.includes('data-mantra-sampler') && televisionPage.includes('data-mantra-nodes'), 'the full-screen mantra orbit is missing');
requireCondition(!televisionPage.includes('data-wallet-panel="mantra"'), 'the mantra sampler has regressed into the wallet overlay');
requireCondition(televisionPage.includes('data-mantra-bank="tibet"') && televisionPage.includes('data-mantra-bank="ibiza"'), 'the Tibet and Ibiza banks are no longer selectable');
requireCondition(!televisionPage.includes('data-mantra-mode="loop"') && !televisionPage.includes('data-mantra-stop'), 'loop or stop-all controls have returned to the one-hit sampler');
requireCondition(mantraLibrary.banks.tibet.length === 6 && mantraLibrary.banks.ibiza.length === 6, 'each mantra collection must contain exactly six visible nodes');
requireCondition(mantraLibrary.banks.tibet.filter((item) => item.reserved).length === 3, 'the three undecided Tibet nodes are no longer reserved');
requireCondition(mantraLibrary.banks.ibiza.filter((item) => item.source_type === 'reference_sample').length === 3, 'Ibiza must retain exactly the three approved reference samples');
requireCondition(mantraLibrary.banks.ibiza.filter((item) => item.source_type === 'vocoder').length === 3, 'Ibiza must contain the three original vocoder samples');
requireCondition(
  mantraSampler.includes('const sources = sourceById.get(item.id) || new Set();')
    && mantraSampler.includes('sources.add(source);')
    && mantraSampler.includes('source.start(scheduledContextTime, trimStart, sampleDuration);'),
  'a mantra pad can no longer retrigger polyphonically before its earlier voices finish'
);
requireCondition(mantraSampler.includes('source.detune.linearRampToValueAtTime') && mantraSampler.includes('item.pitch_curve'), 'saved drawn pitch lines no longer shape sampler playback');
requireCondition(mantraSampler.includes('document.body.classList.remove("mantra-sampler-open")') && controller.includes('window.addEventListener("iam:mantra-close"') && controller.includes('setWalletView("emdr");'), 'closing the full-screen sampler no longer returns to the restored EMDR wallet');
requireCondition(controller.includes('emdrMantraOpen?.addEventListener("click"') && controller.includes('window.IAMMantraSampler?.open?.();') && !controller.includes('deactivateVisualEmdr();'), 'the Mantra extension no longer opens independently from the restored EMDR controls');
requireCondition(controller.includes('applyEmdrAdaptation(requestedStyleIndex)') && controller.includes('window.IAMEMDR?.setActive(true, { canvas: emdrCanvas });') && controller.includes('startSoundResearchLayer();'), 'manual EMDR style selection no longer starts the chosen visual with Sound');
requireCondition(televisionCss.includes('width: min(960px, calc(100vw - 38px)) !important;'), 'the stellar EMDR wallet is no longer wide enough to contain its home and Sound controls');
requireCondition(televisionPage.includes('data-emdr-controls-view="neutral"'), 'the EMDR wallet no longer starts in its neutral chooser state');
requireCondition(controller.includes('reactionWallet.dataset.emdrControlsView = selectedPreset?.gifPreset') && controller.includes('selectedPreset?.key === "stella" ? "stellar"') && controller.includes('selectedPreset?.key === "neo" ? "neo" : "neutral"'), 'the EMDR wallet no longer discloses controls according to the selected preset');
requireCondition(televisionCss.includes('[data-emdr-controls-view="neutral"] .adaptive-television-emdr-react') && televisionCss.includes('[data-emdr-controls-view="gif"] .adaptive-television-emdr-react') && televisionCss.includes('.adaptive-television-emdr-toggle[aria-pressed="true"]'), 'neutral and GIF EMDR views no longer keep unrelated advanced controls hidden or expose direct power state');
requireCondition(controller.includes('emdrToggle?.addEventListener("click"') && controller.includes('const wasActive = Boolean(window.IAMEMDR?.active);') && controller.includes('? window.IAMEMDR?.setActive(false') && controller.includes(': window.IAMEMDR?.setActive(true') && !controller.includes('emdrToggle?.addEventListener("click", (event) => {\n    event.preventDefault();\n    event.stopPropagation();\n    window.IAMEMDR?.setActive(false'), 'the direct EMDR control no longer toggles the selected visual without forgetting its style');
requireCondition(mantraSampler.includes('television-mantra-sample-active') && !mantraSampler.includes('iam:mantra-playback-change'), 'mantra playback state must remain visible without requesting programme ducking');
requireCondition(!controller.includes('setMantraSamplerDucking') && !controller.includes('mantraSamplerDuckActive') && !controller.includes('mantraDuckedMedia'), 'Mantra playback can still lower the programme volume');
requireCondition(controller.includes('getProgrammeLevel()') && controller.includes('measuredLevel * media.volume'), 'the Mantra sampler no longer receives a read-only programme loudness measurement');
requireCondition(mantraSampler.includes('PROGRAMME_WINDOW_MS = 3000') && mantraSampler.includes('Math.floor(sorted.length * 0.75)') && mantraSampler.includes('PROGRAMME_MAX_ATTENUATION_DB = -3'), 'Mantra adaptation no longer uses a stable three-second loudness window capped at minus three decibels');
requireCondition(mantraSampler.includes('const programmeGain = adaptiveProgrammeGain();') && mantraSampler.includes('* programmeGain') && !mantraSampler.includes('.volume ='), 'algorithmic Mantra balance can change programme volume or is no longer latched per trigger');
requireCondition(controller.includes('Math.max(0, Math.min(1, (now - startedAt) / duration))'), 'voice-assistant volume animation can once again overrun the media volume range');
requireCondition(mantraSamplerCss.includes('.mantra-orbit__node') && mantraSamplerCss.includes('border-radius: 50%;'), 'the Audio Rooms-inspired circular sampler nodes are missing');
requireCondition(!mantraSamplerCss.includes('clip-path: polygon'), 'hexagonal sampler artwork has returned');
requireCondition(mantraSamplerCss.includes('color: #fff;') && mantraSamplerCss.includes('color: rgba(255, 255, 255, 0.72);'), 'active Mantra circle labels are no longer white');
requireCondition(mantraSamplerCss.includes('top: max(14px, env(safe-area-inset-top));') && mantraSamplerCss.includes('min-width: 80px;') && mantraSamplerCss.includes('height: 30px;'), 'the Tibet and Ibiza selector no longer clears the top Mantra circle');
requireCondition(!televisionPage.includes('one hit · retrigger anytime') && !televisionPage.includes('class="mantra-orbit__studio"') && !televisionPage.includes('data-mantra-status'), 'the Mantra centre contains copy beyond the flower and bank name');
requireCondition(mantraStudioPage.includes('data-editor-tab="pad"') && mantraStudioPage.includes('data-editor-tab="sample"') && mantraStudioPage.includes('data-editor-tab="pitch"') && mantraStudioPage.includes('data-editor-tab="amp"') && mantraStudioPage.includes('data-editor-tab="fx"'), 'the owner studio no longer exposes Pad, Sample, Pitch, Amp and FX editing');
requireCondition(mantraStudioScript.includes('pitchCanvas?.addEventListener("pointermove"') && mantraStudioScript.includes('pitchCurve = simplifyCurve(pitchCurve);'), 'the pitch editor is no longer directly drawable');
requireCondition(mantraStudioScript.includes('getByteTimeDomainData') && mantraStudioPage.includes('data-vu-meter'), 'the owner preview no longer has a live VU meter');
const mantraGainInput = mantraStudioPage.match(/<input type="range" min="0" max="([^"]+)" value="1" step="0\.001" data-sample-gain>/);
requireCondition(mantraGainInput && Math.abs(20 * Math.log10(Number(mantraGainInput[1])) - 24) < 0.01, 'the Mantra Studio Gain control no longer reaches +24 dB');
requireCondition(mantraStudioPage.includes('data-sample-normalise') && mantraStudioPage.includes('>normalise sample</button>'), 'the Pad editor no longer exposes the requested normalise button');
requireCondition(mantraStudioScript.includes('const NORMALISE_TARGET_DB = -12;') && mantraStudioScript.includes('function trimmedRms(buffer)') && mantraStudioScript.includes('NORMALISE_TARGET_RMS / average'), 'normalise no longer raises the current trim toward a strong average level');
requireCondition(mantraStudioScript.includes('function createPeakLimiter(ctx)') && mantraStudioScript.includes('limiter.threshold.value = -1;') && mantraStudioScript.includes('limiter.connect(analyser).connect(ctx.destination)'), 'the Studio preview no longer contains high-gain peaks');
requireCondition(
  mantraSampler.includes('Math.min(15.849, itemGain)')
    && mantraSampler.includes('function outputBus(ctx)')
    && mantraSampler.includes('masterGain.connect(masterLimiter)')
    && mantraSampler.includes('masterLimiter.connect(outputAnalyser)')
    && mantraSampler.includes('outputAnalyser.connect(ctx.destination)'),
  'saved +24 dB polyphonic Mantra gain no longer reaches volume-controlled, metered, master-limited playback'
);
requireCondition(mantraLibraryEndpoint.includes('const MANTRA_MAX_GAIN = 15.849;') && mantraLibraryEndpoint.includes('$gain > MANTRA_MAX_GAIN'), 'the owner API no longer accepts the Studio +24 dB gain range safely');
requireCondition(!mantraStudioScript.includes('currentBank !== "ibiza"') && mantraStudioScript.includes('await uploadAudio(file, "vocoder", renderedVocoderDuration, target);'), 'Voice Lab can no longer save a render to a selected Tibet pad');
requireCondition(mantraStudioScript.includes('bank: currentBank') && mantraStudioScript.includes('slot: currentSlot') && mantraStudioPage.includes('select any pad, choose a voice'), 'Voice Lab no longer preserves the selected bank and pad through rendering');
const mantraStudioScriptMatch = mantraStudioPage.match(/mantra-studio\.js\?v=([^"']+)/);
const mantraVoiceDspMatch = mantraStudioPage.match(/mantra-voice-dsp\.js\?v=([^"']+)/);
const mantraStudioCssMatch = mantraStudioPage.match(/mantra-studio\.css\?v=([^"']+)/);
const mantraStudioAudioFxMatch = mantraStudioPage.match(/mantra-audio-fx\.js\?v=([^"']+)/);
requireCondition(mantraStudioScriptMatch?.[1] === expectedMantraStudioToken, `the Mantra Studio cache token does not match ${expectedMantraStudioToken}`);
requireCondition(mantraVoiceDspMatch?.[1] === expectedMantraVoiceDspToken, `the Mantra Voice DSP cache token does not match ${expectedMantraVoiceDspToken}`);
requireCondition(mantraStudioCssMatch?.[1] === expectedMantraStudioCssToken, `the Mantra Studio stylesheet token does not match ${expectedMantraStudioCssToken}`);
requireCondition(mantraStudioAudioFxMatch?.[1] === expectedMantraAudioFxToken, `the Studio shared FX token does not match ${expectedMantraAudioFxToken}`);
requireCondition(mantraStudioPage.includes('data-fx-slot="a"') && mantraStudioPage.includes('data-fx-slot="b"') && mantraStudioPage.includes('data-fx-bypass'), 'Mantra FX no longer exposes A/B comparison and explicit bypass');
requireCondition(mantraStudioPage.includes('data-fx-reverb-mix') && mantraStudioPage.includes('data-fx-spectral-feedback') && mantraStudioPage.includes('original audio stays untouched'), 'Mantra FX no longer exposes the non-destructive reverb and spectral delay controls');
requireCondition(mantraStudioScript.includes('fx: fxState') && mantraStudioScript.includes('if (!raw && fxEngine?.connect)') && mantraStudioScript.includes('fxState = fxEngine?.normaliseState?.(selected.fx)'), 'Mantra FX settings are no longer saved and reproduced without processing Voice Lab previews');
requireCondition(mantraAudioFx.includes('ctx.createConvolver()') && mantraAudioFx.includes('ctx.createBiquadFilter()') && mantraAudioFx.includes('const bands = [') && mantraAudioFx.includes('feedback.gain.value'), 'the shared FX graph no longer contains a reverb and multi-band feedback delay');
requireCondition(mantraAudioFx.includes('reverb: { mix: 0') && mantraAudioFx.includes('spectral_delay: { mix: 0') && mantraAudioFx.includes('if (normalised.bypass)'), 'legacy pads no longer default dry or FX bypass is not implemented in the graph');
requireCondition(mantraSampler.includes('state: item.fx') && mantraSampler.includes('window.IAMMantraAudioFX.connect'), 'saved Mantra FX are no longer reproduced by the six-node sampler');
requireCondition(mantraLibraryEndpoint.includes("mantra_fx_state($request['fx']") && mantraLibraryEndpoint.includes("'feedback' => mantra_fx_number") && mantraLibraryEndpoint.includes('0, 0.65, 0.18'), 'the owner API no longer validates and persists the non-destructive FX state');
requireCondition(mantraStudioCss.includes('grid-template-columns: repeat(5, 1fr);') && mantraStudioCss.includes('.mantra-fx__groups') && mantraStudioCss.includes('.mantra-fx.is-bypassed'), 'the Studio FX editor no longer fits the established editing interface');
const voicePresetIds = Array.from(mantraStudioPage.matchAll(/data-vocoder-voice="([^"]+)"/g), (match) => match[1]);
requireCondition(voicePresetIds.length === 18 && new Set(voicePresetIds).size === 18, 'Voice Lab must expose 18 distinct human, robot and vocoder presets');
requireCondition(['Fred', 'Trinoids', 'Zarvox'].every((voice) => mantraStudioPage.includes(`>${voice}</button>`)), 'Voice Lab is missing one of the three supplied Speaking of Witch reference voices');
requireCondition(voicePresetIds.filter((id) => id.startsWith('human-')).length === 6 && voicePresetIds.filter((id) => id.startsWith('robot-')).length === 6 && voicePresetIds.filter((id) => id.startsWith('vocoder-')).length === 6, 'Voice Lab must retain six options in each voice family');
requireCondition(!mantraStudioScript.includes('synthesizeVocoder') && !mantraStudioScript.includes('phonemeMap') && mantraStudioScript.includes('fetch(voiceEndpoint'), 'the unusable browser phoneme oscillator has not been fully replaced');
requireCondition(mantraStudioScript.includes('processor.processVoice({') && mantraStudioScript.includes('speechBuffer') && mantraStudioScript.includes('effectAmount: request.effect_amount'), 'Robot and Vocoder presets no longer process the rendered speech through the carrier DSP');
requireCondition(mantraVoiceDsp.includes('function applyRobotDsp(') && mantraVoiceDsp.includes('function applyVocoderDsp(') && mantraVoiceDsp.includes('function bandpassCoefficients('), 'the actual robot ring modulation or filter-bank vocoder engine is missing');
requireCondition(voicePresetIds.every((id) => mantraVoiceEndpoint.includes(`'${id}' =>`)), 'the secure voice endpoint does not implement every visible Voice Lab preset');
requireCondition(mantraVoiceEndpoint.includes("($_SESSION['quantum_tree_owner'] ?? false) !== true") && mantraVoiceEndpoint.includes("hash_equals($_SESSION['quantum_tree_csrf'], $csrf)"), 'the voice endpoint no longer requires the owner session and CSRF token');
requireCondition(mantraVoiceEndpoint.includes('realtime-staging-iam-citizen-needs-inference.universalmind.workers.dev/mantra-voice') && mantraVoiceEndpoint.includes("($_SESSION['quantum_tree_owner'] ?? false) !== true"), 'Voice Lab no longer routes authenticated staging requests through the configured speech Worker');
requireCondition(citizenNeedsWorker.includes('handleMantraVoice(request, env)') && citizenNeedsWorker.includes('https://api.openai.com/v1/audio/speech'), 'the configured Worker no longer renders Mantra speech');
requireCondition(citizenNeedsWorker.includes('model: "gpt-4o-mini-tts"') && citizenNeedsWorker.includes('response_format: "wav"'), 'the Mantra Worker no longer requests the supported speech model and WAV output');
requireCondition(citizenNeedsWorker.includes('Speech intelligibility is the first priority') && citizenNeedsWorker.includes('Say only the exact supplied text.'), 'Voice Lab no longer protects intelligibility or exact script delivery');
requireCondition(voicePresetIds.every((id) => citizenNeedsWorker.includes(`"${id}"`)), 'the configured speech Worker does not implement every visible Voice Lab preset');
requireCondition(mantraLibraryEndpoint.includes('MANTRA_OWNER_KEY_HASH') && mantraLibraryEndpoint.includes('move_uploaded_file'), 'the mantra library endpoint no longer protects owner uploads');
requireCondition(mantraLibraryEndpoint.includes("hash_equals($_SESSION['quantum_tree_csrf'], $csrf)") && mantraLibraryEndpoint.includes('file_put_contents($temporary, $json, LOCK_EX)'), 'the mantra library endpoint has lost CSRF verification or atomic writes');
requireCondition(mantraSamples.scope.includes('Private password-gated concept mockup only'), 'the mantra sample manifest no longer limits these references to the private mockup');
requireCondition(mantraSamples.replacementRule.includes('replace every reference asset with a licensed master or newly commissioned recording'), 'the mantra sample manifest no longer requires licensed public replacements');
requireCondition(mantraSamples.samples.length === 9, 'the mantra source manifest must contain exactly nine current reference samples');
requireCondition(mantraSamples.reserved.length === 3, 'the source manifest must retain three reserved Tibet positions');
requireCondition(mantraSamples.samples.every((sample) => sample.rightsStatus === 'uncleared_reference'), 'every private reference sample must be marked uncleared');
requireCondition(new Set(mantraSamples.samples.map((sample) => sample.id)).size === mantraSamples.samples.length, 'the mantra source manifest contains duplicate sample ids');
const handledSampleDurations = new Map([
  ['tibet-universe', 13.95],
  ['tibet-one-life', 18],
  ['tibet-multiplicity', 21.7],
  ['ibiza-mind-body-soul', 12.05],
  ['ibiza-open-mind', 11.16],
  ['ibiza-glowing', 13.8],
]);
for (const [sampleId, expectedDuration] of handledSampleDurations) {
  const source = mantraSamples.samples.find((sample) => sample.id === sampleId);
  const libraryItem = [...mantraLibrary.banks.tibet, ...mantraLibrary.banks.ibiza].find((item) => item.id === sampleId);
  requireCondition(source?.phraseWindow && source?.editHandles?.afterSeconds === 5, `${sampleId} no longer records the original phrase and five-second trailing edit handle`);
  requireCondition(source?.editHandles?.beforeSeconds === 5 || source?.editHandles?.beforeLimitedBySourceStart === true, `${sampleId} no longer records its five-second leading handle or source-start limit`);
  requireCondition(Math.abs(Number(libraryItem?.trim_end) - expectedDuration) < 0.001, `${sampleId} does not expose the complete longer source recording to the waveform editor`);
}

await import(`${pathToFileURL(mantraVoiceDspPath).href}?preflight=${expectedMantraVoiceDspToken}`);
const voiceDsp = globalThis.IAMMantraVoiceDSP;
const nonHumanPresetIds = voicePresetIds.filter((id) => !id.startsWith('human-'));
requireCondition(nonHumanPresetIds.every((id) => voiceDsp?.ROBOT_PRESETS?.[id] || voiceDsp?.VOCODER_PRESETS?.[id]), 'one or more visible Robot or Vocoder presets has no real DSP configuration');
const dspSampleRate = 24000;
const dspProbeData = Float32Array.from({ length: dspSampleRate }, (_, index) => {
  const time = index / dspSampleRate;
  const syllable = 0.24 + 0.76 * Math.max(0, Math.sin(time * Math.PI * 5));
  return syllable * (
    Math.sin(time * Math.PI * 2 * 118) * 0.45
    + Math.sin(time * Math.PI * 2 * 236) * 0.2
    + Math.sin(time * Math.PI * 2 * 944) * 0.12
  );
});
const dspProbeBuffer = {
  numberOfChannels: 1,
  length: dspProbeData.length,
  sampleRate: dspSampleRate,
  getChannelData: () => dspProbeData,
};
const robotProbe = voiceDsp.processVoice({ audioBuffer: dspProbeBuffer, preset: 'robot-machine', effectAmount: 0.75 });
const vocoderProbe = voiceDsp.processVoice({ audioBuffer: dspProbeBuffer, preset: 'vocoder-neon', effectAmount: 0.75 });
const probeDifference = (output) => Math.sqrt(output.reduce((sum, sample, index) => sum + (sample - dspProbeData[index]) ** 2, 0) / output.length);
requireCondition(robotProbe.mode === 'robot' && robotProbe.blob.size > 44 && probeDifference(robotProbe.samples) > 0.08, 'the Robot path does not produce an audibly transformed WAV');
requireCondition(vocoderProbe.mode === 'vocoder' && vocoderProbe.blob.size > 44 && probeDifference(vocoderProbe.samples) > 0.08, 'the Vocoder path does not produce an audibly transformed WAV');
for (const sample of mantraSamples.samples) {
  const assetStat = await fs.stat(path.join(IAM_DIR, sample.asset));
  requireCondition(assetStat.size > 15000, `${sample.id} reference audio is missing or unexpectedly small`);
  requireCondition(assetStat.size < 500000, `${sample.id} reference audio is unexpectedly large for a sampler pad`);
}

console.log(`Adaptive music handoff preflight passed (${expectedCacheToken}).`);
