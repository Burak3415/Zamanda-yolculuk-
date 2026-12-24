window.Game = window.Game || {};
Game.Scenes = Game.Scenes || {};

Game.Scenes.terrace_intro = (function () {
  let time = 0;
  let phase = "idle";
  let portalScale = 0;
  let pasaX = 955;
  let pasaReach = 0;
  let jan1X = 1000;
  let jan2X = 1035;
  let burakX = 335;
  let burakSitting = true;
  let burakShocked = false;
  let burakFacing = 1;
  let enterProgress = 0;
  let raiseSword = false;

  const lines = [
    {
      speakerId: "PASA",
      speaker: "Osmanlı Paşası",
      text: "Evlat, bizimle gelmen gerek. İstanbul tehlikede...",
      instant: true,
      cam: { x: 530, y: 452, zoom: 1.44 },
      reach: 1
    },
    {
      speakerId: "BURAK",
      speaker: "Burak",
      text: "Noluyor lan?! Gelemem, cuma günü Emre Hoca'ya sunum yapmam gerek!",
      cam: { x: 420, y: 456, zoom: 1.46 },
      reach: 0.35
    },
    {
      speakerId: "PASA",
      speaker: "Osmanlı Paşası",
      text: "Tamam sen bilirsin... Alın şu deyyusun kelleyi abi!",
      cam: { x: 640, y: 445, zoom: 1.32 },
      raiseSword: true
    },
    {
      speakerId: "BURAK",
      speaker: "Burak",
      text: "Tammam tamam durun almayın, gelicem! Tamam ama ben napıcam ki orda yani neden ben?",
      cam: { x: 445, y: 454, zoom: 1.44 },
      shocked: true
    },
    {
      speakerId: "PASA",
      speaker: "Osmanlı Paşası",
      text: "Eeee... Bilmem. Bunu hiç düşünmedik. Bilim adamının biri bize bir zaman makinası icat edip verdi, biz de geleceğe gelip ilk gördüğümüzü alalım dedik.",
      cam: { x: 635, y: 442, zoom: 1.28 }
    },
    {
      speakerId: "ANLATICI",
      speaker: "Zaman Portalı",
      text: "Paşa ve yeniçeriler Burak'ı kolundan tutup yeşil-mor elektrikli boyut portalının içine çeker...",
      cam: { x: 880, y: 432, zoom: 1.34 }
    }
  ];

  function init() {
    time = 0;
    phase = "idle";
    portalScale = 0;
    pasaX = 955;
    pasaReach = 0;
    jan1X = 1000;
    jan2X = 1035;
    burakX = 335;
    burakSitting = true;
    burakShocked = false;
    burakFacing = 1;
    enterProgress = 0;
    raiseSword = false;

    Game.Effects.clear();
    Game.Camera.reset(640, 392, 1.0);
    Game.UI.setCinematic(true);
    Game.UI.setObjective("BÖLÜM 1", "Burak'ın Terası (İstanbul • Gün Batımı)");
  }

  function update(dt) {
    time += dt;

    if (phase === "idle" && time > 0.9) {
      phase = "portal_open";
      Game.Audio.sfxPortalOpen();
      Game.Camera.shake(10, 0.5);
      Game.Camera.focus(685, 415, 1.06);
      Game.Effects.addRing(960, 440, { startR: 18, maxR: 230, color: "#45ff79", width: 8, life: 0.65 });
      Game.Effects.addRing(960, 440, { startR: 10, maxR: 175, color: "#b14dff", width: 6, life: 0.55 });
    }

    if (phase === "portal_open") {
      portalScale = Math.min(1, portalScale + dt * 1.55);
      if (Math.random() < 0.8) {
        Game.Effects.spawn(960, 435, {
          count: 2,
          speed: 175,
          colors: ["#45ff79", "#b14dff", "#efffb5"],
          life: 0.72,
          size: 4
        });
      }
      if (portalScale >= 1) {
        phase = "squad_exit";
        burakSitting = false;
        burakShocked = true;
        burakX = 368;
      }
    }

    if (phase === "squad_exit") {
      pasaX += (495 - pasaX) * Math.min(1, dt * 3.2);
      jan1X += (685 - jan1X) * Math.min(1, dt * 2.6);
      jan2X += (785 - jan2X) * Math.min(1, dt * 2.25);
      if (Math.abs(pasaX - 495) < 10) {
        pasaX = 495;
        pasaReach = 1;
        phase = "dialogue";
        Game.Dialogue.start(lines, {
          onLine: (entry) => {
            if (entry.cam) Game.Camera.focus(entry.cam.x, entry.cam.y, entry.cam.zoom);
            pasaReach = entry.reach !== undefined ? entry.reach : 0.2;
            raiseSword = !!entry.raiseSword;
            burakShocked = !!entry.shocked || entry.speakerId === "BURAK" || entry.speakerId === "PASA";
          },
          onComplete: () => {
            phase = "entering";
            raiseSword = false;
            Game.Audio.sfxPortalTravel();
          }
        });
      }
    }

    if (phase === "entering") {
      enterProgress += dt * 0.9;
      burakX += (960 - burakX) * dt * 2.8;
      pasaX += (960 - pasaX) * dt * 3.2;
      jan1X += (960 - jan1X) * dt * 3.5;
      jan2X += (960 - jan2X) * dt * 3.7;
      Game.Camera.focus(960, 420, 1.0 + enterProgress * 1.9, enterProgress * 0.22);
      Game.Camera.shake(6 + enterProgress * 9, 0.15);
      Game.Effects.spawn(960, 420, {
        count: 4,
        speed: 260,
        colors: ["#45ff79", "#b14dff", "#ffffff"],
        life: 0.45,
        size: 5
      });
      if (enterProgress >= 1.25) {
        phase = "done";
        Game.Engine.goToScene("palace_throne", "radial-gradient(circle, #8aff78 0%, #3b1c5a 65%, #090b12 100%)");
      }
    }
  }

  // İnce cami + yarım kubbeler + minare çizici (ilkel kutu yerine!)
  function drawMosqueSilhouette(ctx, cx, baseY, s, color) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(s, s);
    ctx.fillStyle = color;

    // Ana gövde
    ctx.beginPath();
    ctx.moveTo(-90, 0);
    ctx.lineTo(-90, -45);
    ctx.lineTo(-55, -58);
    ctx.lineTo(-55, -80);
    ctx.lineTo(55, -80);
    ctx.lineTo(55, -58);
    ctx.lineTo(90, -45);
    ctx.lineTo(90, 0);
    ctx.closePath();
    ctx.fill();

    // Yarım kubbeler
    ctx.beginPath();
    ctx.arc(-50, -56, 30, Math.PI, 0);
    ctx.arc(50, -56, 30, Math.PI, 0);
    ctx.fill();

    // Ana yüksek kubbe + alem
    ctx.beginPath();
    ctx.arc(0, -78, 52, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-2, -142, 4, 15);
    ctx.beginPath();
    ctx.arc(0, -144, 4, 0, Math.PI * 2);
    ctx.fill();

    // 4 ince kalem minare + şerefeler + külah
    const minarets = [-115, -72, 72, 115];
    minarets.forEach((mx, i) => {
      const mh = i === 0 || i === 3 ? 148 : 172;
      ctx.fillRect(mx - 4, -mh, 8, mh);
      // Şerefe balkonları
      ctx.fillRect(mx - 7.5, -mh + 42, 15, 4);
      ctx.fillRect(mx - 7.5, -mh + 80, 15, 4);
      // Sivri külah
      ctx.beginPath();
      ctx.moveTo(mx - 5, -mh);
      ctx.lineTo(mx, -mh - 34);
      ctx.lineTo(mx + 5, -mh);
      ctx.closePath();
      ctx.fill();
    });

    // Küçük sıcak pencere ışıkları
    ctx.fillStyle = "rgba(255,212,132,0.55)";
    for (let px = -34; px <= 34; px += 17) {
      ctx.fillRect(px - 2.5, -92, 5, 8);
    }
    ctx.restore();
  }

  function drawTerraceBackground(ctx) {
    if (Game.Assets && Game.Assets.drawCoverBG(ctx, "bg_terrace", 0, 0, 1280, 720)) {
      // Gerçekçi İstanbul gün batımı terasının üstüne ince sıcak atmosferik ışık
      const haze = ctx.createLinearGradient(0, 0, 0, 720);
      haze.addColorStop(0, "rgba(18,12,34,0.12)");
      haze.addColorStop(0.7, "rgba(255,150,90,0.06)");
      haze.addColorStop(1, "rgba(8,6,14,0.42)");
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, 1280, 720);
      return;
    }
    ctx.fillStyle = "#191529";
    ctx.fillRect(0, 0, 1280, 720);
  }

  function render(ctx) {
    Game.Camera.apply(ctx);
    drawTerraceBackground(ctx);

    // Portal açıkken ortama yayılan yeşil-mor atmosferik enerji
    if (portalScale > 0.01) {
      const aura = ctx.createRadialGradient(970, 460, 40, 970, 460, 560 * portalScale);
      aura.addColorStop(0, "rgba(69,255,121,0.34)");
      aura.addColorStop(0.5, "rgba(177,77,255,0.18)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.fillRect(300, 0, 980, 720);
      Game.Sprites.drawPortal(ctx, 970, 460, 108, 154, time, portalScale);
    }

    if (enterProgress < 0.95) {
      const shrink = phase === "entering" ? Math.max(0.2, 1 - enterProgress * 0.7) : 1;
      Game.Sprites.drawBurak(ctx, burakX, 628, {
        facing: burakFacing,
        sitting: burakSitting,
        shocked: burakShocked,
        aura: portalScale > 0.15,
        scale: shrink * 1.1,
        time,
        rimColor: portalScale > 0.25 ? "#45ff79" : "#ffb870"
      });
    }
    if (phase !== "idle" && portalScale > 0.55) {
      const shrink = phase === "entering" ? Math.max(0.2, 1 - enterProgress * 0.75) : 1;
      Game.Sprites.drawJanissary(ctx, jan2X + 15, 616, {
        facing: -1,
        time,
        raiseSword,
        scale: shrink * 1.02
      });
      Game.Sprites.drawJanissary(ctx, jan1X - 5, 634, {
        facing: -1,
        time,
        raiseSword,
        scale: shrink * 1.08
      });
      Game.Sprites.drawPasa(ctx, pasaX + 18, 632, {
        facing: -1,
        reach: pasaReach,
        time,
        scale: shrink * 1.14,
        rimColor: "#f4c152"
      });
    }

    Game.Effects.draw(ctx);
    Game.Camera.restore(ctx);

    Game.Textures.drawVignette(ctx, 1280, 720, 0.36);
    Game.Textures.drawFilmGrain(ctx, 1280, 720, 0.08);

    if (phase === "entering") {
      ctx.save();
      ctx.fillStyle = `rgba(110,255,140,${Math.min(0.95, enterProgress * 0.85)})`;
      ctx.fillRect(0, 0, 1280, 720);
      ctx.restore();
    }
  }

  function skip() {
    Game.Dialogue.stop();
    Game.Engine.goToScene("palace_throne");
  }

  return { init, update, render, skip, name: "Teras & Portal" };
})();
