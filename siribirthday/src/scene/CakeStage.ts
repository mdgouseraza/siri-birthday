import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { DeviceProfile } from '../core/deviceProfile';

export class CakeStage {
  private container: HTMLElement;
  private profile: DeviceProfile;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private cakeGroup: THREE.Group | null = null;
  private flameMeshes: THREE.Mesh[] = [];
  private candleLights: THREE.PointLight[] = [];
  private smokePoints: THREE.Points | null = null;
  private smokeVelocities: Float32Array | null = null;
  private smokeActive = false;
  private smokeLife = 0;

  private isDragging = false;
  private prevX = 0;
  private targetRotY = 0;
  private rafId = 0;
  private lastRenderedAt = 0;
  private frameIntervalMs: number;
  private running = false;
  private inView = false;
  private visibilityObserver: IntersectionObserver | null = null;
  private totalRenderedFrames = 0;
  private elapsed = 0;
  private lastTime = performance.now();
  private candlesLit = true;
  private disposed = false;

  private onDragStart = (e: PointerEvent): void => {
    this.isDragging = true;
    this.prevX = e.clientX;
  };

  private onDragMove = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.prevX;
    this.prevX = e.clientX;
    this.targetRotY += dx * 0.012;
  };

  private onDragEnd = (): void => {
    this.isDragging = false;
  };

  constructor(container: HTMLElement, profile: DeviceProfile) {
    this.container = container;
    this.profile = profile;
    this.frameIntervalMs = 1000 / profile.targetFps;
    const w = container.clientWidth || 320;
    const h = container.clientHeight || 320;
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    this.camera.position.set(0, 1.55, 3.15);
    this.camera.lookAt(0, 0.72, 0);
  }

  async init(): Promise<boolean> {
    if (!this.profile.webglSupported) return false;

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: this.profile.tier === 'HIGH' && !this.profile.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(this.profile.pixelRatio);
      this.renderer.setSize(this.container.clientWidth || 320, this.container.clientHeight || 320);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.2;
      this.container.appendChild(this.renderer.domElement);
    } catch {
      return false;
    }

    const hemi = new THREE.HemisphereLight('#ffe6f2', '#261430', 1.25);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff5eb', 1.4);
    key.position.set(2.5, 4, 3);
    this.scene.add(key);

    const rim = new THREE.PointLight('#ff6fae', 1.6, 10);
    rim.position.set(-2, 1.8, -2);
    this.scene.add(rim);

    // Warm candle lights
    for (let i = 0; i < 2; i++) {
      const pl = new THREE.PointLight('#ffbf5e', 1.8, 5);
      pl.position.set(i === 0 ? -0.15 : 0.15, 1.55, 0);
      this.scene.add(pl);
      this.candleLights.push(pl);
    }

    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync('/siri-birthday/assets/models/birthday_cake/sakura_birthday_cake.glb');
      this.cakeGroup = gltf.scene;
      this.cakeGroup.position.set(0, 0, 0);
      this.cakeGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat?.name?.toLowerCase().includes('flame')) {
            this.flameMeshes.push(mesh);
          }
        }
      });
      this.scene.add(this.cakeGroup);
    } catch (err) {
      console.warn('Cake GLB failed to load:', err);
      return false;
    }

    this.setupSmoke();
    this.bindTouchDrag();
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    const IntersectionObserverCtor = window.IntersectionObserver as typeof IntersectionObserver | undefined;
    if (typeof IntersectionObserverCtor === 'function') {
      this.visibilityObserver = new IntersectionObserverCtor(([entry]) => {
        this.inView = entry.isIntersecting;
        this.syncAnimationState();
      }, { threshold: 0.01 });
      this.visibilityObserver.observe(this.container);
    } else {
      this.inView = true;
    }
    this.lastTime = performance.now();
    this.syncAnimationState();
    return true;
  }

  private setupSmoke(): void {
    const count = 48;
    const pos = new Float32Array(count * 3);
    this.smokeVelocities = new Float32Array(count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#e8dff5',
      size: 0.11,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.smokePoints = new THREE.Points(geo, mat);
    this.scene.add(this.smokePoints);
  }

  public blowCandles(): boolean {
    if (!this.candlesLit) return false;
    this.candlesLit = false;
    this.flameMeshes.forEach((m) => (m.visible = false));
    this.candleLights.forEach((l) => (l.intensity = 0));

    // Trigger rising smoke from candle tops
    if (this.smokePoints && this.smokeVelocities) {
      const pos = this.smokePoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < arr.length / 3; i++) {
        arr[i * 3] = (Math.random() - 0.5) * 0.45;
        arr[i * 3 + 1] = 1.28 + Math.random() * 0.15;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
        this.smokeVelocities[i * 3] = (Math.random() - 0.5) * 0.18;
        this.smokeVelocities[i * 3 + 1] = 0.45 + Math.random() * 0.4;
        this.smokeVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.18;
      }
      pos.needsUpdate = true;
      (this.smokePoints.material as THREE.PointsMaterial).opacity = 0.75;
      this.smokeActive = true;
      this.smokeLife = 0;
    }
    return true;
  }

  public relightCandles(): void {
    this.candlesLit = true;
    this.flameMeshes.forEach((m) => (m.visible = true));
    this.candleLights.forEach((l) => (l.intensity = 1.8));
    this.smokeActive = false;
    if (this.smokePoints) {
      (this.smokePoints.material as THREE.PointsMaterial).opacity = 0;
    }
  }

  public isLit(): boolean {
    return this.candlesLit;
  }

  public getRotationY(): number {
    return this.targetRotY;
  }

  public isDraggingCake(): boolean {
    return this.isDragging;
  }

  public getRenderState(): { running: boolean; renderedFrames: number } {
    return { running: this.running, renderedFrames: this.totalRenderedFrames };
  }

  private bindTouchDrag(): void {
    const dom = this.renderer?.domElement;
    if (!dom) return;
    dom.addEventListener('pointerdown', this.onDragStart);
    window.addEventListener('pointermove', this.onDragMove, { passive: true });
    window.addEventListener('pointerup', this.onDragEnd);
    window.addEventListener('pointercancel', this.onDragEnd);
  }

  private onResize = (): void => {
    if (!this.renderer) return;
    const w = this.container.clientWidth || 320;
    const h = this.container.clientHeight || 320;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private syncAnimationState(): void {
    const shouldRun = this.inView && !document.hidden && !this.disposed;
    if (shouldRun && !this.running) {
      this.running = true;
      this.lastTime = performance.now();
      this.lastRenderedAt = 0;
      this.rafId = requestAnimationFrame(this.animate);
    } else if (!shouldRun && this.running) {
      this.running = false;
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private onVisibilityChange = (): void => {
    this.syncAnimationState();
  };

  private animate = (): void => {
    if (this.disposed || !this.running || document.hidden) {
      this.syncAnimationState();
      return;
    }
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    if (now - this.lastRenderedAt < this.frameIntervalMs) return;
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.lastRenderedAt = now;
    this.elapsed += dt;

    if (this.cakeGroup) {
      if (!this.isDragging && !this.profile.reducedMotion) this.targetRotY += dt * 0.35;
      this.cakeGroup.rotation.y += (this.targetRotY - this.cakeGroup.rotation.y) * 0.08;
    }

    if (this.candlesLit && !this.profile.reducedMotion) {
      const flicker = 1.55 + Math.sin(this.elapsed * 14) * 0.22 + Math.cos(this.elapsed * 23) * 0.14;
      this.candleLights.forEach((l) => (l.intensity = flicker));
      this.flameMeshes.forEach((m, i) => {
        const s = 0.92 + Math.sin(this.elapsed * 16 + i) * 0.12;
        m.scale.set(1, s, 1);
      });
    }

    if (this.smokeActive && this.smokePoints && this.smokeVelocities) {
      this.smokeLife += dt;
      const pos = this.smokePoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < arr.length / 3; i++) {
        arr[i * 3] += this.smokeVelocities[i * 3] * dt;
        arr[i * 3 + 1] += this.smokeVelocities[i * 3 + 1] * dt;
        arr[i * 3 + 2] += this.smokeVelocities[i * 3 + 2] * dt;
      }
      pos.needsUpdate = true;
      const fade = Math.max(0, 0.75 * (1 - this.smokeLife / 2.2));
      (this.smokePoints.material as THREE.PointsMaterial).opacity = fade;
      if (fade <= 0) this.smokeActive = false;
    }

    this.renderer?.render(this.scene, this.camera);
    this.totalRenderedFrames++;
  };

  public dispose(): void {
    this.disposed = true;
    this.visibilityObserver?.disconnect();
    this.visibilityObserver = null;
    cancelAnimationFrame(this.rafId);
    this.running = false;
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer?.domElement.removeEventListener('pointerdown', this.onDragStart);
    window.removeEventListener('pointermove', this.onDragMove);
    window.removeEventListener('pointerup', this.onDragEnd);
    window.removeEventListener('pointercancel', this.onDragEnd);
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}
