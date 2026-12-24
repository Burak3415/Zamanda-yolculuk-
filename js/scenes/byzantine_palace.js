window.Game = window.Game || {};
Game.Scenes = Game.Scenes || {};

Game.Scenes.byzantine_palace = (function () {
  const WORLD_W = 2900;
  const GROUND_TOP = 455;
  const GROUND_BOT = 640;
  const VAULT_X = 2590;
  const EXIT_X = 110;
  const NOTE_X = 1160;

  let time = 0;
  let player = null;
  let guards = [];
  let traps = [];
  let easterNoteRead = false;
  let puzzleSolved = false;
  let escapeMode = false;
  let wallDoorOpen = 0;
  let scrollShown = false;
  let alarmPulse = 0;

  function makeGuard(x, y, minX, maxX, dir) {
    return {
      x,
      y,
      minX,
      maxX,
      facing: dir || 1,
      hp: 55,
      maxHp: 55,
      state: "patrol",
      windupTimer: 0,
      attackTimer: 0,
      attackCooldown: 0.7,
      stunTimer: 0,
      hitFlash: 0,
      fade: 1,
      walk: 0,
      didHit: false
    };
  }

  function init() {
    time = 0;
    easterNoteRead = false;
    puzzleSolved = false;
    escapeMode = false;
    wallDoorOpen = 0;
    scrollShown = false;
    alarmPulse = 0;

    player = {
      x: 165,
      y: 555,
      facing: 1,
      hp: 100,
      maxHp: 100,
      stamina: 100,
      maxStamina: 100,
      speed: 252,
      walk: 0,
      attackTimer: 0,
      attackCooldown: 0,
      blocking: false,
      blockStart: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      hitFlash: 0,
      invuln: 0,
      hasPaper: false
    };

    guards = [
      makeGuard(590, 520, 420, 810, 1),
      makeGuard(1040, 585, 860, 1260, -1),
      makeGuard(1500, 535, 1340, 1660, 1)
    ];

    traps = [
      { x: 1840, y: 500, w: 96, h: 120, period: 2.3, offset: 0, active: false },
      { x: 2015, y: 470, w: 96, h: 145, period: 2.0, offset: 1.0, active: false },
      { x: 2195, y: 505, w: 96, h: 120, period: 2.2, offset: 0.4, active: false }
    ];

    Game.Effects.clear();
    Game.Camera.reset(640, 360, 1.0);
    Game.UI.setCinematic(false);
    Game.UI.setObjective(
      "BÖLÜM 4 • BİZANS SARAYI",
      "Görüş konilerinden sıyrıl, tuzakları geç ve gizli odayı aç!"
    );
  }

  function tryAttack() {
    if (player.attackCooldown > 0 || player.stamina < 16) return;
    player.attackTimer = 0.25;
    player.attackCooldown = 0.34;
    player.stamina = Math.max(0, player.stamina - 18);
    Game.Audio.sfxSword();

    guards.forEach((g) => {
      if (g.state === "dead") return;
      const dx = g.x - player.x;
      const dy = Math.abs(g.y - player.y);
      if (dx * player.facing > -15 && Math.abs(dx) < 106 && dy < 58) {
        const stealthKill = g.state === "patrol" && dx * g.facing > 0;
        const dmg = stealthKill ? 99 : g.state === "stunned" ? 50 : 30;
        g.hp -= dmg;
        g.hitFlash = 0.16;
        g.x += player.facing * 24;
        Game.Effects.spawnSparkBurst(g.x, g.y - 42, stealthKill ? "#45ff79" : "#ffe066");
        Game.Engine.hitStop(stealthKill ? 0.08 : 0.045);
        if (g.hp <= 0) {
          g.state = "dead";
          Game.Effects.addRing(g.x, g.y - 42, { startR: 12, maxR: 84, color: "#45ff79", width: 5, life: 0.3 });
          Game.Effects.addText(
            g.x,
            g.y - 88,
            stealthKill ? "SESSİZ İNDİRME!" : "NAKAVT!",
            "#45ff79",
            20
          );
        } else {
          g.state = "alert";
          Game.Effects.addText(g.x, g.y - 84, `-${dmg}`, "#ffe066", 17);
        }
        Game.Audio.sfxHit();
        Game.Camera.shake(6, 0.13);
      }
    });
  }

  function tryDash() {
    if (player.dashCooldown > 0 || player.stamina < 22) return;
    const inp = Game.Input.getMoveVector();
    player.dashDirX = inp.x !== 0 || inp.y !== 0 ? inp.x : player.facing;
    player.dashDirY = inp.y;
    player.dashTimer = 0.18;
    player.dashCooldown = 0.55;
    player.invuln = 0.3;
    player.stamina = Math.max(0, player.stamina - 22);
    Game.Audio.sfxDash();
  }

  function tryInteract() {
    for (const g of guards) {
      if (g.state === "patrol" && Math.hypot(g.x - player.x, g.y - player.y) < 88) {
        g.hp = 0;
        g.state = "dead";
        Game.Audio.sfxHit();
        Game.Engine.hitStop(0.075);
        Game.Effects.addRing(g.x, g.y - 42, { startR: 12, maxR: 90, color: "#45ff79", width: 5, life: 0.3 });
        Game.Effects.addText(g.x, g.y - 90, "SESSİZCE HALLEDİLDİ!", "#45ff79", 20);
        return;
      }
    }

    if (!easterNoteRead && Math.abs(player.x - NOTE_X) < 75 && player.y < 520) {
      easterNoteRead = true;
      Game.UI.showScroll(
        "SARAY NOTU (GELECEKTEN)",
        ["• Tarkan - Dudu CD'si (çok önemli)", "• 1 adet Type-C şarj kablosu", "• Emre Hoca'nın sunum slaytları (?)"],
        "Burak: 'Ulan bunlar geleceği benden iyi takip ediyor!'",
        () => {}
      );
      return;
    }

    if (!puzzleSolved && Math.abs(player.x - VAULT_X) < 95) {
      Game.UI.openPuzzle(() => {
        puzzleSolved = true;
        Game.Audio.sfxPuzzleSuccess();
        Game.Camera.shake(9, 0.42);
        Game.Effects.addRing(VAULT_X, 360, { startR: 16, maxR: 190, color: "#f4c152", width: 7, life: 0.55 });
        Game.Effects.spawn(VAULT_X + 20, 405, {
          count: 30,
          speed: 220,
          colors: ["#f4c152", "#45ff79", "#ffffff"],
          life: 0.9,
          size: 5
        });
      });
      return;
    }

    if (escapeMode && Math.abs(player.x - EXIT_X) < 105) {
      Game.Engine.goToScene("finale", "radial-gradient(circle, #ffd54f, #4d1924 72%, #0a0912 100%)");
    }
  }

  function showRecipeDiscovery() {
    scrollShown = true;
    player.hasPaper = true;
    Game.UI.showScroll(
      "DUVARIN İÇİNDEKİ GİZLİ KAĞIT",
      Game.Config.RECIPE_LINES,
      "Şok edici tarihi keşif...",
      () => {
        Game.Dialogue.start(
          [
            {
              speakerId: "BURAK",
              speaker: "Burak",
              icon: "🤨",
              text: "Hadddii beee görev buymuş!! Adamlara bak, utanmasa 'Fatihki bizimki' diyecekler!"
            },
            {
              speakerId: "ANLATICI",
              speaker: "Saray Alarmı",
              icon: "🚨",
              text: "GİZLİ KAĞIT ALINDI! Çıkışa koş ve Osmanlı tarafına dön!"
            }
          ],
          {
            onComplete: () => {
              escapeMode = true;
              Game.Audio.sfxAlert();
              Game.UI.setObjective(
                "KAÇIŞ! • TARİFLERİ ALDIN",
                "Sola, çıkış kapısına koş ve Osmanlı tarafına ulaş!"
              );
              guards.push(makeGuard(1320, 560, 1180, 1500, 1));
              guards.push(makeGuard(720, 520, 560, 880, 1));
            }
          }
        );
      }
    );
  }

  function onAction(type) {
    if (type === "attack") tryAttack();
    if (type === "dash") tryDash();
    if (type === "interact") tryInteract();
  }

  function update(dt) {
    time += dt;
    if (puzzleSolved) {
      wallDoorOpen = Math.min(1, wallDoorOpen + dt * 1.15);
      if (wallDoorOpen >= 1 && !scrollShown) showRecipeDiscovery();
    }
    if (escapeMode) alarmPulse += dt * 7;

    const move = Game.Input.getMoveVector();
    const holdingBlock = Game.Input.isBlocking();
    if (holdingBlock && !player.blocking) player.blockStart = time;
    player.blocking = holdingBlock && player.stamina > 5;

    player.attackTimer = Math.max(0, player.attackTimer - dt);
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.hitFlash = Math.max(0, player.hitFlash - dt);
    player.invuln = Math.max(0, player.invuln - dt);

    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      player.x += player.dashDirX * 640 * dt;
      player.y += player.dashDirY * 320 * dt;
    } else if (move.x !== 0 || move.y !== 0) {
      const spd = player.blocking ? player.speed * 0.52 : player.speed;
      player.x += move.x * spd * dt;
      player.y += move.y * spd * 0.72 * dt;
      if (move.x !== 0) player.facing = move.x > 0 ? 1 : -1;
      player.walk += dt * 1.4;
    }

    player.x = Math.max(70, Math.min(WORLD_W - 140, player.x));
    player.y = Math.max(GROUND_TOP, Math.min(GROUND_BOT, player.y));

    if (!player.blocking && player.attackTimer <= 0) {
      player.stamina = Math.min(player.maxStamina, player.stamina + dt * 26);
    }

    traps.forEach((tr) => {
      const cycle = (time + tr.offset) % tr.period;
      tr.active = cycle > tr.period * 0.58;
      if (
        tr.active &&
        player.invuln <= 0 &&
        player.x > tr.x + 8 &&
        player.x < tr.x + tr.w - 8 &&
        player.y > tr.y + 8 &&
        player.y < tr.y + tr.h - 4
      ) {
        player.hp = Math.max(0, player.hp - 18);
        player.hitFlash = 0.24;
        player.invuln = 0.75;
        Game.Audio.sfxTrap();
        Game.Engine.hitStop(0.05);
        Game.Camera.shake(8, 0.22);
        Game.Effects.addText(player.x, player.y - 84, "TUZAK! -18", "#ff6b6b", 20);
        if (player.hp <= 0) {
          Game.Engine.gameOver(
            "TUZAĞA YAKALANDIN!",
            "Bizanslılar yemek tariflerini çok iyi korumuş. Tekrar dene!"
          );
        }
      }
    });

    let anyAlert = false;
    guards.forEach((g) => {
      if (g.state === "dead") {
        g.fade = Math.max(0, g.fade - dt * 0.45);
        return;
      }
      g.hitFlash = Math.max(0, g.hitFlash - dt);
      g.attackCooldown = Math.max(0, g.attackCooldown - dt);

      if (g.state === "stunned") {
        g.stunTimer -= dt;
        if (g.stunTimer <= 0) g.state = "alert";
        return;
      }

      const dx = player.x - g.x;
      const dy = player.y - g.y;
      const dist = Math.hypot(dx, dy);

      if (g.state === "patrol") {
        g.x += g.facing * 72 * dt;
        g.walk += dt * 0.9;
        if (g.x < g.minX) g.facing = 1;
        if (g.x > g.maxX) g.facing = -1;

        const inFront = dx * g.facing > 0 && Math.abs(dx) < 215 && Math.abs(dy) < 62;
        if (inFront || dist < 50) {
          g.state = "alert";
          Game.Audio.sfxAlert();
          Game.Effects.addText(g.x, g.y - 96, "GÖRÜLDÜN!", "#ff5b5b", 19);
        }
      } else {
        anyAlert = true;
        if (g.windupTimer > 0) {
          g.windupTimer -= dt;
          if (g.windupTimer <= 0) {
            g.attackTimer = 0.22;
            g.didHit = false;
          }
          return;
        }
        if (g.attackTimer > 0) {
          g.attackTimer -= dt;
          if (!g.didHit && dist < 88 && Math.abs(dy) < 48) {
            g.didHit = true;
            handleHit(g, 15);
          }
          if (g.attackTimer <= 0) g.attackCooldown = 1.15;
          return;
        }
        g.facing = dx >= 0 ? 1 : -1;
        if (dist > 70 && dist < 520) {
          g.x += (dx / dist) * 120 * dt;
          g.y += (dy / dist) * 85 * dt;
          g.walk += dt;
        } else if (dist <= 70 && g.attackCooldown <= 0) {
          g.windupTimer = 0.56;
        }
      }
    });

    if (escapeMode && player.x < EXIT_X + 70) {
      Game.Engine.goToScene("finale", "radial-gradient(circle, #ffd54f, #4d1924 72%, #0a0912 100%)");
      return;
    }

    let prompt = null;
    for (const g of guards) {
      if (g.state === "patrol" && Math.hypot(g.x - player.x, g.y - player.y) < 88) {
        prompt = ["E", "Sessizce İndir"];
        break;
      }
    }
    if (!prompt && !easterNoteRead && Math.abs(player.x - NOTE_X) < 75 && player.y < 520) {
      prompt = ["E", "Tuhaf Notu Oku"];
    } else if (!prompt && !puzzleSolved && Math.abs(player.x - VAULT_X) < 95) {
      prompt = ["E", "Gizli Bölme Bilmecesini Çöz"];
    } else if (!prompt && escapeMode && Math.abs(player.x - EXIT_X) < 105) {
      prompt = ["E", "Saraydan Çık & Koş!"];
    }
    Game.UI.setInteractPrompt(prompt ? prompt[0] : null, prompt ? prompt[1] : "");

    Game.Camera.focus(Math.max(640, Math.min(WORLD_W - 640, player.x + (escapeMode ? -80 : 120))), 360, 1.0);
    Game.UI.updateHUD(
      player.hp,
      player.maxHp,
      player.stamina,
      !anyAlert,
      anyAlert ? "DİKKAT: ALARMA GEÇİLDİ" : null
    );
  }

  function handleHit(enemy, dmg) {
    if (player.invuln > 0) return;
    const facingEnemy = (enemy.x - player.x) * player.facing >= -20;
    const isParry = player.blocking && facingEnemy && time - player.blockStart < 0.34;
    if (isParry) {
      enemy.state = "stunned";
      enemy.stunTimer = 2.0;
      Game.Audio.sfxParry();
      Game.UI.flashParry();
      Game.Engine.hitStop(0.08);
      Game.Effects.addRing(player.x + player.facing * 24, player.y - 42, { startR: 12, maxR: 108, color: "#45ff79", width: 6, life: 0.3 });
      Game.Effects.addText(player.x, player.y - 96, "PARRY!", "#45ff79", 22);
      return;
    }
    if (player.blocking && facingEnemy) {
      player.stamina = Math.max(0, player.stamina - 16);
      Game.Audio.sfxShield();
      Game.Effects.addText(player.x, player.y - 84, "BLOK!", "#ffe066", 17);
      return;
    }
    player.hp = Math.max(0, player.hp - dmg);
    player.hitFlash = 0.22;
    player.invuln = 0.45;
    Game.Audio.sfxHit();
    Game.Engine.hitStop(0.05);
    Game.Camera.shake(8, 0.2);
    Game.Effects.addText(player.x, player.y - 86, `-${dmg}`, "#ff5b5b", 20);
    if (player.hp <= 0) {
      Game.Engine.gameOver(
        "MUHAFIZLAR YAKALADI!",
        "Bizans sarayında yakalandın. Gizli kalmayı veya parry yapmayı dene!"
      );
    }
  }

  function render(ctx) {
    Game.Camera.apply(ctx);

    // Gerçekçi meşaleli Bizans saray koridoru
    if (!Game.Assets || !Game.Assets.drawTiledBG(ctx, "bg_palace", WORLD_W, 720)) {
      ctx.fillStyle = Game.Textures.stoneWall(ctx, "dark");
      ctx.fillRect(0, 0, WORLD_W, 720);
    }

    ctx.font = "900 17px sans-serif";
    ctx.fillStyle = "rgba(255,228,155,0.88)";
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.lineWidth = 4;
    ctx.textAlign = "center";
    for (const [label, lx] of [["1. NÖBETÇİ KORİDORU", 840], ["2. TUZAK SALONU", 2060], ["3. GİZLİ ODA", VAULT_X]]) {
      ctx.strokeText(label, lx, 128);
      ctx.fillText(label, lx, 128);
    }

    // Gizli odaya altın ışık huzmesi
    Game.Textures.drawGodRay(ctx, VAULT_X, 60, 110, 290, 480, "rgba(244,193,82,0.45)", 0.18);

    // Çıkış kapısı
    ctx.fillStyle = escapeMode ? "rgba(22,120,68,0.85)" : "rgba(34,24,44,0.85)";
    ctx.fillRect(EXIT_X - 42, 300, 84, 210);
    ctx.strokeStyle = escapeMode ? "#45ff79" : "#f4c152";
    ctx.lineWidth = 5;
    ctx.strokeRect(EXIT_X - 42, 300, 84, 210);
    if (escapeMode) {
      ctx.fillStyle = "#45ff79";
      ctx.font = "900 18px sans-serif";
      ctx.fillText("<< ÇIKIŞ", EXIT_X, 278 + Math.sin(time * 6) * 5);
    }

    if (!easterNoteRead) {
      ctx.fillStyle = "#f2dfaa";
      ctx.fillRect(NOTE_X - 14, 462, 28, 34);
      ctx.strokeStyle = "#6d471d";
      ctx.strokeRect(NOTE_X - 14, 462, 28, 34);
      ctx.fillStyle = "#45ff79";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText("NOT [E]", NOTE_X, 448 + Math.sin(time * 5) * 4);
    }

    // Diken tuzakları
    traps.forEach((tr) => {
      ctx.fillStyle = tr.active ? "rgba(92,31,41,0.88)" : "rgba(20,16,28,0.72)";
      ctx.fillRect(tr.x, tr.y + 38, tr.w, tr.h);
      ctx.strokeStyle = tr.active ? "#ff5b5b" : "#8b7aa3";
      ctx.lineWidth = 3;
      ctx.strokeRect(tr.x, tr.y + 38, tr.w, tr.h);

      if (tr.active) {
        ctx.fillStyle = "#f1f5f9";
        for (let sx = tr.x + 12; sx < tr.x + tr.w - 6; sx += 22) {
          for (let sy = tr.y + 62; sy < tr.y + tr.h + 34; sy += 34) {
            ctx.beginPath();
            ctx.moveTo(sx - 6, sy);
            ctx.lineTo(sx, sy - 24);
            ctx.lineTo(sx + 6, sy);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else {
        ctx.fillStyle = "#45ff79";
        ctx.globalAlpha = 0.22;
        ctx.fillRect(tr.x + 4, tr.y + 42, tr.w - 8, tr.h - 8);
        ctx.globalAlpha = 1;
      }
    });

    // Gizli bölme
    ctx.fillStyle = "#16101f";
    ctx.fillRect(VAULT_X - 65, 290, 130, 225);
    if (!player.hasPaper) {
      const glow = ctx.createRadialGradient(VAULT_X, 402, 6, VAULT_X, 402, 76);
      glow.addColorStop(0, "rgba(255,228,125,0.88)");
      glow.addColorStop(1, "rgba(255,228,125,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(VAULT_X, 402, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe596";
      ctx.fillRect(VAULT_X - 18, 378, 36, 48);
      ctx.strokeStyle = "#8a5a1b";
      ctx.lineWidth = 2;
      ctx.strokeRect(VAULT_X - 18, 378, 36, 48);
    }
    const slide = wallDoorOpen * 130;
    ctx.fillStyle = "#473c52";
    ctx.fillRect(VAULT_X - 65, 290 - slide, 130, 225);
    ctx.strokeStyle = puzzleSolved ? "#45ff79" : "#f4c152";
    ctx.lineWidth = 5;
    ctx.strokeRect(VAULT_X - 65, 290 - slide, 130, 225);
    if (!puzzleSolved) {
      ctx.fillStyle = "#f4c152";
      ctx.font = "900 17px sans-serif";
      ctx.fillText("GİZLİ KİLİT [E]", VAULT_X, 272 + Math.sin(time * 4) * 5);
    }

    // Görüş konileri
    guards.forEach((g) => {
      if (g.state !== "patrol") return;
      ctx.save();
      const grad = ctx.createLinearGradient(g.x, g.y - 10, g.x + g.facing * 220, g.y - 10);
      grad.addColorStop(0, "rgba(255,215,90,0.44)");
      grad.addColorStop(0.7, "rgba(255,190,70,0.16)");
      grad.addColorStop(1, "rgba(255,190,70,0.02)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y - 60);
      ctx.lineTo(g.x + g.facing * 220, g.y - 120);
      ctx.lineTo(g.x + g.facing * 220, g.y + 62);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    const drawList = [{ y: player.y, kind: "player" }];
    guards.forEach((g) => drawList.push({ y: g.y, kind: "guard", g }));
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach((item) => {
      if (item.kind === "player") {
        Game.Sprites.drawBurak(ctx, player.x, player.y + 42, {
          facing: player.facing,
          walk: player.walk,
          armed: true,
          hasPaper: player.hasPaper,
          attackTimer: player.attackTimer,
          blocking: player.blocking,
          hitFlash: player.hitFlash,
          time,
          rimColor: "#c084fc"
        });
      } else {
        const g = item.g;
        Game.Sprites.drawByzantineGuard(ctx, g.x, g.y + 42, {
          facing: g.facing,
          state: g.state,
          windup: g.windupTimer > 0,
          attacking: g.attackTimer > 0,
          hitFlash: g.hitFlash,
          walk: g.walk,
          hp: g.hp,
          maxHp: g.maxHp,
          fade: g.fade,
          time
        });
      }
    });

    Game.Effects.draw(ctx);
    Game.Camera.restore(ctx);

    Game.Textures.drawVignette(ctx, 1280, 720, 0.44);
    Game.Textures.drawFilmGrain(ctx, 1280, 720, 0.08);

    if (escapeMode) {
      const a = 0.08 + Math.max(0, Math.sin(alarmPulse)) * 0.15;
      ctx.fillStyle = `rgba(255,40,40,${a})`;
      ctx.fillRect(0, 0, 1280, 720);
    }
  }

  function skip() {
    Game.Engine.goToScene("finale");
  }

  return { init, update, render, onAction, skip, name: "Bizans Sarayı" };
})();
