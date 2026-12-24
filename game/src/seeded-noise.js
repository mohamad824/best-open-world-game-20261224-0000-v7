// seeded-noise.js — deterministic seeded PRNG and layered value noise.
// No ES modules, no network. Adds HD.noise to the single global namespace.

var HD = window.HD || (window.HD = {});

(function () {
  // Mulberry32-style 32-bit PRNG, fully deterministic from a 32-bit seed.
  function mulberry32(seed) {
    return function () {
      var t = (seed += 0x6d2b79f5) | 0;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 2D value noise on an integer grid, interpolated smoothly.
  function makeNoise2D(seed) {
    var r = mulberry32(seed);
    // Precompute a small permutation-ish gradient table lazily per cell via hash.
    function hash2(nx, ny) {
      var s = r();
      // Deterministic per-cell hash derived from coordinates and seed stream offset.
      var a = nx * 15823 + ny * 9737 + seed * 3251;
      a = (a ^ (a >>> 13)) * 12741;
      a = (a ^ (a >>> 16)) * 12741;
      return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
    }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function curve(t) { return t * t * (3 - 2 * t); }
    return function (x, y) {
      var X = Math.floor(x) | 0;
      var Y = Math.floor(y) | 0;
      var fx = x - X;
      var fy = y - Y;
      var u = curve(fx);
      var v = curve(fy);
      var a = hash2(X, Y);
      var b = hash2(X + 1, Y);
      var c = hash2(X, Y + 1);
      var d = hash2(X + 1, Y + 1);
      var r1 = lerp(a, b, u);
      var r2 = lerp(c, d, u);
      return lerp(r1, r2, v);
    };
  }

  // Layered (fractal) value noise.
  function layeredNoise(seed) {
    var base = makeNoise2D(seed);
    return function (x, y, octaves, lacunarity, gain, scale) {
      octaves = octaves === undefined ? 4 : octaves;
      lacunarity = lacunarity === undefined ? 2.1 : lacunarity;
      gain = gain === undefined ? 0.55 : gain;
      scale = scale === undefined ? 0.003 : scale;
      var total = 0;
      var amp = 1;
      var freq = scale;
      var max = 0;
      var xi = x;
      var yi = y;
      for (var i = 0; i < octaves; i++) {
        total += base(xi * freq, yi * freq) * amp;
        max += amp;
        amp *= gain;
        freq *= lacunarity;
      }
      return total / max;
    };
  }

  HD.noise = {
    makePRNG: mulberry32,
    makeNoise2D: makeNoise2D,
    layered: layeredNoise,
  };
})();
