window.Game = window.Game || {};
Game.Scenes3D = {};

(function () {
  function setBackdrop(path, filter) {
    const el = document.getElementById("backdrop-layer");
    if (!el) return;
    el.style.backgroundImage = path ? `url("${path}")` : "none";
    el.style.filter = filter || "none";
  }

  function addBaseLights(scene, ambientInt, dirColor, dirInt) {
    const amb = new THREE.AmbientLight(0xdbe2f0, ambientInt || 0.55);
    scene.add(amb);
    const dir = new THREE.DirectionalLight(dirColor || 0xffe4b8, dirInt || 1.15);
    dir.position.set(8, 14, 10);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 65;
    const d = 22;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    scene.add(dir);
    return { amb, dir };
  }

  // ─── BURAK'IN GERÇEK TERASI (teras örnek foto & video ile birebir!) ───
  function makeMarbleTileTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#e3e6ea";
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        const v = 220 + ((x * 3 + y * 5) % 18);
        g.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
        g.fillRect(x + 2, y + 2, 124, 124);
        g.strokeStyle = "rgba(155,162,172,0.28)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + 12, y + 20);
        g.bezierCurveTo(x + 48, y + 54, x + 76, y + 36, x + 112, y + 106);
        g.stroke();
        g.strokeStyle = "rgba(120,126,136,0.22)";
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x + 90, y + 10);
        g.quadraticCurveTo(x + 62, y + 70, x + 22, y + 112);
        g.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function makeGreekKeyRugTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 384;
    const g = c.getContext("2d");
    g.fillStyle = "#6e6258";
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = "#7c7066";
    g.fillRect(28, 28, 456, 328);
    g.strokeStyle = "#dfd9d0";
    g.lineWidth = 4;
    const step = 48;
    for (let y = 38; y < 340; y += step) {
      for (let x = 38; x < 464; x += step) {
        g.strokeRect(x + 4, y + 4, step - 8, step - 8);
        g.strokeRect(x + 12, y + 12, step - 24, step - 24);
        g.strokeRect(x + 19, y + 19, step - 38, step - 38);
      }
    }
    return new THREE.CanvasTexture(c);
  }

  function makeStreetWindowTex(isMorning) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 145);
    if (isMorning) {
      grad.addColorStop(0, "#3b76b8");
      grad.addColorStop(0.6, "#7ab0e0");
      grad.addColorStop(1, "#f2c69c");
    } else {
      grad.addColorStop(0, "#0b1a3d");
      grad.addColorStop(0.55, "#19386e");
      grad.addColorStop(1, "#355387");
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 160);
    g.fillStyle = isMorning ? "#4b5563" : "#151a24";
    g.fillRect(0, 145, 512, 111);
    const bldgs = [
      [18, 92, 72, 120, "#c8bfb2"],
      [104, 108, 68, 108, "#b7a998"],
      [196, 86, 86, 130, "#d2c8ba"],
      [304, 96, 76, 118, "#c2b8aa"],
      [398, 80, 92, 136, "#b9ae9f"]
    ];
    bldgs.forEach(([bx, by, bw, bh, col]) => {
      g.fillStyle = isMorning ? col : "#2f333e";
      g.fillRect(bx, by, bw, bh);
      g.fillStyle = "#5c3626";
      g.fillRect(bx - 3, by - 6, bw + 6, 7);
      for (let wy = by + 12; wy < by + bh - 20; wy += 20) {
        for (let wx = bx + 10; wx < bx + bw - 14; wx += 18) {
          const lit = ((wx * 7 + wy * 3) % 5 === 0);
          g.fillStyle = lit ? "#ffd280" : "#1a2232";
          g.fillRect(wx, wy, 10, 12);
        }
      }
    });
    [70, 168, 286, 392, 468].forEach((lx) => {
      const lg = g.createRadialGradient(lx, 206, 2, lx, 206, 36);
      lg.addColorStop(0, "rgba(255,190,90,0.9)");
      lg.addColorStop(0.4, "rgba(255,140,45,0.42)");
      lg.addColorStop(1, "rgba(255,120,30,0)");
      g.fillStyle = lg;
      g.beginPath();
      g.arc(lx, 206, 36, 0, Math.PI * 2);
      g.fill();
    });
    return new THREE.CanvasTexture(c);
  }

  function makeCreamSofa(length, withPillows) {
    const sofa = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.52, metalness: 0.35 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xefe9de, roughness: 0.92 });
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.94 });

    const hw = length / 2;
    for (const [lx, lz] of [[-hw + 0.08, -0.34], [hw - 0.08, -0.34], [-hw + 0.08, 0.34], [hw - 0.08, 0.34]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.08), frameMat);
      leg.position.set(lx, 0.19, lz);
      leg.castShadow = true;
      sofa.add(leg);
    }
    const base = new THREE.Mesh(new THREE.BoxGeometry(length, 0.09, 0.82), frameMat);
    base.position.y = 0.36;
    const seatCush = new THREE.Mesh(new THREE.BoxGeometry(length - 0.1, 0.16, 0.76), creamMat);
    seatCush.position.y = 0.49;
    seatCush.castShadow = true;
    seatCush.receiveShadow = true;
    const backFrame = new THREE.Mesh(new THREE.BoxGeometry(length, 0.08, 0.08), frameMat);
    backFrame.position.set(0, 0.8, -0.38);
    const backCush = new THREE.Mesh(new THREE.BoxGeometry(length - 0.14, 0.46, 0.18), creamMat);
    backCush.position.set(0, 0.78, -0.24);
    backCush.rotation.x = -0.14;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.8), frameMat);
    armL.position.set(-hw + 0.05, 0.64, 0);
    const armR = armL.clone();
    armR.position.x = hw - 0.05;
    const armPostL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.07), frameMat);
    armPostL.position.set(-hw + 0.05, 0.5, 0.34);
    const armPostR = armPostL.clone();
    armPostR.position.x = hw - 0.05;
    sofa.add(base, seatCush, backFrame, backCush, armL, armR, armPostL, armPostR);

    if (withPillows) {
      for (const px of [-hw * 0.48, hw * 0.48]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.14), pillowMat);
        p.position.set(px, 0.72, -0.12);
        p.rotation.z = px < 0 ? 0.18 : -0.18;
        p.rotation.x = -0.2;
        sofa.add(p);
      }
    }
    return sofa;
  }

  function buildBuraksTerrace(isMorning) {
    const grp = new THREE.Group();
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.62, metalness: 0.25 });
    const blindMat = new THREE.MeshStandardMaterial({ color: 0x26282d, roughness: 0.88 });
    const wallGrey = new THREE.MeshStandardMaterial({ color: 0x8b8e93, roughness: 0.9 });
    const woodTop = new THREE.MeshStandardMaterial({ color: 0xb98b5b, roughness: 0.72 });
    const whiteCab = new THREE.MeshStandardMaterial({ color: 0xedeae4, roughness: 0.65 });

    // Açık gri mermer seramik zemin
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 12),
      new THREE.MeshStandardMaterial({ map: makeMarbleTileTex(), roughness: 0.42, metalness: 0.08 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, 1.2);
    floorMesh.receiveShadow = true;
    grp.add(floorMesh);

    // 2 adet ikonik geometrik desenli kahve/vizon halı
    const rugTex = makeGreekKeyRugTex();
    const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 });
    const rugBack = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.7), rugMat);
    rugBack.rotation.x = -Math.PI / 2;
    rugBack.position.set(-1.35, 0.015, 0.55);
    rugBack.receiveShadow = true;
    const rugFront = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), rugMat);
    rugFront.rotation.x = -Math.PI / 2;
    rugFront.position.set(1.6, 0.015, 2.55);
    grp.add(rugBack, rugFront);

    // Kapalı koyu antrasit tavan + 5 çelik kiriş + gömme sıcak beyaz LED şeritler
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.85 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, 4.35, 1.0);
    grp.add(ceil);

    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
    for (let bx = -5.6; bx <= 5.6; bx += 2.8) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 11.5), darkMetal);
      beam.position.set(bx, 4.22, 1.0);
      grp.add(beam);
      for (const lz of [-1.4, 0.2, 1.8, 3.4]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.65), ledMat);
        led.position.set(bx, 4.08, lz);
        grp.add(led);
      }
    }

    // Ortada sarkan dekoratif ahşap/kabuk avizeler
    for (const az of [-0.6, 1.5]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6), darkMetal);
      chain.position.set(-0.2, 3.85, az);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.34, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xc29258, emissive: 0xffb347, emissiveIntensity: 0.75 })
      );
      lamp.position.set(-0.2, 3.42, az);
      grp.add(chain, lamp);
    }

    // Arka duvar: koyu antrasit stor perdeler + açık pencere (Sancaktepe akşam sokağı!)
    const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 0.2), blindMat);
    backWallLeft.position.set(-5.8, 2.2, -3.1);
    const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.4, 0.2), blindMat);
    backWallRight.position.set(4.8, 2.2, -3.1);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 0.28), wallGrey);
    parapet.position.set(-0.9, 0.52, -3.1);
    const winHeader = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.6, 0.24), darkMetal);
    winHeader.position.set(-0.9, 4.1, -3.1);
    grp.add(backWallLeft, backWallRight, parapet, winHeader);

    const streetWin = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 2.9),
      new THREE.MeshBasicMaterial({ map: makeStreetWindowTex(isMorning) })
    );
    streetWin.position.set(-0.9, 2.48, -3.22);
    grp.add(streetWin);
    const winMull = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.9, 0.22), darkMetal);
    winMull.position.set(-0.9, 2.48, -3.12);
    grp.add(winMull);

    // Sağ duvar: gri merdiven duvarı + beyaz klima + koyu dekor bandı
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 10.5), wallGrey);
    rightWall.position.set(6.2, 2.2, 0.8);
    const decorBand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 7.2), darkMetal);
    decorBand.position.set(6.02, 2.65, 0.2);
    const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 1.35), whiteCab);
    acUnit.position.set(5.92, 3.35, 1.55);
    const acVane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.2), darkMetal);
    acVane.position.set(5.73, 3.2, 1.55);
    grp.add(rightWall, decorBand, acUnit, acVane);

    // Sol ön beyaz dolap (ahşap üst tabla, siyah kulplar, mum/şişe & basamak)
    const cab = new THREE.Group();
    cab.position.set(-5.05, 0, 1.9);
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 1.6), whiteCab);
    cabBody.position.y = 0.46;
    const cabTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 1.66), woodTop);
    cabTop.position.y = 0.95;
    for (const hz of [-0.15, 0.15]) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.03), darkMetal);
      h.position.set(0.36, 0.7, hz);
      cab.add(h);
    }
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 }));
    bottle.position.set(0.05, 1.1, 0.35);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.35 }));
    candle.position.set(-0.08, 1.05, -0.2);
    cab.add(cabBody, cabTop, bottle, candle);
    grp.add(cab);

    const stepStool = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.32), darkMetal);
    stepStool.position.set(-4.6, 0.13, 0.6);
    grp.add(stepStool);

    // Arka sol köşe Yucca saksı bitkisi
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.46, 10), darkMetal);
    pot.position.set(-3.8, 0.23, -2.15);
    grp.add(pot);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.95, 8), new THREE.MeshStandardMaterial({ color: 0x5c3e24 }));
    trunk.position.set(-3.8, 0.9, -2.15);
    grp.add(trunk);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a34, roughness: 0.75, side: THREE.DoubleSide });
    for (let i = 0; i < 14; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.95, 4), leafMat);
      leaf.position.set(-3.8, 1.45 + (i % 3) * 0.16, -2.15);
      leaf.rotation.z = Math.cos(i * 0.9) * 0.72;
      leaf.rotation.x = Math.sin(i * 0.9) * 0.72;
      grp.add(leaf);
    }

    // Orta siyah çerçeve + ahşap tablalı sehpa & mandalina kasesi (Burak ve Paşa yürürken çarpmaz!)
    const tableGrp = new THREE.Group();
    tableGrp.position.set(-1.15, 0, -0.55);
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.96), woodTop);
    tTop.position.y = 0.52;
    tTop.castShadow = true;
    tableGrp.add(tTop);
    for (const [tx, tz] of [[-0.4, -0.42], [0.4, -0.42], [-0.4, 0.42], [0.4, 0.42]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.06), darkMetal);
      leg.position.set(tx, 0.26, tz);
      tableGrp.add(leg);
    }
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.11, 0.08, 14), whiteCab);
    bowl.position.set(0, 0.58, -0.1);
    tableGrp.add(bowl);
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    for (const [ox, oz] of [[-0.06, -0.14], [0.06, -0.12], [0, -0.04], [-0.02, -0.18]]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), orangeMat);
      o.position.set(ox, 0.64, oz);
      tableGrp.add(o);
    }
    grp.add(tableGrp);

    // Arka tekli krem koltuklar
    for (const ax of [-2.45, -1.45]) {
      const chair = makeCreamSofa(0.84, false);
      chair.position.set(ax, 0, -1.35);
      grp.add(chair);
    }

    const ledLight = new THREE.PointLight(0xffdfaa, 1.35, 14);
    ledLight.position.set(-1.2, 3.6, 0.6);
    grp.add(ledLight);

    return grp;
  }

  function createTerraceSofaSet() {
    return makeCreamSofa(1.42, true);
  }

  function makeFloor(w, d, tex, opacity) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.78,
        metalness: 0.08,
        transparent: opacity !== undefined && opacity < 1,
        opacity: opacity !== undefined ? opacity : 1
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    return m;
  }

  // Ortak savaş mekaniği: 3'lü Kombo, Ağır Darbe (F/L), Döner Kasırga (Q), Kalkan İtişi (Blok+Tık), Atıl (Shift) & Parry!
  function createCombatController(playerMesh, enemies, scene, opts) {
    const sparks = Game.World3D.createSparkSystem(scene);
    const p = {
      hp: 100,
      maxHp: 100,
      stamina: 100,
      facing: 1,
      comboStep: 0,
      comboReset: 0,
      attackTimer: 0,
      heavyTimer: 0,
      heavyHitPending: 0,
      spinTimer: 0,
      bashTimer: 0,
      attackCooldown: 0,
      blocking: false,
      blockStart: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashX: 1,
      dashZ: 0,
      invuln: 0,
      stepTimer: 0,
      moveLabel: "",
      labelTimer: 0
    };

    function setMoveLabel(txt) {
      p.moveLabel = txt;
      p.labelTimer = 0.85;
    }

    function applyHitToEnemies(range, dmg, knockback, stunDur, full360, allowStealth) {
      let hitCount = 0;
      const fwdX = Math.sin(playerMesh.root.rotation.y);
      const fwdZ = Math.cos(playerMesh.root.rotation.y);
      enemies.forEach((e) => {
        if (e.state === "dead") return;
        const dx = e.mesh.root.position.x - playerMesh.root.position.x;
        const dz = e.mesh.root.position.z - playerMesh.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > range) return;
        const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
        if (!full360 && dist > 1.15 && dot < -0.25) return;

        const isBlockedByGuard = e.shielded && !full360 && stunDur <= 0 && dmg < 42;
        if (isBlockedByGuard) {
          Game.Audio.sfxShield();
          sparks.burst(e.mesh.root.position.x, 1.25, e.mesh.root.position.z, [0x93c5fd, 0xffffff], 10, 6);
          p.moveLabel = "BLOKLANDI! [F]/[Q]/İTİŞ KULLAN";
          p.labelTimer = 0.9;
          return;
        }

        const isStealth = allowStealth && e.state === "patrol" && dx * (e.dir || -1) > 0;
        const total = isStealth ? 999 : e.state === "stunned" ? Math.round(dmg * 1.45) : dmg;
        e.hp -= total;
        e.flash = 0.2;
        e.hitRecoil = 1.0;
        if (e.mesh.setHealthBar) e.mesh.setHealthBar(e.hp / (e.maxHp || 100));
        sparks.burst(
          e.mesh.root.position.x,
          1.25,
          e.mesh.root.position.z,
          dmg >= 42 ? [0xffd54f, 0xff7b29, 0xffffff] : [0xffe99a, 0xffffff],
          dmg >= 42 ? 18 : 11,
          dmg >= 42 ? 9.5 : 7.0
        );
        if (dist > 0.05) {
          e.mesh.root.position.x += (dx / dist) * knockback;
          e.mesh.root.position.z += (dz / dist) * knockback * 0.45;
        }
        if (stunDur > 0 && e.hp > 0) {
          e.state = "stunned";
          e.stun = stunDur;
        } else if (e.hp <= 0) {
          e.state = "dead";
          if (e.cone) e.cone.visible = false;
          if (e.mesh.setHealthBar) e.mesh.setHealthBar(0);
        } else {
          e.state = "alert";
        }
        hitCount++;
      });

      if (hitCount > 0) {
        Game.Audio.sfxHit();
        Game.Engine3D.hitStop(stunDur > 0 || dmg >= 42 ? 0.075 : 0.045);
        Game.Engine3D.shake(dmg >= 42 ? 0.34 : 0.2, 0.18);
      }
      return hitCount;
    }

    function handleAction(type) {
      if (type === "attack" && p.attackCooldown <= 0 && p.stamina >= 12) {
        p.comboStep = p.comboReset > 0 ? (p.comboStep % 3) + 1 : 1;
        p.comboReset = 0.85;
        p.attackTimer = 0.28;
        p.attackCooldown = p.comboStep === 3 ? 0.42 : 0.26;
        p.stamina = Math.max(0, p.stamina - (p.comboStep === 3 ? 20 : 12));
        Game.Audio.sfxSword();
        const dmg = p.comboStep === 3 ? 44 : p.comboStep === 2 ? 28 : 24;
        setMoveLabel(p.comboStep === 3 ? "KOMBO 3 • AĞIR KESME!" : `KOMBO ${p.comboStep}`);
        if (p.comboStep >= 2 && Game.UI.showCombatPopup) {
          Game.UI.showCombatPopup(`${p.comboStep}x KOMBO!`, p.comboStep === 3 ? "#ffd54f" : "#ffffff");
        }
        applyHitToEnemies(p.comboStep === 3 ? 2.75 : 2.35, dmg, p.comboStep === 3 ? 0.85 : 0.38, p.comboStep === 3 ? 0.65 : 0, false, true);
      } else if (type === "heavy" && p.attackCooldown <= 0 && p.stamina >= 28) {
        p.heavyTimer = 0.42;
        p.heavyHitPending = 0.12;
        p.attackCooldown = 0.54;
        p.stamina -= 28;
        Game.Audio.sfxSword();
        setMoveLabel("AĞIR GÜÇ DARBESİ!");
        if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("AĞIR DARBE!", "#ff8c52");
      } else if (type === "spin" && p.attackCooldown <= 0 && p.stamina >= 32) {
        p.spinTimer = 0.36;
        p.attackCooldown = 0.5;
        p.stamina -= 32;
        Game.Audio.sfxSword();
        setMoveLabel("360° KASIRGA!");
        if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("360° KASIRGA!", "#45ff79");
        sparks.burst(playerMesh.root.position.x, 1.15, playerMesh.root.position.z, [0x45ff79, 0xffe57f], 16, 8.5);
        applyHitToEnemies(3.25, 38, 1.05, 0.4, true, false);
      } else if (type === "bash" && p.attackCooldown <= 0 && p.stamina >= 20) {
        p.bashTimer = 0.26;
        p.attackCooldown = 0.42;
        p.stamina -= 20;
        Game.Audio.sfxShield();
        setMoveLabel("KALKAN İTİŞİ • SERSEM!");
        applyHitToEnemies(2.45, 22, 1.4, 1.75, false, false);
      } else if (type === "dash" && p.dashCooldown <= 0 && p.stamina >= 18) {
        const mv = Game.Input.getMoveVector();
        if (mv.x !== 0 || mv.y !== 0) {
          p.dashX = mv.x;
          p.dashZ = mv.y;
        } else {
          p.dashX = p.facing;
          p.dashZ = 0;
        }
        p.dashTimer = 0.22;
        p.dashCooldown = 0.48;
        p.invuln = 0.34;
        p.stamina -= 18;
        Game.Audio.sfxDash();
        setMoveLabel("ATIL!");
      }
    }

    function updateMovement(dt, time, minX, maxX, minZ, maxZ) {
      sparks.update(dt);
      const mv = Game.Input.getMoveVector();
      const holdingBlock = Game.Input.isBlocking();
      if (holdingBlock && !p.blocking) p.blockStart = time;
      p.blocking = holdingBlock && p.stamina > 3;

      if (p.heavyHitPending > 0) {
        p.heavyHitPending -= dt;
        if (p.heavyHitPending <= 0) {
          applyHitToEnemies(3.0, 56, 1.35, 1.15, false, false);
        }
      }

      p.attackTimer = Math.max(0, p.attackTimer - dt);
      p.heavyTimer = Math.max(0, p.heavyTimer - dt);
      p.spinTimer = Math.max(0, p.spinTimer - dt);
      p.bashTimer = Math.max(0, p.bashTimer - dt);
      p.attackCooldown = Math.max(0, p.attackCooldown - dt);
      p.comboReset = Math.max(0, p.comboReset - dt);
      p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      p.invuln = Math.max(0, p.invuln - dt);
      p.labelTimer = Math.max(0, p.labelTimer - dt);

      let moveSpd = 0;
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        playerMesh.root.position.x += p.dashX * 13.5 * dt;
        playerMesh.root.position.z += p.dashZ * 9.5 * dt;
        playerMesh.root.rotation.y = Math.atan2(p.dashX, p.dashZ);
        moveSpd = 9;
      } else if (mv.x !== 0 || mv.y !== 0) {
        const spd = p.blocking ? 2.9 : 5.1;
        playerMesh.root.position.x += mv.x * spd * dt;
        playerMesh.root.position.z += mv.y * spd * 0.85 * dt;
        if (mv.x !== 0) p.facing = mv.x > 0 ? 1 : -1;
        playerMesh.root.rotation.y = Math.atan2(mv.x, mv.y);
        moveSpd = spd;
      }

      playerMesh.root.position.x = Math.max(minX, Math.min(maxX, playerMesh.root.position.x));
      playerMesh.root.position.z = Math.max(minZ, Math.min(maxZ, playerMesh.root.position.z));

      if (!p.blocking && p.attackTimer <= 0 && p.heavyTimer <= 0 && p.spinTimer <= 0) {
        p.stamina = Math.min(100, p.stamina + dt * 29);
      }

      // Gerçekçi ritmik yürüme adım sesi
      if (moveSpd > 0.5 && p.dashTimer <= 0) {
        p.stepTimer -= dt;
        if (p.stepTimer <= 0) {
          p.stepTimer = p.blocking ? 0.48 : 0.31;
          Game.Audio.sfxStep();
        }
      } else {
        p.stepTimer = 0.08;
      }

      playerMesh.animate(dt, {
        time,
        speed: moveSpd,
        attackTimer: p.attackTimer,
        comboStep: p.comboStep,
        heavyTimer: p.heavyTimer,
        spinTimer: p.spinTimer,
        bashTimer: p.bashTimer,
        blocking: p.blocking,
        dashing: p.dashTimer > 0
      });
    }

    function receiveEnemyHit(enemy, dmg, time, onDead) {
      if (p.invuln > 0) return;
      const isParry = p.blocking && time - p.blockStart < 0.4;
      if (isParry) {
        enemy.state = "stunned";
        enemy.stun = 2.1;
        enemy.hitRecoil = 1.0;
        p.stamina = Math.min(100, p.stamina + 28);
        setMoveLabel("MÜKEMMEL PARRY!");
        sparks.burst(playerMesh.root.position.x, 1.3, playerMesh.root.position.z, [0x45ff79, 0xffe57f, 0xffffff], 20, 9.5);
        Game.Audio.sfxParry();
        Game.UI.flashParry();
        Game.Engine3D.hitStop(0.085);
        Game.Engine3D.shake(0.32, 0.24);
        return;
      }
      if (p.blocking) {
        p.stamina = Math.max(0, p.stamina - 15);
        setMoveLabel("KALKAN BLOK!");
        sparks.burst(playerMesh.root.position.x, 1.25, playerMesh.root.position.z, [0xffe57f, 0xffffff], 10, 6.5);
        Game.Audio.sfxShield();
        return;
      }
      p.hp = Math.max(0, p.hp - dmg);
      p.invuln = 0.48;
      sparks.burst(playerMesh.root.position.x, 1.15, playerMesh.root.position.z, [0xef4444, 0xff9f43], 10, 6.0);
      Game.Audio.sfxHit();
      if (Game.UI.flashDamage) Game.UI.flashDamage();
      Game.Engine3D.shake(0.28, 0.22);
      if (p.hp <= 0 && onDead) onDead();
    }

    function receiveTrapHit(dmg, onDead) {
      if (p.invuln > 0) return;
      p.hp = Math.max(0, p.hp - dmg);
      p.invuln = 0.58;
      sparks.burst(playerMesh.root.position.x, 1.0, playerMesh.root.position.z, [0xff5c33, 0xffe066], 14, 7.5);
      Game.Audio.sfxTrap();
      if (Game.UI.flashDamage) Game.UI.flashDamage();
      Game.Engine3D.shake(0.32, 0.24);
      if (p.hp <= 0 && onDead) onDead();
    }

    return { p, sparks, handleAction, updateMovement, receiveEnemyHit, receiveTrapHit };
  }

  // ═══════════════════════════════════════════════════════════
  // 1. SAHNE: BURAK'IN GERÇEK ANTRASİT KAPALI TERASI & PORTAL (3D)
  // ═══════════════════════════════════════════════════════════
  Game.Scenes3D.terrace_intro = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    scene.background = new THREE.Color(0x162238);
    addBaseLights(scene, 0.75, 0xffdfb0, 1.0);

    scene.add(buildBuraksTerrace(false));

    const sofa = makeCreamSofa(1.5, true);
    sofa.position.set(-2.35, 0, 0.65);
    sofa.rotation.y = Math.PI * 0.48;
    scene.add(sofa);

    const sideSofa = makeCreamSofa(1.35, true);
    sideSofa.position.set(1.2, 0, -1.65);
    sideSofa.rotation.y = -0.2;
    scene.add(sideSofa);

    const burak = Game.Characters3D.create("burak");
    burak.root.position.set(-2.3, 0.0, 0.72);
    burak.root.rotation.y = Math.PI * 0.48;
    burak.setAura(true);
    scene.add(burak.root);

    const pasa = Game.Characters3D.create("pasa");
    pasa.root.position.set(4.5, 0, 0.5);
    pasa.root.rotation.y = -Math.PI * 0.48;
    scene.add(pasa.root);

    const jan1 = Game.Characters3D.create("janissary");
    jan1.root.position.set(5.2, 0, 0.9);
    jan1.root.rotation.y = -Math.PI * 0.48;
    scene.add(jan1.root);

    const jan2 = Game.Characters3D.create("janissary");
    jan2.root.position.set(5.8, 0, 0.0);
    jan2.root.rotation.y = -Math.PI * 0.48;
    scene.add(jan2.root);

    pasa.root.visible = jan1.root.visible = jan2.root.visible = false;

    const portal = Game.World3D.createPortal();
    portal.group.position.set(4.3, 1.75, -0.2);
    portal.group.rotation.y = -0.35;
    scene.add(portal.group);

    let time = 0;
    let phase = "idle";
    let pScale = 0;
    let enterProg = 0;
    let pasaReach = 0;
    const camTarget = { x: 0, y: 2.1, z: 9.2, lx: 0, ly: 1.35 };

    const lines = [
      { speakerId: "BURAK", speaker: "Burak", text: "Noluyor lan?", instant: true, reach: 0, cam: { x: -1.7, y: 1.85, z: 6.0, lx: -1.6, ly: 1.42 } },
      { speakerId: "PASA", speaker: "Osmanlı Paşası", text: "Evlat bizimle gelmen gerek, İstanbul'u fethedicez.", reach: 1, cam: { x: -0.9, y: 1.9, z: 6.4, lx: -1.1, ly: 1.45 } },
      { speakerId: "BURAK", speaker: "Burak", text: "Gelemem, cuma günü Emre Hoca'ya sunum yapmam gerek.", reach: 0.2, cam: { x: -1.8, y: 1.85, z: 6.0, lx: -1.8, ly: 1.42 } },
      { speakerId: "PASA", speaker: "Osmanlı Paşası", text: "Tamam sen bilirsin, alın şu deyyusun kelleyi abi!", reach: 0.5, cam: { x: 0.4, y: 2.15, z: 7.4, lx: 0.1, ly: 1.4 } },
      { speakerId: "BURAK", speaker: "Burak", text: "Tamam tamam durun almayın gelicem tamam, ama ben napıcam ki orda yani neden ben?", reach: 0, cam: { x: -1.7, y: 1.9, z: 6.4, lx: -1.8, ly: 1.4 } },
      { speakerId: "PASA", speaker: "Osmanlı Paşası", text: "Eeee bilmem bunu hiç düşünmedik, bilim adamının biri bize bir zaman makinası icat edip verdi ve biz de geleceğe gelip ilk gördüğümüzü alalım dedik.", reach: 0.25, cam: { x: 0.2, y: 2.2, z: 8.1, lx: 0.2, ly: 1.35 } },
      { speakerId: "ANLATICI", speaker: "Zaman Portalı", text: "Paşa ve yeniçeriler Burak'ı alıp yeşil-mor elektrikli zaman portalından geçerler...", reach: 0, cam: { x: 2.8, y: 2.0, z: 7.5, lx: 3.4, ly: 1.6 } }
    ];

    Game.UI.setCinematic(true);
    Game.UI.setObjective("BÖLÜM 1 • 3D", "Burak'ın Terası (İstanbul • Gün Batımı)");

    return {
      scene,
      update(dt, camera) {
        time += dt;
        if (phase === "idle" && time > 0.9) {
          phase = "portal_open";
          Game.Audio.sfxPortalOpen();
          Game.Engine3D.shake(0.28, 0.45);
        }
        if (phase === "portal_open") {
          pScale = Math.min(1, pScale + dt * 1.45);
          if (pScale >= 1) {
            phase = "squad_exit";
            pasa.root.visible = jan1.root.visible = jan2.root.visible = true;
          }
        }
        let pasaSpd = 0, janSpd = 0, burakSpd = 0;
        if (phase === "squad_exit") {
          burak.root.position.x += (-1.55 - burak.root.position.x) * Math.min(1, dt * 3.0);
          burak.root.position.z += (0.85 - burak.root.position.z) * Math.min(1, dt * 3.0);
          const prevP = pasa.root.position.x;
          pasa.root.position.x += (-0.75 - pasa.root.position.x) * Math.min(1, dt * 2.2);
          jan1.root.position.x += (1.15 - jan1.root.position.x) * Math.min(1, dt * 1.9);
          jan2.root.position.x += (2.35 - jan2.root.position.x) * Math.min(1, dt * 1.7);
          pasaSpd = Math.abs(pasa.root.position.x - prevP) / Math.max(dt, 0.001);
          janSpd = pasaSpd * 0.9;
          if (Math.abs(pasa.root.position.x + 0.75) < 0.08) {
            phase = "dialogue";
            pasaReach = 1;
            Game.Dialogue.start(lines, {
              onLine: (entry) => {
                if (entry.cam) Object.assign(camTarget, entry.cam);
                pasaReach = entry.reach !== undefined ? entry.reach : 0.1;
              },
              onComplete: () => {
                phase = "entering";
                Game.Audio.sfxPortalTravel();
              }
            });
          }
        }
        if (phase === "entering") {
          enterProg += dt * 0.95;
          burak.root.position.x += (4.3 - burak.root.position.x) * dt * 2.8;
          pasa.root.position.x += (4.3 - pasa.root.position.x) * dt * 3.1;
          jan1.root.position.x += (4.3 - jan1.root.position.x) * dt * 3.4;
          jan2.root.position.x += (4.3 - jan2.root.position.x) * dt * 3.6;
          burakSpd = pasaSpd = janSpd = 4.2;
          camTarget.x = 3.2;
          camTarget.z = Math.max(3.5, 7.6 - enterProg * 4);
          if (enterProg >= 1.25) Game.Engine3D.goToScene("palace_throne");
        }
        portal.update(dt, time, pScale);
        burak.animate(dt, { time, speed: burakSpd, sitting: phase === "idle" || phase === "portal_open" });
        pasa.animate(dt, { time, speed: pasaSpd, reach: pasaReach });
        jan1.animate(dt, { time, speed: janSpd });
        jan2.animate(dt, { time, speed: janSpd });
        camera.position.lerp(new THREE.Vector3(camTarget.x, camTarget.y, camTarget.z), Math.min(1, dt * 4));
        camera.lookAt(camTarget.lx, camTarget.ly, 0.2);
      },
      skip() {
        Game.Dialogue.stop();
        Game.Engine3D.goToScene("palace_throne");
      }
    };
  };

  // ─── GERÇEK 3D OSMANLI TAHT ODASI (İzometrik uyumlu, düz 2D foto çakışması yok!) ───
  function makeIznikTileTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#162d47";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#d4a948";
    g.lineWidth = 6;
    g.strokeRect(4, 4, 248, 248);
    // Kemer & İznik çini deseni
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 4;
    for (let y = 32; y < 230; y += 48) {
      for (let x = 32; x < 230; x += 48) {
        g.beginPath();
        g.arc(x + 20, y + 20, 14, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = "#e11d48";
        g.beginPath();
        g.arc(x + 20, y + 20, 5, 0, Math.PI * 2);
        g.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 2);
    return tex;
  }

  function buildOttomanThroneRoom() {
    const grp = new THREE.Group();
    const stoneWallMat = new THREE.MeshStandardMaterial({ color: 0x3b2c2a, roughness: 0.85 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.42, metalness: 0.12 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b54c, metalness: 0.72, roughness: 0.28 });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x8a1527, roughness: 0.86 });
    const iznikMat = new THREE.MeshStandardMaterial({ map: makeIznikTileTex(), roughness: 0.52 });

    // Arka imparatorluk duvarı (İznik çini alt panel + koyu taş üst kemer)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(22, 7.2, 0.7), stoneWallMat);
    backWall.position.set(0.6, 3.6, -2.55);
    backWall.receiveShadow = true;
    grp.add(backWall);

    const tileDado = new THREE.Mesh(new THREE.BoxGeometry(21.6, 2.6, 0.18), iznikMat);
    tileDado.position.set(0.6, 1.3, -2.14);
    grp.add(tileDado);

    // Yan duvarlar (açık izometrik diorama kesiti!)
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.8, 10.5), stoneWallMat);
    leftWall.position.set(-9.6, 3.4, 2.2);
    grp.add(leftWall);

    // Sıcak altın ışıklı kemerli vitray pencereler
    const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd580 });
    for (const wx of [-5.8, -1.8, 6.8]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.9, 0.22), goldMat);
      frame.position.set(wx, 4.15, -2.14);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.55, 0.26), winGlowMat);
      pane.position.set(wx, 4.15, -2.1);
      grp.add(frame, pane);
    }

    // Mermer sütunlar & kırmızı Osmanlı sancakları
    for (const cx of [-6.9, -3.5, 0.2, 5.6, 8.6]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.4, 14), marbleMat);
      col.position.set(cx, 3.2, -1.65);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.95), goldMat);
      cap.position.set(cx, 6.2, -1.65);
      grp.add(col, cap);
      if (cx === -3.5 || cx === 0.2 || cx === 5.6) {
        const banner = new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 2.4),
          new THREE.MeshStandardMaterial({ color: 0x9b1c2c, roughness: 0.72, side: THREE.DoubleSide })
        );
        banner.position.set(cx, 4.2, -1.24);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 0.08), goldMat);
        trim.position.set(cx, 5.4, -1.24);
        grp.add(banner, trim);
      }
    }

    // Kırmızı Osmanlı saray halısı + altın bordür
    const carpetBorder = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 3.25),
      new THREE.MeshStandardMaterial({ color: 0xd4a948, roughness: 0.78 })
    );
    carpetBorder.rotation.x = -Math.PI / 2;
    carpetBorder.position.set(0.4, 0.015, 0.4);
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(11.7, 2.85),
      velvetMat
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0.4, 0.025, 0.4);
    grp.add(carpetBorder, carpet);

    // Görkemli 3D Altın Taht + Kadife Sayvan (Baldachin)
    const throne = new THREE.Group();
    throne.position.set(2.9, 0, -0.5);
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.18, 2.75), marbleMat);
    step1.position.y = 0.09;
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 2.25), velvetMat);
    step2.position.y = 0.24;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.56, 1.25), goldMat);
    seat.position.y = 0.6;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 1.08), velvetMat);
    cushion.position.y = 0.9;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.25, 0.26), goldMat);
    back.position.set(0, 1.65, -0.48);
    const backPad = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.65, 0.12), velvetMat);
    backPad.position.set(0, 1.65, -0.34);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), goldMat);
    crown.position.set(0, 2.95, -0.48);
    // Sayvan direkleri & üst örtü
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 2.6), velvetMat);
    canopy.position.set(0, 4.35, -0.15);
    const cTrim = new THREE.Mesh(new THREE.BoxGeometry(3.36, 0.14, 2.76), goldMat);
    cTrim.position.set(0, 4.15, -0.15);
    for (const [px, pz] of [[-1.35, -1.05], [1.35, -1.05], [-1.35, 0.9], [1.35, 0.9]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.15, 10), goldMat);
      p.position.set(px, 2.15, pz);
      throne.add(p);
    }
    throne.add(step1, step2, seat, cushion, back, backPad, crown, canopy, cTrim);
    grp.add(throne);

    // Asılı pirinç avize ışığı
    const chandLight = new THREE.PointLight(0xffd28c, 1.6, 18);
    chandLight.position.set(1.2, 4.8, 0.8);
    grp.add(chandLight);

    return grp;
  }

  // ═══════════════════════════════════════════════════════════
  // 2. SAHNE: FATİH'İN HUZURU (3D İZOMETRİK TAHT ODASI)
  // ═══════════════════════════════════════════════════════════
  Game.Scenes3D.palace_throne = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    scene.background = new THREE.Color(0x1b0f18);
    addBaseLights(scene, 0.65, 0xffd38a, 1.25);

    const floorTex = Game.World3D.tileTexture("#361f29", "#5c391f");
    floorTex.repeat.set(7, 4);
    const floor = makeFloor(22, 11, floorTex, 1.0);
    floor.position.set(0.6, 0, 1.8);
    scene.add(floor);

    scene.add(buildOttomanThroneRoom());

    const t1 = Game.World3D.createTorch(-3.2, 2.6, -1.8);
    const t2 = Game.World3D.createTorch(4.8, 2.6, -1.8);
    scene.add(t1.group, t2.group);

    const fatih = Game.Characters3D.create("fatih");
    fatih.root.position.set(2.9, 0.34, -0.25);
    fatih.root.rotation.y = -0.35;
    scene.add(fatih.root);

    const burak = Game.Characters3D.create("burak");
    burak.root.position.set(-0.6, 0, 0.55);
    burak.root.rotation.y = Math.PI * 0.45;
    scene.add(burak.root);

    const pasa = Game.Characters3D.create("pasa");
    pasa.root.position.set(-2.5, 0, 0.3);
    pasa.root.rotation.y = Math.PI * 0.4;
    scene.add(pasa.root);

    const jan = Game.Characters3D.create("janissary");
    jan.root.position.set(4.4, 0, 0.4);
    jan.root.rotation.y = -Math.PI * 0.42;
    scene.add(jan.root);

    let time = 0;
    const camTarget = { x: 0.4, y: 2.3, z: 8.6, lx: 1.0, ly: 1.5 };

    Game.UI.setCinematic(true);
    Game.UI.setObjective("BÖLÜM 2 • 3D", "Fatih Sultan Mehmet'in Huzuru");
    Game.Dialogue.start(
      [
        { speakerId: "BURAK", speaker: "Burak", text: "Sultanım", cam: { x: -0.9, y: 1.75, z: 5.8, lx: -0.6, ly: 1.25 } },
        { speakerId: "FATIH", speaker: "Fatih Sultan Mehmet", text: "Hoş geldin Burak. Senin görevin Konstantin surlarını aşıp sarayın içerisinde çok korunaklı gizli bir odayı bulmak; o odada bize ait bir şey var, onu geri alman lazım!!!", cam: { x: 2.2, y: 2.4, z: 5.4, lx: 2.9, ly: 1.85 } },
        { speakerId: "BURAK", speaker: "Burak", text: "Tabi sultanım, nedir peki bu gizli şey?", cam: { x: -0.8, y: 1.8, z: 5.7, lx: -0.5, ly: 1.3 } },
        { speakerId: "FATIH", speaker: "Fatih Sultan Mehmet", text: "Bu seni hiç alakadar etmez.", cam: { x: 2.4, y: 2.35, z: 4.5, lx: 2.9, ly: 1.9 } },
        { speakerId: "ANLATICI", speaker: "Osmanlı Ordusu", text: "Savaş başladı! 3'lü kombo, ağır darbe [F], kasırga [Q], kalkan [Sağ Tık/K] ve atıl [Shift] ile surlara yürü!" }
      ],
      {
        onLine: (entry) => { if (entry.cam) Object.assign(camTarget, entry.cam); },
        onComplete: () => Game.Engine3D.goToScene("walls_battle")
      }
    );

    return {
      scene,
      update(dt, camera) {
        time += dt;
        t1.update(time);
        t2.update(time);
        fatih.animate(dt, { time, sitting: true });
        burak.animate(dt, { time, kneeling: true });
        pasa.animate(dt, { time });
        jan.animate(dt, { time });
        camera.position.lerp(new THREE.Vector3(camTarget.x, camTarget.y, camTarget.z), Math.min(1, dt * 3.8));
        camera.lookAt(camTarget.lx, camTarget.ly, -0.2);
      },
      skip() {
        Game.Dialogue.stop();
        Game.Engine3D.goToScene("walls_battle");
      }
    };
  };

  // ═══════════════════════════════════════════════════════════
  // 3. SAHNE: KALABALIK 3D MEYDAN SAVAŞI (OSMANLI & BİZANS ORDULARI!) + SUR ARKASI
  // ═══════════════════════════════════════════════════════════
  Game.Scenes3D.walls_battle = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    scene.background = new THREE.Color(0x2d1a16);
    scene.fog = new THREE.Fog(0x3a2018, 28, 75);
    addBaseLights(scene, 0.65, 0xffb370, 1.3);

    const WALL_Z = -4.6;
    const WALL_H = 4.9;
    const LADDER_X = 27.5;

    const dirtTex = Game.World3D.stoneTexture(false);
    dirtTex.repeat.set(22, 6);
    const ground = makeFloor(62, 16, dirtTex, 1.0);
    ground.position.set(11, 0, 1.2);
    scene.add(ground);

    // Gerçek 3D Osmanlı çadırları (meydanın sol gerisinde!)
    const tentMat = new THREE.MeshStandardMaterial({ color: 0x7c1c28, roughness: 0.88 });
    for (const [tx, tz] of [[-8.5, -2.5], [-5.2, -3.1], [-1.5, -3.2]]) {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.8, 8), tentMat);
      tent.position.set(tx, 1.4, tz);
      tent.castShadow = true;
      scene.add(tent);
    }

    // Devasa 3D Konstantin surları (sağ tarafta arkaya dönen L-şekilli sur köşesi + merdiven!)
    const wallTex = Game.World3D.stoneTexture(false);
    wallTex.repeat.set(20, 2);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92 });
    const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(62, WALL_H, 1.3), wallMat);
    wallMesh.position.set(11, WALL_H / 2, WALL_Z - 0.5);
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);

    for (let mx = -18; mx <= 40; mx += 1.6) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 1.35), wallMat);
      merlon.position.set(mx, WALL_H + 0.36, WALL_Z - 0.5);
      scene.add(merlon);
    }

    // Sur kulesi (surların arka köşesini vurgular!)
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, WALL_H + 2.2, 3.0), wallMat);
    tower.position.set(LADDER_X - 2.6, (WALL_H + 2.2) / 2, WALL_Z - 0.8);
    scene.add(tower);

    // Sura gerçekten yaslanan 3D ahşap merdiven + taban işaret halkası
    const ladder = Game.World3D.createLadderAgainstWall(WALL_Z + 0.12, WALL_H, LADDER_X);
    scene.add(ladder.group);

    const ladderBeacon = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.15, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4c152, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    ladderBeacon.rotation.x = -Math.PI / 2;
    ladderBeacon.position.set(LADDER_X, 0.05, ladder.bottomZ + 0.35);
    scene.add(ladderBeacon);

    // Osmanlı savaş sancakları (meydan atmosferi!)
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7, side: THREE.DoubleSide });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3c22 });
    const banners = [];
    for (const [bx, bz] of [[-7.2, -1.6], [-2.8, 3.6], [4.2, -3.2], [13.5, 3.8]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.0, 8), poleMat);
      p.position.set(bx, 2.0, bz);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.85), bannerMat);
      fl.position.set(bx + 0.65, 3.45, bz);
      scene.add(p, fl);
      banners.push(fl);
    }

    // Meşaleler
    const torches = [-4, 3, 10, 17, 23, LADDER_X + 1.8].map((tx) => {
      const t = Game.World3D.createTorch(tx, 2.55, WALL_Z + 0.25);
      scene.add(t.group);
      return t;
    });

    // Oyuncu (3D Burak)
    const playerMesh = Game.Characters3D.create("burak");
    playerMesh.setArmed(true);
    playerMesh.root.position.set(-7.5, 0, 1.2);
    playerMesh.root.rotation.y = Math.PI / 2;
    scene.add(playerMesh.root);

    // Kalabalık Bizans ordusu (8 muhafız + 1 Komutan!)
    const enemies = [
      { x: -1.5, z: -0.6, hp: 55, role: "guard" },
      { x: 0.5, z: 2.2, hp: 60, role: "guard" },
      { x: 4.5, z: 0.6, hp: 65, role: "guard", shielded: true },
      { x: 7.2, z: -1.2, hp: 65, role: "guard" },
      { x: 10.6, z: 2.8, hp: 70, role: "guard" },
      { x: 14.5, z: 0.4, hp: 75, role: "guard", shielded: true },
      { x: 18.2, z: 2.0, hp: 75, role: "guard" },
      { x: 22.8, z: 0.6, hp: 145, role: "commander", dmg: 22 }
    ].map((cfg) => {
      const m = Game.Characters3D.create(cfg.role);
      m.root.position.set(cfg.x, 0, cfg.z);
      m.root.rotation.y = -Math.PI / 2;
      scene.add(m.root);
      return { mesh: m, hp: cfg.hp, maxHp: cfg.hp, dmg: cfg.dmg || 15, shielded: !!cfg.shielded, state: "patrol", windup: 0, attack: 0, cd: 0.6, stun: 0, didHit: false, flash: 0, hitRecoil: 0 };
    });

    // Kalabalık DOST Osmanlı askerleri (6 Yeniçeri gerçekten Bizanslılarla savaşıyor!)
    const allies = [
      [-6.5, -1.0], [-4.8, 2.5], [-2.5, 0.2], [1.8, -0.5], [5.8, 2.9], [11.5, -0.8]
    ].map(([ax, az]) => {
      const m = Game.Characters3D.create("janissary");
      m.root.position.set(ax, 0, az);
      m.root.rotation.y = Math.PI / 2;
      scene.add(m.root);
      return { mesh: m, cd: 0.6 + Math.random() * 0.7, attack: 0 };
    });

    const combat = createCombatController(playerMesh, enemies, scene);
    let time = 0;
    let climbing = false;
    let climbT = 0;

    Game.UI.setCinematic(false);
    Game.UI.setObjective("BÖLÜM 3 • MEYDAN SAVAŞI", "Osmanlı-Bizans meydanından savaşa savaşa çık, sur arkasındaki merdiveni [E] bul!");
    if (Game.Audio.startBattleAmbience) Game.Audio.startBattleAmbience();

    function onAction(type) {
      if (climbing) return;
      if (type === "interact") {
        if (Math.abs(playerMesh.root.position.x - LADDER_X) < 2.8) {
          climbing = true;
          climbT = 0;
          Game.Audio.sfxVictory();
          Game.UI.setInteractPrompt(null);
        }
        return;
      }
      combat.handleAction(type);
    }

    return {
      scene,
      onAction,
      update(dt, camera) {
        time += dt;
        torches.forEach((t) => t.update(time));
        banners.forEach((b, i) => { b.rotation.y = Math.sin(time * 3.2 + i) * 0.2; });
        ladderBeacon.scale.setScalar(0.92 + Math.sin(time * 4.5) * 0.1);

        if (climbing) {
          climbT += dt * 0.52;
          const p = Math.min(1, climbT);
          playerMesh.root.position.set(
            LADDER_X,
            p * ladder.topY,
            ladder.bottomZ + (ladder.topZ - ladder.bottomZ) * p + 0.22
          );
          playerMesh.root.rotation.y = Math.PI;
          playerMesh.animate(dt, { time, climbing: true });
          camera.position.lerp(new THREE.Vector3(LADDER_X - 2.6, 2.2 + p * 2.5, 5.2), Math.min(1, dt * 4));
          camera.lookAt(LADDER_X, 1.5 + p * 2.4, WALL_Z);
          if (p >= 1) Game.Engine3D.goToScene("byzantine_palace");
          return;
        }

        combat.updateMovement(dt, time, -9.5, 29.8, WALL_Z + 1.4, 5.0);

        // Dost Yeniçerilerin canlı meydan savaşı yapay zekası!
        allies.forEach((a) => {
          a.cd = Math.max(0, a.cd - dt);
          a.attack = Math.max(0, a.attack - dt);
          let nearest = null;
          let bestDist = 999;
          enemies.forEach((e) => {
            if (e.state === "dead") return;
            const d = a.mesh.root.position.distanceTo(e.mesh.root.position);
            if (d < bestDist) { bestDist = d; nearest = e; }
          });
          let spd = 0;
          if (nearest && bestDist < 14) {
            const dx = nearest.mesh.root.position.x - a.mesh.root.position.x;
            const dz = nearest.mesh.root.position.z - a.mesh.root.position.z;
            a.mesh.root.rotation.y = Math.atan2(dx, dz);
            if (bestDist > 1.8) {
              spd = 2.6;
              a.mesh.root.position.x += (dx / bestDist) * spd * dt;
              a.mesh.root.position.z += (dz / bestDist) * spd * dt;
            } else if (a.cd <= 0) {
              a.attack = 0.28;
              a.cd = 1.05 + Math.random() * 0.5;
              nearest.hp -= 8;
              nearest.flash = 0.1;
              nearest.hitRecoil = 0.65;
              if (nearest.mesh.setHealthBar) nearest.mesh.setHealthBar(nearest.hp / nearest.maxHp);
              combat.sparks.burst(nearest.mesh.root.position.x, 1.2, nearest.mesh.root.position.z, [0xffe57f, 0xffffff], 6, 5.5);
              if (nearest.hp <= 0) {
                nearest.state = "dead";
                if (nearest.mesh.setHealthBar) nearest.mesh.setHealthBar(0);
              }
            }
          }
          a.mesh.animate(dt, { time, speed: spd, attackTimer: a.attack });
        });

        enemies.forEach((e) => {
          if (e.state === "dead") {
            e.mesh.animate(dt, { time, fainted: true });
            return;
          }
          e.flash = Math.max(0, e.flash - dt);
          e.hitRecoil = Math.max(0, (e.hitRecoil || 0) - dt * 4.5);
          e.mesh.setFlash(e.flash > 0);
          e.cd = Math.max(0, e.cd - dt);

          const dx = playerMesh.root.position.x - e.mesh.root.position.x;
          const dz = playerMesh.root.position.z - e.mesh.root.position.z;
          const dist = Math.hypot(dx, dz);

          if (e.state === "stunned") {
            e.stun -= dt;
            if (e.stun <= 0) e.state = "alert";
            e.mesh.animate(dt, { time, stunned: true, hitRecoil: e.hitRecoil });
            return;
          }
          if (e.windup > 0) {
            e.windup -= dt;
            e.mesh.animate(dt, { time, windup: true, hitRecoil: e.hitRecoil });
            if (e.windup <= 0) { e.attack = 0.22; e.didHit = false; }
            return;
          }
          if (e.attack > 0) {
            e.attack -= dt;
            e.mesh.animate(dt, { time, attackTimer: e.attack, hitRecoil: e.hitRecoil });
            if (!e.didHit && dist < 2.05) {
              e.didHit = true;
              combat.receiveEnemyHit(e, e.dmg, time, () => {
                Game.Engine3D.gameOver("MEYDANDA DÜŞTÜN!", "Parry, kasırga [Q] ve atıl [Shift] ile sur arkasını bul!");
              });
            }
            if (e.attack <= 0) e.cd = 1.0;
            return;
          }

          let eSpd = 0;
          if (dist < 9.5) {
            e.mesh.root.rotation.y = Math.atan2(dx, dz);
            if (dist > 1.8) {
              eSpd = e.maxHp > 100 ? 2.55 : 2.2;
              e.mesh.root.position.x += (dx / dist) * eSpd * dt;
              e.mesh.root.position.z += (dz / dist) * eSpd * dt;
            } else if (e.cd <= 0) {
              e.windup = 0.54;
            }
          }
          e.mesh.animate(dt, { time, speed: eSpd, hitRecoil: e.hitRecoil });
        });

        const nearLadder = Math.abs(playerMesh.root.position.x - LADDER_X) < 2.8;
        Game.UI.setInteractPrompt(nearLadder ? "E" : null, nearLadder ? "Merdivenle Surlara Tırman" : "");
        const moveTxt = combat.p.labelTimer > 0 ? combat.p.moveLabel : null;
        Game.UI.updateHUD(combat.p.hp, combat.p.maxHp, combat.p.stamina, false, moveTxt);

        const targetCamX = Math.max(-4, Math.min(23.5, playerMesh.root.position.x + 1.4));
        camera.position.lerp(new THREE.Vector3(targetCamX, 4.4, 10.6), Math.min(1, dt * 4.5));
        camera.lookAt(targetCamX + 0.5, 1.2, 0.2);
      },
      skip() {
        Game.Engine3D.goToScene("byzantine_palace");
      }
    };
  };

  // ═══════════════════════════════════════════════════════════
  // 4. SAHNE: BİZANS SARAYI (GENİŞ 6 ODALI + KEMERLİ KAPILAR + 5 ÇEŞİT TUZAK + ZORLU AI!)
  // ═══════════════════════════════════════════════════════════
  Game.Scenes3D.byzantine_palace = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    scene.background = new THREE.Color(0x16111f);
    scene.fog = new THREE.Fog(0x1c1528, 24, 60);
    addBaseLights(scene, 0.58, 0xffd08a, 1.12);

    const VAULT_X = 50.0;
    const Z_MIN = -2.4;
    const Z_MAX = 4.6;
    const floorTex = Game.World3D.tileTexture("#2f263b", "#6e562d");
    floorTex.repeat.set(24, 6);
    const ground = makeFloor(68, 12, floorTex, 1.0);
    ground.position.set(23, 0, 1.0);
    scene.add(ground);

    const wallTex = Game.World3D.stoneTexture(true);
    wallTex.repeat.set(22, 2);
    const stoneMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(68, 5.2, 0.8), stoneMat);
    wall.position.set(23, 2.6, -3.5);
    scene.add(wall);

    // Oda arası gerçekçi 3D kemerli kapı & çift kanat kapı üreticisi!
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4a948, metalness: 0.7, roughness: 0.35 });
    function createArchDoor(xPos, color, startOpen) {
      const group = new THREE.Group();
      group.position.set(xPos, 0, 1.0);

      // Sol ve sağ taş kemer ayakları + kavisli üst kemer + altın pervaz
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.0, 2.4), stoneMat);
      pillarL.position.set(0, 2.5, -3.3);
      const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.0, 2.4), stoneMat);
      pillarR.position.set(0, 2.5, 3.6);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.3, 8.8), stoneMat);
      lintel.position.set(0, 4.45, 0.15);
      const archCurve = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.24, 10, 20, Math.PI), goldTrimMat);
      archCurve.rotation.y = Math.PI / 2;
      archCurve.position.set(0, 2.65, 0.15);
      group.add(pillarL, pillarR, lintel, archCurve);

      // Çift kanat ahşap/demir kapı (açıldığında yana kayar!)
      const leafMat = new THREE.MeshStandardMaterial({ color: color || 0x4b2f1c, roughness: 0.72, metalness: 0.25 });
      const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 2.3), leafMat);
      leafL.position.set(0, 1.9, -1.0);
      const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 2.3), leafMat);
      leafR.position.set(0, 1.9, 1.3);
      group.add(leafL, leafR);

      scene.add(group);
      return {
        x: xPos,
        leafL,
        leafR,
        open: startOpen ? 1 : 0,
        targetOpen: startOpen ? 1 : 0,
        update(dt) {
          this.open += (this.targetOpen - this.open) * Math.min(1, dt * 4.5);
          leafL.position.z = -1.0 - this.open * 2.15;
          leafR.position.z = 1.3 + this.open * 2.15;
        }
      };
    }

    // 5 gerçek 3D oda kapısı!
    const door1 = createArchDoor(9.6, 0x54341e, true);    // Oda 1 -> Oda 2 (açık)
    const door2 = createArchDoor(19.0, 0x4a3140, false);  // Oda 2 -> Oda 3 (kol çekince açılır!)
    const door3 = createArchDoor(28.5, 0x54341e, true);   // Oda 3 -> Oda 4 (açık)
    const door4 = createArchDoor(37.5, 0x61222e, true);   // Oda 4 -> Oda 5 (Boss odası)
    const door5 = createArchDoor(45.5, 0x8f6b24, false);  // Oda 5 -> Oda 6 (Boss yenilince açılır!)
    const doors = [door1, door2, door3, door4, door5];

    // Oda 2 sonundaki altın kapı kolu (door2'yi açar!)
    const LEVER_X = 17.5;
    const leverGroup = new THREE.Group();
    leverGroup.position.set(LEVER_X, 1.1, -2.5);
    const leverBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.25), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), new THREE.MeshStandardMaterial({ color: 0xf4c152, emissive: 0xd97706, emissiveIntensity: 0.45 }));
    leverArm.position.y = 0.35;
    leverArm.rotation.x = 0.45;
    leverGroup.add(leverBase, leverArm);
    scene.add(leverGroup);
    let leverPulled = false;

    // Geniş salonlarda dolaşmayı zenginleştiren 3D taş sütunlar & sandıklar
    for (let sx = 2; sx <= 44; sx += 7) {
      if (Math.abs(sx - 9.6) < 2 || Math.abs(sx - 19) < 2 || Math.abs(sx - 28.5) < 2 || Math.abs(sx - 37.5) < 2) continue;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 4.8, 10), stoneMat);
      pil.position.set(sx, 2.4, -1.9);
      pil.castShadow = true;
      scene.add(pil);
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), new THREE.MeshStandardMaterial({ color: 0x614023, roughness: 0.88 }));
      crate.position.set(sx + 1.2, 0.42, 3.8);
      crate.castShadow = true;
      scene.add(crate);
    }

    // Oda 6: Gizli bölme & parşömen
    const vaultDoor = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 3.2, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x524563, metalness: 0.3, roughness: 0.65 })
    );
    vaultDoor.position.set(VAULT_X, 1.6, -2.9);
    scene.add(vaultDoor);

    const recipeScroll = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.8, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xffe596, emissive: 0xffd54f, emissiveIntensity: 0.8 })
    );
    recipeScroll.position.set(VAULT_X, 1.5, -2.5);
    scene.add(recipeScroll);

    // Oda 3: Şifa İksiri & Komik Not
    const POTION_X = 22.8;
    const potionMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x45ff79, emissive: 0x10b981, emissiveIntensity: 0.85 })
    );
    potionMesh.position.set(POTION_X, 0.7, -1.4);
    scene.add(potionMesh);
    let potionTaken = false;

    const NOTE_X = 24.8;
    const noteMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.55, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xf7e6b7, emissive: 0xf4c152, emissiveIntensity: 0.4 })
    );
    noteMesh.position.set(NOTE_X, 1.35, -2.7);
    scene.add(noteMesh);
    let noteRead = false;

    const torches = [1, 8, 15, 22, 29, 36, 43, VAULT_X].map((tx) => {
      const t = Game.World3D.createTorch(tx, 2.55, -2.85);
      scene.add(t.group);
      return t;
    });

    // ─── TUZAK TÜRÜ 1: Zemin Dikenleri (3 adet) ───
    const traps = [11.8, 14.8, 30.8].map((tx, idx) => {
      const group = new THREE.Group();
      group.position.set(tx, 0, idx === 2 ? 2.1 : 0.8);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 3.0), new THREE.MeshStandardMaterial({ color: 0x3b2434 }));
      base.position.y = 0.04;
      group.add(base);
      const spikes = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 });
      for (let sx = -0.65; sx <= 0.66; sx += 0.65) {
        for (let sz = -0.95; sz <= 0.96; sz += 0.95) {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.92, 6), sMat);
          sp.position.set(sx, 0.46, sz);
          spikes.add(sp);
        }
      }
      group.add(spikes);
      scene.add(group);
      return { x: tx, z: idx === 2 ? 2.1 : 0.8, spikes, period: 2.0, offset: idx * 0.65, active: false };
    });

    // ─── TUZAK TÜRÜ 2: Sarkaç Dev Balta (Oda 2 & Oda 4!) ───
    function createPendulum(xPos, zPos, phaseOff) {
      const pivot = new THREE.Group();
      pivot.position.set(xPos, 4.9, zPos);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 8), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 }));
      rod.position.y = -1.8;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 1.85), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 }));
      blade.position.y = -3.7;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 1.9), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      edge.position.y = -4.15;
      pivot.add(rod, blade, edge);
      scene.add(pivot);
      return { pivot, x: xPos, z: zPos, phaseOff };
    }
    const pendulums = [
      createPendulum(13.2, 2.2, 0),
      createPendulum(32.8, 0.6, 1.4)
    ];

    // ─── TUZAK TÜRÜ 3: Dönen 3D Alev Bariyeri (Oda 4!) ───
    const FIRE_X = 34.8;
    const fireSpinner = new THREE.Group();
    fireSpinner.position.set(FIRE_X, 0.9, 1.0);
    const fBar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.6, 8), new THREE.MeshBasicMaterial({ color: 0xff6214 }));
    fBar.rotation.z = Math.PI / 2;
    fireSpinner.add(fBar);
    fireSpinner.add(new THREE.PointLight(0xff6b22, 2.6, 10));
    scene.add(fireSpinner);

    // ─── TUZAK TÜRÜ 4: Ezici Taş Blok (Oda 2!) ───
    const CRUSH_X = 16.2;
    const crusher = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 3.6), new THREE.MeshStandardMaterial({ color: 0x4b4652, roughness: 0.9 }));
    crusher.position.set(CRUSH_X, 3.6, 1.0);
    scene.add(crusher);

    // ─── TUZAK TÜRÜ 5: Duvar Ok Atıcısı (Oda 4 -> sola doğru ok fırlatır, kalkanla bloklanabilir!) ───
    const arrows = [];
    let arrowTimer = 1.6;
    const arrowGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xff4444 });

    // Oyuncu
    const playerMesh = Game.Characters3D.create("burak");
    playerMesh.setArmed(true);
    playerMesh.root.position.set(-4, 0, 1.0);
    playerMesh.root.rotation.y = Math.PI / 2;
    scene.add(playerMesh.root);

    // Daha zorlayıcı muhafız kadrosu (kalkanlı muhafızlar + hızlı çift hamleli Mini-Boss!)
    const guards = [
      { x: 2.2, z: 0.5, minX: 0.4, maxX: 5.5, dir: 1, hp: 70, role: "guard" },
      { x: 7.1, z: 2.2, minX: 4.5, maxX: 8.6, dir: -1, hp: 85, role: "guard", shielded: true },
      { x: 21.8, z: 1.8, minX: 20.0, maxX: 26.8, dir: 1, hp: 90, role: "guard", shielded: true },
      { x: 26.0, z: -0.4, minX: 20.5, maxX: 27.6, dir: -1, hp: 95, role: "guard" },
      { x: 41.2, z: 1.0, minX: 38.4, maxX: 44.5, dir: -1, hp: 220, role: "commander", dmg: 24, isBoss: true }
    ].map((cfg) => {
      const m = Game.Characters3D.create(cfg.role);
      m.root.position.set(cfg.x, 0, cfg.z);
      scene.add(m.root);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.45, 3.6, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: cfg.isBoss ? 0xff3b3b : cfg.shielded ? 0x60a5fa : 0xffd54f, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.set(0, 0.08, 1.85);
      m.root.add(cone);
      return Object.assign(cfg, {
        mesh: m,
        cone,
        maxHp: cfg.hp,
        dmg: cfg.dmg || 18,
        state: cfg.isBoss ? "alert" : "patrol",
        windup: 0,
        attack: 0,
        stun: 0,
        cd: 0.55,
        didHit: false,
        flash: 0,
        hitRecoil: 0,
        strafeDir: Math.random() < 0.5 ? 1 : -1
      });
    });

    function spawnEscapeReinforcements() {
      [
        { x: 32.0, z: 1.5, hp: 70, role: "guard" },
        { x: 22.0, z: 0.4, hp: 80, role: "guard", shielded: true },
        { x: 6.2,  z: 1.2, hp: 85, role: "guard" }
      ].forEach((cfg) => {
        const m = Game.Characters3D.create(cfg.role);
        m.root.position.set(cfg.x, 0, cfg.z);
        scene.add(m.root);
        guards.push({
          x: cfg.x,
          z: cfg.z,
          minX: cfg.x - 3,
          maxX: cfg.x + 3,
          dir: 1,
          hp: cfg.hp,
          maxHp: cfg.hp,
          role: cfg.role,
          shielded: !!cfg.shielded,
          dmg: 16,
          mesh: m,
          cone: null,
          state: "alert",
          windup: 0,
          attack: 0,
          stun: 0,
          cd: 0.65,
          didHit: false,
          flash: 0,
          hitRecoil: 0,
          strafeDir: Math.random() < 0.5 ? 1 : -1
        });
      });
    }

    const bossRef = guards.find((g) => g.isBoss);
    const combat = createCombatController(playerMesh, guards, scene);
    let time = 0;
    let puzzleSolved = false;
    let escapeMode = false;
    let doorOpen = 0;
    let scrollShown = false;

    const ROOM_NAMES = [
      { max: 9.6, name: "ODA 1/6 • SESSİZ KORİDOR", obj: "Kalkanlı muhafızı [F]/[Q]/İtiş ile kır veya arkadan indir!" },
      { max: 19.0, name: "ODA 2/6 • TUZAK GALERİSİ", obj: "Diken, sarkaç balta ve ezici taşı aş; altın kolu [E] çek!" },
      { max: 28.5, name: "ODA 3/6 • CEPHANELİK", obj: "Muhafızları yen, [E] ile iksir ve notu al!" },
      { max: 37.5, name: "ODA 4/6 • ATEŞ & OK SALONU", obj: "Okları kalkanla blokla, sarkaç & dönen alevi geç!" },
      { max: 45.5, name: "ODA 5/6 • BAŞ MUHAFIZ", obj: "Bizans Komutanı'nı yenmeden gizli kapı açılmaz!" },
      { max: 99, name: "ODA 6/6 • GİZLİ TARİF ODASI", obj: "Duvar bölmesindeki [E] bilmeceyi çöz!" }
    ];

    Game.UI.setCinematic(false);

    function onAction(type) {
      if (type === "interact") {
        // Sessiz arkadan indirme
        for (const g of guards) {
          if (g.state === "patrol" && !g.isBoss && g.mesh.root.position.distanceTo(playerMesh.root.position) < 2.25) {
            g.state = "dead";
            g.cone.visible = false;
            Game.Audio.sfxHit();
            Game.Engine3D.hitStop(0.075);
            return;
          }
        }
        // Kapı kolu (Oda 2 -> Oda 3)
        if (!leverPulled && Math.abs(playerMesh.root.position.x - LEVER_X) < 2.3) {
          leverPulled = true;
          leverArm.rotation.x = -0.55;
          door2.targetOpen = 1;
          Game.Audio.sfxPuzzleSuccess();
          Game.Engine3D.shake(0.24, 0.35);
          return;
        }
        if (!potionTaken && Math.abs(playerMesh.root.position.x - POTION_X) < 2.2) {
          potionTaken = true;
          potionMesh.visible = false;
          combat.p.hp = Math.min(combat.p.maxHp, combat.p.hp + 50);
          Game.Audio.sfxPuzzleSuccess();
          return;
        }
        if (!noteRead && Math.abs(playerMesh.root.position.x - NOTE_X) < 2.2) {
          noteRead = true;
          noteMesh.visible = false;
          Game.UI.showScroll(
            "GELECEKTEN ÇALINMIŞ NOT",
            ["• Tarkan - Dudu CD'si (çok gizli)", "• Type-C şarj kablosu", "• Emre Hoca'nın sunum slaytları"],
            "Burak: 'Ulan bunlar geleceği benden iyi takip ediyor!'",
            () => {}
          );
          return;
        }
        if (!puzzleSolved && Math.abs(playerMesh.root.position.x - VAULT_X) < 2.8) {
          Game.UI.openPuzzle(() => {
            puzzleSolved = true;
            Game.Audio.sfxPuzzleSuccess();
            Game.Engine3D.shake(0.35, 0.4);
          });
          return;
        }
        if (escapeMode && playerMesh.root.position.x < -2.2) {
          Game.Engine3D.goToScene("finale");
          return;
        }
        return;
      }
      combat.handleAction(type);
    }

    return {
      scene,
      onAction,
      update(dt, camera) {
        time += dt;
        torches.forEach((t) => t.update(time));
        doors.forEach((d) => d.update(dt));
        if (bossRef && bossRef.state === "dead") door5.targetOpen = 1;

        // Sarkaç baltalar
        pendulums.forEach((pd) => {
          const ang = Math.sin(time * 2.5 + pd.phaseOff) * 0.92;
          pd.pivot.rotation.z = ang;
          const bladeX = pd.x + Math.sin(ang) * 3.7;
          if (
            combat.p.invuln <= 0 &&
            Math.abs(playerMesh.root.position.x - bladeX) < 0.72 &&
            Math.abs(playerMesh.root.position.z - pd.z) < 1.2
          ) {
            combat.receiveTrapHit(22, () => {
              Game.Engine3D.gameOver("SARKAÇ BALTAYA YAKALANDIN!", "Baltanın sallanma ritmini izleyip [Shift] ile geç!");
            });
          }
        });

        // Dönen alev çubuğu
        fireSpinner.rotation.y = time * 2.25;
        if (
          combat.p.invuln <= 0 &&
          Math.abs(playerMesh.root.position.x - FIRE_X) < 1.45 &&
          Math.abs(playerMesh.root.position.z - 1.0) < 1.45 &&
          Math.abs(Math.sin(fireSpinner.rotation.y)) < 0.45
        ) {
          combat.receiveTrapHit(18, () => {
            Game.Engine3D.gameOver("ALEV TUZAĞINA YAKALANDIN!", "Doğru anda [Shift] ile atıl!");
          });
        }

        // Ezici taş blok
        const crushCycle = (time * 0.95) % 2.8;
        const crushTargetY = crushCycle > 1.7 && crushCycle < 2.2 ? 0.85 : 3.6;
        crusher.position.y += (crushTargetY - crusher.position.y) * Math.min(1, dt * (crushTargetY < 1.5 ? 16 : 3.5));
        if (
          crusher.position.y < 1.65 &&
          combat.p.invuln <= 0 &&
          Math.abs(playerMesh.root.position.x - CRUSH_X) < 1.2 &&
          Math.abs(playerMesh.root.position.z - 1.0) < 1.9
        ) {
          combat.receiveTrapHit(26, () => {
            Game.Engine3D.gameOver("EZİCİ TAŞ ALTINDA KALDIN!", "Blok yukarı kalkınca hızlıca [Shift] ile geç!");
          });
        }

        // Duvar ok atıcısı (Oda 4!)
        arrowTimer -= dt;
        if (arrowTimer <= 0) {
          arrowTimer = 2.0;
          const am = new THREE.Mesh(arrowGeo, arrowMat);
          am.rotation.z = Math.PI / 2;
          am.position.set(36.8, 1.2, 0.2 + Math.random() * 2.4);
          scene.add(am);
          arrows.push({ mesh: am, life: 2.2 });
        }
        for (let i = arrows.length - 1; i >= 0; i--) {
          const ar = arrows[i];
          ar.mesh.position.x -= 9.5 * dt;
          ar.life -= dt;
          if (
            combat.p.invuln <= 0 &&
            ar.mesh.position.distanceTo(new THREE.Vector3(playerMesh.root.position.x, 1.2, playerMesh.root.position.z)) < 0.85
          ) {
            scene.remove(ar.mesh);
            arrows.splice(i, 1);
            combat.receiveEnemyHit({ state: "alert", stun: 0 }, 14, time, () => {
              Game.Engine3D.gameOver("OKLARA YAKALANDIN!", "Okları kalkanla [Sağ Tık / K] bloklayabilirsin!");
            });
            continue;
          }
          if (ar.life <= 0) {
            scene.remove(ar.mesh);
            arrows.splice(i, 1);
          }
        }

        if (!potionTaken) potionMesh.position.y = 0.7 + Math.sin(time * 4) * 0.14;

        if (puzzleSolved) {
          doorOpen = Math.min(1, doorOpen + dt * 1.1);
          vaultDoor.position.y = 1.6 + doorOpen * 2.8;
          if (doorOpen >= 1 && !scrollShown) {
            scrollShown = true;
            recipeScroll.visible = false;
            Game.UI.showScroll("DUVARIN İÇİNDEKİ GİZLİ KAĞIT", Game.Config.RECIPE_LINES, "Şok edici tarihi keşif...", () => {
              Game.Dialogue.start(
                [
                  { speakerId: "BURAK", speaker: "Burak", text: "Hadddii beee görev buymuş, adamlara bak utanmasa Fatihki bizimki diyecekler!" },
                  { speakerId: "ANLATICI", speaker: "Saray Alarmı", text: "GİZLİ KAĞIT ALINDI! Bizans takviye muhafızları geliyor — savaşa savaşa saraydan çıkıp Osmanlı tarafına koş!" }
                ],
                {
                  onComplete: () => {
                    escapeMode = true;
                    door2.targetOpen = 1;
                    spawnEscapeReinforcements();
                    Game.Audio.sfxAlert();
                  }
                }
              );
            });
          }
        }

        // Kapalı kapı fizik engeli
        let maxWalkX = VAULT_X + 0.6;
        if (door2.open < 0.65 && playerMesh.root.position.x < door2.x) maxWalkX = door2.x - 0.85;
        if (door5.open < 0.65 && playerMesh.root.position.x < door5.x) maxWalkX = Math.min(maxWalkX, door5.x - 0.85);

        combat.updateMovement(dt, time, -5, maxWalkX, Z_MIN, Z_MAX);

        const curRoom = ROOM_NAMES.find((r) => playerMesh.root.position.x <= r.max) || ROOM_NAMES[0];
        if (!escapeMode) Game.UI.setObjective(curRoom.name, curRoom.obj);
        else Game.UI.setObjective("KAÇIŞ! • ALARM!", "Sola, giriş kapısına koş ve Osmanlı tarafına dön!");

        // Zemin diken tuzakları
        traps.forEach((tr) => {
          const cyc = (time + tr.offset) % tr.period;
          tr.active = cyc > tr.period * 0.52;
          tr.spikes.position.y += ((tr.active ? 0 : -0.84) - tr.spikes.position.y) * Math.min(1, dt * 16);
          if (
            tr.active &&
            combat.p.invuln <= 0 &&
            Math.abs(playerMesh.root.position.x - tr.x) < 1.0 &&
            Math.abs(playerMesh.root.position.z - tr.z) < 1.45
          ) {
            combat.receiveTrapHit(20, () => {
              Game.Engine3D.gameOver("TUZAĞA YAKALANDIN!", "Atıl [Shift] tuşunu kullanarak dikenleri aş!");
            });
          }
        });

        let alertAny = false;
        guards.forEach((g) => {
          if (g.state === "dead") {
            g.mesh.animate(dt, { time, fainted: true });
            return;
          }
          g.flash = Math.max(0, g.flash - dt);
          g.hitRecoil = Math.max(0, (g.hitRecoil || 0) - dt * 4.5);
          g.mesh.setFlash(g.flash > 0);
          g.cd = Math.max(0, g.cd - dt);

          const dx = playerMesh.root.position.x - g.mesh.root.position.x;
          const dz = playerMesh.root.position.z - g.mesh.root.position.z;
          const dist = Math.hypot(dx, dz);

          if (g.state === "stunned") {
            g.stun -= dt;
            if (g.stun <= 0) g.state = "alert";
            g.mesh.animate(dt, { time, stunned: true, hitRecoil: g.hitRecoil });
            return;
          }
          if (g.state === "patrol") {
            g.mesh.root.position.x += g.dir * 1.9 * dt;
            if (g.mesh.root.position.x < g.minX) g.dir = 1;
            if (g.mesh.root.position.x > g.maxX) g.dir = -1;
            g.mesh.root.rotation.y = g.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            g.mesh.animate(dt, { time, speed: 1.9, hitRecoil: g.hitRecoil });
            if (dx * g.dir > 0 && Math.abs(dx) < 4.2 && Math.abs(dz) < 1.7) {
              g.state = "alert";
              Game.Audio.sfxAlert();
            }
          } else {
            if (dist < 10.5) alertAny = true;
            if (g.windup > 0) {
              g.windup -= dt;
              g.mesh.animate(dt, { time, windup: true, hitRecoil: g.hitRecoil });
              if (g.windup <= 0) { g.attack = 0.22; g.didHit = false; }
              return;
            }
            if (g.attack > 0) {
              g.attack -= dt;
              g.mesh.animate(dt, { time, attackTimer: g.attack, hitRecoil: g.hitRecoil });
              if (!g.didHit && dist < 2.2) {
                g.didHit = true;
                combat.receiveEnemyHit(g, g.dmg, time, () => {
                  Game.Engine3D.gameOver("YAKALANDIN!", "Zorlu muhafızları [F]/[Q]/Kalkan İtişi ve Parry ile yen!");
                });
              }
              if (g.attack <= 0) g.cd = g.isBoss ? 0.72 : 0.88;
              return;
            }
            if (dist > 1.75 && dist < 11) {
              g.mesh.root.rotation.y = Math.atan2(dx, dz);
              const spd = g.isBoss ? 3.2 : 2.7;
              // Yanlama (strafe) hareketi — daha gerçekçi ve zorlu AI!
              g.mesh.root.position.x += ((dx / dist) * spd) * dt;
              g.mesh.root.position.z += ((dz / dist) * spd + Math.sin(time * 3 + g.x) * 0.65 * g.strafeDir) * dt;
              g.mesh.root.position.z = Math.max(Z_MIN, Math.min(Z_MAX, g.mesh.root.position.z));
              g.mesh.animate(dt, { time, speed: spd, hitRecoil: g.hitRecoil });
            } else if (dist <= 1.75 && g.cd <= 0) {
              g.windup = g.isBoss ? 0.42 : 0.48;
            }
          }
        });

        if (escapeMode && playerMesh.root.position.x < -3.2) {
          Game.Engine3D.goToScene("finale");
          return;
        }

        let prompt = null;
        if (!leverPulled && Math.abs(playerMesh.root.position.x - LEVER_X) < 2.3) prompt = "Altın Kolu Çek (Kapıyı Aç)";
        else if (!potionTaken && Math.abs(playerMesh.root.position.x - POTION_X) < 2.2) prompt = "Şifa İksiri (+50 Can)";
        else if (!noteRead && Math.abs(playerMesh.root.position.x - NOTE_X) < 2.2) prompt = "Tuhaf Notu Oku";
        else if (!puzzleSolved && Math.abs(playerMesh.root.position.x - VAULT_X) < 2.8) prompt = "Gizli Bölme Bilmecesini Çöz";
        else if (escapeMode && playerMesh.root.position.x < -1.8) prompt = "Saraydan Çık";
        else {
          for (const g of guards) {
            if (g.state === "patrol" && !g.isBoss && g.mesh.root.position.distanceTo(playerMesh.root.position) < 2.25) {
              prompt = "Sessizce İndir";
              break;
            }
          }
        }
        Game.UI.setInteractPrompt(prompt ? "E" : null, prompt || "");

        const bossHpTxt =
          bossRef && bossRef.state !== "dead" && Math.abs(playerMesh.root.position.x - bossRef.mesh.root.position.x) < 10
            ? `BOSS CAN: ${Math.max(0, bossRef.hp)}/${bossRef.maxHp}`
            : null;
        const badgeMsg = combat.p.labelTimer > 0 ? combat.p.moveLabel : bossHpTxt || (alertAny ? "ALARMA GEÇİLDİ" : null);
        Game.UI.updateHUD(combat.p.hp, combat.p.maxHp, combat.p.stamina, !alertAny, badgeMsg);

        const cx = Math.max(-1, Math.min(46, playerMesh.root.position.x + (escapeMode ? -1 : 1.6)));
        camera.position.lerp(new THREE.Vector3(cx, 4.4, 9.8), Math.min(1, dt * 4.5));
        camera.lookAt(cx + 0.4, 1.25, 0.2);
      },
      skip() {
        Game.Engine3D.goToScene("finale");
      }
    };
  };

  // ═══════════════════════════════════════════════════════════
  // 5. SAHNE: FİNAL — DUDU HYPE & TERASTA BAYILMA (3D)
  // ═══════════════════════════════════════════════════════════
  Game.Scenes3D.finale = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    scene.background = new THREE.Color(0x1b0f18);
    addBaseLights(scene, 0.65, 0xffd580, 1.2);

    const floorTex = Game.World3D.tileTexture("#361f29", "#5c391f");
    floorTex.repeat.set(7, 4);
    const throneFloor = makeFloor(22, 11, floorTex, 1.0);
    throneFloor.position.set(0.6, 0, 1.8);
    scene.add(throneFloor);

    const throneBackdrop = buildOttomanThroneRoom();
    scene.add(throneBackdrop);

    const fatih = Game.Characters3D.create("fatih");
    fatih.root.position.set(1.6, 0, 1.2);
    fatih.root.rotation.y = -0.3;
    scene.add(fatih.root);

    const pasa = Game.Characters3D.create("pasa");
    pasa.root.position.set(-2.4, 0, 0.2);
    pasa.root.rotation.y = 0.5;
    scene.add(pasa.root);

    const burak = Game.Characters3D.create("burak");
    burak.root.position.set(-0.3, 0, 0.6);
    burak.root.rotation.y = 0.35;
    scene.add(burak.root);

    const jan1 = Game.Characters3D.create("janissary");
    jan1.root.position.set(4.1, 0, 0.6);
    scene.add(jan1.root);

    const jan2 = Game.Characters3D.create("janissary");
    jan2.root.position.set(-4.0, 0, 0.7);
    scene.add(jan2.root);

    // Saray müzikal ekibi (Dudu çalarken coşarlar!)
    const mus1 = Game.Characters3D.create("musician");
    mus1.root.position.set(-5.2, 0, -0.8);
    mus1.root.rotation.y = 0.45;
    const mus2 = Game.Characters3D.create("musician");
    mus2.root.position.set(5.2, 0, -0.8);
    mus2.root.rotation.y = -0.45;
    scene.add(mus1.root, mus2.root);

    const pLight1 = new THREE.PointLight(0xff4fa3, 0, 18);
    pLight1.position.set(-3, 4.2, 2);
    const pLight2 = new THREE.PointLight(0x45ff79, 0, 18);
    pLight2.position.set(3, 4.2, 2);
    scene.add(pLight1, pLight2);

    const portal = Game.World3D.createPortal();
    portal.group.position.set(-2.2, 1.75, -0.8);
    scene.add(portal.group);

    const wakeTerrace = buildBuraksTerrace(true);
    wakeTerrace.visible = false;
    scene.add(wakeTerrace);

    const wakeSofa = createTerraceSofaSet();
    wakeSofa.position.set(-2.35, 0, 0.65);
    wakeSofa.rotation.y = Math.PI * 0.48;
    wakeSofa.visible = false;
    scene.add(wakeSofa);

    // Burak'ın uyanınca açtığı 3D Laptop
    const laptop = new THREE.Group();
    const lpBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.04, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 })
    );
    const lpScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.34, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x38bdf8, emissiveIntensity: 0.7 })
    );
    lpScreen.position.set(0, 0.17, -0.17);
    lpScreen.rotation.x = -0.2;
    laptop.add(lpBase, lpScreen);
    laptop.position.set(-1.35, 0.56, -0.35);
    laptop.rotation.y = -Math.PI * 0.52;
    laptop.visible = false;
    scene.add(laptop);

    const confetti = [];
    const cColors = [0x45ff79, 0xf4c152, 0xff4fa3, 0xa855f7, 0x38bdf8];
    const cGeo = new THREE.PlaneGeometry(0.16, 0.08);
    for (let i = 0; i < 60; i++) {
      const m = new THREE.Mesh(
        cGeo,
        new THREE.MeshBasicMaterial({ color: cColors[i % cColors.length], side: THREE.DoubleSide })
      );
      m.visible = false;
      scene.add(m);
      confetti.push({ m, vy: -1.6 - Math.random() * 1.5 });
    }

    let time = 0;
    let phase = "conquest";
    let hype = 0.55;
    let pScale = 0;
    let isTypingProject = false;
    let typeSfxTimer = 0;

    Game.Audio.stopDudu();
    Game.Audio.sfxVictory();
    Game.UI.setCinematic(true);
    Game.UI.setHypeVisible(false);
    Game.UI.setObjective("BÖLÜM 5 • 3D FİNAL", "İstanbul Fethedildi!");

    Game.Dialogue.start(
      [
        { speakerId: "ANLATICI", speaker: "1453 • Zafer", text: "Savaş bitti! İstanbul kazanıldı! Burak tekrar Fatih Sultan Mehmet'in huzuruna çıkar." },
        { speakerId: "BURAK", speaker: "Burak", text: "Sultanım istediğinizi aldım." },
        { speakerId: "FATIH", speaker: "Fatih Sultan Mehmet", text: "Güzeeel aferin evlat, içini okumadın dimi???" },
        { speakerId: "BURAK", speaker: "Burak", text: "Yy y-yo ne okuması." },
        { speakerId: "FATIH", speaker: "Fatih Sultan Mehmet", text: "Aferin keyfim yerine geldi valla, çalın bakayım bir müzik!" }
      ],
      {
        onComplete: () => {
          phase = "dudu_party";
          Game.Audio.playDuduHype();
          Game.UI.setHypeVisible(true);
          confetti.forEach((c) => {
            c.m.visible = true;
            c.m.position.set((Math.random() - 0.5) * 10, 3 + Math.random() * 3.5, (Math.random() - 0.5) * 3);
          });
          setTimeout(() => {
            if (phase !== "dudu_party") return;
            phase = "after_party";
            Game.Dialogue.start(
              [
                { speakerId: "BURAK", speaker: "Burak", text: "Oha siz Tarkan'ı nerden biliyonuz?" },
                { speakerId: "FATIH", speaker: "Fatih Sultan Mehmet", text: "Bizimkileri geleceğe gönderdiğimde ordan görüp getirmişler ya, çok iyi değil mi? İşteee kuzu kuzu geldinnn!" },
                { speakerId: "ANLATICI", speaker: "Zaman Portalı", text: "Zaman portalı tekrar açılır ve Burak kendi zamanına, terasına döner..." }
              ],
              {
                onComplete: () => {
                  phase = "portal_home";
                  Game.Audio.sfxPortalOpen();
                }
              }
            );
          }, 6000);
        }
      }
    );

    function startTerraceWake() {
      phase = "terrace_wake";
      Game.Audio.stopDudu();
      Game.UI.setHypeVisible(false);
      confetti.forEach((c) => (c.m.visible = false));
      pLight1.intensity = pLight2.intensity = 0;
      fatih.root.visible = pasa.root.visible = jan1.root.visible = jan2.root.visible = mus1.root.visible = mus2.root.visible = portal.group.visible = false;
      throneFloor.visible = false;
      throneBackdrop.visible = false;
      wakeTerrace.visible = true;
      wakeSofa.visible = true;
      laptop.visible = false;
      setBackdrop("", "none");
      scene.background = new THREE.Color(0x28476e);
      burak.root.position.set(-2.3, 0, 0.72);
      burak.root.rotation.y = Math.PI * 0.48;
      Game.Dialogue.start(
        [
          { speakerId: "ANLATICI", speaker: "Ertesi Sabah • Teras", text: "Burak kendi zamanında, terasında gözlerini açıp uyanır..." },
          { speakerId: "BURAK", speaker: "Burak", text: "Ne proje yapıcağımı buldum!" },
          { speakerId: "ANLATICI", speaker: "Proje Yazılıyor...", text: "Burak hemen bilgisayarını alıp gördüğü 1453 macerasını satır satır yazmaya başlar..." },
          { speakerId: "BURAK", speaker: "Burak", text: "Ohh be iyi ki bu rüyayı görmüşüm, projeye bir fikir oldu!" },
          { speakerId: "ANLATICI", speaker: "Sunum Günü", text: "Proje hazır! Şimdi evden inip arabayla Sancaktepe'den Şile'ye (Işık Üniversitesi) sürme vakti!" }
        ],
        {
          onLine: (entry, idx) => {
            isTypingProject = idx === 2;
            laptop.visible = idx >= 2;
          },
          onComplete: () => {
            isTypingProject = false;
            Game.Engine3D.goToScene("sancaktepe_drive");
          }
        }
      );
    }

    return {
      scene,
      onAction() {
        if (phase === "dudu_party" || phase === "after_party") {
          hype = Math.min(1, hype + 0.14);
          Game.UI.setHypeValue(hype);
          Game.Engine3D.shake(0.2, 0.15);
        }
      },
      update(dt, camera) {
        time += dt;
        const isParty = phase === "dudu_party" || phase === "after_party";
        let beatBounce = 0;
        if (isParty) {
          const pulse = Game.Audio.getBeatPulse();
          beatBounce = pulse * 0.24;
          hype = Math.max(0.45, hype - dt * 0.03);
          Game.UI.setHypeValue(hype);
          pLight1.intensity = 2.6 + pulse * 3.5;
          pLight2.intensity = 2.6 + pulse * 3.5;
          pLight1.position.x = Math.sin(time * 2.5) * 4;
          pLight2.position.x = Math.cos(time * 2.5) * 4;
          confetti.forEach((c) => {
            c.m.position.y += c.vy * dt;
            c.m.rotation.x += dt * 4;
            c.m.rotation.y += dt * 3;
            if (c.m.position.y < 0.1) c.m.position.y = 5.5;
          });
        }
        if (isTypingProject) {
          typeSfxTimer -= dt;
          if (typeSfxTimer <= 0) {
            typeSfxTimer = 0.11;
            Game.Audio.sfxType();
          }
        }
        if (phase === "portal_home") {
          pScale = Math.min(1.2, pScale + dt * 1.4);
          portal.update(dt, time, pScale);
          if (pScale >= 1.19) {
            Game.Audio.sfxPortalTravel();
            startTerraceWake();
          }
        } else {
          portal.update(dt, time, 0);
        }
        fatih.animate(dt, { time, dance: isParty });
        pasa.animate(dt, { time, dance: isParty });
        jan1.animate(dt, { time, dance: isParty });
        jan2.animate(dt, { time, dance: isParty });
        mus1.animate(dt, { time, dance: isParty });
        mus2.animate(dt, { time, dance: isParty });
        burak.animate(dt, { time, dance: isParty, fainted: phase === "fainted", sitting: phase === "terrace_wake", typing: isTypingProject });
        camera.position.lerp(
          new THREE.Vector3(
            phase === "terrace_wake"
              ? -0.35
              : isParty
                ? Math.sin(time * 1.8) * 1.2 + (Math.random() - 0.5) * beatBounce
                : 0,
            phase === "terrace_wake" ? 2.15 : 2.35 + beatBounce * 0.65,
            phase === "fainted" ? 5.6 : phase === "terrace_wake" ? 6.8 : 8.2
          ),
          Math.min(1, dt * 3.5)
        );
        camera.lookAt(phase === "terrace_wake" ? -1.4 : 0, phase === "fainted" ? 0.5 : 1.35, 0);
      },
      skip() {
        Game.Audio.stopDudu();
        Game.Dialogue.stop();
        Game.Engine3D.goToScene("sancaktepe_drive");
      }
    };
  };
})();
