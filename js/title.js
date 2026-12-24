window.Game = window.Game || {};

// Geniş ekran sinematik kapak: 1453 Konstantin surları, paralaks, ateş ışığı, uçuşan közler & film dokusu
Game.TitleScreen = (function () {
  let canvas = null;
  let ctx = null;
  let active = true;
  let time = 0;
  let rafId = null;
  let last = 0;
  let mx = 0;
  let my = 0;
  let smx = 0;
  let smy = 0;

  const embers = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 83) % 1280,
    y: (i * 53) % 720,
    r: 1.0 + (i % 4) * 0.72,
    vy: 18 + (i % 6) * 7.5,
    vx: -8 + (i % 5) * 4,
    phase: i * 0.63,
    bright: i % 3 === 0
  }));

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(960, Math.round(window.innerWidth * dpr));
    const h = Math.max(540, Math.round(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function init() {
    canvas = document.getElementById("title-canvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("pointermove", (e) => {
      if (!active) return;
      mx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      my = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }, { passive: true });
    active = true;
    last = performance.now();
    loop(last);
  }

  function setVisible(v) {
    active = v;
    const el = document.getElementById("title-screen");
    if (el) el.classList.toggle("hidden", !v);
    if (v && !rafId) {
      last = performance.now();
      loop(last);
    }
  }

  function loop(ts) {
    if (!active) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    time += dt;
    smx += (mx - smx) * Math.min(1, dt * 3.5);
    smy += (my - smy) * Math.min(1, dt * 3.5);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function render() {
    const w = canvas.width || 1280;
    const h = canvas.height || 720;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#0b0807";
    ctx.fillRect(0, 0, w, h);

    const img = Game.Assets && Game.Assets.get("bg_walls");
    if (img) {
      const zoom = 1.08 + Math.sin(time * 0.24) * 0.02;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const panX = -smx * (w * 0.014) + Math.sin(time * 0.17) * (w * 0.008);
      const panY = -smy * (h * 0.012);
      const dx = (w - dw) / 2 + panX;
      const dy = (h - dh) * 0.45 + panY;

      ctx.save();
      ctx.filter = "contrast(1.09) saturate(1.06) brightness(0.92)";
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    }

    // Sur üzerindeki yangın/meşale sıcak ışık nabzı
    const pulse = 0.72 + Math.sin(time * 2.1) * 0.14 + Math.sin(time * 4.7) * 0.07;
    const fx = w * (0.64 - smx * 0.01);
    const fy = h * 0.34;
    const fireGlow = ctx.createRadialGradient(fx, fy, w * 0.02, fx, fy, w * 0.38);
    fireGlow.addColorStop(0, `rgba(255, 138, 52, ${(0.24 * pulse).toFixed(3)})`);
    fireGlow.addColorStop(0.45, `rgba(218, 82, 34, ${(0.1 * pulse).toFixed(3)})`);
    fireGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = fireGlow;
    ctx.fillRect(0, 0, w, h);

    // Alt kenarda süzülen hafif kuşatma dumanı
    const mist = ctx.createLinearGradient(0, h * 0.62, 0, h);
    mist.addColorStop(0, "rgba(22, 16, 14, 0)");
    mist.addColorStop(1, "rgba(18, 12, 10, 0.56)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    // Canlı uçuşan köz & kıvılcımlar
    const sx = w / 1280;
    const sy = h / 720;
    ctx.save();
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      const py = ((e.y - time * e.vy) % 720 + 720) % 720;
      const px = ((e.x + time * e.vx + Math.sin(time * 1.4 + e.phase) * 24) % 1280 + 1280) % 1280;
      const alpha = (e.bright ? 0.42 : 0.24) + 0.24 * Math.sin(time * 3.1 + e.phase);
      const r = e.r * Math.max(sx, sy);

      const eg = ctx.createRadialGradient(px * sx, py * sy, 0, px * sx, py * sy, r * 2.6);
      eg.addColorStop(0, `rgba(255, 224, 150, ${Math.min(1, alpha).toFixed(3)})`);
      eg.addColorStop(0.45, `rgba(244, 128, 46, ${(alpha * 0.65).toFixed(3)})`);
      eg.addColorStop(1, "rgba(244, 128, 46, 0)");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(px * sx, py * sy, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Sinematik kenar karartma ve ince film greni
    if (Game.Textures && Game.Textures.drawVignette) {
      Game.Textures.drawVignette(ctx, w, h, 0.44);
    }
    if (Game.Textures && Game.Textures.drawFilmGrain) {
      Game.Textures.drawFilmGrain(ctx, w, h, 0.06);
    }
  }

  return { init, setVisible };
})();
