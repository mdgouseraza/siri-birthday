#include <cmath>
#include <cstdint>
#include <cstdlib>

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define EXPORT
#endif

namespace {
struct ParticleSystem {
  int count = 0;
  float bx = 18.0f;
  float by = 12.0f;
  float bz = 18.0f;

  // Output buffers read directly by WebGL/Three.js (zero-copy view into WASM heap)
  float* positions = nullptr;   // count * 3 (x, y, z)
  float* rotations = nullptr;   // count * 3 (rx, ry, rz)
  float* phases = nullptr;      // count (glow / flutter / burst life)
  float* scales = nullptr;      // count

  // Internal physics state
  float* velocities = nullptr;  // count * 3
  float* angVel = nullptr;      // count * 3
  float* baseSpeed = nullptr;   // count
  uint8_t* isBurst = nullptr;   // count (0 = ambient, 1 = explosion burst)

  uint32_t rngState = 0x9E3779B9u;

  inline float rand01() {
    uint32_t x = rngState;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    rngState = x;
    return static_cast<float>(x & 0x00FFFFFFu) / 16777216.0f;
  }

  inline float randRange(float lo, float hi) {
    return lo + (hi - lo) * rand01();
  }

  void respawnAmbient(int i, bool randomY) {
    int i3 = i * 3;
    positions[i3 + 0] = randRange(-bx, bx);
    positions[i3 + 1] = randomY ? randRange(0.2f, by) : by + randRange(0.0f, 2.5f);
    positions[i3 + 2] = randRange(-bz, bz);

    rotations[i3 + 0] = randRange(0.0f, 6.2831853f);
    rotations[i3 + 1] = randRange(0.0f, 6.2831853f);
    rotations[i3 + 2] = randRange(0.0f, 6.2831853f);

    velocities[i3 + 0] = randRange(-0.25f, 0.25f);
    velocities[i3 + 1] = -randRange(0.45f, 1.35f);
    velocities[i3 + 2] = randRange(-0.25f, 0.25f);

    angVel[i3 + 0] = randRange(-1.4f, 1.4f);
    angVel[i3 + 1] = randRange(-1.8f, 1.8f);
    angVel[i3 + 2] = randRange(-1.2f, 1.2f);

    phases[i] = randRange(0.0f, 6.2831853f);
    scales[i] = randRange(0.55f, 1.35f);
    baseSpeed[i] = randRange(0.75f, 1.35f);
    isBurst[i] = 0;
  }
};

ParticleSystem g_sys;
}  // namespace

extern "C" {

EXPORT void freeParticles() {
  std::free(g_sys.positions);
  std::free(g_sys.rotations);
  std::free(g_sys.phases);
  std::free(g_sys.scales);
  std::free(g_sys.velocities);
  std::free(g_sys.angVel);
  std::free(g_sys.baseSpeed);
  std::free(g_sys.isBurst);
  g_sys.positions = nullptr;
  g_sys.rotations = nullptr;
  g_sys.phases = nullptr;
  g_sys.scales = nullptr;
  g_sys.velocities = nullptr;
  g_sys.angVel = nullptr;
  g_sys.baseSpeed = nullptr;
  g_sys.isBurst = nullptr;
  g_sys.count = 0;
}

EXPORT int initParticles(int count, float boundsX, float boundsY, float boundsZ, uint32_t seed) {
  freeParticles();
  if (count <= 0) return 0;

  g_sys.count = count;
  g_sys.bx = boundsX;
  g_sys.by = boundsY;
  g_sys.bz = boundsZ;
  g_sys.rngState = seed ? seed : 0x9E3779B9u;

  g_sys.positions = static_cast<float*>(std::malloc(sizeof(float) * count * 3));
  g_sys.rotations = static_cast<float*>(std::malloc(sizeof(float) * count * 3));
  g_sys.phases = static_cast<float*>(std::malloc(sizeof(float) * count));
  g_sys.scales = static_cast<float*>(std::malloc(sizeof(float) * count));
  g_sys.velocities = static_cast<float*>(std::malloc(sizeof(float) * count * 3));
  g_sys.angVel = static_cast<float*>(std::malloc(sizeof(float) * count * 3));
  g_sys.baseSpeed = static_cast<float*>(std::malloc(sizeof(float) * count));
  g_sys.isBurst = static_cast<uint8_t*>(std::malloc(sizeof(uint8_t) * count));

  if (!g_sys.positions || !g_sys.rotations || !g_sys.phases || !g_sys.scales ||
      !g_sys.velocities || !g_sys.angVel || !g_sys.baseSpeed || !g_sys.isBurst) {
    freeParticles();
    return 0;
  }

  for (int i = 0; i < count; ++i) {
    g_sys.respawnAmbient(i, true);
  }
  return count;
}

EXPORT void updateParticles(float dt, float time, float windX, float windZ, float scrollVel) {
  if (g_sys.count <= 0 || dt <= 0.0f) return;
  if (dt > 0.05f) dt = 0.05f;

  const int n = g_sys.count;
  const float bx = g_sys.bx;
  const float bz = g_sys.bz;
  const float scrollBoost = 1.0f + std::fmin(2.5f, std::fabs(scrollVel) * 0.015f);

  for (int i = 0; i < n; ++i) {
    const int i3 = i * 3;
    float px = g_sys.positions[i3 + 0];
    float py = g_sys.positions[i3 + 1];
    float pz = g_sys.positions[i3 + 2];

    if (g_sys.isBurst[i]) {
      // Burst particle with gravity and air drag
      g_sys.velocities[i3 + 1] -= 3.6f * dt;
      g_sys.velocities[i3 + 0] *= (1.0f - 0.85f * dt);
      g_sys.velocities[i3 + 2] *= (1.0f - 0.85f * dt);

      px += (g_sys.velocities[i3 + 0] + windX * 0.4f) * dt;
      py += g_sys.velocities[i3 + 1] * dt;
      pz += (g_sys.velocities[i3 + 2] + windZ * 0.4f) * dt;

      if (py < -0.5f) {
        g_sys.respawnAmbient(i, false);
        continue;
      }
    } else {
      // Aerodynamic sakura flutter + curl-like wind field
      const float ph = g_sys.phases[i] + time * 1.4f;
      const float spd = g_sys.baseSpeed[i];
      const float swayX = std::sin(ph + py * 0.35f) * 0.65f + std::cos(time * 0.7f + pz * 0.2f) * 0.25f;
      const float swayZ = std::cos(ph * 0.85f + px * 0.3f) * 0.55f;

      px += (g_sys.velocities[i3 + 0] + windX + swayX) * spd * dt;
      py += (g_sys.velocities[i3 + 1] * spd * scrollBoost) * dt;
      pz += (g_sys.velocities[i3 + 2] + windZ + swayZ) * spd * dt;

      // Wrap horizontally and recycle vertically
      if (px > bx) px -= 2.0f * bx;
      else if (px < -bx) px += 2.0f * bx;
      if (pz > bz) pz -= 2.0f * bz;
      else if (pz < -bz) pz += 2.0f * bz;
      if (py < -0.4f) {
        g_sys.respawnAmbient(i, false);
        continue;
      }
    }

    g_sys.positions[i3 + 0] = px;
    g_sys.positions[i3 + 1] = py;
    g_sys.positions[i3 + 2] = pz;

    g_sys.rotations[i3 + 0] += g_sys.angVel[i3 + 0] * dt;
    g_sys.rotations[i3 + 1] += g_sys.angVel[i3 + 1] * dt;
    g_sys.rotations[i3 + 2] += g_sys.angVel[i3 + 2] * dt;
  }
}

EXPORT void triggerBurst(float cx, float cy, float cz, float strength, int burstCount) {
  if (g_sys.count <= 0) return;
  int limit = burstCount < g_sys.count ? burstCount : g_sys.count;
  for (int i = 0; i < limit; ++i) {
    int i3 = i * 3;
    float theta = g_sys.randRange(0.0f, 6.2831853f);
    float phi = g_sys.randRange(0.15f, 1.35f);
    float v = g_sys.randRange(0.45f, 1.0f) * strength;

    g_sys.positions[i3 + 0] = cx + g_sys.randRange(-0.25f, 0.25f);
    g_sys.positions[i3 + 1] = cy + g_sys.randRange(0.0f, 0.2f);
    g_sys.positions[i3 + 2] = cz + g_sys.randRange(-0.25f, 0.25f);

    g_sys.velocities[i3 + 0] = std::cos(theta) * std::sin(phi) * v;
    g_sys.velocities[i3 + 1] = std::cos(phi) * v * 1.15f + 1.5f;
    g_sys.velocities[i3 + 2] = std::sin(theta) * std::sin(phi) * v;

    g_sys.isBurst[i] = 1;
  }
}

EXPORT float* getPositionsPtr() { return g_sys.positions; }
EXPORT float* getRotationsPtr() { return g_sys.rotations; }
EXPORT float* getPhasesPtr() { return g_sys.phases; }
EXPORT float* getScalesPtr() { return g_sys.scales; }

}  // extern "C"
