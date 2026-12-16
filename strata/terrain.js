/* A moving contour survey. World-space sample rows stay anchored as the camera travels. */
(() => {
  const N = 256, mask = N - 1;
  const noise = new Float32Array(N * N);
  let seed = 8335;
  for (let i = 0; i < noise.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    noise[i] = seed / 2147483648;
  }
  // Factoring out interpolation in z makes a five-octave field affordable on a phone.
  const band = () => {
    const row = new Float32Array(N);
    function at(u) {
      const i = Math.floor(u), t = u - i;
      const a = row[i & mask];
      return a + (row[(i + 1) & mask] - a) * t * t * (3 - 2 * t);
    }
    at.set = v => {
      const i = Math.floor(v), t = v - i, f = t * t * (3 - 2 * t);
      const a = (i & mask) * N, b = ((i + 1) & mask) * N;
      for (let j = 0; j < N; j++) row[j] = noise[a + j] * (1 - f) + noise[b + j] * f;
    };
    return at;
  };
  const relief = band(), fold = band(), rock = band(), grit = band(), grain = band();
  const columns = 420;
  const rim = new Float32Array(columns + 1);
  const clamp = f => Math.max(0, Math.min(1, f));

  window.drawTerrain = (canvas, progress = 0, time = 0, x = .5, y = .5, energy = 0) => {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    if (!ctx || !W || !H) return;
    const cssW = canvas.clientWidth || W;
    const aspect = W / H, p = clamp(progress), volume = clamp(energy);
    const count = Math.min(columns, Math.max(170, Math.ceil(cssW * .25)));
    const step = W / count;
    const speed = 7.5 * p + .051 * time;
    const pan = 1.2 * Math.sin(4.3 * p - 1) + .43 * (x - .5);
    const tilt = .46 + .053 * (y - .5) + .01 * Math.sin(time * .38);
    const drift = .11 * Math.sin(4.7 * p) + .1 * (x - .5);
    const fov = .76 + .49 * Math.min(aspect, 2.2);
    const stride = .034, near = .45, far = 7.7;
    ctx.save();
    ctx.resetTransform();
    ctx.fillStyle = '#101010';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e1ff00';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, W / cssW * (cssW < 650 ? .76 : 1));
    rim.fill(H);
    // Walk front to back. Each projected column retains the highest point seen.
    for (let k = Math.ceil((speed + near) / stride); k * stride < speed + far; k++) {
      const z = k * stride, d = z - speed;
      const phase = z * 2.7;
      const wave = .046 * Math.sin(time * .75 + z * 3);
      const fade = clamp((d - near) * .68);
      const height = (.88 + .046 * Math.cos(time * .36 + z) + volume * .07) * fade * fade * (3 - 2 * fade);
      const start = pan + (drift - fov * .5) * d;
      const dx = fov * d / count;
      relief.set(z * 1.15);
      fold.set(z * 2.38 + 38.5 + .08 * Math.cos(.55 * time));
      rock.set(z * 5.2 + 72);
      grit.set(z * 12.5 + 122);
      grain.set(z * 32 + 193);
      ctx.globalAlpha = Math.pow(Math.min(1, (far - d) / (far - 1.65)), 1.35);
      ctx.beginPath();
      let previous = false, prevY = 0, prevGap = 0;
      for (let i = 0; i <= count; i++) {
        const u = start + i * dx;
        const ridge = .5 + .5 * Math.cos(phase + .95 * relief(u * .94) + .8 * Math.sin(u * 1.7 + z));
        const mass = .83 + .45 * Math.sin(3.2 * u + z * 2) + .4 * relief(2.1 * u);
        const detail = fold(u * 4.1 + wave) * .17 + rock(u * 9.8) * .09
          + grit(u * 24) * .044 + grain(u * 56) * .018;
        const h = height * ((mass + detail) * (.34 + .66 * ridge) + .13 * ridge + wave);
        const elevation = (1.12 - h) / d;
        const sy = H * (tilt + (elevation < 0 ? elevation / (1 - 4.9 * elevation) : elevation));
        const gap = rim[i] - sy;
        const sx = step * i;
        if (gap > 0) {
          rim[i] = sy;
          if (!previous) {
            const ratio = i ? gap / (gap - prevGap) : 0;
            ctx.moveTo(sx - step * ratio, sy + (prevY - sy) * ratio);
          }
          ctx.lineTo(sx, sy);
          previous = true;
        } else if (previous) {
          const ratio = gap / (gap - prevGap);
          ctx.lineTo(sx - step * ratio, sy + (prevY - sy) * ratio);
          previous = false;
        }
        prevY = sy;
        prevGap = gap;
      }
      ctx.stroke();
    }
    ctx.restore();
  };
})();
