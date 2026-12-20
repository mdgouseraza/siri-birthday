import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE_URL = process.env.TEST_URL || 'http://127.0.0.1:4173';

function findCachedHeadlessShell() {
  const cacheRoot = path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright');
  try {
    const candidates = fs.readdirSync(cacheRoot)
      .filter((name) => name.startsWith('chromium_headless_shell-'))
      .sort((a, b) => Number(b.split('-').at(-1)) - Number(a.split('-').at(-1)));
    const platform = process.platform === 'darwin' ? 'mac' : process.platform;
    for (const candidate of candidates) {
      const executable = path.join(cacheRoot, candidate, `chrome-headless-shell-${platform}-${process.arch}`, 'chrome-headless-shell');
      if (fs.existsSync(executable)) return executable;
    }
  } catch {
    // Let Playwright report its usual missing browser error.
  }
  return undefined;
}

const VIEWPORTS = [
  { name: 'android-compact', width: 360, height: 800, isMobile: true, hasTouch: true },
  { name: 'iphone-14', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'iphone-pro-max', width: 430, height: 932, isMobile: true, hasTouch: true },
  { name: 'tablet-portrait', width: 768, height: 1024, isMobile: true, hasTouch: true },
  { name: 'tablet-landscape', width: 1024, height: 768, isMobile: false, hasTouch: true },
  { name: 'laptop', width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: 'desktop-hd', width: 1920, height: 1080, isMobile: false, hasTouch: false },
];

async function run() {
  const executablePath = findCachedHeadlessShell();
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
    ...(executablePath ? { executablePath } : {}),
  });

  const results = { viewports: [], fallbacks: [], errors: [] };

  try {
    // 1. Test all 7 viewports
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
      });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') pageErrors.push(msg.text());
      });

      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('#enter-btn', { state: 'visible', timeout: 15000 });
      await page.waitForFunction(() => Boolean(window.__SIRI_DEBUG__), { timeout: 45000 });
      const chapterLinks = await page.locator('#story-nav a').count();
      if (chapterLinks !== 8) throw new Error(`Expected 8 chapter navigation links on ${vp.name}, got ${chapterLinks}`);
      const threeChunkLoadedBeforeEnter = await page.evaluate(() =>
        performance.getEntriesByType('resource').some((entry) => /\/assets\/three-[^/]+\.js/.test(entry.name))
      );
      if (threeChunkLoadedBeforeEnter) throw new Error(`Three.js loaded before the invitation on ${vp.name}`);

      // Click Enter Gate
      await page.click('#enter-btn');
      await page.waitForFunction(
        () => ['ready', 'fallback'].includes(window.__SIRI_DEBUG__.sceneStatus),
        { timeout: 45000 }
      );
      const coreModelsBeforeScroll = await page.evaluate(() => window.__SIRI_DEBUG__.loadedFestivalModels);

      // Scroll through page to trigger lazy videos & images
      const totalH = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y <= totalH; y += Math.max(400, Math.floor(vp.height * 0.8))) {
        await page.evaluate((pos) => window.scrollTo(0, pos), y);
        await page.waitForTimeout(120);
      }
      await page.waitForTimeout(600);
      await page.waitForFunction(() => window.__SIRI_DEBUG__.loadedFestivalModels === 5, { timeout: 20000 });

      // Check overflow
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );

      // Check images loaded
      const brokenImages = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        return imgs
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => img.getAttribute('src'));
      });
      const videoState = await page.evaluate(() => {
        const videos = Array.from(document.querySelectorAll('video'));
        return {
          count: videos.length,
          hydrated: videos.filter((video) => Boolean(video.getAttribute('src'))).length,
          ready: videos.filter((video) => video.readyState >= 1).length,
        };
      });
      const storyState = await page.evaluate(() => ({
        storySections: document.querySelectorAll('main .chapter').length,
        ayurvedaCards: document.querySelectorAll('#ayurveda-cards .card').length,
        storyChapters: document.querySelectorAll('#chapters-grid .card').length,
        memories: document.querySelectorAll('#memories-grid .polaroid').length,
        letterParagraphs: document.querySelectorAll('#letter-paper p').length,
      }));

      // Test Cake Blow & Relight
      await page.locator('#blow-btn').scrollIntoViewIfNeeded();
      await page.click('#blow-btn');
      await page.waitForTimeout(250);
      const cakeLitAfterBlow = await page.evaluate(() => window.__SIRI_DEBUG__.isCakeLit());
      const wishVisible = await page.locator('#cake-wish-msg.show').count();

      await page.click('#blow-btn');
      await page.waitForTimeout(150);
      const cakeLitAfterRelight = await page.evaluate(() => window.__SIRI_DEBUG__.isCakeLit());

      // Test Audio controls
      await page.click('#mute-btn');
      const mutedState = await page.evaluate(() => window.__SIRI_DEBUG__.getAudioState().muted);
      await page.click('#mute-btn');

      const debug = await page.evaluate(() => ({
        tier: window.__SIRI_DEBUG__.profile.tier,
        sakuraCount: window.__SIRI_DEBUG__.profile.sakuraCount,
        fireflyCount: window.__SIRI_DEBUG__.profile.fireflyCount,
        pixelRatio: window.__SIRI_DEBUG__.profile.pixelRatio,
        shadows: window.__SIRI_DEBUG__.profile.shadows,
        targetFps: window.__SIRI_DEBUG__.profile.targetFps,
        readyMs: window.__SIRI_DEBUG__.readyMs,
        festivalSceneReadyMs: window.__SIRI_DEBUG__.festivalSceneReadyMs,
        decorationsReadyMs: window.__SIRI_DEBUG__.decorationsReadyMs,
        cakeReadyMs: window.__SIRI_DEBUG__.cakeReadyMs,
        jsHeapBytes: performance.memory?.usedJSHeapSize ?? null,
        resourceTransferBytes: performance.getEntriesByType('resource')
          .filter((entry) => entry.transferSize > 0)
          .reduce((sum, entry) => sum + entry.transferSize, 0),
        backend: window.__SIRI_DEBUG__.benchmark.backend,
        wasmMs: window.__SIRI_DEBUG__.benchmark.wasmMs,
        tsMs: window.__SIRI_DEBUG__.benchmark.tsMs,
        speedup: window.__SIRI_DEBUG__.benchmark.speedup,
        webglActive: window.__SIRI_DEBUG__.webglActive,
        cake3dOk: window.__SIRI_DEBUG__.cake3dOk,
        loadedFestivalModels: window.__SIRI_DEBUG__.loadedFestivalModels,
        festivalParticles: window.__SIRI_DEBUG__.festivalParticles,
        fps: window.__SIRI_DEBUG__.getFps(),
      }));

      results.viewports.push({
        ...vp,
        overflow,
        brokenImages,
        cakeLitAfterBlow,
        wishVisible: wishVisible === 1,
        cakeLitAfterRelight,
        mutedState,
        chapterLinks,
        videoState,
        storyState,
        coreModelsBeforeScroll,
        debug,
        pageErrors,
      });

      await ctx.close();
    }

    // 2. Exercise mobile navigation, touch cake drag, audio and real video playback.
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errs.push(msg.text());
      });
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForFunction(() => Boolean(window.__SIRI_DEBUG__), { timeout: 45000 });
      await page.click('#enter-btn');
      await page.waitForFunction(
        () => ['ready', 'fallback'].includes(window.__SIRI_DEBUG__.sceneStatus),
        { timeout: 45000 }
      );
      await page.waitForFunction(() => window.__SIRI_DEBUG__.getAudioState().playing, { timeout: 4000 }).catch(() => {});
      let audioStartedAfterEnter = await page.evaluate(() => window.__SIRI_DEBUG__.getAudioState().playing);
      if (!audioStartedAfterEnter) {
        await page.locator('#audio-btn').tap();
        await page.waitForFunction(() => window.__SIRI_DEBUG__.getAudioState().playing, { timeout: 8000 });
        audioStartedAfterEnter = true;
      }
      await page.locator('#audio-btn').tap();
      await page.waitForFunction(() => !window.__SIRI_DEBUG__.getAudioState().playing, { timeout: 3000 });
      const audioPauseControlWorked = await page.evaluate(() => !window.__SIRI_DEBUG__.getAudioState().playing);
      await page.locator('#volume-slider').evaluate((input) => {
        input.value = '0.4';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      const audioVolume = await page.evaluate(() => window.__SIRI_DEBUG__.getAudioState().volume);
      await page.locator('#story-nav a[href="#ch-cake"]').click();
      const cakeHash = await page.evaluate(() => window.location.hash);
      await page.locator('#cake-canvas-wrap canvas').scrollIntoViewIfNeeded();
      const cakeCanvas = page.locator('#cake-canvas-wrap canvas');
      const cakeBox = await cakeCanvas.boundingBox();
      if (!cakeBox) throw new Error('Cake canvas has no visible bounds');
      const dragY = cakeBox.y + cakeBox.height / 2;
      await page.mouse.move(cakeBox.x + cakeBox.width / 2, dragY);
      await page.mouse.down();
      await page.mouse.move(cakeBox.x + cakeBox.width / 2 + 60, dragY, { steps: 4 });
      await page.mouse.up();
      await page.waitForFunction(() => Math.abs(window.__SIRI_DEBUG__.getCakeRotationY()) > 0.1, { timeout: 3000 }).catch(() => {});
      const rotationChanged = await page.evaluate(() => Math.abs(window.__SIRI_DEBUG__.getCakeRotationY()) > 0.1);
      await page.locator('#blow-btn').tap();
      const touchCakeWorked = await page.evaluate(() => window.__SIRI_DEBUG__.isCakeLit() === false);
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await page.waitForFunction(() =>
        !window.__SIRI_DEBUG__.festivalRenderState.running && !window.__SIRI_DEBUG__.getCakeRenderState().running
      );
      const hiddenTabPausedScenes = await page.evaluate(() =>
        !window.__SIRI_DEBUG__.festivalRenderState.running && !window.__SIRI_DEBUG__.getCakeRenderState().running
      );
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: false });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await page.waitForFunction(() => window.__SIRI_DEBUG__.festivalRenderState.running);
      await page.locator('#ch-finale').scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200);
      const videoPlayback = await page.evaluate(() => {
        const video = Array.from(document.querySelectorAll('video')).at(-1);
        return { src: Boolean(video?.getAttribute('src')), currentTime: video?.currentTime ?? 0, readyState: video?.readyState ?? 0 };
      });
      results.integrations = { cakeHash, rotationChanged, touchCakeWorked, hiddenTabPausedScenes, audioStartedAfterEnter, audioPauseControlWorked, audioVolume, videoPlayback, errs };
      await ctx.close();
    }

    // 3. Missing GLBs must leave the story usable and render the character fallback.
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.route('**/assets/models/**/*.glb', (route) => route.abort());
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForFunction(() => Boolean(window.__SIRI_DEBUG__), { timeout: 45000 });
      await page.click('#enter-btn');
      await page.waitForFunction(
        () => ['ready', 'fallback'].includes(window.__SIRI_DEBUG__.sceneStatus),
        { timeout: 45000 }
      );
      await page.locator('#ch-cake').scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      const missingAsset = await page.evaluate(() => ({
        webglActive: window.__SIRI_DEBUG__.webglActive,
        cake3dOk: window.__SIRI_DEBUG__.cake3dOk,
        fallbackImage: Boolean(document.querySelector('#cake-canvas-wrap img')),
      }));
      results.missingAssets = { ...missingAsset, errs };
      await ctx.close();
    }

    // 4. Test Fallbacks: ?nowasm=1, ?nowebgl=1, reducedMotion, quality override.
    const fallbackCases = [
      { name: 'no-wasm', query: '?nowasm=1', reducedMotion: 'no-preference' },
      { name: 'no-webgl', query: '?nowebgl=1', reducedMotion: 'no-preference' },
      { name: 'reduced-motion', query: '', reducedMotion: 'reduce' },
      { name: 'performance-profile', query: '?quality=performance', reducedMotion: 'no-preference' },
      { name: 'no-intersection-observer', query: '', reducedMotion: 'no-preference' },
    ];

    for (const fc of fallbackCases) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        reducedMotion: fc.reducedMotion,
      });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      if (fc.name === 'no-intersection-observer') {
        await page.addInitScript(() => {
          Object.defineProperty(window, 'IntersectionObserver', { configurable: true, value: undefined });
        });
      }
      await page.goto(`${BASE_URL}/${fc.query}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForFunction(() => Boolean(window.__SIRI_DEBUG__), { timeout: 45000 });
      await page.click('#enter-btn');
      await page.waitForFunction(
        () => ['ready', 'fallback'].includes(window.__SIRI_DEBUG__.sceneStatus),
        { timeout: 45000 }
      );
      let videoFallbackState = null;
      if (fc.name === 'no-intersection-observer') {
        const videoHydrationBeforeScroll = await page.evaluate(() =>
          Array.from(document.querySelectorAll('video')).filter((video) => Boolean(video.getAttribute('src'))).length
        );
        await page.evaluate(() => {
          const lastVideo = Array.from(document.querySelectorAll('video')).at(-1);
          lastVideo?.scrollIntoView({ behavior: 'instant', block: 'center' });
          window.dispatchEvent(new Event('scroll'));
        });
        await page.waitForFunction(
          () => Boolean(Array.from(document.querySelectorAll('video')).at(-1)?.getAttribute('src')),
          { timeout: 5000 }
        );
        const lastVideoHydrated = await page.evaluate(() => Boolean(Array.from(document.querySelectorAll('video')).at(-1)?.getAttribute('src')));
        videoFallbackState = { videoHydrationBeforeScroll, lastVideoHydrated };
      }
      const dbg = await page.evaluate(() => ({
        backend: window.__SIRI_DEBUG__.benchmark.backend,
        tier: window.__SIRI_DEBUG__.profile.tier,
        sakuraCount: window.__SIRI_DEBUG__.profile.sakuraCount,
        fireflyCount: window.__SIRI_DEBUG__.profile.fireflyCount,
        pixelRatio: window.__SIRI_DEBUG__.profile.pixelRatio,
        shadows: window.__SIRI_DEBUG__.profile.shadows,
        targetFps: window.__SIRI_DEBUG__.profile.targetFps,
        webglActive: window.__SIRI_DEBUG__.webglActive,
        reducedMotion: window.__SIRI_DEBUG__.profile.reducedMotion,
        hasFallbackClass: document.getElementById('webgl-bg')?.classList.contains('fallback-2d'),
        cakeFallback: Boolean(document.querySelector('#cake-canvas-wrap img')),
        smoothScrollActive: window.__SIRI_DEBUG__.smoothScrollActive,
      }));
      results.fallbacks.push({ name: fc.name, ...dbg, videoFallbackState, errs });
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  console.log(JSON.stringify(results, null, 2));

  // Assert zero failures
  for (const v of results.viewports) {
    if (v.overflow) throw new Error(`Overflow detected on ${v.name}`);
    if (v.brokenImages.length) throw new Error(`Broken images on ${v.name}: ${v.brokenImages.join(', ')}`);
    if (v.cakeLitAfterBlow !== false) throw new Error(`Cake did not blow out on ${v.name}`);
    if (!v.wishVisible) throw new Error(`Wish message did not appear on ${v.name}`);
    if (v.cakeLitAfterRelight !== true) throw new Error(`Cake did not relight on ${v.name}`);
    if (v.pageErrors.length) throw new Error(`Page errors on ${v.name}: ${v.pageErrors.join(' | ')}`);
    if (!v.mutedState) throw new Error(`Mute toggle did not update on ${v.name}`);
    if (v.videoState.hydrated === 0) throw new Error(`No lazy video hydrated after scrolling on ${v.name}`);
    if (v.storyState.storySections !== 8 || v.storyState.ayurvedaCards !== 4 || v.storyState.storyChapters !== 6 || v.storyState.memories !== 2 || v.storyState.letterParagraphs !== 5) {
      throw new Error(`Birthday story content was incomplete on ${v.name}`);
    }
    if (v.debug.loadedFestivalModels !== 5 || v.debug.festivalParticles.sakuraCount === 0 || !v.debug.festivalParticles.firefliesActive) {
      throw new Error(`Festival models or particle effects were unavailable on ${v.name}`);
    }
    if (![v.debug.festivalSceneReadyMs, v.debug.decorationsReadyMs, v.debug.cakeReadyMs].every(Number.isFinite)) {
      throw new Error(`Deferred scene assets did not finish loading on ${v.name}`);
    }
    if (v.coreModelsBeforeScroll !== 2) throw new Error(`Optional festival models were not deferred on ${v.name}`);
    if (v.isMobile && (v.debug.sakuraCount > 420 || v.debug.fireflyCount > 220 || v.debug.pixelRatio > 1.35 || v.debug.shadows)) {
      throw new Error(`Mobile quality budget was not applied on ${v.name}`);
    }
    if (v.name === 'tablet-landscape' && (v.debug.tier !== 'BALANCED' || v.debug.sakuraCount !== 260 || v.debug.shadows)) {
      throw new Error('Touch tablet landscape did not receive the mobile rendering profile');
    }
  }
  if (results.integrations.cakeHash !== '#ch-cake') throw new Error('Mobile chapter navigation did not reach the cake section');
  if (!results.integrations.rotationChanged) throw new Error('Touch drag did not rotate the cake');
  if (!results.integrations.touchCakeWorked) throw new Error('Touch did not activate cake interaction');
  if (!results.integrations.hiddenTabPausedScenes) throw new Error('WebGL renderers did not pause while the document was hidden');
  if (!results.integrations.audioStartedAfterEnter) throw new Error('Audio did not start from the user gesture');
  if (!results.integrations.audioPauseControlWorked) throw new Error('Audio pause control did not pause playback');
  if (Math.abs(results.integrations.audioVolume - 0.4) > 0.001) throw new Error('Audio volume slider did not update playback volume');
  if (!results.integrations.videoPlayback.src || results.integrations.videoPlayback.currentTime <= 0) throw new Error('Lazy video did not begin playback');
  if (results.integrations.errs.length) throw new Error(`Integration errors: ${results.integrations.errs.join(' | ')}`);
  if (results.missingAssets.cake3dOk || !results.missingAssets.fallbackImage) throw new Error('Missing cake GLB did not render the character fallback');
  if (results.missingAssets.errs.length) throw new Error(`Missing-asset errors: ${results.missingAssets.errs.join(' | ')}`);
  for (const f of results.fallbacks) {
    if (f.errs.length) throw new Error(`Fallback ${f.name} errors: ${f.errs.join(' | ')}`);
    if (f.name === 'no-wasm' && f.backend !== 'typescript') throw new Error('no-wasm did not fall back to typescript');
    if (f.name === 'no-webgl' && (!f.hasFallbackClass || f.webglActive || !f.cakeFallback)) throw new Error('no-webgl did not activate both 2D fallbacks');
    if (f.name === 'reduced-motion' && !f.reducedMotion) throw new Error('reduced-motion not detected');
    if (f.name === 'reduced-motion' && f.smoothScrollActive) throw new Error('reduced-motion left smooth scrolling active');
    if (f.name === 'performance-profile' && (f.tier !== 'PERFORMANCE' || f.targetFps !== 30 || f.sakuraCount >= 420)) {
      throw new Error('quality override did not select reduced rendering settings');
    }
    if (f.name === 'no-intersection-observer' && (f.videoFallbackState.videoHydrationBeforeScroll >= 4 || !f.videoFallbackState.lastVideoHydrated)) {
      throw new Error('Video loading fallback did not stay lazy without IntersectionObserver');
    }
  }
  console.log('ALL PLAYWRIGHT CHECKS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
