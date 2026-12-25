(function () {
  const canvas = document.getElementById("lily-canvas");
  const ctx = canvas.getContext("2d");

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(11);

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOutSine = (t) => -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;

  function toScreen(nx, ny) {
    const boxH = Math.min(H * 0.92, W * 1.55);
    const boxW = boxH * 0.62;
    const ox = (W - boxW) * 0.5;
    const oy = (H - boxH) * 0.48;
    return { x: ox + nx * boxW, y: oy + ny * boxH, scale: boxH };
  }

  function cubicPoint(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    return {
      x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
      y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y
    };
  }

  const STEMS = [
    { pts: [{ x: 0.58, y: 0.98 }, { x: 0.57, y: 0.72 }, { x: 0.55, y: 0.48 }, { x: 0.53, y: 0.30 }], width: 3.4 },
    { pts: [{ x: 0.56, y: 0.98 }, { x: 0.51, y: 0.82 }, { x: 0.42, y: 0.69 }, { x: 0.32, y: 0.57 }], width: 3.0 },
    { pts: [{ x: 0.60, y: 0.98 }, { x: 0.63, y: 0.86 }, { x: 0.67, y: 0.75 }, { x: 0.70, y: 0.64 }], width: 2.6 }
  ];

  const LEAVES = [
    { pts: [{ x: 0.55, y: 0.46 }, { x: 0.68, y: 0.41 }, { x: 0.80, y: 0.38 }, { x: 0.91, y: 0.33 }], delay: 1.05 },
    { pts: [{ x: 0.56, y: 0.70 }, { x: 0.70, y: 0.65 }, { x: 0.82, y: 0.60 }, { x: 0.93, y: 0.53 }], delay: 0.75 },
    { pts: [{ x: 0.54, y: 0.78 }, { x: 0.41, y: 0.74 }, { x: 0.28, y: 0.70 }, { x: 0.16, y: 0.63 }], delay: 0.65 },
    { pts: [{ x: 0.58, y: 0.86 }, { x: 0.68, y: 0.79 }, { x: 0.78, y: 0.75 }, { x: 0.88, y: 0.71 }], delay: 0.45 }
  ];

  const FIBER_COLORS = [
    "rgba(214, 240, 180, ",
    "rgba(255, 238, 204, ",
    "rgba(255, 214, 168, ",
    "rgba(255, 192, 212, "
  ];

  const FIBERS = Array.from({ length: 84 }, () => {
    const tx = 0.10 + rand() * 0.84;
    const ty = 0.25 + rand() * 0.52;
    const c1x = 0.58 + (tx - 0.58) * (0.25 + rand() * 0.35) + (rand() - 0.5) * 0.22;
    const c1y = 0.98 - (0.98 - ty) * (0.30 + rand() * 0.28);
    const c2x = 0.58 + (tx - 0.58) * (0.65 + rand() * 0.30) + (rand() - 0.5) * 0.20;
    const c2y = 0.98 - (0.98 - ty) * (0.62 + rand() * 0.28);
    return {
      pts: [
        { x: 0.58 + (rand() - 0.5) * 0.05, y: 0.99 },
        { x: c1x, y: c1y },
        { x: c2x, y: c2y },
        { x: tx, y: ty }
      ],
      color: FIBER_COLORS[Math.floor(rand() * FIBER_COLORS.length)],
      alpha: 0.16 + rand() * 0.28,
      delay: rand() * 0.75,
      duration: 1.2 + rand() * 0.9
    };
  });

  const ASCII_CHARS = [".", ":", "+", "*", "#"];
  const SPARKLES = Array.from({ length: 72 }, () => ({
    x: 0.14 + rand() * 0.74,
    y: 0.14 + rand() * 0.68,
    size: 2.2 + rand() * 5.2,
    phase: rand() * Math.PI * 2,
    speed: 1.5 + rand() * 2.5,
    isAscii: rand() < 0.38,
    char: ASCII_CHARS[Math.floor(rand() * ASCII_CHARS.length)]
  }));

  const burstParticles = [];
  function spawnCelebrationBurst() {
    const cx = W * 0.5;
    const cy = H * 0.5;
    const colors = ["#ff69aa", "#ffd6e8", "#ff99cc", "#ffe29a", "#ffffff"];
    for (let i = 0; i < 130; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 8.5;
      burstParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 2 + Math.random() * 4.5,
        alpha: 1,
        decay: 0.011 + Math.random() * 0.014,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }

  function drawPartialBezier(pts, progress, lineWidth, strokeStyle, glowColor, glowBlur) {
    if (progress <= 0.001) return;
    const steps = 42;
    const maxStep = Math.floor(steps * clamp(progress, 0, 1));
    if (maxStep < 1) return;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= maxStep; i++) {
      const t = i / steps;
      const p = cubicPoint(pts[0], pts[1], pts[2], pts[3], t);
      const s = toScreen(p.x, p.y);
      if (i === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    }
    ctx.lineCap = "round";
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeStyle;
    if (glowBlur > 0) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = glowBlur;
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSmoke(time, reveal) {
    if (reveal <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const clouds = [
      { x: 0.50, y: 0.34, r: 0.32, c: "rgba(218, 110, 132, 0.16)", dx: 0.018, dy: 0.012 },
      { x: 0.33, y: 0.56, r: 0.30, c: "rgba(240, 136, 182, 0.15)", dx: -0.015, dy: 0.015 },
      { x: 0.67, y: 0.60, r: 0.25, c: "rgba(235, 120, 155, 0.13)", dx: 0.012, dy: -0.012 },
      { x: 0.52, y: 0.50, r: 0.38, c: "rgba(255, 105, 170, 0.10)", dx: 0.010, dy: 0.010 }
    ];
    clouds.forEach((cl, idx) => {
      const px = cl.x + Math.sin(time * 0.45 + idx * 1.7) * cl.dx;
      const py = cl.y + Math.cos(time * 0.38 + idx * 2.1) * cl.dy;
      const pos = toScreen(px, py);
      const radius = cl.r * pos.scale * (0.7 + 0.3 * reveal);
      const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, radius);
      grad.addColorStop(0, cl.c);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = reveal;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawPetal(cx, cy, angle, length, width, openFactor, glowBoost) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    const L = length * openFactor;
    const Wp = width * (0.45 + 0.55 * openFactor);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(L * 0.28, -Wp, L * 0.72, -Wp * 0.85, L, 0);
    ctx.bezierCurveTo(L * 0.72, Wp * 0.85, L * 0.28, Wp, 0, 0);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, L, 0);
    grad.addColorStop(0, `rgba(255, 238, 244, ${0.58 * glowBoost})`);
    grad.addColorStop(0.35, `rgba(242, 98, 162, ${0.42 * glowBoost})`);
    grad.addColorStop(0.75, `rgba(208, 46, 124, ${0.34 * glowBoost})`);
    grad.addColorStop(1, `rgba(255, 224, 240, ${0.48 * glowBoost})`);

    ctx.fillStyle = grad;
    ctx.shadowColor = "rgba(255, 105, 170, 0.85)";
    ctx.shadowBlur = 18;
    ctx.fill();

    ctx.lineWidth = 1.4;
    ctx.strokeStyle = `rgba(255, 228, 242, ${0.72 * glowBoost})`;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(L * 0.08, 0);
    ctx.quadraticCurveTo(L * 0.5, 0, L * 0.92, 0);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = `rgba(255, 215, 234, ${0.65 * glowBoost})`;
    ctx.stroke();

    if (openFactor > 0.45) {
      ctx.shadowBlur = 0;
      ctx.font = "bold 9px Consolas, monospace";
      ctx.fillStyle = `rgba(255, 230, 245, ${0.42 * openFactor})`;
      ctx.fillText(".:+*+", L * 0.22, 3);
      ctx.fillText(".:", L * 0.62, -Wp * 0.22);
      ctx.fillText(":.", L * 0.62, Wp * 0.28);
    }

    ctx.restore();
  }

  function drawLily(nx, ny, sizeNorm, baseRot, antherColor, bloomProgress, time) {
    if (bloomProgress <= 0.005) return;
    const open = easeOutCubic(bloomProgress);
    const sway = Math.sin(time * 1.1 + nx * 8) * 0.025;
    const pos = toScreen(nx, ny);
    const petalLen = sizeNorm * pos.scale;
    const petalWidth = petalLen * 0.34;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const halo = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, petalLen * 1.35);
    halo.addColorStop(0, `rgba(255, 130, 190, ${0.36 * open})`);
    halo.addColorStop(0.5, `rgba(255, 70, 150, ${0.14 * open})`);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, petalLen * 1.35, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 6; i++) {
      const angle = baseRot + sway + (i * Math.PI) / 3;
      const isInner = i % 2 === 1;
      drawPetal(
        pos.x,
        pos.y,
        angle,
        isInner ? petalLen * 0.92 : petalLen,
        isInner ? petalWidth * 0.95 : petalWidth,
        open,
        isInner ? 1.05 : 0.92
      );
    }

    const throat = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, petalLen * 0.24 * open);
    throat.addColorStop(0, `rgba(255, 250, 245, ${0.95 * open})`);
    throat.addColorStop(1, "rgba(255, 190, 220, 0)");
    ctx.fillStyle = throat;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, petalLen * 0.24 * open, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 5; i++) {
      const a = baseRot - 0.65 + (i - 2) * 0.26 + sway;
      const reach = petalLen * (0.48 + (i % 2) * 0.12) * open;
      const ex = pos.x + Math.cos(a) * reach;
      const ey = pos.y + Math.sin(a) * reach;
      const cx = pos.x + Math.cos(a - 0.15) * reach * 0.55;
      const cy = pos.y + Math.sin(a - 0.15) * reach * 0.55;

      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(255, 232, 224, ${0.9 * open})`;
      ctx.shadowColor = "rgba(255, 210, 225, 0.8)";
      ctx.shadowBlur = 8;
      ctx.stroke();

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(a + 0.5);
      ctx.fillStyle = antherColor;
      ctx.shadowColor = antherColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5 * open, 2.5 * open, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawBud(nx, ny, progress, time) {
    if (progress <= 0.01) return;
    const open = easeOutCubic(progress);
    const pos = toScreen(nx, ny);
    const len = 0.115 * pos.scale * open;
    const w = 0.032 * pos.scale * open;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(-1.08 + Math.sin(time * 1.2) * 0.02);
    ctx.globalCompositeOperation = "lighter";

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.3, -w, len * 0.8, -w * 0.6, len, 0);
    ctx.bezierCurveTo(len * 0.8, w * 0.6, len * 0.3, w, 0, 0);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, "rgba(186, 228, 160, 0.55)");
    grad.addColorStop(0.45, "rgba(238, 120, 164, 0.72)");
    grad.addColorStop(1, "rgba(255, 214, 232, 0.85)");

    ctx.fillStyle = grad;
    ctx.shadowColor = "rgba(255, 105, 170, 0.85)";
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 228, 242, 0.8)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  function drawSparkles(time, reveal) {
    if (reveal <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    SPARKLES.forEach((sp) => {
      const twinkle = 0.35 + 0.65 * Math.pow((Math.sin(time * sp.speed + sp.phase) + 1) * 0.5, 2);
      const alpha = twinkle * reveal;
      const pos = toScreen(sp.x, sp.y);

      if (sp.isAscii) {
        ctx.font = `bold ${Math.round(sp.size + 7)}px Consolas, monospace`;
        ctx.fillStyle = `rgba(255, 215, 238, ${alpha * 0.65})`;
        ctx.fillText(sp.char, pos.x, pos.y);
      } else {
        const r = sp.size * (0.7 + 0.5 * twinkle);
        ctx.strokeStyle = `rgba(255, 248, 255, ${alpha})`;
        ctx.lineWidth = 1.1;
        ctx.shadowColor = "rgba(255, 130, 195, 0.95)";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(pos.x - r, pos.y);
        ctx.lineTo(pos.x + r, pos.y);
        ctx.moveTo(pos.x, pos.y - r);
        ctx.lineTo(pos.x, pos.y + r);
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  function updateAndDrawBursts() {
    if (!burstParticles.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const p = burstParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.vx *= 0.985;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        burstParticles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const startTime = performance.now();
  let introReadyTriggered = false;
  const introOverlay = document.getElementById("intro-overlay");

  function animate(now) {
    const elapsed = (now - startTime) / 1000;

    ctx.fillStyle = "#040203";
    ctx.fillRect(0, 0, W, H);

    const smokeReveal = easeInOutSine((elapsed - 0.8) / 2.2);
    drawSmoke(elapsed, smokeReveal);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    FIBERS.forEach((f) => {
      const p = easeOutCubic((elapsed - f.delay) / f.duration);
      if (p > 0.01) {
        drawPartialBezier(f.pts, p, 1.15, `${f.color}${f.alpha})`, "rgba(255, 190, 215, 0.5)", 6);
      }
    });
    ctx.restore();

    STEMS.forEach((s, i) => {
      const p = easeOutCubic((elapsed - i * 0.14) / 1.55);
      drawPartialBezier(s.pts, p, s.width, "rgba(186, 228, 160, 0.85)", "rgba(160, 224, 146, 0.7)", 10);
    });

    LEAVES.forEach((lf) => {
      const p = easeOutCubic((elapsed - lf.delay) / 1.1);
      drawPartialBezier(lf.pts, p, 4.2, "rgba(160, 214, 146, 0.75)", "rgba(214, 255, 204, 0.65)", 12);
    });

    drawLily(0.53, 0.30, 0.175, -0.25, "#b23458", clamp((elapsed - 1.45) / 1.85, 0, 1), elapsed);
    drawLily(0.32, 0.57, 0.165, 0.38, "#e89648", clamp((elapsed - 1.75) / 1.85, 0, 1), elapsed);
    drawBud(0.70, 0.64, clamp((elapsed - 1.95) / 1.45, 0, 1), elapsed);

    const sparkleReveal = easeInOutSine((elapsed - 2.2) / 1.5);
    drawSparkles(elapsed, sparkleReveal);
    updateAndDrawBursts();

    if (!introReadyTriggered && elapsed >= 3.5) {
      introReadyTriggered = true;
      introOverlay.classList.add("ready");
    }

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  window.LilyScene = { spawnCelebrationBurst };
})();