window.Game = window.Game || {};
Game.Scenes = Game.Scenes || {};

Game.Scenes.walls_battle = (function () {
  const WORLD_W = 2400;
  const GROUND_TOP = 435;
  const GROUND_BOT = 645;
  const LADDER_X = 2195;

  let time = 0;
  let player = null;
  let enemies = [];
  let climbing = false;
  let climbProgress = 0;
  let fireballs = [];
  let cannonTimer = 2.0;

  function makeEnemy(x, y, hp) {
    return {
      x,
      y,
      hp,
      maxHp: hp,
      facing: -1,
      state: "patrol",
      windupTimer: 0,
      attackTimer: 0,
      attackCooldown: 0.6 + Math.random() * 0.7,
      stunTimer: 0,
      hitFlash: 0,
      fade: 1,
      walk: Math.random() * 10,
      didHit: false
    };
  }

  function init() {
    time = 0;
    climbing = false;
    climbProgress = 0;
    cannonTimer = 2.2;
    fireballs = [];

    player = {
      x: 220,
      y: 545,
      facing: 1,
      hp: 100,
      maxHp: 100,
      stamina: 100,
      maxStamina: 100,
      speed: 258,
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
      invuln: 0
    };

    enemies = [
      makeEnemy(690, 520, 60),
      makeEnemy(980, 585, 65),
      makeEnemy(1290, 495, 70),
      makeEnemy(1570, 595, 75),
      makeEnemy(1860, 535, 80)
    ];

    Game.Effects.clear();
    Game.Camera.reset(640, 360, 1.0);
    Game.UI.setCinematic(false);
    Game.UI.setObjective(
      "BÖLÜM 3 • SUR ÖNÜ SAVAŞI",
      "Bizans muhafızlarını aş, surların arka kısmındaki merdivene ulaş!"
    );
    Game.UI.updateHUD(player.hp, player.maxHp, player.stamina, false);
  }

  function tryAttack() {
    if (climbing || player.attackCooldown > 0 || player.stamina < 16) return;
    player.attackTimer = 0.25;
    player.attackCooldown = 0.34;
    player.stamina = Math.max(0, player.stamina - 18);
    Game.Audio.sfxSword();

    let hitAny = false;
    enemies.forEach((e) => {
      if (e.state === "dead") return;
      const dx = e.x - player.x;
      const dy = Math.abs(e.y - player.y);
      if (dx * player.facing > -15 && Math.abs(dx) < 108 && dy < 58) {
        const bonus = e.state === "stunned" ? 48 : 30;
        e.hp -= bonus;
        e.hitFlash = 0.16;
        e.x += player.facing * 28;
        e.state = e.hp <= 0 ? "dead" : "alert";
        Game.Effects.spawnSparkBurst(e.x, e.y - 42, e.state === "dead" ? "#45ff79" : "#ffe066");
        Game.Effects.addRing(e.x, e.y - 42, {
          startR: 10,
          maxR: e.state === "dead" ? 86 : 58,
          color: e.state === "dead" ? "#45ff79" : "#ffe066",
          width: 4,
          life: 0.24
        });
        Game.Effects.addText(
          e.x,
          e.y - 84,
          e.state === "dead" ? "NAKAVT!" : `-${bonus}`,
          e.state === "stunned" ? "#45ff79" : "#ffe066",
          e.state === "dead" ? 21 : 17
        );
        Game.Audio.sfxHit();
        Game.Engine.hitStop(e.state === "dead" ? 0.07 : 0.04);
        Game.Camera.shake(6, 0.15);
        hitAny = true;
      }
    });
    if (hitAny && player.stamina < 100) {
      player.stamina = Math.min(100, player.stamina + 6);
    }
  }

  function tryDash() {
    if (climbing || player.dashCooldown > 0 || player.stamina < 22) return;
    const inp = Game.Input.getMoveVector();
    player.dashDirX = inp.x !== 0 || inp.y !== 0 ? inp.x : player.facing;
    player.dashDirY = inp.y;
    player.dashTimer = 0.18;
    player.dashCooldown = 0.55;
    player.invuln = 0.28;
    player.stamina = Math.max(0, player.stamina - 22);
    Game.Audio.sfxDash();
    Game.Effects.spawn(player.x, player.y - 18, {
      count: 10,
      speed: 130,
      colors: ["#e8e0cc", "#a5f3fc"],
      life: 0.34,
      size: 4
    });
  }

  function tryInteract() {
    if (climbing) return;
    if (Math.abs(player.x - LADDER_X) < 95 && player.y < 560) {
      climbing = true;
      climbProgress = 0;
      Game.Audio.sfxVictory();
      Game.Effects.addText(player.x, player.y - 95, "Surlara Tırmanıyor!", "#45ff79", 20);
    }
  }

  function onAction(type) {
    if (type === "attack") tryAttack();
    if (type === "dash") tryDash();
    if (type === "interact") tryInteract();
  }

  function update(dt) {
    time += dt;

    cannonTimer -= dt;
    if (cannonTimer <= 0) {
      cannonTimer = 2.4 + Math.random() * 2.0;
      fireballs.push({
        x: Math.max(100, player.x - 520),
        y: 120 + Math.random() * 90,
        vx: 440,
        vy: 30,
        life: 2.2
      });
    }
    for (let i = fireballs.length - 1; i >= 0; i--) {
      const f = fireballs[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) fireballs.splice(i, 1);
    }

    if (climbing) {
      climbProgress += dt * 0.72;
      player.x += (LADDER_X - player.x) * dt * 6;
      player.y = 500 - climbProgress * 290;
      Game.Camera.focus(LADDER_X - 80, 340, 1.15);
      if (climbProgress >= 1) {
        Game.Engine.goToScene("byzantine_palace", "#120d1a");
      }
      return;
    }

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

    player.x = Math.max(70, Math.min(WORLD_W - 70, player.x));
    player.y = Math.max(GROUND_TOP, Math.min(GROUND_BOT, player.y));

    if (!player.blocking && player.attackTimer <= 0) {
      player.stamina = Math.min(player.maxStamina, player.stamina + dt * 26);
    }

    let aliveCount = 0;
    enemies.forEach((e) => {
      if (e.state === "dead") {
        e.fade = Math.max(0, e.fade - dt * 0.45);
        return;
      }
      aliveCount++;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      if (e.state === "stunned") {
        e.stunTimer -= dt;
        if (e.stunTimer <= 0) e.state = "alert";
        return;
      }

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy);

      if (e.windupTimer > 0) {
        e.windupTimer -= dt;
        if (e.windupTimer <= 0) {
          e.attackTimer = 0.22;
          e.didHit = false;
        }
        return;
      }

      if (e.attackTimer > 0) {
        e.attackTimer -= dt;
        if (!e.didHit && dist < 90 && Math.abs(dy) < 48) {
          e.didHit = true;
          handlePlayerHit(e, 16);
        }
        if (e.attackTimer <= 0) e.attackCooldown = 1.15;
        return;
      }

      if (dist < 420) {
        e.state = "alert";
        e.facing = dx >= 0 ? 1 : -1;
        if (dist > 72) {
          e.x += (dx / dist) * 115 * dt;
          e.y += (dy / dist) * 82 * dt;
          e.walk += dt;
        } else if (e.attackCooldown <= 0) {
          e.windupTimer = 0.56;
        }
      }
    });

    if (Math.abs(player.x - LADDER_X) < 110 && player.y < 565) {
      Game.UI.setInteractPrompt("E", "Merdivenle Surlara Tırman");
    } else {
      Game.UI.setInteractPrompt(null);
    }

    Game.Camera.focus(Math.max(640, Math.min(WORLD_W - 640, player.x + 120)), 360, 1.0);
    Game.UI.updateHUD(
      player.hp,
      player.maxHp,
      player.stamina,
      false,
      aliveCount === 0 ? "Surlar açık!" : null
    );
  }

  function handlePlayerHit(enemy, dmg) {
    if (player.invuln > 0) return;

    const facingEnemy = (enemy.x - player.x) * player.facing >= -20;
    const isParry = player.blocking && facingEnemy && time - player.blockStart < 0.34;

    if (isParry) {
      enemy.state = "stunned";
      enemy.stunTimer = 2.0;
      enemy.x -= player.facing * 38;
      player.stamina = Math.min(player.maxStamina, player.stamina + 25);
      Game.Audio.sfxParry();
      Game.UI.flashParry();
      Game.Engine.hitStop(0.085);
      Game.Camera.shake(10, 0.25);
      Game.Effects.addRing(player.x + player.facing * 24, player.y - 42, {
        startR: 12,
        maxR: 118,
        color: "#45ff79",
        width: 7,
        life: 0.34
      });
      Game.Effects.spawnSparkBurst(player.x + player.facing * 26, player.y - 42, "#45ff79");
      Game.Effects.addText(player.x, player.y - 102, "MÜKEMMEL PARRY!", "#45ff79", 22);
      return;
    }

    if (player.blocking && facingEnemy) {
      player.stamina = Math.max(0, player.stamina - 18);
      player.x -= enemy.facing * 12;
      Game.Audio.sfxShield();
      Game.Engine.hitStop(0.035);
      Game.Effects.addText(player.x, player.y - 84, "BLOK!", "#ffe066", 17);
      return;
    }

    player.hp = Math.max(0, player.hp - dmg);
    player.hitFlash = 0.22;
    player.invuln = 0.45;
    Game.Audio.sfxHit();
    Game.Engine.hitStop(0.05);
    Game.Camera.shake(9, 0.25);
    Game.Effects.addText(player.x, player.y - 86, `-${dmg}`, "#ff5b5b", 20);

    if (player.hp <= 0) {
      Game.Engine.gameOver(
        "SUR ÖNÜNDE DÜŞTÜN!",
        "Bizans muhafızları kalkanını aştı. Emre Hoca'nın sunumunu kaçırmamak için tekrar dene!"
      );
    }
  }

  function render(ctx) {
    Game.Camera.apply(ctx);

    if (!Game.Assets || !Game.Assets.drawTiledBG(ctx, "bg_walls", WORLD_W, 720)) {
      ctx.fillStyle = Game.Textures.stoneWall(ctx, "warm");
      ctx.fillRect(0, 0, WORLD_W, 720);
    }

    // Atmosferik top gülleleri
    fireballs.forEach((f) => {
      const glow = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, 38);
      glow.addColorStop(0, "rgba(255,215,100,0.9)");
      glow.addColorStop(1, "rgba(255,80,20,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffae42";
      ctx.beginPath();
      ctx.arc(f.x, f.y, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    // Merdiven işareti (sağ arka surlar)
    ctx.save();
    ctx.fillStyle = "#6b4721";
    ctx.fillRect(LADDER_X - 24, 210, 10, 310);
    ctx.fillRect(LADDER_X + 14, 210, 10, 310);
    ctx.fillStyle = "#916230";
    for (let ry = 225; ry < 515; ry += 28) {
      ctx.fillRect(LADDER_X - 20, ry, 40, 7);
    }
    const arrowBob = Math.sin(time * 5) * 6;
    ctx.fillStyle = "#45ff79";
    ctx.font = "900 18px sans-serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.lineWidth = 4;
    ctx.strokeText("SUR ARKASI [E]", LADDER_X, 182 + arrowBob);
    ctx.fillText("SUR ARKASI [E]", LADDER_X, 182 + arrowBob);
    ctx.restore();

    const drawList = [{ y: player.y, kind: "player" }];
    enemies.forEach((e) => drawList.push({ y: e.y, kind: "enemy", e }));
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach((item) => {
      if (item.kind === "player") {
        Game.Sprites.drawBurak(ctx, player.x, player.y + 42, {
          facing: player.facing,
          walk: player.walk,
          armed: true,
          attackTimer: player.attackTimer,
          blocking: player.blocking,
          hitFlash: player.hitFlash,
          time,
          rimColor: "#ff9b5e"
        });
      } else {
        const e = item.e;
        Game.Sprites.drawByzantineGuard(ctx, e.x, e.y + 42, {
          facing: e.facing,
          state: e.state,
          windup: e.windupTimer > 0,
          attacking: e.attackTimer > 0,
          hitFlash: e.hitFlash,
          walk: e.walk,
          hp: e.hp,
          maxHp: e.maxHp,
          fade: e.fade,
          time
        });
      }
    });

    Game.Effects.draw(ctx);
    Game.Camera.restore(ctx);

    Game.Textures.drawVignette(ctx, 1280, 720, 0.36);
    Game.Textures.drawFilmGrain(ctx, 1280, 720, 0.08);
  }

  function skip() {
    Game.Engine.goToScene("byzantine_palace");
  }

  return { init, update, render, onAction, skip, name: "Konstantin Surları" };
})();
