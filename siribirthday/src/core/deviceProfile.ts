export type QualityTier = 'HIGH' | 'BALANCED' | 'PERFORMANCE';

export interface DeviceProfile {
  tier: QualityTier;
  isMobile: boolean;
  isTouch: boolean;
  reducedMotion: boolean;
  webglSupported: boolean;
  wasmSupported: boolean;
  pixelRatio: number;
  sakuraCount: number;
  fireflyCount: number;
  shadows: boolean;
  treeCount: number;
  lanternCount: number;
  wisteriaCount: number;
  targetFps: number;
}

function checkWebGL(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('nowebgl') === '1') return false;
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function checkWasm(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('nowasm') === '1') return false;
    return typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';
  } catch {
    return false;
  }
}

export function detectDeviceProfile(): DeviceProfile {
  const params = new URLSearchParams(window.location.search);
  const override = params.get('quality')?.toUpperCase() as QualityTier | undefined;

  const isTouch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  const isMobile = window.innerWidth < 768 || (isTouch && window.innerWidth <= 1280);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;

  let tier: QualityTier = 'BALANCED';
  if (override === 'HIGH' || override === 'BALANCED' || override === 'PERFORMANCE') {
    tier = override;
  } else if (reducedMotion) {
    tier = 'PERFORMANCE';
  } else if (!isMobile && cores >= 6 && mem >= 8) {
    tier = 'HIGH';
  } else if (isMobile && (cores <= 4 || mem <= 3)) {
    tier = 'PERFORMANCE';
  } else if (isMobile) {
    tier = 'BALANCED';
  } else {
    tier = 'HIGH';
  }

  const dpr = window.devicePixelRatio || 1;
  const webglSupported = checkWebGL();
  const wasmSupported = checkWasm();

  if (tier === 'HIGH') {
    return {
      tier,
      isMobile,
      isTouch,
      reducedMotion,
      webglSupported,
      wasmSupported,
      pixelRatio: Math.min(dpr, isMobile ? 1.35 : 1.75),
      sakuraCount: reducedMotion ? 80 : isMobile ? 420 : 720,
      fireflyCount: reducedMotion ? 40 : isMobile ? 180 : 320,
      shadows: !isMobile && !reducedMotion,
      treeCount: 4,
      lanternCount: 10,
      wisteriaCount: 6,
      targetFps: reducedMotion ? 15 : isMobile ? 45 : 60,
    };
  }

  if (tier === 'BALANCED') {
    return {
      tier,
      isMobile,
      isTouch,
      reducedMotion,
      webglSupported,
      wasmSupported,
      pixelRatio: Math.min(dpr, isMobile ? 1.15 : 1.35),
      sakuraCount: reducedMotion ? 50 : isMobile ? 260 : 360,
      fireflyCount: reducedMotion ? 30 : isMobile ? 130 : 180,
      shadows: false,
      treeCount: 2,
      lanternCount: 6,
      wisteriaCount: 4,
      targetFps: reducedMotion ? 15 : isMobile ? 40 : 60,
    };
  }

  return {
    tier,
    isMobile,
    isTouch,
    reducedMotion,
    webglSupported,
    wasmSupported,
    pixelRatio: 1,
    sakuraCount: reducedMotion ? 30 : isMobile ? 120 : 160,
    fireflyCount: reducedMotion ? 20 : isMobile ? 60 : 80,
    shadows: false,
    treeCount: 2,
    lanternCount: 4,
    wisteriaCount: 2,
    targetFps: reducedMotion ? 15 : 30,
  };
}
