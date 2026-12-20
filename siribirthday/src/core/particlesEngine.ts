export interface ParticleSimulation {
  readonly backend: 'wasm' | 'typescript';
  readonly count: number;
  init(count: number, boundsX: number, boundsY: number, boundsZ: number, seed?: number): void;
  update(dt: number, time: number, windX: number, windZ: number, scrollVel: number): void;
  triggerBurst(cx: number, cy: number, cz: number, strength: number, burstCount: number): void;
  getPositions(): Float32Array;
  getRotations(): Float32Array;
  getPhases(): Float32Array;
  getScales(): Float32Array;
  dispose(): void;
}

class TypeScriptParticleSim implements ParticleSimulation {
  readonly backend = 'typescript' as const;
  count = 0;
  private bx = 18;
  private by = 12;
  private bz = 18;
  private positions = new Float32Array(0);
  private rotations = new Float32Array(0);
  private phases = new Float32Array(0);
  private scales = new Float32Array(0);
  private velocities = new Float32Array(0);
  private angVel = new Float32Array(0);
  private baseSpeed = new Float32Array(0);
  private isBurst = new Uint8Array(0);
  private rng = 0x9e3779b9;

  private rand01(): number {
    let x = this.rng >>> 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rng = x >>> 0;
    return (this.rng & 0x00ffffff) / 16777216;
  }

  private randRange(lo: number, hi: number): number {
    return lo + (hi - lo) * this.rand01();
  }

  private respawn(i: number, randomY: boolean): void {
    const i3 = i * 3;
    this.positions[i3] = this.randRange(-this.bx, this.bx);
    this.positions[i3 + 1] = randomY ? this.randRange(0.2, this.by) : this.by + this.randRange(0, 2.5);
    this.positions[i3 + 2] = this.randRange(-this.bz, this.bz);

    this.rotations[i3] = this.randRange(0, Math.PI * 2);
    this.rotations[i3 + 1] = this.randRange(0, Math.PI * 2);
    this.rotations[i3 + 2] = this.randRange(0, Math.PI * 2);

    this.velocities[i3] = this.randRange(-0.25, 0.25);
    this.velocities[i3 + 1] = -this.randRange(0.45, 1.35);
    this.velocities[i3 + 2] = this.randRange(-0.25, 0.25);

    this.angVel[i3] = this.randRange(-1.4, 1.4);
    this.angVel[i3 + 1] = this.randRange(-1.8, 1.8);
    this.angVel[i3 + 2] = this.randRange(-1.2, 1.2);

    this.phases[i] = this.randRange(0, Math.PI * 2);
    this.scales[i] = this.randRange(0.55, 1.35);
    this.baseSpeed[i] = this.randRange(0.75, 1.35);
    this.isBurst[i] = 0;
  }

  init(count: number, boundsX: number, boundsY: number, boundsZ: number, seed = 0x9e3779b9): void {
    this.count = count;
    this.bx = boundsX;
    this.by = boundsY;
    this.bz = boundsZ;
    this.rng = seed || 0x9e3779b9;

    this.positions = new Float32Array(count * 3);
    this.rotations = new Float32Array(count * 3);
    this.phases = new Float32Array(count);
    this.scales = new Float32Array(count);
    this.velocities = new Float32Array(count * 3);
    this.angVel = new Float32Array(count * 3);
    this.baseSpeed = new Float32Array(count);
    this.isBurst = new Uint8Array(count);

    for (let i = 0; i < count; i++) {
      this.respawn(i, true);
    }
  }

  update(dt: number, time: number, windX: number, windZ: number, scrollVel: number): void {
    if (this.count <= 0 || dt <= 0) return;
    const clampedDt = Math.min(dt, 0.05);
    const scrollBoost = 1 + Math.min(2.5, Math.abs(scrollVel) * 0.015);
    const { bx, bz, positions, rotations, velocities, angVel, phases, baseSpeed, isBurst } = this;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      let px = positions[i3];
      let py = positions[i3 + 1];
      let pz = positions[i3 + 2];

      if (isBurst[i]) {
        velocities[i3 + 1] -= 3.6 * clampedDt;
        velocities[i3] *= 1 - 0.85 * clampedDt;
        velocities[i3 + 2] *= 1 - 0.85 * clampedDt;

        px += (velocities[i3] + windX * 0.4) * clampedDt;
        py += velocities[i3 + 1] * clampedDt;
        pz += (velocities[i3 + 2] + windZ * 0.4) * clampedDt;

        if (py < -0.5) {
          this.respawn(i, false);
          continue;
        }
      } else {
        const ph = phases[i] + time * 1.4;
        const spd = baseSpeed[i];
        const swayX = Math.sin(ph + py * 0.35) * 0.65 + Math.cos(time * 0.7 + pz * 0.2) * 0.25;
        const swayZ = Math.cos(ph * 0.85 + px * 0.3) * 0.55;

        px += (velocities[i3] + windX + swayX) * spd * clampedDt;
        py += velocities[i3 + 1] * spd * scrollBoost * clampedDt;
        pz += (velocities[i3 + 2] + windZ + swayZ) * spd * clampedDt;

        if (px > bx) px -= 2 * bx;
        else if (px < -bx) px += 2 * bx;
        if (pz > bz) pz -= 2 * bz;
        else if (pz < -bz) pz += 2 * bz;
        if (py < -0.4) {
          this.respawn(i, false);
          continue;
        }
      }

      positions[i3] = px;
      positions[i3 + 1] = py;
      positions[i3 + 2] = pz;
      rotations[i3] += angVel[i3] * clampedDt;
      rotations[i3 + 1] += angVel[i3 + 1] * clampedDt;
      rotations[i3 + 2] += angVel[i3 + 2] * clampedDt;
    }
  }

  triggerBurst(cx: number, cy: number, cz: number, strength: number, burstCount: number): void {
    const limit = Math.min(burstCount, this.count);
    for (let i = 0; i < limit; i++) {
      const i3 = i * 3;
      const theta = this.randRange(0, Math.PI * 2);
      const phi = this.randRange(0.15, 1.35);
      const v = this.randRange(0.45, 1.0) * strength;

      this.positions[i3] = cx + this.randRange(-0.25, 0.25);
      this.positions[i3 + 1] = cy + this.randRange(0, 0.2);
      this.positions[i3 + 2] = cz + this.randRange(-0.25, 0.25);

      this.velocities[i3] = Math.cos(theta) * Math.sin(phi) * v;
      this.velocities[i3 + 1] = Math.cos(phi) * v * 1.15 + 1.5;
      this.velocities[i3 + 2] = Math.sin(theta) * Math.sin(phi) * v;
      this.isBurst[i] = 1;
    }
  }

  getPositions(): Float32Array {
    return this.positions;
  }
  getRotations(): Float32Array {
    return this.rotations;
  }
  getPhases(): Float32Array {
    return this.phases;
  }
  getScales(): Float32Array {
    return this.scales;
  }
  dispose(): void {
    this.count = 0;
  }
}

interface EmscriptenModule {
  HEAPF32: Float32Array;
  _initParticles(count: number, bx: number, by: number, bz: number, seed: number): number;
  _updateParticles(dt: number, time: number, windX: number, windZ: number, scrollVel: number): void;
  _triggerBurst(cx: number, cy: number, cz: number, strength: number, burstCount: number): void;
  _getPositionsPtr(): number;
  _getRotationsPtr(): number;
  _getPhasesPtr(): number;
  _getScalesPtr(): number;
  _freeParticles(): void;
}

class WasmParticleSim implements ParticleSimulation {
  readonly backend = 'wasm' as const;
  count = 0;
  private mod: EmscriptenModule;
  private posPtr = 0;
  private rotPtr = 0;
  private phPtr = 0;
  private scPtr = 0;

  constructor(mod: EmscriptenModule) {
    this.mod = mod;
  }

  init(count: number, boundsX: number, boundsY: number, boundsZ: number, seed = 0x9e3779b9): void {
    this.count = this.mod._initParticles(count, boundsX, boundsY, boundsZ, seed);
    this.posPtr = this.mod._getPositionsPtr() >> 2;
    this.rotPtr = this.mod._getRotationsPtr() >> 2;
    this.phPtr = this.mod._getPhasesPtr() >> 2;
    this.scPtr = this.mod._getScalesPtr() >> 2;
  }

  update(dt: number, time: number, windX: number, windZ: number, scrollVel: number): void {
    this.mod._updateParticles(dt, time, windX, windZ, scrollVel);
  }

  triggerBurst(cx: number, cy: number, cz: number, strength: number, burstCount: number): void {
    this.mod._triggerBurst(cx, cy, cz, strength, burstCount);
  }

  getPositions(): Float32Array {
    return this.mod.HEAPF32.subarray(this.posPtr, this.posPtr + this.count * 3);
  }
  getRotations(): Float32Array {
    return this.mod.HEAPF32.subarray(this.rotPtr, this.rotPtr + this.count * 3);
  }
  getPhases(): Float32Array {
    return this.mod.HEAPF32.subarray(this.phPtr, this.phPtr + this.count);
  }
  getScales(): Float32Array {
    return this.mod.HEAPF32.subarray(this.scPtr, this.scPtr + this.count);
  }
  dispose(): void {
    this.mod._freeParticles();
    this.count = 0;
  }
}

export interface ParticleBenchmarkResult {
  backend: 'wasm' | 'typescript';
  wasmMs: number | null;
  tsMs: number;
  speedup: number | null;
}

export async function createParticleSimulation(
  wasmSupported: boolean
): Promise<{ sim: ParticleSimulation; benchmark: ParticleBenchmarkResult }> {
  const tsFallback = new TypeScriptParticleSim();

  // Benchmark TS baseline (2000 particles x 60 steps)
  tsFallback.init(2000, 18, 12, 18);
  const t0 = performance.now();
  for (let i = 0; i < 60; i++) tsFallback.update(0.016, i * 0.016, 0.2, 0.1, 0);
  const tsMs = performance.now() - t0;

  if (!wasmSupported) {
    return {
      sim: tsFallback,
      benchmark: { backend: 'typescript', wasmMs: null, tsMs, speedup: null },
    };
  }

  try {
    const factory = await loadWasmScript('/siri-birthday/wasm/particles.js');
    const mod = await factory();
    const wasmSim = new WasmParticleSim(mod);

    wasmSim.init(2000, 18, 12, 18);
    const w0 = performance.now();
    for (let i = 0; i < 60; i++) wasmSim.update(0.016, i * 0.016, 0.2, 0.1, 0);
    const wasmMs = performance.now() - w0;
    const speedup = wasmMs > 0 ? Number((tsMs / wasmMs).toFixed(2)) : null;

    return {
      sim: wasmSim,
      benchmark: { backend: 'wasm', wasmMs, tsMs, speedup },
    };
  } catch (err) {
    console.warn('WASM particle engine unavailable, using TypeScript fallback:', err);
    return {
      sim: tsFallback,
      benchmark: { backend: 'typescript', wasmMs: null, tsMs, speedup: null },
    };
  }
}

function loadWasmScript(src: string): Promise<() => Promise<EmscriptenModule>> {
  return new Promise((resolve, reject) => {
    const win = window as unknown as { createParticlesModule?: () => Promise<EmscriptenModule> };
    if (win.createParticlesModule) {
      resolve(win.createParticlesModule);
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => {
      if (win.createParticlesModule) {
        resolve(win.createParticlesModule);
      } else {
        reject(new Error('createParticlesModule not exported'));
      }
    };
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}
