window.Game = window.Game || {};

Game.Effects = (function () {
  let particles = [];
  let floatingTexts = [];
  let rings = [];

  function clear() {
    particles = [];
    floatingTexts = [];
    rings = [];
  }

  function spawn(x, y, opts) {
    const count = (opts && opts.count) || 1;
    for (let i = 0; i < count; i++) {
      const angle =
        opts && opts.angle !== undefined
          ? opts.angle + (Math.random() - 0.5) * (opts.spread || 0.8)
          : Math.random() * Math.PI * 2;
      const speed =
        opts && opts.speed !== undefined
          ? opts.speed * (0.55 + Math.random() * 0.9)
          : 40 + Math.random() * 140;
      const life = (opts && opts.life) || 0.45 + Math.random() * 0.4;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + ((opts && opts.vyBias) || 0),
        life,
        maxLife: life,
        size: (opts && opts.size) || 3 + Math.random() * 4,
        color:
          opts && Array.isArray(opts.colors)
            ? opts.colors[Math.floor(Math.random() * opts.colors.length)]
            : (opts && opts.color) || "#45ff79",
        gravity: (opts && opts.gravity) || 0,
        drag: (opts && opts.drag) || 0.96,
        shape: (opts && opts.shape) || "circle",
        glow: !!(opts && opts.glow),
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 9
      });
    }
  }

  function addRing(x, y, opts) {
    rings.push({
      x,
      y,
      r: (opts && opts.startR) || 12,
      maxR: (opts && opts.maxR) || 95,
      color: (opts && opts.color) || "#ffe066",
      width: (opts && opts.width) || 5,
      life: (opts && opts.life) || 0.32,
      maxLife: (opts && opts.life) || 0.32
    });
  }

  function spawnConfettiBurst(x, y, count) {
    spawn(x, y, {
      count: count || 28,
      speed: 240,
      vyBias: -150,
      gravity: 330,
      drag: 0.985,
      life: 1.55,
      size: 6,
      shape: "rect",
      colors: ["#45ff79", "#f4c152", "#ff4fa3", "#a855f7", "#38bdf8", "#ffffff"]
    });
  }

  function spawnSparkBurst(x, y, color) {
    spawn(x, y, {
      count: 14,
      speed: 260,
      gravity: 380,
      life: 0.36,
      size: 3.5,
      shape: "spark",
      glow: true,
      colors: [color || "#ffe066", "#ffffff", "#ff9b42"]
    });
  }

  function addText(x, y, text, color, size) {
    floatingTexts.push({
      x,
      y,
      text,
      color: color || "#ffe29a",
      size: size || 18,
      life: 0.95,
      maxLife: 0.95,
      vy: -52
    });
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.rotSpeed * dt;
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.r = r.r + (r.maxR - r.r) * Math.min(1, dt * 11 + prog * 0.08);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
    }
  }

  function draw(ctx) {
    // Şok halkaları
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1, r.width * alpha);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Parçacıklar
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === "rect") {
        ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
      } else if (p.shape === "spark") {
        ctx.fillRect(-p.size * 2.2, -1.2, p.size * 4.4, 2.4);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Yüzen yazılar
    for (let i = 0; i < floatingTexts.length; i++) {
      const ft = floatingTexts[i];
      const alpha = Math.max(0, ft.life / ft.maxLife);
      const pop = ft.life > ft.maxLife * 0.8 ? 1.18 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(pop, pop);
      ctx.font = `900 ${ft.size}px "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(0,0,0,0.82)";
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }

  return { clear, spawn, addRing, spawnConfettiBurst, spawnSparkBurst, addText, update, draw };
})();
