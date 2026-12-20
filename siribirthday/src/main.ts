import './styles/main.css';
import type Lenis from 'lenis';
import { STORY_CONFIG } from './config/story';
import { detectDeviceProfile, type QualityTier } from './core/deviceProfile';
import { createParticleSimulation } from './core/particlesEngine';
import { AudioEngine } from './core/audioEngine';
import { VideoManager } from './core/videoManager';
import type { FestivalScene } from './scene/FestivalScene';
import type { CakeStage } from './scene/CakeStage';

const bootstrapStartedAt = performance.now();

function renderStoryContent(): void {
  // Marquee
  const marqueeEl = document.getElementById('marquee-track');
  if (marqueeEl) {
    const items = [...STORY_CONFIG.marqueeItems, ...STORY_CONFIG.marqueeItems];
    marqueeEl.innerHTML = items.map((t) => `<span>${t}</span><span>✦</span>`).join('');
  }

  // Ayurveda Healer's Heart
  const ayurIntro = document.getElementById('ayurveda-intro');
  if (ayurIntro) ayurIntro.textContent = STORY_CONFIG.healerSection.ayurvedaIntro;

  const ayurCards = document.getElementById('ayurveda-cards');
  if (ayurCards) {
    ayurCards.innerHTML = STORY_CONFIG.healerSection.ayurvedaCards
      .map(
        (c) => `
        <div class="card">
          <div style="font-size:1.6rem;margin-bottom:6px;">${c.emoji}</div>
          <h3>${c.title}</h3>
          <p style="font-size:0.9rem;color:#e6d5e0;">${c.desc}</p>
        </div>`
      )
      .join('');
  }

  // Power Levels
  const statList = document.getElementById('stat-list');
  if (statList) {
    statList.innerHTML = STORY_CONFIG.powerLevels.stats
      .map(
        (s) => `
        <div class="stat-item">
          <div class="stat-head">
            <span>${s.label}</span>
            <span class="stat-badge">${s.badge}</span>
          </div>
          <div class="stat-track">
            <div class="stat-fill" data-width="${s.value}"></div>
          </div>
        </div>`
      )
      .join('');
  }

  // 6 Storytelling Chapters + Cropped Stickers
  const chGrid = document.getElementById('chapters-grid');
  if (chGrid) {
    chGrid.innerHTML = STORY_CONFIG.chapters
      .map(
        (c) => `
        <article class="card" style="border-color: ${c.accent}44;">
          <img src="${c.sticker}" alt="${c.title} sticker" class="sticker-badge" loading="lazy" />
          <div style="font-size:0.75rem;color:${c.accent};letter-spacing:0.12em;">CHAPTER ${c.num} ${c.emoji}</div>
          <h3>${c.title}</h3>
          <p style="font-size:0.92rem;color:#eddde7;">${c.body}</p>
        </article>`
      )
      .join('');
  }

  // Memories (Real Photographs)
  const memGrid = document.getElementById('memories-grid');
  if (memGrid) {
    memGrid.innerHTML = STORY_CONFIG.memories
      .map(
        (m) => `
        <figure class="polaroid">
          <img src="${m.src}" alt="${m.caption}" loading="lazy" />
          <figcaption class="polaroid-meta">
            <span>${m.caption}</span>
            <span class="real-tag">${m.tag}</span>
          </figcaption>
        </figure>`
      )
      .join('');
  }

  // Letter
  const letterPaper = document.getElementById('letter-paper');
  if (letterPaper) {
    letterPaper.innerHTML = `
      <h3>Dear ${STORY_CONFIG.recipientName},</h3>
      ${STORY_CONFIG.letterParagraphs.map((p) => `<p>${p}</p>`).join('')}
      <div class="letter-sign">— ${STORY_CONFIG.senderName} 💌</div>
    `;
  }

  // Finale
  const finHead = document.getElementById('finale-headline');
  const finBody = document.getElementById('finale-body');
  if (finHead) finHead.textContent = STORY_CONFIG.finalBlessing.headline;
  if (finBody) finBody.textContent = STORY_CONFIG.finalBlessing.body;
}

function startTypedGreeting(reducedMotion: boolean): void {
  const el = document.getElementById('typed-line');
  if (!el) return;
  if (reducedMotion) {
    el.textContent = STORY_CONFIG.typedLines[0];
    return;
  }
  let lineIdx = 0;
  let charIdx = 0;
  let deleting = false;

  const tick = () => {
    const line = STORY_CONFIG.typedLines[lineIdx];
    if (!deleting) {
      el.textContent = line.slice(0, ++charIdx);
      if (charIdx === line.length) {
        deleting = true;
        setTimeout(tick, 1800);
        return;
      }
    } else {
      el.textContent = line.slice(0, --charIdx);
      if (charIdx === 0) {
        deleting = false;
        lineIdx = (lineIdx + 1) % STORY_CONFIG.typedLines.length;
      }
    }
    setTimeout(tick, deleting ? 24 : 52);
  };
  tick();
}

async function bootstrap(): Promise<void> {
  renderStoryContent();
  const profile = detectDeviceProfile();
  startTypedGreeting(profile.reducedMotion);
  const loadFill = document.getElementById('load-fill');
  const qualityLabel = document.getElementById('quality-label');
  const webglBg = document.getElementById('webgl-bg');

  if (loadFill) loadFill.style.width = '30%';

  // 1. Particle Simulation (WASM + TS Fallback + Benchmark)
  const { sim, benchmark } = await createParticleSimulation(profile.webglSupported && profile.wasmSupported);
  if (qualityLabel) {
    qualityLabel.textContent = `${profile.tier} · ${benchmark.backend.toUpperCase()}`;
  }
  if (loadFill) loadFill.style.width = '50%';

  // Keep scene dependencies and GLBs out of the first view. The festival scene
  // loads only after the visitor enters; decorations and the cake load on demand.
  let festival: FestivalScene | null = null;
  let webglActive = false;
  let sceneStatus: 'idle' | 'loading' | 'ready' | 'fallback' = profile.webglSupported ? 'idle' : 'fallback';
  let festivalSceneReadyMs: number | null = null;
  let festivalPromise: Promise<void> | null = null;
  let scrollProgress = 0;
  if (!profile.webglSupported) webglBg?.classList.add('fallback-2d');
  if (loadFill) loadFill.style.width = '100%';

  const startFestivalScene = (): Promise<void> => {
    if (festivalPromise) return festivalPromise;
    if (!webglBg || !profile.webglSupported) return Promise.resolve();
    const startedAt = performance.now();
    sceneStatus = 'loading';
    festivalPromise = (async () => {
      try {
        const { FestivalScene: FestivalSceneImpl } = await import('./scene/FestivalScene');
        const scene = new FestivalSceneImpl(webglBg, profile, sim);
        const loaded = await scene.init();
        if (loaded) {
          festival = scene;
          webglActive = true;
          sceneStatus = 'ready';
          webglBg.classList.remove('fallback-2d');
          festival.setScroll(scrollProgress, lenis?.velocity ?? 0);
        } else {
          sceneStatus = 'fallback';
          webglBg.classList.add('fallback-2d');
        }
        festivalSceneReadyMs = Math.round(performance.now() - startedAt);
      } catch (err) {
        sceneStatus = 'fallback';
        webglBg.classList.add('fallback-2d');
        festivalSceneReadyMs = Math.round(performance.now() - startedAt);
        console.warn('3D festival scene unavailable:', err);
      }
    })();
    return festivalPromise;
  };

  // Cake stage stays a lightweight portrait until it approaches the viewport.
  const cakeWrap = document.getElementById('cake-canvas-wrap');
  if (cakeWrap) {
    cakeWrap.innerHTML = '<img src="/siri-birthday/assets/characters/siri/siri_birthday_princess.png" alt="Sakura Birthday Cake Fallback" style="height:100%;margin:0 auto;object-fit:contain;" />';
  }
  let cakeStage: CakeStage | null = null;
  let cake3dOk = false;
  let cakeReadyMs: number | null = null;
  let cakePromise: Promise<void> | null = null;
  const cakeFallback = cakeWrap?.querySelector('img') ?? null;
  const ensureCakeStage = (): Promise<void> => {
    if (cakePromise) return cakePromise;
    if (!cakeWrap || !profile.webglSupported) return Promise.resolve();
    const startedAt = performance.now();
    cakePromise = (async () => {
      try {
        const { CakeStage: CakeStageImpl } = await import('./scene/CakeStage');
        const stage = new CakeStageImpl(cakeWrap, profile);
        if (await stage.init()) {
          cakeStage = stage;
          cake3dOk = true;
          cakeFallback?.remove();
        }
      } catch (err) {
        console.warn('3D cake unavailable; keeping character fallback:', err);
      } finally {
        cakeReadyMs = Math.round(performance.now() - startedAt);
      }
    })();
    return cakePromise;
  };
  let cakeObserver: IntersectionObserver | null = null;
  const IntersectionObserverCtor = window.IntersectionObserver as typeof IntersectionObserver | undefined;
  const checkCakeVisibility = (): void => {
    if (!cakeWrap) return;
    const bounds = cakeWrap.getBoundingClientRect();
    if (bounds.bottom >= -500 && bounds.top <= window.innerHeight + 500) {
      void ensureCakeStage();
      window.removeEventListener('scroll', checkCakeVisibility);
      window.removeEventListener('resize', checkCakeVisibility);
    }
  };
  if (cakeWrap && profile.webglSupported && typeof IntersectionObserverCtor === 'function') {
    cakeObserver = new IntersectionObserverCtor((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void ensureCakeStage();
        cakeObserver?.disconnect();
      }
    }, { rootMargin: '500px 0px', threshold: 0.01 });
  } else if (cakeWrap && profile.webglSupported) {
    window.addEventListener('scroll', checkCakeVisibility, { passive: true });
    window.addEventListener('resize', checkCakeVisibility, { passive: true });
    checkCakeVisibility();
  }
  if (cakeWrap && cakeObserver) cakeObserver.observe(cakeWrap);

  // 4. Audio & Video
  const audioBtn = document.getElementById('audio-btn');
  const muteBtn = document.getElementById('mute-btn');
  const volSlider = document.getElementById('volume-slider') as HTMLInputElement | null;

  const audio = new AudioEngine('/siri-birthday/assets/audio/birthday_theme_bg.mp3', (playing, muted) => {
    if (audioBtn) audioBtn.textContent = playing ? '⏸ Pause' : '🎵 Music';
    if (muteBtn) muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  audioBtn?.addEventListener('click', () => void audio.togglePlay());
  muteBtn?.addEventListener('click', () => audio.toggleMute());
  volSlider?.addEventListener('input', () => audio.setVolume(Number(volSlider.value)));

  const videoMgr = new VideoManager();
  videoMgr.init(profile.reducedMotion);

  // Load smooth scrolling only after the visitor enters. Native scrolling remains
  // available if the optional module fails or reduced motion is requested.
  let lenis: Lenis | null = null;
  let lenisRafId = 0;
  const tickLenis = (time: number): void => {
    if (!lenis || document.hidden) {
      lenisRafId = 0;
      return;
    }
    lenis.raf(time);
    lenisRafId = requestAnimationFrame(tickLenis);
  };
  const startSmoothScrolling = async (): Promise<void> => {
    if (profile.reducedMotion || lenis) return;
    try {
      const { default: LenisImpl } = await import('lenis');
      lenis = new LenisImpl({ lerp: 0.08, smoothWheel: true });
      if (!document.hidden) lenisRafId = requestAnimationFrame(tickLenis);
    } catch (err) {
      console.warn('Smooth scrolling unavailable; using native scrolling:', err);
    }
  };
  const onDocumentVisibility = (): void => {
    if (document.hidden) {
      if (lenisRafId) cancelAnimationFrame(lenisRafId);
      lenisRafId = 0;
    } else if (lenis && !lenisRafId) {
      lenisRafId = requestAnimationFrame(tickLenis);
    }
  };
  document.addEventListener('visibilitychange', onDocumentVisibility);

  const progressBar = document.getElementById('scroll-progress');
  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, window.scrollY / max));
    if (progressBar) progressBar.style.width = `${scrollProgress * 100}%`;
    festival?.setScroll(scrollProgress, lenis?.velocity ?? 0);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Animate stat bars when visible
  const statListEl = document.getElementById('stat-list');
  if (statListEl && typeof IntersectionObserverCtor === 'function') {
    const statObserver = new IntersectionObserverCtor(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.querySelectorAll<HTMLElement>('.stat-fill').forEach((bar) => {
              bar.style.width = `${bar.dataset.width ?? 100}%`;
            });
            statObserver.unobserve(e.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    statObserver.observe(statListEl);
  } else {
    statListEl?.querySelectorAll<HTMLElement>('.stat-fill').forEach((bar) => {
      bar.style.width = `${bar.dataset.width ?? 100}%`;
    });
  }

  // 6. Intro Gate & Interactive Cake & Replay
  const gate = document.getElementById('intro-gate');
  document.getElementById('enter-btn')?.addEventListener('click', () => {
    gate?.classList.add('hidden');
    void audio.start();
    void startSmoothScrolling();
    void startFestivalScene().then(() => festival?.triggerSakuraBurst());
  });

  const blowBtn = document.getElementById('blow-btn');
  const wishMsg = document.getElementById('cake-wish-msg');
  let blown = false;
  blowBtn?.addEventListener('click', () => {
    void ensureCakeStage().then(() => {
    if (!blown) {
      cakeStage?.blowCandles();
      festival?.triggerSakuraBurst();
      audio.playCelebrationChime();
      if (wishMsg) {
        wishMsg.textContent = STORY_CONFIG.cakeWish;
        wishMsg.classList.add('show');
      }
      if (blowBtn) blowBtn.textContent = '🕯️ Light Candles Again';
      blown = true;
    } else {
      cakeStage?.relightCandles();
      wishMsg?.classList.remove('show');
      if (blowBtn) blowBtn.textContent = '🌬️ Make a Wish & Blow';
      blown = false;
    }
    });
  });

  document.getElementById('replay-btn')?.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Cycle quality tier via HUD pill
  const tiers: QualityTier[] = ['HIGH', 'BALANCED', 'PERFORMANCE'];
  document.getElementById('quality-pill')?.addEventListener('click', () => {
    const next = tiers[(tiers.indexOf(profile.tier) + 1) % tiers.length];
    const url = new URL(window.location.href);
    url.searchParams.set('quality', next.toLowerCase());
    window.location.href = url.toString();
  });

  // Telemetry hook for QA & benchmarking
  (window as unknown as Record<string, unknown>).__SIRI_DEBUG__ = {
    readyMs: Math.round(performance.now() - bootstrapStartedAt),
    profile,
    benchmark,
    get sceneStatus() { return sceneStatus; },
    get festivalSceneReadyMs() { return festivalSceneReadyMs; },
    get webglActive() { return webglActive; },
    get cake3dOk() { return cake3dOk; },
    get loadedFestivalModels() { return festival?.getLoadedModelCount() ?? 0; },
    get decorationsReadyMs() { return festival?.getDecorationsReadyMs() ?? null; },
    get festivalParticles() { return festival?.getParticleDiagnostics() ?? { sakuraCount: 0, firefliesActive: false }; },
    get festivalRenderState() { return festival?.getRenderState() ?? { running: false, renderedFrames: 0 }; },
    get smoothScrollActive() { return Boolean(lenis); },
    getFps: () => festival?.currentFps ?? 0,
    isCakeLit: () => cakeStage?.isLit() ?? !blown,
    getCakeRotationY: () => cakeStage?.getRotationY() ?? 0,
    isDraggingCake: () => cakeStage?.isDraggingCake() ?? false,
    getCakeRenderState: () => cakeStage?.getRenderState() ?? { running: false, renderedFrames: 0 },
    get cakeReadyMs() { return cakeReadyMs; },
    getAudioState: () => audio.getState(),
  };
}

void bootstrap();
