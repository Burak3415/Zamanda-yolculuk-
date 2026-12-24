window.Game = window.Game || {};

// Prosedürel offscreen Canvas dokuları (harici dosya gerektirmez, file:// uyumlu)
Game.Textures = (function () {
  const cache = {};
  let grainCanvas = null;

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function stoneWall(ctx, tone) {
    const key = "stone_" + (tone || "warm");
    if (cache[key]) return cache[key];
    const c = makeCanvas(256, 256);
    const g = c.getContext("2d");

    const base = tone === "dark" ? "#292233" : "#645a4f";
    const hi = tone === "dark" ? "#3b3248" : "#807364";
    const lo = tone === "dark" ? "#1a1522" : "#443c33";
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);

    // Rastgele mikro taş pürüzü
    for (let i = 0; i < 650; i++) {
      const px = (i * 73) % 256;
      const py = (i * 139) % 256;
      g.fillStyle = i % 3 === 0 ? "rgba(255,245,220,0.06)" : "rgba(0,0,0,0.09)";
      g.fillRect(px, py, 2 + (i % 3), 2 + ((i * 7) % 3));
    }

    // Kesme taş bloklar
    const rowH = 32;
    for (let row = 0; row < 8; row++) {
      const y = row * rowH;
      const offset = (row % 2) * 32;
      for (let col = -1; col < 5; col++) {
        const x = col * 64 + offset;
        const shade = ((row * 17 + col * 31) & 3);
        g.fillStyle = shade === 0 ? hi : shade === 1 ? lo : base;
        g.globalAlpha = 0.36;
        g.fillRect(x + 2, y + 2, 60, rowH - 4);
        g.globalAlpha = 1;

        // Üst kenar ışık vurgusu (bevel)
        g.fillStyle = "rgba(255,240,210,0.09)";
        g.fillRect(x + 2, y + 2, 60, 2);
        // Alt gölge & harç
        g.fillStyle = "rgba(0,0,0,0.42)";
        g.fillRect(x, y + rowH - 2, 64, 2);
        g.fillRect(x, y, 2, rowH);
      }
    }

    // Hafif yosun/çatlak izleri
    g.strokeStyle = "rgba(10,8,12,0.35)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(42, 64);
    g.lineTo(52, 82);
    g.lineTo(48, 96);
    g.moveTo(190, 160);
    g.lineTo(205, 178);
    g.stroke();

    const pat = ctx.createPattern(c, "repeat");
    cache[key] = pat;
    return pat;
  }

  function terraceTile(ctx) {
    if (cache.terrace) return cache.terrace;
    const c = makeCanvas(160, 160);
    const g = c.getContext("2d");
    g.fillStyle = "#43404f";
    g.fillRect(0, 0, 160, 160);

    for (let i = 0; i < 420; i++) {
      const x = (i * 53) % 160;
      const y = (i * 97) % 160;
      g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.07)";
      g.fillRect(x, y, 2, 2);
    }

    g.strokeStyle = "rgba(20,18,26,0.5)";
    g.lineWidth = 2;
    g.strokeRect(0, 0, 80, 80);
    g.strokeRect(80, 0, 80, 80);
    g.strokeRect(0, 80, 80, 80);
    g.strokeRect(80, 80, 80, 80);

    g.strokeStyle = "rgba(255,215,175,0.06)";
    g.lineWidth = 1;
    g.strokeRect(2, 2, 76, 76);
    g.strokeRect(82, 82, 76, 76);

    cache.terrace = ctx.createPattern(c, "repeat");
    return cache.terrace;
  }

  function groundDirt(ctx, tone) {
    const key = "dirt_" + (tone || "siege");
    if (cache[key]) return cache[key];
    const c = makeCanvas(192, 192);
    const g = c.getContext("2d");
    g.fillStyle = tone === "palace" ? "#342a3d" : "#554638";
    g.fillRect(0, 0, 192, 192);

    for (let i = 0; i < 700; i++) {
      const x = (i * 67) % 192;
      const y = (i * 113) % 192;
      g.fillStyle = i % 4 === 0 ? "rgba(255,225,180,0.06)" : "rgba(0,0,0,0.12)";
      g.beginPath();
      g.arc(x, y, 1 + (i % 3), 0, Math.PI * 2);
      g.fill();
    }

    // Küçük çakıl/mermer derzleri
    if (tone === "palace") {
      g.strokeStyle = "rgba(244,193,82,0.12)";
      g.lineWidth = 1.5;
      g.strokeRect(0, 0, 96, 96);
      g.strokeRect(96, 96, 96, 96);
    }

    cache[key] = ctx.createPattern(c, "repeat");
    return cache[key];
  }

  function velvetWall(ctx) {
    if (cache.velvet) return cache.velvet;
    const c = makeCanvas(128, 128);
    const g = c.getContext("2d");
    g.fillStyle = "#3b1724";
    g.fillRect(0, 0, 128, 128);

    // Zarif Osmanlı geometrik altın baklava motifi
    g.strokeStyle = "rgba(244,193,82,0.11)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(64, 0);
    g.lineTo(128, 64);
    g.lineTo(64, 128);
    g.lineTo(0, 64);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.arc(64, 64, 18, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "rgba(244,193,82,0.07)";
    g.beginPath();
    g.arc(64, 64, 5, 0, Math.PI * 2);
    g.fill();

    cache.velvet = ctx.createPattern(c, "repeat");
    return cache.velvet;
  }

  function drawVignette(ctx, w, h, strength, tint) {
    ctx.save();
    const g = ctx.createRadialGradient(w / 2, h * 0.48, w * 0.24, w / 2, h / 2, w * 0.66);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, tint || `rgba(4,5,10,${strength !== undefined ? strength : 0.56})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function drawGodRay(ctx, x, y, topW, botW, h, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 0.14;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, color || "#ffe3a3");
    g.addColorStop(1, "rgba(255,227,163,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - topW / 2, y);
    ctx.lineTo(x + topW / 2, y);
    ctx.lineTo(x + botW / 2, y + h);
    ctx.lineTo(x - botW / 2, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFilmGrain(ctx, w, h, alpha) {
    if (!grainCanvas) {
      grainCanvas = makeCanvas(180, 180);
      const gg = grainCanvas.getContext("2d");
      const img = gg.createImageData(180, 180);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 28;
      }
      gg.putImageData(img, 0, 0);
    }
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 0.18;
    const ox = (Math.random() * 90) | 0;
    const oy = (Math.random() * 90) | 0;
    const pat = ctx.createPattern(grainCanvas, "repeat");
    ctx.translate(-ox, -oy);
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w + 120, h + 120);
    ctx.restore();
  }

  return {
    stoneWall,
    terraceTile,
    groundDirt,
    velvetWall,
    drawVignette,
    drawGodRay,
    drawFilmGrain
  };
})();
