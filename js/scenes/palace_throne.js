window.Game = window.Game || {};
Game.Scenes = Game.Scenes || {};

Game.Scenes.palace_throne = (function () {
  let time = 0;
  let flashAlpha = 1;
  let portalOut = 1;

  const lines = [
    {
      speakerId: "BURAK",
      speaker: "Burak",
      icon: "🙇",
      text: "Sultanım...",
      cam: { x: 540, y: 465, zoom: 1.32 }
    },
    {
      speakerId: "FATIH",
      speaker: "Fatih Sultan Mehmet",
      icon: "👑",
      text: "Hoş geldin Burak! Senin görevin Konstantin surlarını aşıp sarayın içerisinde gizli bir odaya ulaşmak. Oda çok korunaklı... O odada bize ait bir şey var, onu geri alman lazım!!!",
      cam: { x: 760, y: 390, zoom: 1.36 }
    },
    {
      speakerId: "BURAK",
      speaker: "Burak",
      icon: "🤔",
      text: "Tabii sultanım! Nedir peki bu gizli şey?",
      cam: { x: 540, y: 455, zoom: 1.4 }
    },
    {
      speakerId: "FATIH",
      speaker: "Fatih Sultan Mehmet",
      icon: "😤",
      text: "Bu seni hiç alakadar etmez!",
      cam: { x: 775, y: 365, zoom: 1.55 },
      shake: true
    },
    {
      speakerId: "ANLATICI",
      speaker: "Osmanlı Ordusu",
      icon: "⚔️",
      text: "Dışarıdan mehter ve top sesleri yükselir... Savaş başlamıştır! Kılıcını ve kalkanını kuşan, surlara yürü!",
      cam: { x: 640, y: 400, zoom: 1.0 }
    }
  ];

  function init() {
    time = 0;
    flashAlpha = 1;
    portalOut = 1;
    Game.Effects.clear();
    Game.Camera.reset(640, 390, 1.02);
    Game.UI.setCinematic(true);
    Game.UI.setObjective("BÖLÜM 2", "Fatih Sultan Mehmet'in Otağı / Sarayı");

    Game.Dialogue.start(lines, {
      onLine: (entry) => {
        if (entry.cam) Game.Camera.focus(entry.cam.x, entry.cam.y, entry.cam.zoom);
        if (entry.shake) Game.Camera.shake(9, 0.3);
      },
      onComplete: () => {
        Game.Engine.goToScene("walls_battle", "linear-gradient(135deg, #2b1313, #6e281d)");
      }
    });
  }

  function update(dt) {
    time += dt;
    flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    portalOut = Math.max(0, portalOut - dt * 0.7);
  }

  function drawThroneRoom(ctx, timeVal) {
    if (Game.Assets && Game.Assets.drawCoverBG(ctx, "bg_throne", 0, 0, 1280, 720)) {
      Game.Textures.drawGodRay(ctx, 825, 20, 140, 480, 560, "rgba(255,214,120,0.28)", 0.14);
      Game.Sprites.drawTorch(ctx, 370, 355, timeVal, 95);
      Game.Sprites.drawTorch(ctx, 1170, 355, timeVal, 95);
      return;
    }
    ctx.fillStyle = Game.Textures.velvetWall(ctx);
    ctx.fillRect(0, 0, 1280, 720);
  }

  function render(ctx) {
    Game.Camera.apply(ctx);
    drawThroneRoom(ctx, time);

    if (portalOut > 0.02) {
      Game.Sprites.drawPortal(ctx, 275, 495, 86, 125, time, portalOut);
    }

    Game.Sprites.drawJanissary(ctx, 635, 585, { facing: -1, time, scale: 0.96 });
    Game.Sprites.drawJanissary(ctx, 1015, 590, { facing: -1, time, scale: 0.96 });
    Game.Sprites.drawPasa(ctx, 365, 625, { facing: 1, time, scale: 1.05 });
    Game.Sprites.drawFatih(ctx, 830, 558, { time, scale: 1.02, rimColor: "#f4c152" });
    Game.Sprites.drawBurak(ctx, 520, 625, {
      facing: 1,
      kneeling: true,
      scale: 1.04,
      aura: true,
      time,
      rimColor: "#f4c152"
    });

    Game.Effects.draw(ctx);
    Game.Camera.restore(ctx);

    Game.Textures.drawVignette(ctx, 1280, 720, 0.4);
    Game.Textures.drawFilmGrain(ctx, 1280, 720, 0.08);

    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(140,255,150,${flashAlpha})`;
      ctx.fillRect(0, 0, 1280, 720);
    }
  }

  function skip() {
    Game.Dialogue.stop();
    Game.Engine.goToScene("walls_battle");
  }

  return { init, update, render, skip, name: "Fatih'in Huzuru" };
})();
