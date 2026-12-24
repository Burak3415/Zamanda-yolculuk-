window.Game = window.Game || {};

// 3D prosedürel dokular, portal, sur+merdiven, meşale ve parçacık yardımcıları
Game.World3D = (function () {
  function stoneTexture(dark) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = dark ? "#2a2335" : "#6c6052";
    g.fillRect(0, 0, 256, 256);

    for (let r = 0; r < 8; r++) {
      const y = r * 32;
      const off = (r % 2) * 32;
      for (let col = -1; col < 5; col++) {
        const x = col * 64 + off;
        const v = (r * 13 + col * 29) & 3;
        g.fillStyle = dark
          ? v === 0 ? "#382f46" : v === 1 ? "#201a2a" : "#2f273c"
          : v === 0 ? "#857664" : v === 1 ? "#52483c" : "#6f6253";
        g.fillRect(x + 2, y + 2, 60, 28);
        g.fillStyle = "rgba(0,0,0,0.45)";
        g.fillRect(x, y + 30, 64, 2);
        g.fillRect(x, y, 2, 32);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function tileTexture(colorA, colorB) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = colorA;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = colorB;
    g.lineWidth = 4;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // Gerçek 3D Rick & Morty tarzı dönen yeşil-mor zaman portalı
  function createPortal() {
    const group = new THREE.Group();

    const vortexCanvas = document.createElement("canvas");
    vortexCanvas.width = 256;
    vortexCanvas.height = 256;
    const vx = vortexCanvas.getContext("2d");
    const rg = vx.createRadialGradient(128, 128, 6, 128, 128, 126);
    rg.addColorStop(0, "#fbffd4");
    rg.addColorStop(0.28, "#82ff52");
    rg.addColorStop(0.58, "#15b54b");
    rg.addColorStop(0.84, "#7e22ce");
    rg.addColorStop(1, "rgba(25,10,40,0)");
    vx.fillStyle = rg;
    vx.beginPath();
    vx.arc(128, 128, 126, 0, Math.PI * 2);
    vx.fill();
    for (let a = 0; a < 6; a++) {
      vx.beginPath();
      const base = (a * Math.PI * 2) / 6;
      for (let t = 0; t < 24; t++) {
        const r = (t / 23) * 116;
        const ang = base + t * 0.22;
        const px = 128 + Math.cos(ang) * r;
        const py = 128 + Math.sin(ang) * r;
        if (t === 0) vx.moveTo(px, py);
        else vx.lineTo(px, py);
      }
      vx.strokeStyle = a % 2 === 0 ? "rgba(244,255,175,0.85)" : "rgba(195,110,255,0.75)";
      vx.lineWidth = 8;
      vx.stroke();
    }
    const vortexTex = new THREE.CanvasTexture(vortexCanvas);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.55, 32),
      new THREE.MeshBasicMaterial({ map: vortexTex, transparent: true, side: THREE.DoubleSide })
    );
    group.add(disc);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.08, 12, 36),
      new THREE.MeshBasicMaterial({ color: 0x82ff52 })
    );
    group.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.72, 0.045, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.75 })
    );
    group.add(ring2);

    const light = new THREE.PointLight(0x45ff79, 4.5, 16);
    light.position.set(0, 0, 1.4);
    group.add(light);

    // Rick & Morty tarzı elektrikli plazma kıvılcımları
    const bolts = [];
    const boltGeo = new THREE.BoxGeometry(0.08, 0.26, 0.08);
    for (let i = 0; i < 10; i++) {
      const bm = new THREE.Mesh(
        boltGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x82ff52 : 0xc084fc })
      );
      group.add(bm);
      bolts.push({ m: bm, ang: (i / 10) * Math.PI * 2, spd: 1.8 + (i % 3) * 0.7 });
    }

    return {
      group,
      update(dt, time, scale) {
        group.scale.setScalar(Math.max(0.001, scale));
        disc.rotation.z -= dt * 2.2;
        ring1.rotation.z += dt * 1.4;
        ring2.rotation.x = Math.sin(time * 2) * 0.25;
        ring2.rotation.y = Math.cos(time * 1.7) * 0.25;
        light.intensity = scale * (3.8 + Math.sin(time * 6) * 0.8);
        bolts.forEach((b, idx) => {
          const a = b.ang + time * b.spd;
          const rad = 1.58 + Math.sin(time * 9 + idx) * 0.16;
          b.m.position.set(Math.cos(a) * rad, Math.sin(a) * rad, Math.sin(time * 7 + idx) * 0.18);
          b.m.rotation.z = a + Math.sin(time * 14 + idx) * 0.6;
        });
      }
    };
  }

  // Gerçek 3D meşale
  function createTorch(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.04, 0.75, 8),
      new THREE.MeshStandardMaterial({ color: 0x4d3118, roughness: 0.85 })
    );
    g.add(pole);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.42, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8c24 })
    );
    flame.position.y = 0.5;
    g.add(flame);

    const light = new THREE.PointLight(0xff9b42, 2.2, 12);
    light.position.y = 0.65;
    g.add(light);

    return {
      group: g,
      update(time) {
        const flick = 0.9 + Math.sin(time * 14 + x) * 0.14;
        flame.scale.set(1, flick, 1);
        light.intensity = 2.0 * flick;
      }
    };
  }

  // GERÇEK 3D KONSTANTİN SURUNA DAYANAN AHŞAP MERDİVEN (asla gökyüzüne dayanmaz!)
  function createLadderAgainstWall(wallZ, wallHeight, xPos) {
    const ladder = new THREE.Group();
    const bottomZ = wallZ + 1.65; // Yere basan ayak
    const topZ = wallZ + 0.18;    // Taş duvarın tam üst yüzüne yaslanan üst uç!
    const topY = wallHeight - 0.1;

    const dz = bottomZ - topZ;
    const dy = topY;
    const length = Math.hypot(dz, dy);
    const angle = Math.atan2(dz, dy); // Duvara doğru gerçek fiziksel eğim!

    ladder.position.set(xPos, topY / 2, (bottomZ + topZ) / 2);
    ladder.rotation.x = -angle;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x734a24, roughness: 0.88 });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.12, length, 0.12), woodMat);
    railL.position.x = -0.42;
    railL.castShadow = true;
    const railR = railL.clone();
    railR.position.x = 0.42;
    ladder.add(railL, railR);

    const steps = 11;
    for (let i = 0; i < steps; i++) {
      const sy = -length / 2 + 0.35 + (i / (steps - 1)) * (length - 0.7);
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.86, 8), woodMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.y = sy;
      rung.castShadow = true;
      ladder.add(rung);
    }

    return {
      group: ladder,
      bottomZ,
      topZ,
      topY,
      x: xPos
    };
  }

  // 3D Savaş Kıvılcımı / Parry Parçacık Havuzu
  function createSparkSystem(scene) {
    const items = [];
    const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

    function burst(x, y, z, colors, count, speed) {
      const palette = colors || [0xffe57f, 0xffffff, 0xff9f43];
      const n = count || 12;
      const sp = speed || 7.5;
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: palette[i % palette.length] }));
        m.position.set(x, y, z);
        scene.add(m);
        const ang = Math.random() * Math.PI * 2;
        const elev = 1.5 + Math.random() * sp * 0.7;
        const horiz = (0.4 + Math.random() * 0.8) * sp;
        items.push({
          m,
          vx: Math.cos(ang) * horiz,
          vy: elev,
          vz: Math.sin(ang) * horiz,
          life: 0.28 + Math.random() * 0.24
        });
      }
    }

    function update(dt) {
      for (let i = items.length - 1; i >= 0; i--) {
        const p = items[i];
        p.life -= dt;
        if (p.life <= 0) {
          scene.remove(p.m);
          items.splice(i, 1);
          continue;
        }
        p.vy -= 18 * dt;
        p.m.position.x += p.vx * dt;
        p.m.position.y = Math.max(0.04, p.m.position.y + p.vy * dt);
        p.m.position.z += p.vz * dt;
        p.m.rotation.x += dt * 12;
        p.m.rotation.y += dt * 10;
        p.m.scale.setScalar(Math.min(1, p.life * 3.5));
      }
    }

    return { burst, update };
  }

  // ─── GERÇEKÇİ 3D ARAÇ ÜRETİCİ (ExtrudeGeometry + krom detay + LED stop + çok kollu jant + TR plaka!) ───
  const _carCache = {};
  function makeEnvMapTex() {
    if (_carCache.envMap) return _carCache.envMap;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d");
    // Üst: berrak mavi-gümüş gökyüzü yansıması; orta: ufuk parıltısı; alt: asfalt yansıması
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#3b76b8");
    grad.addColorStop(0.32, "#9ec8f0");
    grad.addColorStop(0.49, "#eef4fa");
    grad.addColorStop(0.52, "#6c7685");
    grad.addColorStop(0.75, "#3a404a");
    grad.addColorStop(1.0, "#232830");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);
    // Yumuşak güneş yansıma bandı (metalik boyada gerçekçi parlama!)
    const sun = g.createRadialGradient(340, 68, 6, 340, 68, 72);
    sun.addColorStop(0, "rgba(255,248,225,0.95)");
    sun.addColorStop(1, "rgba(255,248,225,0)");
    g.fillStyle = sun;
    g.fillRect(240, 0, 200, 160);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    _carCache.envMap = tex;
    return tex;
  }

  function makeSoftShadowTex() {
    if (_carCache.softShadow) return _carCache.softShadow;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    const rg = g.createRadialGradient(128, 128, 18, 128, 128, 122);
    rg.addColorStop(0, "rgba(0,0,0,0.68)");
    rg.addColorStop(0.55, "rgba(0,0,0,0.34)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    _carCache.softShadow = tex;
    return tex;
  }

  function makeVwEmblemTex() {
    if (_carCache.vwEmb) return _carCache.vwEmb;
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#11161d";
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#f1f5f9";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.stroke();
    // V & W çizgileri (keskin krom logo)
    g.lineWidth = 9;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(41, 24);
    g.lineTo(64, 64);
    g.lineTo(87, 24);
    g.stroke();
    g.beginPath();
    g.moveTo(28, 42);
    g.lineTo(50, 98);
    g.lineTo(64, 69);
    g.lineTo(78, 98);
    g.lineTo(100, 42);
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    _carCache.vwEmb = tex;
    return tex;
  }

  function makePlateTex(plateText) {
    const key = "pl_" + plateText;
    if (_carCache[key]) return _carCache[key];
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 60;
    const g = c.getContext("2d");
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, 256, 60);
    g.strokeStyle = "#111827";
    g.lineWidth = 4;
    g.strokeRect(2, 2, 252, 56);
    g.fillStyle = "#1d4ed8";
    g.fillRect(4, 4, 30, 52);
    g.fillStyle = "#ffffff";
    g.font = "bold 18px sans-serif";
    g.textAlign = "center";
    g.fillText("TR", 19, 44);
    g.fillStyle = "#0f172a";
    g.font = "900 30px sans-serif";
    g.fillText(plateText, 144, 41);
    const tex = new THREE.CanvasTexture(c);
    _carCache[key] = tex;
    return tex;
  }

  function makeAlloyWheelTex() {
    if (_carCache.alloyWheel) return _carCache.alloyWheel;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    // Koyu lastik yanağı
    g.fillStyle = "#15171b";
    g.fillRect(0, 0, 256, 256);
    // Dış jant çemberi + disk fren arkası
    g.fillStyle = "#2b3038";
    g.beginPath();
    g.arc(128, 128, 92, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#d4dbe3";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(128, 128, 86, 0, Math.PI * 2);
    g.stroke();
    // İç fren diski
    g.fillStyle = "#4d5561";
    g.beginPath();
    g.arc(128, 128, 58, 0, Math.PI * 2);
    g.fill();
    // 10 kollu parlak metalik alaşım jant!
    g.save();
    g.translate(128, 128);
    for (let i = 0; i < 10; i++) {
      g.rotate((Math.PI * 2) / 10);
      g.fillStyle = i % 2 === 0 ? "#e2e8f0" : "#cbd5e1";
      g.fillRect(-6, 14, 12, 70);
      g.fillStyle = "rgba(15,23,42,0.35)";
      g.fillRect(5, 18, 2, 62);
    }
    g.restore();
    // Göbek kapağı
    g.fillStyle = "#0f172a";
    g.beginPath();
    g.arc(128, 128, 20, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#e2e8f0";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(128, 128, 13, 0, Math.PI * 2);
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    _carCache.alloyWheel = tex;
    return tex;
  }

  function makeRandomPlate(isTaxi, seed) {
    if (isTaxi) return "34 T" + String.fromCharCode(65 + (seed % 20)) + " " + (10 + (seed * 7) % 89);
    const l1 = String.fromCharCode(65 + ((seed * 3) % 22));
    const l2 = String.fromCharCode(65 + ((seed * 7) % 22));
    const l3 = String.fromCharCode(65 + ((seed * 11) % 22));
    const num = 100 + ((seed * 53) % 899);
    return `34 ${l1}${l2}${l3} ${num}`;
  }

  function createRealisticCar(opts) {
    const o = opts || {};
    const isPlayer = !!o.isPlayer;
    const kind = isPlayer ? "sedan" : (o.kind || "sedan");
    const isSuv = kind === "suv";
    const isHatch = kind === "hatch";
    const isTaxi = kind === "taxi";
    const seed = Math.abs(Math.round(o.seed || 7));

    const group = new THREE.Group();
    const envMapTex = makeEnvMapTex();
    const bodyCol = isPlayer ? 0x9aa4b0 : isTaxi ? 0xfacc15 : (o.color !== undefined ? o.color : 0xe2e8f0);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyCol,
      metalness: isPlayer ? 0.82 : isTaxi ? 0.25 : 0.48,
      roughness: isPlayer ? 0.18 : isTaxi ? 0.36 : 0.28,
      envMap: envMapTex,
      envMapIntensity: isPlayer ? 1.25 : 0.85
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7fb,
      metalness: 0.92,
      roughness: 0.12,
      envMap: envMapTex,
      envMapIntensity: 1.4
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: isPlayer ? 0x0b1522 : 0x182b40,
      metalness: 0.72,
      roughness: 0.08,
      envMap: envMapTex,
      envMapIntensity: 1.1
    });
    const trimBlack = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.65 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.92 });
    const wheelFaceMat = new THREE.MeshStandardMaterial({
      map: makeAlloyWheelTex(),
      metalness: 0.62,
      roughness: 0.22,
      envMap: envMapTex,
      envMapIntensity: 1.0
    });
    const tailMatShared = new THREE.MeshStandardMaterial({
      color: 0xcc1f1f,
      emissive: 0xff2222,
      emissiveIntensity: 1.25,
      roughness: 0.22
    });
    const plateText = isPlayer ? "34 ERS 052" : makeRandomPlate(isTaxi, seed);
    const plateMatShared = new THREE.MeshBasicMaterial({ map: makePlateTex(plateText) });

    // ─── ÖZEL ARAÇ TİPLERİ (araba örnek klasöründeki tüm yeni görseller!) ───
    if (kind === "truck") {
      // Beyaz kargo kamyonu (images1.jpeg: aerodinamik tavan rüzgarlığı, çift arka kapı, reflektörler!)
      const whiteM = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.42, metalness: 0.12 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.38, 4.7), whiteM);
      box.position.set(0, 1.82, 0.95);
      box.castShadow = true;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.86, 1.85), whiteM);
      cab.position.set(0, 1.26, -2.35);
      cab.castShadow = true;
      const fairing = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.68, 1.05), whiteM);
      fairing.position.set(0, 2.52, -1.9);
      fairing.rotation.x = -0.34;
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 0.08), glassMat);
      ws.position.set(0, 1.62, -3.26);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.34, 0.2), trimBlack);
      bumper.position.set(0, 0.46, -3.26);
      group.add(box, cab, fairing, ws, bumper);
      // Yan/arka kırmızı reflektör şeritleri + arka kapı kilit barları
      for (const sx of [-1.14, 1.14]) {
        const ref = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 4.5), tailMatShared);
        ref.position.set(sx, 0.72, 0.95);
        group.add(ref);
      }
      for (const lx of [-0.42, 0.42]) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6), chromeMat);
        bar.position.set(lx, 1.8, 3.32);
        group.add(bar);
      }
      for (const fx of [-0.74, 0.74]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff6db }));
        hl.position.set(fx, 0.72, -3.28);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.08), tailMatShared);
        tl.position.set(fx, 0.78, 3.32);
        group.add(hl, tl);
      }
      const fPl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMatShared);
      fPl.rotation.y = Math.PI;
      fPl.position.set(0, 0.46, -3.38);
      const rPl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMatShared);
      rPl.position.set(0, 0.66, 3.34);
      group.add(fPl, rPl);
      const wheels = [];
      for (const [wx, wz] of [[-1.02, -2.25], [1.02, -2.25], [-1.02, 2.15], [1.02, 2.15]]) {
        const wGrp = new THREE.Group();
        wGrp.position.set(wx, 0.44, wz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.28, 16), [tireMat, wheelFaceMat, wheelFaceMat]);
        tire.rotation.z = Math.PI / 2;
        wGrp.add(tire);
        group.add(wGrp);
        wheels.push(wGrp);
      }
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 7.1), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0, 0.015, 0);
      group.add(shadow);
      group.userData.wheels = wheels;
      group.userData.tailMat = tailMatShared;
      return { group, wheels, tailMat: tailMatShared };
    }

    if (kind === "van") {
      // Beyaz Türk minibüs / panelvan (images4.jpeg!)
      const whiteM = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.4, metalness: 0.14 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.88, 5.15), whiteM);
      body.position.set(0, 1.32, 0.1);
      body.castShadow = true;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.92, 0.9), whiteM);
      hood.position.set(0, 0.84, -2.65);
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.82, 0.12), glassMat);
      ws.position.set(0, 1.66, -2.52);
      ws.rotation.x = 0.22;
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.68, 3.85), glassMat);
      sideGlass.position.set(0, 1.62, 0.25);
      const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.36, 0.2), trimBlack);
      fBump.position.set(0, 0.44, -3.08);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.08), trimBlack);
      grille.position.set(0, 0.78, -3.11);
      group.add(body, hood, ws, sideGlass, fBump, grille);
      for (const fx of [-0.74, 0.74]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
        hl.position.set(fx, 0.94, -3.09);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.08), tailMatShared);
        tl.position.set(fx * 1.18, 1.1, 2.7);
        group.add(hl, tl);
      }
      const fPl = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), plateMatShared);
      fPl.rotation.y = Math.PI;
      fPl.position.set(0, 0.44, -3.2);
      const rPl = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), plateMatShared);
      rPl.position.set(0, 0.68, 2.7);
      group.add(fPl, rPl);
      const wheels = [];
      for (const [wx, wz] of [[-0.98, -1.78], [0.98, -1.78], [-0.98, 1.72], [0.98, 1.72]]) {
        const wGrp = new THREE.Group();
        wGrp.position.set(wx, 0.4, wz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.26, 16), [tireMat, wheelFaceMat, wheelFaceMat]);
        tire.rotation.z = Math.PI / 2;
        wGrp.add(tire);
        group.add(wGrp);
        wheels.push(wGrp);
      }
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6.2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      group.add(shadow);
      group.userData.wheels = wheels;
      group.userData.tailMat = tailMatShared;
      return { group, wheels, tailMat: tailMatShared };
    }

    if (kind === "jeep") {
      // Siyah arazi 4x4 Jeep (images2.jpeg: yuvarlak farlar, dikey panjur, çamurluklar, arka stepne!)
      const jBlack = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.36, metalness: 0.25 });
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.96, 2.85), jBlack);
      cabin.position.set(0, 1.46, 0.42);
      cabin.castShadow = true;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.68, 4.35), jBlack);
      lower.position.set(0, 0.72, -0.05);
      lower.castShadow = true;
      const glassB = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.56, 2.45), glassMat);
      glassB.position.set(0, 1.46, 0.44);
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.64, 0.1), glassMat);
      ws.position.set(0, 1.46, -1.04);
      ws.rotation.x = 0.16;
      const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.26, 0.28), trimBlack);
      bullBar.position.set(0, 0.48, -2.26);
      // Arkada ikonik stepne lastiği!
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16), tireMat);
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, 1.12, 2.26);
      group.add(cabin, lower, glassB, ws, bullBar, spare);
      // Yuvarlak ön farlar + 7 dikey panjur çizgisi
      for (const fx of [-0.66, 0.66]) {
        const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
        hl.rotation.x = Math.PI / 2;
        hl.position.set(fx, 0.86, -2.25);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.08), tailMatShared);
        tl.position.set(fx * 1.24, 0.92, 2.16);
        group.add(hl, tl);
      }
      for (let gx = -0.36; gx <= 0.36; gx += 0.12) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.06), trimBlack);
        slot.position.set(gx, 0.86, -2.24);
        group.add(slot);
      }
      const fPl = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), plateMatShared);
      fPl.rotation.y = Math.PI;
      fPl.position.set(0, 0.48, -2.42);
      const rPl = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), plateMatShared);
      rPl.position.set(0, 0.6, 2.22);
      group.add(fPl, rPl);
      const wheels = [];
      for (const [wx, wz] of [[-1.02, -1.46], [1.02, -1.46], [-1.02, 1.46], [1.02, 1.46]]) {
        const wGrp = new THREE.Group();
        wGrp.position.set(wx, 0.46, wz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 16), [tireMat, wheelFaceMat, wheelFaceMat]);
        tire.rotation.z = Math.PI / 2;
        wGrp.add(tire);
        group.add(wGrp);
        wheels.push(wGrp);
      }
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.9), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      group.add(shadow);
      group.userData.wheels = wheels;
      group.userData.tailMat = tailMatShared;
      return { group, wheels, tailMat: tailMatShared };
    }

    if (kind === "moto") {
      // Kırmızı-siyah spor motosiklet (images3.jpeg!)
      const redM = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.28 });
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.92), redM);
      tank.position.set(0, 0.9, -0.08);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.8), trimBlack);
      seat.position.set(0, 0.84, 0.56);
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 0.14), trimBlack);
      fork.position.set(0, 0.62, -0.68);
      fork.rotation.x = -0.3;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), trimBlack);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 1.05, -0.52);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
      hl.position.set(0, 0.96, -0.82);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.08), tailMatShared);
      tl.position.set(0, 0.88, 0.96);
      // Basit kasklı sürücü silüeti
      const riderBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.6, 0.3), trimBlack);
      riderBody.position.set(0, 1.24, 0.25);
      riderBody.rotation.x = 0.32;
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
      helmet.position.set(0, 1.66, 0.1);
      group.add(tank, seat, fork, bar, hl, tl, riderBody, helmet);
      const wheels = [];
      for (const wz of [-0.76, 0.76]) {
        const wGrp = new THREE.Group();
        wGrp.position.set(0, 0.36, wz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 16), tireMat);
        tire.rotation.z = Math.PI / 2;
        wGrp.add(tire);
        group.add(wGrp);
        wheels.push(wGrp);
      }
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      group.add(shadow);
      group.userData.wheels = wheels;
      group.userData.tailMat = tailMatShared;
      return { group, wheels, tailMat: tailMatShared };
    }

    // Gövde boyutları & akıcı ExtrudeGeometry yan profili (+x = ön -Z, -x = arka +Z)
    const width = isSuv ? 1.96 : isHatch ? 1.78 : 1.88;
    const halfW = width / 2;
    const s = new THREE.Shape();
    if (isSuv) {
      s.moveTo(-2.22, 0.32);
      s.lineTo(-2.28, 0.92);
      s.lineTo(-2.06, 1.56);
      s.lineTo(-1.82, 1.66);
      s.lineTo(0.45, 1.66);
      s.lineTo(1.06, 1.06);
      s.lineTo(2.12, 0.94);
      s.lineTo(2.26, 0.56);
      s.lineTo(2.2, 0.32);
      s.closePath();
    } else if (isHatch) {
      s.moveTo(-1.95, 0.28);
      s.lineTo(-2.02, 0.78);
      s.lineTo(-1.68, 1.38);
      s.lineTo(-1.35, 1.44);
      s.lineTo(0.32, 1.44);
      s.lineTo(0.95, 0.9);
      s.lineTo(1.9, 0.76);
      s.lineTo(2.0, 0.44);
      s.lineTo(1.92, 0.28);
      s.closePath();
    } else {
      // Gerçek akıcı sedan silüeti (13.55.34.jpeg referanslı!)
      s.moveTo(-2.34, 0.28);
      s.lineTo(-2.4, 0.68);
      s.lineTo(-2.26, 0.88);
      s.lineTo(-1.66, 0.94);
      s.lineTo(-0.88, 1.36);
      s.lineTo(-0.08, 1.42);
      s.lineTo(0.5, 1.36);
      s.lineTo(1.08, 0.9);
      s.lineTo(2.24, 0.74);
      s.lineTo(2.38, 0.52);
      s.lineTo(2.3, 0.28);
      s.closePath();
    }

    const bodyGeo = new THREE.ExtrudeGeometry(s, {
      depth: width - 0.14,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 3
    });
    bodyGeo.translate(0, 0, -(width - 0.14) / 2);
    bodyGeo.rotateY(Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // Koyu cam kabin kuşağı (bevel genişliğini aşarak ön, arka & yan camların gövdeye gömülmesini tamamen engeller!)
    const gs = new THREE.Shape();
    if (isSuv) {
      gs.moveTo(-2.06, 1.00);
      gs.lineTo(-1.82, 1.56);
      gs.lineTo(0.45, 1.56);
      gs.lineTo(1.06, 1.00);
      gs.closePath();
    } else if (isHatch) {
      gs.moveTo(-1.74, 0.88);
      gs.lineTo(-1.38, 1.38);
      gs.lineTo(0.32, 1.38);
      gs.lineTo(0.95, 0.88);
      gs.closePath();
    } else {
      gs.moveTo(-1.66, 0.94);
      gs.lineTo(-0.88, 1.36);
      gs.lineTo(-0.08, 1.40);
      gs.lineTo(0.50, 1.36);
      gs.lineTo(1.08, 0.94);
      gs.closePath();
    }
    // bodyGeo total genişliği = width + 0.02 -> glassGeo total genişliği = width + 0.08 (yan camlar net görünür!)
    const glassGeo = new THREE.ExtrudeGeometry(gs, {
      depth: width + 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2
    });
    glassGeo.translate(0, 0, -(width + 0.04) / 2);
    glassGeo.rotateY(Math.PI / 2);
    group.add(new THREE.Mesh(glassGeo, glassMat));

    // Cam üstünde parlak metalik tavan şapka paneli (bevel üst yüzeyinden yüksekte -> SIFIR z-fighting!)
    const roofLen = isSuv ? 2.22 : isHatch ? 1.56 : 1.08;
    const roofY = isSuv ? 1.71 : isHatch ? 1.49 : 1.46;
    const roofZ = isSuv ? 0.68 : isHatch ? 0.52 : 0.22;
    const roofCap = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.16, 0.055, roofLen),
      bodyMat
    );
    roofCap.position.set(0, roofY, roofZ);
    group.add(roofCap);

    // Ön/arka cam direkleri (A/B/C pillar ayrımı)
    for (const side of [-1, 1]) {
      const px = side * (halfW + 0.042);
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, isSuv ? 0.54 : 0.42, 0.11), trimBlack);
      bPillar.position.set(px, isSuv ? 1.28 : 1.15, isSuv ? 0.22 : 0.18);
      group.add(bPillar);
    }

    // Eğimli koyu arka ve ön cam yüzey panelleri (arka 3/4 ve önden net cam yansıması!)
    if (!isSuv) {
      const rearGlassPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(width - 0.28, isHatch ? 0.64 : 0.92),
        glassMat
      );
      if (isHatch) {
        rearGlassPlane.position.set(0, 1.16, 1.62);
        rearGlassPlane.rotation.x = -0.58;
      } else {
        rearGlassPlane.position.set(0, 1.18, 1.32);
        rearGlassPlane.rotation.x = -1.04;
      }
      group.add(rearGlassPlane);

      const frontGlassPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(width - 0.28, isHatch ? 0.72 : 0.74),
        glassMat
      );
      frontGlassPlane.material = glassMat.clone();
      frontGlassPlane.material.side = THREE.DoubleSide;
      if (isHatch) {
        frontGlassPlane.position.set(0, 1.14, -0.66);
        frontGlassPlane.rotation.x = 0.88;
      } else {
        frontGlassPlane.position.set(0, 1.18, -0.82);
        frontGlassPlane.rotation.x = 0.92;
      }
      group.add(frontGlassPlane);
    }

    // Krom cam çerçeve çıtaları + alt kapı krom şeridi (13.55.34.jpeg detayı!)
    const frontZ = isSuv ? -2.33 : isHatch ? -2.07 : -2.45;
    const rearZ = isSuv ? 2.3 : isHatch ? 2.04 : 2.45;
    const wheelZ = isSuv ? 1.44 : isHatch ? 1.24 : 1.46;
    const wheelR = isSuv ? 0.42 : 0.36;

    for (const side of [-1, 1]) {
      const sx = side * (halfW + 0.015);
      // Alt kapı krom çıtası
      const lowerChrome = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, wheelZ * 1.48), chromeMat);
      lowerChrome.position.set(sx, isSuv ? 0.46 : 0.42, 0.02);
      // Cam altı krom çizgi
      const beltChrome = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, isSuv ? 2.65 : isHatch ? 2.15 : 2.3), chromeMat);
      beltChrome.position.set(sx, isSuv ? 1.02 : 0.92, isSuv ? 0.44 : 0.28);
      // Yan ayna + ince sinyal LED şeridi
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.14), bodyMat);
      mirror.position.set(side * (halfW + 0.1), isSuv ? 1.08 : 0.94, -0.78);
      const blink = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.022, 0.06), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      blink.position.set(side * (halfW + 0.11), isSuv ? 1.08 : 0.94, -0.82);
      // Kapı kolları
      for (const hz of [-0.12, 0.72]) {
        const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.18), bodyMat);
        hdl.position.set(sx, isSuv ? 0.92 : 0.8, hz);
        group.add(hdl);
      }
      group.add(lowerChrome, beltChrome, mirror, blink);
    }

    // 4 katlı krom ön panjur + merkez amblem + köşeli farlar + sis farları (13.55.35 (1).jpeg!)
    const grilleY = isSuv ? 0.76 : 0.61;
    const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, isSuv ? 0.28 : 0.21, 0.06), trimBlack);
    grilleBack.position.set(0, grilleY, frontZ + 0.01);
    group.add(grilleBack);
    for (let gi = 0; gi < 4; gi++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.022, 0.075), chromeMat);
      slat.position.set(0, grilleY - 0.075 + gi * 0.05, frontZ);
      group.add(slat);
    }
    // Merkez parlak krom daire amblem (model yazısı yok!)
    const frontEmbBg = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.04, 16), trimBlack);
    frontEmbBg.rotation.x = Math.PI / 2;
    frontEmbBg.position.set(0, grilleY, frontZ - 0.01);
    const frontEmbRing = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.013, 8, 20), chromeMat);
    frontEmbRing.position.set(0, grilleY, frontZ - 0.032);
    group.add(frontEmbBg, frontEmbRing);

    // Alt tampon hava girişi + alt krom çıta + sis farları
    const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.06), trimBlack);
    lowerIntake.position.set(0, 0.36, frontZ + 0.02);
    const frontLipChrome = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.028, 0.075), chromeMat);
    frontLipChrome.position.set(0, 0.32, frontZ + 0.01);
    group.add(lowerIntake, frontLipChrome);

    const hlGlow = new THREE.MeshBasicMaterial({ color: 0xfff5db });
    for (const fx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.08), hlGlow);
      hl.position.set(fx * 0.69, grilleY + 0.01, frontZ + 0.015);
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.075, 0.07), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      fog.position.set(fx * 0.69, 0.37, frontZ + 0.02);
      group.add(hl, fog);
    }

    // Arka yüz: İKONİK parçalı yatay kırmızı LED stoplar (13.55.35.jpeg!)
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0xff1e1e,
      emissiveIntensity: 1.15,
      roughness: 0.25
    });
    const tailY = isSuv ? 1.02 : 0.77;
    for (const tx of [-1, 1]) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.06), new THREE.MeshStandardMaterial({ color: 0x5c0f14, roughness: 0.3 }));
      housing.position.set(tx * 0.62, tailY, rearZ - 0.01);
      // 3 parçalı LED ışık şeridi
      const ledTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.036, 0.075), tailMat);
      ledTop.position.set(tx * 0.62, tailY + 0.045, rearZ);
      const ledBot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.075), tailMat);
      ledBot.position.set(tx * 0.66, tailY - 0.04, rearZ);
      // Alt tampon reflektör
      const ref = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.038, 0.06), tailMat);
      ref.position.set(tx * 0.65, 0.39, rearZ - 0.02);
      group.add(housing, ledTop, ledBot, ref);
    }
    // Arka bagaj kapağında şık VW tarzı logo + alt krom difüzör çıtası + çift krom egzoz çıkışı!
    const vwLogoMat = new THREE.MeshBasicMaterial({ map: makeVwEmblemTex() });
    const rearEmb = new THREE.Mesh(new THREE.CircleGeometry(0.088, 22), vwLogoMat);
    rearEmb.position.set(0, tailY + 0.04, rearZ + 0.014);
    const rearChrome = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.032, 0.075), chromeMat);
    rearChrome.position.set(0, 0.34, rearZ - 0.02);
    group.add(rearEmb, rearChrome);
    for (const ex of [-0.62, 0.62]) {
      const tipOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 14), chromeMat);
      tipOuter.rotation.x = Math.PI / 2;
      tipOuter.position.set(ex, 0.29, rearZ - 0.01);
      const tipInner = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.17, 12), trimBlack);
      tipInner.rotation.x = Math.PI / 2;
      tipInner.position.set(ex, 0.29, rearZ - 0.005);
      group.add(tipOuter, tipInner);
    }

    // Fren yapınca arkayı aydınlatan yumuşak kırmızı LED ışık
    const brakeLight = new THREE.PointLight(0xff2222, 0, 5.5);
    brakeLight.position.set(0, tailY, rearZ + 0.45);
    group.add(brakeLight);
    group.userData.brakeLight = brakeLight;

    // ─── OYUNCU ARACI: AÇILABİLİR SÜRÜCÜ KAPISI, BAGAJ KAPAĞI, LAPTOP & TURBO ALEVLERİ! ───
    if (isPlayer) {
      // Sol sürücü kapısı menteşesi (ön direk kenarından dışa açılır!)
      const driverDoorPivot = new THREE.Group();
      driverDoorPivot.position.set(-halfW - 0.01, 0.56, -0.78);
      const dPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 1.02), bodyMat);
      dPanel.position.set(0, 0, 0.51);
      const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.84), glassMat);
      dGlass.position.set(0.01, 0.42, 0.54);
      const dTrim = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.94), chromeMat);
      dTrim.position.set(-0.01, -0.18, 0.51);
      const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.18), chromeMat);
      dHandle.position.set(-0.03, 0.14, 0.82);
      driverDoorPivot.add(dPanel, dGlass, dTrim, dHandle);
      group.add(driverDoorPivot);
      group.userData.driverDoorPivot = driverDoorPivot;

      // Arka bagaj kapağı menteşesi (açılınca yukarı kalkar ve içindeki laptop görünür!)
      const trunkPivot = new THREE.Group();
      trunkPivot.position.set(0, 0.94, 1.56);
      const tLid = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 0.84), bodyMat);
      tLid.position.set(0, 0.0, 0.42);
      tLid.rotation.x = 0.08;
      trunkPivot.add(tLid);
      group.add(trunkPivot);
      group.userData.trunkPivot = trunkPivot;

      // Bagaj içi koyu hazne & parlayan gümüş laptop!
      const trunkBay = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.72), trimBlack);
      trunkBay.position.set(0, 0.82, 1.98);
      group.add(trunkBay);
      const trunkLaptop = new THREE.Group();
      const lpB = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.32), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.25 }));
      const lpS = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.3), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.55 }));
      lpS.position.y = 0.035;
      trunkLaptop.add(lpB, lpS);
      trunkLaptop.position.set(0, 0.94, 2.02);
      trunkLaptop.visible = false;
      group.add(trunkLaptop);
      group.userData.trunkLaptop = trunkLaptop;

      // Çift egzozdan fışkıran TURBO alevleri!
      const turboFlames = [];
      for (const ex of [-0.62, 0.62]) {
        const fOuter = new THREE.Mesh(
          new THREE.ConeGeometry(0.095, 0.95, 10),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
        );
        fOuter.rotation.x = Math.PI / 2;
        fOuter.position.set(ex, 0.29, rearZ + 0.54);
        fOuter.visible = false;
        const fInner = new THREE.Mesh(
          new THREE.ConeGeometry(0.055, 0.55, 8),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        fInner.rotation.x = Math.PI / 2;
        fInner.position.set(ex, 0.29, rearZ + 0.34);
        fInner.visible = false;
        group.add(fOuter, fInner);
        turboFlames.push(fOuter, fInner);
      }
      group.userData.turboFlames = turboFlames;
    }

    // Gerçek Türk Plakası (Burak'ın arabası için: TR 34 HGA 846!)
    const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), plateMatShared);
    fPlate.rotation.y = Math.PI;
    fPlate.position.set(0, 0.45, frontZ - 0.032);
    const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), plateMatShared);
    rPlate.position.set(0, 0.54, rearZ + 0.012);
    group.add(fPlate, rPlate);

    // Tavan köpekbalığı yüzgeci anteni (shark-fin)
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 4), isPlayer ? trimBlack : bodyMat);
    fin.scale.set(0.7, 1, 1.8);
    fin.position.set(0, isSuv ? 1.72 : 1.48, 0.72);
    group.add(fin);

    // Taksi özel detayları (ışıklı TAKSİ tepeliği + siyah damalı şerit)
    if (isTaxi) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.2, 0.26),
        new THREE.MeshBasicMaterial({ color: 0xfff8c4 })
      );
      cap.position.set(0, 1.54, 0.02);
      group.add(cap);
      for (const sx of [-halfW - 0.015, halfW + 0.015]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 3.2), trimBlack);
        stripe.position.set(sx, 0.62, 0.0);
        group.add(stripe);
      }
    }
    if (isSuv) {
      for (const rx of [-0.62, 0.62]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 2.1), chromeMat);
        rail.position.set(rx, 1.71, 0.5);
        group.add(rail);
      }
    }

    // 4 adet çok kollu metalik alaşım jant + tekerlek (yuvarlanır + ön 2 teker döner!)
    const wheels = [];
    for (const [wx, wz] of [[-halfW + 0.02, -wheelZ], [halfW - 0.02, -wheelZ], [-halfW + 0.02, wheelZ], [halfW - 0.02, wheelZ]]) {
      const wGrp = new THREE.Group();
      wGrp.position.set(wx, wheelR, wz);
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelR, wheelR, 0.25, 18),
        [tireMat, wheelFaceMat, wheelFaceMat]
      );
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wGrp.add(tire);
      group.add(wGrp);
      wheels.push(wGrp);
    }

    // Tekerlek altlarına ve gövde altına yumuşak kontak zemin gölgesi
    const softShadowTex = makeSoftShadowTex();
    const softShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, depthWrite: false });
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 0.85, (isSuv ? 5.2 : isHatch ? 4.7 : 5.45)),
      softShadowMat
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.016;
    group.add(shadow);
    for (const [wx, wz] of [[-halfW + 0.02, -wheelZ], [halfW - 0.02, -wheelZ], [-halfW + 0.02, wheelZ], [halfW - 0.02, wheelZ]]) {
      const ws = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.96), softShadowMat);
      ws.rotation.x = -Math.PI / 2;
      ws.position.set(wx, 0.018, wz);
      group.add(ws);
    }

    group.userData.wheels = wheels;
    group.userData.tailMat = tailMat;
    return { group, wheels, tailMat };
  }

  return { stoneTexture, tileTexture, createPortal, createTorch, createLadderAgainstWall, createSparkSystem, createRealisticCar };
})();
