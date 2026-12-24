window.Game = window.Game || {};
Game.Scenes = Game.Scenes || {};

Game.Scenes.finale = (function () {
  let time = 0;
  let phase = "conquest";
  let hype = 0.45;
  let portalScale = 0;
  let burakX = 330;
  let burakSleeping = true;
  let burakFainted = false;
  let confettiTimer = 0;

  function init() {
    time = 0;
    phase = "conquest";
    hype = 0.45;
    portalScale = 0;
    burakX = 330;
    burakSleeping = true;
    burakFainted = false;
    confettiTimer = 0;

    Game.Audio.stopDudu();
    Game.Effects.clear();
    Game.Camera.reset(640, 395, 1.04);
    Game.UI.setCinematic(true);
    Game.UI.setHypeVisible(false);
    Game.UI.setObjective("BÖLÜM 5 • FİNAL", "İstanbul Fethedildi! Fatih'in Huzuru");

    Game.Audio.sfxVictory();
    Game.Dialogue.start(
      [
        {
          speakerId: "ANLATICI",
          speaker: "1453 • Zafer",
          icon: "🏆",
          text: "Savaş bitti! İstanbul kazanıldı! Burak hızla Osmanlı tarafına koşup tekrar Fatih Sultan Mehmet'in huzuruna çıkar."
        },
        {
          speakerId: "BURAK",
          speaker: "Burak",
          icon: "📄",
          text: "Sultanım, istediğinizi aldım!"
        },
        {
          speakerId: "FATIH",
          speaker: "Fatih Sultan Mehmet",
          icon: "😏",
          text: "Güzeeel, aferin evlat! İçini okumadın dimi???"
        },
        {
          speakerId: "BURAK",
          speaker: "Burak",
          icon: "😅",
          text: "Yy y-yo ne okuması..."
        },
        {
          speakerId: "FATIH",
          speaker: "Fatih Sultan Mehmet",
          icon: "🎉",
          text: "Aferin, keyfim yerine geldi valla! Çalın bakayım bir müzik!"
        }
      ],
      {
        onComplete: () => {
          startDuduParty();
        }
      }
    );
  }

  function startDuduParty() {
    phase = "dudu_party";
    Game.Audio.playDuduHype();
    Game.UI.setHypeVisible(true);
    Game.UI.setObjective("KUTLAMA!", "Tarkan - Dudu Hype! Boşluk / Tıkla ile coşkuya katıl!");
    Game.Effects.spawnConfettiBurst(640, 220, 52);
    Game.Effects.addRing(640, 380, { startR: 25, maxR: 420, color: "#ff4fa3", width: 10, life: 0.7 });
    Game.Camera.shake(8, 0.5);
    Game.Camera.focus(690, 395, 1.12);

    setTimeout(() => {
      if (phase !== "dudu_party") return;
      phase = "after_party_talk";
      Game.Dialogue.start(
        [
          {
            speakerId: "BURAK",
            speaker: "Burak",
            icon: "🤯",
            text: "Oha! Siz Tarkan'ı nerden biliyonuz?!"
          },
          {
            speakerId: "FATIH",
            speaker: "Fatih Sultan Mehmet",
            icon: "🕺",
            text: "Bizimkileri geleceğe gönderdiğimde ordan görüp getirmişler! Ya çok iyi değil mi? İşteee kuzu kuzu geldinnn!"
          },
          {
            speakerId: "ANLATICI",
            speaker: "Zaman Portalı",
            icon: "🌀",
            text: "Saray ekibi kutlamaya devam ederken Paşa tekrar portal açar ve Burak kendi zamanına döner..."
          }
        ],
        {
          onComplete: () => {
            phase = "portal_home";
            Game.Audio.sfxPortalOpen();
            portalScale = 0.05;
          }
        }
      );
    }, 6200);
  }

  function onAction(type) {
    if (phase === "dudu_party" || phase === "after_party_talk") {
      if (type === "attack" || type === "interact" || type === "dash") {
        hype = Math.min(1, hype + 0.14);
        Game.UI.setHypeValue(hype);
        Game.Effects.spawnConfettiBurst(350 + Math.random() * 580, 200, 16);
        Game.Effects.addRing(350 + Math.random() * 580, 340, {
          startR: 16,
          maxR: 160,
          color: "#45ff79",
          width: 6,
          life: 0.45
        });
        Game.Camera.shake(6, 0.15);
      }
    }
  }

  function startTerraceWake() {
    phase = "terrace_wake";
    Game.Audio.stopDudu();
    Game.UI.setHypeVisible(false);
    Game.Camera.reset(640, 390, 1.0);
    burakX = 330;
    burakSleeping = true;
    burakFainted = false;
    Game.Effects.clear();
    Game.UI.setObjective("GÜNÜMÜZ • TERAS", "Rüya mıydı yoksa gerçek mi?");

    Game.Dialogue.start(
      [
        {
          speakerId: "ANLATICI",
          speaker: "Ertesi Sabah",
          icon: "🌅",
          text: "Burak terasta sandalyede uyuyordur... Aniden gözlerini açar!"
        },
        {
          speakerId: "BURAK",
          speaker: "Burak",
          icon: "💡",
          text: "Ne proje yapıcağımı buldum!"
        }
      ],
      {
        onLine: (entry, idx) => {
          if (idx === 1) {
            burakSleeping = false;
            Game.Camera.focus(410, 455, 1.32);
          }
        },
        onComplete: () => {
          phase = "coding";
        }
      }
    );
  }

  function update(dt) {
    time += dt;

    if (phase === "dudu_party" || phase === "after_party_talk") {
      const pulse = Game.Audio.getBeatPulse();
      hype = Math.max(0.35, hype - dt * 0.04);
      Game.UI.setHypeValue(hype);
      confettiTimer -= dt;
      if (confettiTimer <= 0) {
        confettiTimer = 0.55 - hype * 0.25;
        Game.Effects.spawnConfettiBurst(260 + Math.random() * 760, 140, 16);
      }
      Game.Camera.focus(
        680 + Math.sin(time * 3.5) * 18,
        395 + Math.cos(time * 5.2) * 10,
        1.06 + pulse * 0.09
      );
    }

    if (phase === "portal_home") {
      portalScale = Math.min(1.25, portalScale + dt * 1.4);
      Game.Camera.focus(360, 465, 1.35 + portalScale * 0.35);
      if (portalScale >= 1.24) {
        Game.Audio.sfxPortalTravel();
        startTerraceWake();
      }
    }

    if (phase === "coding") {
      burakX += (245 - burakX) * Math.min(1, dt * 4.5);
      if (Math.abs(burakX - 245) < 8) {
        phase = "paper_reveal";
        Game.Dialogue.start(
          [
            {
              speakerId: "BURAK",
              speaker: "Burak",
              icon: "⌨️",
              text: "Ohh be! İyi ki bu rüyayı görmüşüm, Emre Hoca'nın sunumuna efsane bir proje fikri oldu!"
            },
            {
              speakerId: "ANLATICI",
              speaker: "Burak'ın Cebi",
              icon: "📜",
              text: "Burak elini cebine atar ve buruşmuş eski bir parşömen çıkarır..."
            }
          ],
          {
            onComplete: () => {
              Game.UI.showScroll(
                "CEBİNDEN ÇIKAN KAĞIT",
                Game.Config.RECIPE_LINES,
                "Bekle... Bu rüya değil miydi?!",
                () => {
                  phase = "fainted";
                  burakFainted = true;
                  Game.Audio.sfxFaint();
                  Game.Camera.shake(10, 0.35);
                  Game.Camera.focus(280, 495, 1.42);
                  setTimeout(() => {
                    Game.Engine.gameOver(
                      "SON • BURAK BAYILDI!",
                      "Tebrikler! Hem İstanbul'u fethettin, hem Tarkan eşliğinde kutlama yaptın, hem de tarihi 3 yemek tarifini günümüze getirdin!"
                    );
                  }, 1500);
                }
              );
            }
          }
        );
      }
    }
  }

  function renderPalace(ctx) {
    if (!Game.Assets || !Game.Assets.drawCoverBG(ctx, "bg_throne", 0, 0, 1280, 720)) {
      ctx.fillStyle = Game.Textures.velvetWall(ctx);
      ctx.fillRect(0, 0, 1280, 720);
    }

    const isParty = phase === "dudu_party" || phase === "after_party_talk" || phase === "portal_home";
    if (isParty) {
      const pulse = Game.Audio.getBeatPulse();
      const colors = ["#ff4fa3", "#45ff79", "#f4c152", "#a855f7"];
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.globalAlpha = 0.24 + pulse * 0.28;
        ctx.fillStyle = colors[(i + Math.floor(time * 2)) % colors.length];
        ctx.beginPath();
        ctx.moveTo(220 + i * 280, 0);
        ctx.lineTo(60 + i * 280 + Math.sin(time * 3 + i) * 140, 720);
        ctx.lineTo(380 + i * 280 + Math.sin(time * 3 + i) * 140, 720);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    const hVal = isParty ? hype : 0;
    Game.Sprites.drawMusician(ctx, 185, 610, "ud", time, hVal);
    Game.Sprites.drawMusician(ctx, 290, 632, "darbuka", time, hVal);
    Game.Sprites.drawMusician(ctx, 1020, 612, "def", time, hVal);
    Game.Sprites.drawMusician(ctx, 1120, 632, "ud", time, hVal);

    Game.Sprites.drawFatih(ctx, 830, 560, { time, scale: 1.04, dance: isParty, rimColor: "#f4c152" });
    Game.Sprites.drawPasa(ctx, 645, 622, { facing: 1, time, dance: isParty, scale: 1.05 });
    Game.Sprites.drawBurak(ctx, 500, 628, {
      facing: 1,
      hasPaper: !isParty,
      shocked: isParty,
      dance: isParty,
      aura: true,
      time,
      scale: 1.06,
      rimColor: isParty ? "#ff4fa3" : "#f4c152"
    });

    if (portalScale > 0.02) {
      Game.Sprites.drawPortal(ctx, 385, 495, 92, 130, time, portalScale);
    }
  }

  function renderTerrace(ctx) {
    if (Game.Assets && Game.Assets.drawCoverBG(ctx, "bg_terrace", 0, 0, 1280, 720)) {
      // Sabah aydınlığı renk derecelendirmesi
      ctx.save();
      ctx.fillStyle = "rgba(255,228,165,0.18)";
      ctx.fillRect(0, 0, 1280, 720);
      ctx.restore();
    } else {
      ctx.fillStyle = "#3b82c4";
      ctx.fillRect(0, 0, 1280, 720);
    }

    Game.Textures.drawGodRay(ctx, 360, 0, 200, 560, 580, "rgba(255,244,196,0.45)", 0.24);

    Game.Sprites.drawBurak(ctx, burakX, 628, {
      facing: -1,
      sitting: burakSleeping,
      sleeping: burakSleeping,
      fainted: burakFainted,
      hasPaper: phase === "paper_reveal" || phase === "fainted",
      time,
      scale: 1.08,
      rimColor: "#ffe596"
    });
  }

  function render(ctx) {
    Game.Camera.apply(ctx);
    if (
      phase === "terrace_wake" ||
      phase === "coding" ||
      phase === "paper_reveal" ||
      phase === "fainted"
    ) {
      renderTerrace(ctx);
    } else {
      renderPalace(ctx);
    }
    Game.Effects.draw(ctx);
    Game.Camera.restore(ctx);
    Game.Textures.drawVignette(ctx, 1280, 720, 0.42);
    Game.Textures.drawFilmGrain(ctx, 1280, 720, 0.12);
  }

  function skip() {
    Game.Audio.stopDudu();
    Game.Dialogue.stop();
    Game.UI.setHypeVisible(false);
    startTerraceWake();
  }

  return { init, update, render, onAction, skip, name: "Zafer & Dudu Finali" };
})();
