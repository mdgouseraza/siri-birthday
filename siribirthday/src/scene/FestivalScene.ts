import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { DeviceProfile } from '../core/deviceProfile';
import type { ParticleSimulation } from '../core/particlesEngine';

export class FestivalScene {
  private container: HTMLElement;
  private profile: DeviceProfile;
  private sim: ParticleSimulation;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private loader = new GLTFLoader();

  private sakuraGeo: THREE.BufferGeometry | null = null;
  private sakuraMat: THREE.ShaderMaterial | null = null;
  private fireflyMat: THREE.ShaderMaterial | null = null;
  private lanterns: THREE.Object3D[] = [];
  private moonMesh: THREE.Mesh | null = null;

  private scrollProgress = 0;
  private scrollVelocity = 0;
  private pointerX = 0;
  private pointerY = 0;
  private rafId = 0;
  private lastTime = performance.now();
  private lastRenderedAt = 0;
  private frameIntervalMs: number;
  private elapsed = 0;
  private disposed = false;
  private running = false;
  private decorationsPromise: Promise<void> | null = null;
  private decorationsReadyMs: number | null = null;
  private loadedModelCount = 0;

  // FPS tracking for adaptive telemetry
  private frameCount = 0;
  private totalRenderedFrames = 0;
  private fpsAccum = 0;
  public currentFps = 60;

  constructor(container: HTMLElement, profile: DeviceProfile, sim: ParticleSimulation) {
    this.container = container;
    this.profile = profile;
    this.sim = sim;
    this.frameIntervalMs = 1000 / profile.targetFps;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090818');
    this.scene.fog = new THREE.FogExp2('#0d0b22', 0.028);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 140);
    this.camera.position.set(0, 2.3, 12);
  }

  async init(onProgress?: (pct: number) => void): Promise<boolean> {
    if (!this.profile.webglSupported) {
      return false;
    }

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: this.profile.tier === 'HIGH' && !this.profile.isMobile,
        powerPreference: 'high-performance',
        alpha: false,
      });
      this.renderer.setPixelRatio(this.profile.pixelRatio);
      this.renderer.setSize(
        this.container.clientWidth || window.innerWidth,
        this.container.clientHeight || window.innerHeight
      );
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      if (this.profile.shadows) {
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      this.container.appendChild(this.renderer.domElement);
    } catch (err) {
      console.warn('WebGL renderer init failed, falling back to 2D:', err);
      return false;
    }

    try {
      this.setupLightingAndSky();
      onProgress?.(20);

      await this.setupParticles();
      onProgress?.(45);

      await this.loadCoreModels(onProgress);
      onProgress?.(100);
    } catch (err) {
      console.warn('Festival scene assets unavailable, falling back to 2D:', err);
      this.dispose();
      return false;
    }

    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.startAnimation();
    return true;
  }

  private setupLightingAndSky(): void {
    const hemi = new THREE.HemisphereLight('#a99bff', '#1a1026', 0.9);
    this.scene.add(hemi);

    const moonLight = new THREE.DirectionalLight('#ffd8e8', 1.45);
    moonLight.position.set(8, 18, -14);
    if (this.profile.shadows) {
      moonLight.castShadow = true;
      moonLight.shadow.mapSize.set(1024, 1024);
    }
    this.scene.add(moonLight);

    const warmLanternGlow = new THREE.PointLight('#ff9e5e', 2.4, 24, 1.4);
    warmLanternGlow.position.set(0, 2.8, 2);
    this.scene.add(warmLanternGlow);

    const sakuraRim = new THREE.PointLight('#ff6fae', 1.8, 28, 1.5);
    sakuraRim.position.set(-4, 5, -6);
    this.scene.add(sakuraRim);

    // Reflective dark festival stone ground
    const groundGeo = new THREE.PlaneGeometry(90, 90);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#110e24',
      roughness: 0.42,
      metalness: 0.25,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = this.profile.shadows;
    this.scene.add(ground);

    // Glowing Full Moon
    const moonGeo = new THREE.SphereGeometry(3.4, 32, 32);
    const moonMat = new THREE.MeshBasicMaterial({ color: '#fff3de' });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.position.set(7.5, 13.5, -42);
    this.scene.add(this.moonMesh);

    // Starfield
    const starCount = this.profile.tier === 'HIGH' ? 650 : 280;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 90;
      starPos[i * 3 + 1] = 6 + Math.random() * 34;
      starPos[i * 3 + 2] = -15 - Math.random() * 45;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#ffe9f6',
      size: 0.16,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.scene.add(new THREE.Points(starGeo, starMat));
  }

  private async setupParticles(): Promise<void> {
    const texLoader = new THREE.TextureLoader();
    const [sakuraTex, fireflyTex] = await Promise.all([
      texLoader.loadAsync('/siri-birthday/assets/textures/sakura_petals/sakura_petals_atlas.png'),
      texLoader.loadAsync('/siri-birthday/assets/textures/magical_particles/magical_firefly_atlas.png'),
    ]);
    sakuraTex.colorSpace = THREE.SRGBColorSpace;
    fireflyTex.colorSpace = THREE.SRGBColorSpace;

    // Initialize simulation (WASM or TS fallback)
    const count = this.profile.sakuraCount;
    this.sim.init(count, 16, 11, 18, 20261220);

    const posAttr = new THREE.BufferAttribute(this.sim.getPositions(), 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const rotAttr = new THREE.BufferAttribute(this.sim.getRotations(), 3);
    rotAttr.setUsage(THREE.DynamicDrawUsage);
    const scaleAttr = new THREE.BufferAttribute(this.sim.getScales(), 1);

    const cellAttr = new Float32Array(count);
    for (let i = 0; i < count; i++) cellAttr[i] = i % 12;

    this.sakuraGeo = new THREE.BufferGeometry();
    this.sakuraGeo.setAttribute('position', posAttr);
    this.sakuraGeo.setAttribute('aRot', rotAttr);
    this.sakuraGeo.setAttribute('aScale', scaleAttr);
    this.sakuraGeo.setAttribute('aCell', new THREE.BufferAttribute(cellAttr, 1));

    this.sakuraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMap: { value: sakuraTex },
        uPixelRatio: { value: this.profile.pixelRatio },
      },
      vertexShader: `
        attribute vec3 aRot;
        attribute float aScale;
        attribute float aCell;
        varying float vAngle;
        varying float vCell;
        varying float vAlpha;
        uniform float uPixelRatio;
        void main() {
          vAngle = aRot.z;
          vCell = aCell;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mv.z);
          vAlpha = smoothstep(32.0, 8.0, dist);
          gl_PointSize = (220.0 * aScale * uPixelRatio) / dist;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAngle;
        varying float vCell;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float c = cos(vAngle);
          float s = sin(vAngle);
          vec2 ruv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c) + 0.5;
          if (ruv.x < 0.0 || ruv.x > 1.0 || ruv.y < 0.0 || ruv.y > 1.0) discard;

          float col = mod(vCell, 4.0);
          float row = floor(vCell / 4.0);
          vec2 atlasUv = vec2((col + ruv.x) / 4.0, 1.0 - (row + 1.0 - ruv.y) / 3.0);
          vec4 tex = texture2D(uMap, atlasUv);
          if (tex.a < 0.08) discard;
          gl_FragColor = vec4(tex.rgb, tex.a * vAlpha * 0.92);
        }
      `,
    });

    const sakuraPoints = new THREE.Points(this.sakuraGeo, this.sakuraMat);
    sakuraPoints.frustumCulled = false;
    this.scene.add(sakuraPoints);

    // Fireflies (additive 4x3 atlas)
    const fCount = this.profile.fireflyCount;
    const fPos = new Float32Array(fCount * 3);
    const fPhase = new Float32Array(fCount);
    const fCell = new Float32Array(fCount);
    for (let i = 0; i < fCount; i++) {
      fPos[i * 3] = (Math.random() - 0.5) * 24;
      fPos[i * 3 + 1] = 0.4 + Math.random() * 6.5;
      fPos[i * 3 + 2] = (Math.random() - 0.5) * 28 - 4;
      fPhase[i] = Math.random() * Math.PI * 2;
      fCell[i] = i % 12;
    }

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    fGeo.setAttribute('aPhase', new THREE.BufferAttribute(fPhase, 1));
    fGeo.setAttribute('aCell', new THREE.BufferAttribute(fCell, 1));

    this.fireflyMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMap: { value: fireflyTex },
        uTime: { value: 0 },
        uPixelRatio: { value: this.profile.pixelRatio },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aCell;
        varying float vPulse;
        varying float vCell;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vCell = aCell;
          vPulse = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.2 + aPhase));
          vec3 p = position;
          p.x += sin(uTime * 0.7 + aPhase) * 0.45;
          p.y += cos(uTime * 0.9 + aPhase * 1.3) * 0.35;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          gl_PointSize = (180.0 * vPulse * uPixelRatio) / dist;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vPulse;
        varying float vCell;
        void main() {
          float col = mod(vCell, 4.0);
          float row = floor(vCell / 4.0);
          vec2 uv = gl_PointCoord;
          vec2 atlasUv = vec2((col + uv.x) / 4.0, 1.0 - (row + 1.0 - uv.y) / 3.0);
          vec4 tex = texture2D(uMap, atlasUv);
          gl_FragColor = vec4(tex.rgb * vPulse, 1.0);
        }
      `,
    });

    const fireflyPoints = new THREE.Points(fGeo, this.fireflyMat);
    fireflyPoints.frustumCulled = false;
    this.scene.add(fireflyPoints);
  }

  private async loadModel(url: string): Promise<THREE.Group | null> {
    try {
      const gltf = await this.loader.loadAsync(url);
      this.loadedModelCount++;
      return gltf.scene;
    } catch (err) {
      console.warn(`Failed to load model ${url}:`, err);
      return null;
    }
  }

  public getLoadedModelCount(): number {
    return this.loadedModelCount;
  }

  public getParticleDiagnostics(): { sakuraCount: number; firefliesActive: boolean } {
    return {
      sakuraCount: this.sakuraGeo?.getAttribute('position').count ?? 0,
      firefliesActive: this.fireflyMat !== null,
    };
  }

  public getRenderState(): { running: boolean; renderedFrames: number } {
    return { running: this.running, renderedFrames: this.totalRenderedFrames };
  }

  private async loadCoreModels(onProgress?: (pct: number) => void): Promise<void> {
    const [torii, tree] = await Promise.all([
      this.loadModel('/siri-birthday/assets/models/torii_gate/torii_gate.glb'),
      this.loadModel('/siri-birthday/assets/models/sakura_tree/sakura_tree.glb'),
    ]);
    onProgress?.(85);

    if (torii) {
      torii.position.set(0, 0, -4);
      torii.scale.setScalar(1.05);
      this.scene.add(torii);
    }

    if (tree) {
      const treePlacements: Array<[number, number, number, number]> = [
        [-6.2, 0, -2, 0.95],
        [6.2, 0, -3.5, 1.0],
        [-7.5, 0, -14, 1.15],
        [7.5, 0, -15, 1.1],
      ];
      treePlacements.slice(0, this.profile.treeCount).forEach(([x, y, z, s], idx) => {
        const clone = idx === 0 ? tree : tree.clone();
        clone.position.set(x, y, z);
        clone.rotation.y = idx * 1.4;
        clone.scale.setScalar(s);
        this.scene.add(clone);
      });
    }
  }

  private async loadDecorations(): Promise<void> {
    const [stoneLantern, hangingLantern, wisteria] = await Promise.all([
      this.loadModel('/siri-birthday/assets/models/stone_lantern/japanese_stone_lantern.glb'),
      this.loadModel('/siri-birthday/assets/models/lanterns/japanese_hanging_lantern.glb'),
      this.loadModel('/siri-birthday/assets/models/wisteria/wisteria_cluster.glb'),
    ]);

    if (stoneLantern) {
      const positions: Array<[number, number, number]> = [
        [-2.8, 0, 2.5],
        [2.8, 0, 2.5],
        [-3.2, 0, -8.5],
        [3.2, 0, -8.5],
      ];
      positions.forEach(([x, y, z], idx) => {
        const clone = idx === 0 ? stoneLantern : stoneLantern.clone();
        clone.position.set(x, y, z);
        this.scene.add(clone);
      });
    }

    if (hangingLantern) {
      for (let i = 0; i < this.profile.lanternCount; i++) {
        const clone = i === 0 ? hangingLantern : hangingLantern.clone();
        const side = i % 2 === 0 ? -1 : 1;
        clone.position.set(side * (2.6 + (i % 3) * 1.1), 3.6 + (i % 2) * 0.7, 1.5 - i * 2.1);
        clone.scale.setScalar(0.95);
        this.scene.add(clone);
        this.lanterns.push(clone);
      }
    }

    if (wisteria) {
      for (let i = 0; i < this.profile.wisteriaCount; i++) {
        const clone = i === 0 ? wisteria : wisteria.clone();
        const side = i % 2 === 0 ? -1 : 1;
        clone.position.set(side * (2.2 + (i % 2) * 1.8), 5.6, -2.5 - i * 2.4);
        clone.rotation.y = i * 0.9;
        this.scene.add(clone);
      }
    }
  }

  public setScroll(progress: number, velocity: number): void {
    this.scrollProgress = Math.max(0, Math.min(1, progress));
    this.scrollVelocity = velocity;
    if (this.scrollProgress > 0.08) void this.ensureDecorationsLoaded();
  }

  public ensureDecorationsLoaded(): Promise<void> {
    if (!this.decorationsPromise) {
      const startedAt = performance.now();
      this.decorationsPromise = this.loadDecorations()
        .catch((err) => {
          console.warn('Festival decorations unavailable:', err);
        })
        .finally(() => {
          this.decorationsReadyMs = Math.round(performance.now() - startedAt);
        });
    }
    return this.decorationsPromise;
  }

  public getDecorationsReadyMs(): number | null {
    return this.decorationsReadyMs;
  }

  public triggerSakuraBurst(): void {
    this.sim.triggerBurst(0, 2.2, 2.0, 7.5, Math.min(220, this.sim.count));
  }

  private onPointerMove = (e: PointerEvent): void => {
    this.pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    this.pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  };

  private onResize = (): void => {
    if (!this.renderer) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private startAnimation(): void {
    if (this.disposed || this.running || document.hidden) return;
    this.running = true;
    this.lastTime = performance.now();
    this.lastRenderedAt = 0;
    this.rafId = requestAnimationFrame(this.animate);
  }

  private stopAnimation(): void {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  private onVisibilityChange = (): void => {
    if (document.hidden) this.stopAnimation();
    else this.startAnimation();
  };

  private animate = (): void => {
    if (this.disposed || !this.running || document.hidden) {
      this.stopAnimation();
      return;
    }
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    if (now - this.lastRenderedAt < this.frameIntervalMs) return;
    const dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    this.lastRenderedAt = now;
    this.elapsed += dt;

    // FPS meter
    this.frameCount++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.frameCount / this.fpsAccum);
      this.frameCount = 0;
      this.fpsAccum = 0;
    }

    // Update WASM / TS particle simulation
    const windX = Math.sin(this.elapsed * 0.35) * 0.45 + this.pointerX * 0.3;
    const windZ = Math.cos(this.elapsed * 0.25) * 0.3;
    this.sim.update(dt, this.elapsed, windX, windZ, this.scrollVelocity);
    this.scrollVelocity *= 0.9;

    if (this.sakuraGeo) {
      (this.sakuraGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.sakuraGeo.attributes.aRot as THREE.BufferAttribute).needsUpdate = true;
    }
    if (this.fireflyMat) {
      this.fireflyMat.uniforms.uTime.value = this.elapsed;
    }

    // Lantern wind sway
    for (let i = 0; i < this.lanterns.length; i++) {
      this.lanterns[i].rotation.z = Math.sin(this.elapsed * 1.3 + i) * 0.05;
    }

    // Scroll-driven camera glide through Torii gate
    const targetZ = 11.5 - this.scrollProgress * 19.5;
    const targetY = 2.2 + Math.sin(this.scrollProgress * Math.PI) * 1.4;
    const targetX = Math.sin(this.scrollProgress * Math.PI * 2) * 1.1 + this.pointerX * 0.45;
    const lookY = 2.3 - this.pointerY * 0.25 + this.scrollProgress * 1.2;

    this.camera.position.x += (targetX - this.camera.position.x) * 0.06;
    this.camera.position.y += (targetY - this.camera.position.y) * 0.06;
    this.camera.position.z += (targetZ - this.camera.position.z) * 0.06;
    this.camera.lookAt(0, lookY, targetZ - 10);

    this.renderer?.render(this.scene, this.camera);
    this.totalRenderedFrames++;
  };

  public dispose(): void {
    this.disposed = true;
    this.stopAnimation();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.sim.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    });
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}
