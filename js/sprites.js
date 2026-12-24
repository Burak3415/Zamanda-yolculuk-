window.Game = window.Game || {};

Game.Sprites = (function () {
  function drawShadow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    const a = alpha !== undefined ? alpha : 0.52;
    const g = ctx.createRadialGradient(x, y, rx * 0.08, x, y, rx);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(0.62, `rgba(0,0,0,${a * 0.44})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 1.25, ry * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Çok katmanlı, dönen, yeşil-mor elektrikli Rick & Morty tarzı zaman portalı
  function drawPortal(ctx, x, y, rx, ry, time, scale) {
    const s = scale !== undefined ? scale : 1;
    if (s <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Zemin yansıması
    const floorGlow = ctx.createRadialGradient(0, ry * 0.94, 8, 0, ry * 0.94, rx * 2.0);
    floorGlow.addColorStop(0, "rgba(74,255,134,0.52)");
    floorGlow.addColorStop(0.45, "rgba(177,77,255,0.24)");
    floorGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.94, rx * 2.0, ry * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dış mor-yeşil enerji halesi
    const glow = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx * 1.85);
    glow.addColorStop(0, "rgba(215,255,155,0.92)");
    glow.addColorStop(0.38, "rgba(69,255,121,0.58)");
    glow.addColorStop(0.7, "rgba(177,77,255,0.34)");
    glow.addColorStop(1, "rgba(177,77,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.85, ry * 1.62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Organik dalgalanan dış kontur
    ctx.beginPath();
    const steps = 56;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        1 +
        Math.sin(a * 6 + time * 5.4) * 0.068 +
        Math.cos(a * 11 - time * 3.9) * 0.04 +
        Math.sin(a * 15 + time * 6.2) * 0.018;
      const px = Math.cos(a) * rx * wobble;
      const py = Math.sin(a) * ry * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const inner = ctx.createRadialGradient(-rx * 0.1, -ry * 0.08, 4, 0, 0, Math.max(rx, ry));
    inner.addColorStop(0, "#fbffe6");
    inner.addColorStop(0.22, "#9cff61");
    inner.addColorStop(0.52, "#19b854");
    inner.addColorStop(0.79, "#7e22ce");
    inner.addColorStop(1, "#0c1f18");
    ctx.fillStyle = inner;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "#dcffaa";
    ctx.stroke();

    // Ters yönlü dönen 2 katmanlı spiral kollar
    ctx.save();
    ctx.clip();
    for (let layer = 0; layer < 2; layer++) {
      const dir = layer === 0 ? 1 : -1;
      const arms = layer === 0 ? 6 : 4;
      for (let arm = 0; arm < arms; arm++) {
        ctx.beginPath();
        const baseAngle = time * (2.4 + layer * 1.1) * dir + (arm * Math.PI * 2) / arms;
        for (let t = 0; t < 28; t++) {
          const r = t / 27;
          const a = baseAngle + r * 3.8 * dir;
          const px = Math.cos(a) * rx * r * 1.12;
          const py = Math.sin(a) * ry * r * 1.12;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle =
          layer === 0
            ? arm % 2 === 0
              ? "rgba(244,255,180,0.88)"
              : "rgba(94,255,140,0.58)"
            : "rgba(196,110,255,0.62)";
        ctx.lineWidth = layer === 0 ? 6 : 3.5;
        ctx.lineCap = "round";
        ctx.stroke();
      }
    }
    ctx.restore();

    // Dış elektrik arkları
    for (let k = 0; k < 6; k++) {
      const a = time * (1.8 + (k % 2)) + k * 1.04;
      const x1 = Math.cos(a) * rx * 0.96;
      const y1 = Math.sin(a) * ry * 0.96;
      const midA = a + 0.14;
      const xm = Math.cos(midA) * rx * (1.16 + Math.sin(time * 18 + k) * 0.08);
      const ym = Math.sin(midA) * ry * (1.16 + Math.cos(time * 16 + k) * 0.08);
      const x2 = Math.cos(a + 0.28) * rx * 1.06;
      const y2 = Math.sin(a + 0.28) * ry * 1.06;
      ctx.strokeStyle = k % 2 === 0 ? "#dcffa8" : "#d896ff";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(xm, ym);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTorch(ctx, x, y, time, intensity) {
    const flick = 0.88 + Math.sin(time * 13 + x) * 0.08 + Math.cos(time * 22 + y) * 0.06;
    const rad = (intensity || 95) * flick;
    ctx.save();
    const g = ctx.createRadialGradient(x, y - 18, 4, x, y - 18, rad * 1.2);
    g.addColorStop(0, "rgba(255,214,112,0.52)");
    g.addColorStop(0.45, "rgba(255,118,32,0.2)");
    g.addColorStop(1, "rgba(255,80,10,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - 18, rad * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff6214";
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 14);
    ctx.quadraticCurveTo(x - 2, y - 32 * flick, x + Math.sin(time * 15 + x) * 2.5, y - 38 * flick);
    ctx.quadraticCurveTo(x + 6, y - 30 * flick, x + 7, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff1a1";
    ctx.beginPath();
    ctx.ellipse(x, y - 21 * flick, 3.8, 7.5 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Gerçekçi PNG karakter çizici yardımcı (doğal nefes alma + yön çevirme + rim light + saldırı/blok efektleri)
  function drawCharImage(ctx, key, x, y, targetH, opts) {
    const img = Game.Assets && Game.Assets.get(key);
    if (!img) return false;
    const o = opts || {};
    const facing = o.facing || 1;
    const baseFacing = o.baseFacing || 1; // PNG'nin çizili yönü (Burak=+1 sağ, Paşa/Yeniçeri/Guard=-1 sol)
    const flipX = facing * baseFacing;
    const scale = o.scale || 1;
    const now = o.time !== undefined ? o.time : performance.now() / 1000;
    const breath = 1 + Math.sin(now * 2.9 + x * 0.01) * 0.014;
    const walkBob = o.walk ? Math.abs(Math.sin(o.walk * 8)) * 8 : 0;
    const walkTilt = o.walk ? Math.sin(o.walk * 8) * 0.045 : 0;
    const danceBounce = o.dance ? Math.abs(Math.sin(now * 8.5 + x * 0.02)) * 18 : 0;

    const h = targetH * scale;
    const w = (img.naturalWidth / img.naturalHeight) * h;

    ctx.save();
    ctx.translate(x, y - danceBounce);

    // Parlayan yeşil zaman aurası
    if (o.aura && !o.fainted) {
      const aPulse = 0.88 + 0.12 * Math.sin(now * 4.5);
      const ag = ctx.createRadialGradient(0, -h * 0.5, 16, 0, -h * 0.5, h * 0.56 * aPulse);
      ag.addColorStop(0, "rgba(74,255,134,0.36)");
      ag.addColorStop(0.55, "rgba(69,255,121,0.14)");
      ag.addColorStop(1, "rgba(69,255,121,0)");
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.5, w * 0.88 * aPulse, h * 0.56 * aPulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Zemin altı kontak gölgesi
    if (o.fainted) {
      drawShadow(ctx, 0, 6, h * 0.45, 14, 0.55);
      ctx.rotate(Math.PI * 0.48 * facing);
      ctx.translate(-h * 0.25, 0);
    } else {
      drawShadow(ctx, 0, 4, Math.max(26, w * 0.46), Math.max(9, w * 0.14), 0.56);
    }

    if (o.state === "dead") {
      ctx.globalAlpha = Math.max(0, o.fade !== undefined ? o.fade : 0.45);
      ctx.rotate(Math.PI * 0.48 * facing);
    }

    if (o.hitFlash > 0) {
      ctx.filter = "brightness(2.0) contrast(1.15)";
    } else if (o.rimColor) {
      ctx.shadowColor = o.rimColor;
      ctx.shadowBlur = 16;
    }

    // Oturma / diz çökme / saldırı pozlaması
    let poseScaleY = breath;
    let poseScaleX = 1 / Math.sqrt(breath);
    if (o.sitting || o.kneeling) {
      poseScaleY *= 0.84;
      poseScaleX *= 1.04;
    }
    if (o.attackTimer > 0) {
      ctx.rotate(0.14 * facing);
      ctx.translate(10 * facing, 0);
    } else if (o.state === "stunned") {
      ctx.rotate(-0.14 * facing);
    } else if (walkTilt) {
      ctx.rotate(walkTilt);
    }

    ctx.scale(flipX * poseScaleX, poseScaleY);
    ctx.drawImage(img, -w / 2, -h - walkBob, w, h);

    ctx.restore();

    // Silah / Kalkan / Efekt katmanları (gerçekçi aksiyon hissiyatı!)
    if (o.armed && !o.fainted) {
      ctx.save();
      ctx.translate(x, y - h * 0.48 - walkBob);
      ctx.scale(facing, 1);

      if (o.attackTimer > 0) {
        // Parlayan çift katmanlı kılıç savurma yayı (slash trail)
        ctx.strokeStyle = "rgba(255,244,170,0.9)";
        ctx.lineWidth = 11;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(14, -4, 72 * scale, -0.95, 0.72);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(14, -4, 72 * scale, -0.78, 0.6);
        ctx.stroke();
      } else {
        // Elde zarif çelik kılıç
        ctx.save();
        ctx.translate(22 * scale, 10 * scale);
        ctx.rotate(-0.35);
        const bg = ctx.createLinearGradient(0, -6, 56, 6);
        bg.addColorStop(0, "#94a3b8");
        bg.addColorStop(0.5, "#f8fafc");
        bg.addColorStop(1, "#cbd5e1");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(0, -3.5);
        ctx.quadraticCurveTo(32 * scale, -8 * scale, 56 * scale, -14 * scale);
        ctx.quadraticCurveTo(38 * scale, 4 * scale, 0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f4c152";
        ctx.fillRect(-3, -10, 5, 20);
        ctx.restore();
      }

      // Kalkan (blok anında parlak altın & yeşil enerji yayı!)
      if (o.blocking) {
        ctx.save();
        ctx.translate(26 * scale, 0);
        const sh = ctx.createRadialGradient(-4, -4, 2, 0, 0, 24 * scale);
        sh.addColorStop(0, "#fff5b8");
        sh.addColorStop(0.65, "#f4c152");
        sh.addColorStop(1, "#854d0e");
        ctx.fillStyle = sh;
        ctx.beginPath();
        ctx.arc(0, 0, 22 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#45ff79";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(4, 0, 30 * scale, -1.1, 1.1);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else if (o.hasPaper && !o.fainted) {
      ctx.save();
      ctx.translate(x + facing * 26 * scale, y - h * 0.45);
      ctx.rotate(-0.14 * facing);
      ctx.fillStyle = "#f7e6b7";
      ctx.strokeStyle = "#7a5223";
      ctx.lineWidth = 2;
      ctx.fillRect(-10, -14, 22, 28);
      ctx.strokeRect(-10, -14, 22, 28);
      ctx.fillStyle = "#6e471a";
      ctx.fillRect(-6, -8, 14, 2.5);
      ctx.fillRect(-6, -2, 12, 2.5);
      ctx.fillRect(-6, 4, 13, 2.5);
      ctx.restore();
    }

    return true;
  }

  function drawBurak(ctx, x, y, opts) {
    const o = Object.assign({ baseFacing: 1 }, opts);
    if (!drawCharImage(ctx, "char_burak", x, y, 178, o)) {
      drawShadow(ctx, x, y, 22, 8);
    }
  }

  function drawPasa(ctx, x, y, opts) {
    const o = Object.assign({ baseFacing: -1 }, opts);
    if (!drawCharImage(ctx, "char_pasa", x, y, 204, o)) {
      drawShadow(ctx, x, y, 26, 9);
    }
  }

  function drawJanissary(ctx, x, y, opts) {
    const o = Object.assign({ baseFacing: -1 }, opts);
    if (!drawCharImage(ctx, "char_janissary", x, y, 192, o)) {
      drawShadow(ctx, x, y, 22, 8);
    }
  }

  function drawFatih(ctx, x, y, opts) {
    const o = Object.assign({ baseFacing: 1 }, opts);
    if (!drawCharImage(ctx, "char_fatih", x, y, 212, o)) {
      drawShadow(ctx, x, y, 30, 10);
    }
  }

  function drawByzantineGuard(ctx, x, y, opts) {
    const o = opts || {};
    const facing = o.facing || -1;
    const drew = drawCharImage(
      ctx,
      "char_guard",
      x,
      y,
      190,
      Object.assign({ baseFacing: -1, rimColor: o.windup ? "#ffe066" : o.state === "alert" ? "#ff5252" : null }, o)
    );
    if (!drew) drawShadow(ctx, x, y, 22, 8);

    // Can barı
    if (o.state !== "dead" && o.hp !== undefined && o.maxHp !== undefined && o.hp < o.maxHp) {
      const bw = 54;
      const ratio = Math.max(0, o.hp / o.maxHp);
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.78)";
      ctx.fillRect(x - bw / 2, y - 208, bw, 8);
      ctx.fillStyle = "#ff5b5b";
      ctx.fillRect(x - bw / 2 + 1, y - 207, (bw - 2) * ratio, 6);
      ctx.restore();
    }

    // Parry uyarı halkası!
    if (o.windup && o.state !== "dead") {
      ctx.save();
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + facing * 14, y - 196, 14 + Math.sin(performance.now() * 0.04) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "900 20px sans-serif";
      ctx.fillStyle = "#ffe066";
      ctx.textAlign = "center";
      ctx.fillText("!", x + facing * 14, y - 189);
      ctx.restore();
    } else if (o.state === "stunned") {
      ctx.save();
      ctx.font = "900 18px sans-serif";
      ctx.fillStyle = "#45ff79";
      ctx.textAlign = "center";
      ctx.fillText("★ SERSEM ★", x, y - 206);
      ctx.restore();
    } else if (o.state === "alert" && !o.attacking) {
      ctx.save();
      ctx.font = "900 22px sans-serif";
      ctx.fillStyle = "#ff5252";
      ctx.textAlign = "center";
      ctx.fillText("!", x, y - 206);
      ctx.restore();
    }
  }

  function drawMusician(ctx, x, y, type, time, hype) {
    // Kutlama müzisyenleri olarak gerçek Yeniçeri / Paşa görsellerini ritme göre zıplatarak göster
    const bounce = Math.abs(Math.sin(time * (4.5 + hype * 8.5) + x * 0.05)) * (6 + hype * 18);
    const key = type === "darbuka" ? "char_pasa" : "char_janissary";
    drawCharImage(ctx, key, x, y - bounce, 146, {
      baseFacing: -1,
      facing: x < 640 ? 1 : -1,
      time,
      rimColor: hype > 0.3 ? "#ff4fa3" : null
    });
  }

  // Diyalog kutusu için GERÇEK BOYALI İLLÜSTRASYON portre kırpımı!
  function drawPortrait(canvas, speakerId) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bgMap = {
      PASA: ["#5c1d2c", "#0f172a"],
      BURAK: ["#164e42", "#0c1424"],
      FATIH: ["#6b222f", "#141226"],
      YENICERI: ["#5e1f22", "#131728"],
      MUHAFIZ: ["#3c2659", "#12172a"],
      ANLATICI: ["#3d2466", "#0d1221"]
    };
    const pair = bgMap[speakerId] || ["#2c3a5c", "#0f1526"];
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, 6, w * 0.5, h * 0.5, w * 0.72);
    bg.addColorStop(0, pair[0]);
    bg.addColorStop(1, pair[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const keyMap = {
      PASA: "char_pasa",
      BURAK: "char_burak",
      FATIH: "char_fatih",
      YENICERI: "char_janissary",
      MUHAFIZ: "char_guard"
    };
    const imgKey = keyMap[speakerId];
    const img = imgKey && Game.Assets ? Game.Assets.get(imgKey) : null;

    if (img) {
      // Kafa ve omuz bölgesini yakın çekim portre olarak kırp
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const cropSize = Math.min(iw, ih * 0.42);
      const sx = (iw - cropSize) * 0.5;
      const sy = speakerId === "PASA" ? ih * 0.04 : speakerId === "FATIH" ? ih * 0.02 : ih * 0.0;
      ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, w, h);
    } else {
      drawPortal(ctx, w * 0.5, h * 0.5, 28, 34, 1.2, 0.95);
    }
  }

  return {
    drawShadow,
    drawPortal,
    drawTorch,
    drawBurak,
    drawPasa,
    drawJanissary,
    drawFatih,
    drawByzantineGuard,
    drawMusician,
    drawPortrait
  };
})();
