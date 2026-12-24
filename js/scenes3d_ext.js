window.Game = window.Game || {};
Game.Scenes3D = Game.Scenes3D || {};

(function () {
  function setBackdrop(path, filter) {
    const el = document.getElementById("backdrop-layer");
    if (!el) return;
    el.style.backgroundImage = path ? `url("${path}")` : "none";
    el.style.filter = filter || "none";
  }

  function createMetallicSedan() {
    return Game.World3D.createRealisticCar({ isPlayer: true });
  }

  // Birebir Işık Üniversitesi Şile Kampüsü (beyaz duvarlı, bordo/kiremit çatılı çok bloklu binalar + Karadeniz!)
  function createIsikCampus(zEnd) {
    const campus = new THREE.Group();
    campus.position.set(0, 0, zEnd);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.72 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x9b2235, roughness: 0.65 }); // bordo dikey şeritler
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc25536, roughness: 0.8 });   // kiremit çatılar
    const winMat = new THREE.MeshStandardMaterial({ color: 0x26384d, metalness: 0.4, roughness: 0.25 });

    // Kampüs arka plan masmavi Karadeniz ufku!
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 70),
      new THREE.MeshBasicMaterial({ color: 0x1572b6 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, 0.05, -52);
    campus.add(sea);

    // Ana kampüs blokları (solda, ortada ve sağda — fotoğraftaki gibi kiremit çatılı beyaz/bordo binalar)
    function makeCampusBlock(bx, bz, bw, bh, bd) {
      const b = new THREE.Group();
      b.position.set(bx, 0, bz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), wallMat);
      body.position.y = bh / 2;
      b.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.16, bh, bd + 0.1), accentMat);
      stripe.position.set(-bw * 0.3, bh / 2, 0);
      const stripe2 = stripe.clone();
      stripe2.position.x = bw * 0.3;
      b.add(stripe, stripe2);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.85, bd + 0.6), roofMat);
      roof.position.y = bh + 0.4;
      b.add(roof);
      // Pencere sıraları
      for (let ry = 1.5; ry < bh - 0.8; ry += 1.5) {
        for (let cx = -bw * 0.38; cx <= bw * 0.38; cx += 1.8) {
          const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.12), winMat);
          wMesh.position.set(cx, ry, bd / 2 + 0.05);
          b.add(wMesh);
        }
      }
      return b;
    }

    campus.add(makeCampusBlock(-11, -18, 12, 7.5, 6));
    campus.add(makeCampusBlock(0, -24, 15, 9.0, 6.5));
    campus.add(makeCampusBlock(12.5, -18, 12, 7.5, 6));
    // Öndeki yurt/derslik küçük blokları (fotoğraftaki alçak sıralı binalar!)
    campus.add(makeCampusBlock(-14, -9, 7.5, 4.4, 4.5));
    campus.add(makeCampusBlock(14, -9, 7.5, 4.4, 4.5));

    // Kampüs giriş takı ("IŞIK ÜNİVERSİTESİ • ŞİLE")
    const pilMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });
    const pilL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 1.1), pilMat);
    pilL.position.set(-6.4, 3.1, 0);
    const pilR = pilL.clone();
    pilR.position.x = 6.4;
    campus.add(pilL, pilR);

    const signCanvas = document.createElement("canvas");
    signCanvas.width = 512;
    signCanvas.height = 96;
    const sg = signCanvas.getContext("2d");
    sg.fillStyle = "#162d59";
    sg.fillRect(0, 0, 512, 96);
    sg.strokeStyle = "#d8b263";
    sg.lineWidth = 6;
    sg.strokeRect(4, 4, 504, 88);
    sg.fillStyle = "#ffffff";
    sg.font = "bold 36px Georgia, serif";
    sg.textAlign = "center";
    sg.fillText("IŞIK ÜNİVERSİTESİ", 256, 48);
    sg.fillStyle = "#f4c152";
    sg.font = "bold 22px sans-serif";
    sg.fillText("ŞİLE KAMPÜSÜ", 256, 78);
    const signTex = new THREE.CanvasTexture(signCanvas);
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(14, 1.9, 0.9),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    beam.position.set(0, 5.8, 0);
    campus.add(beam);

    return campus;
  }

  // Sancaktepe → Şile GPS Mini-Haritası
  const WAYPOINTS = [
    { name: "Sancaktepe", km: 0, mx: 0.14, my: 0.84 },
    { name: "Samandıra", km: 5, mx: 0.24, my: 0.72 },
    { name: "Paşaköy", km: 11, mx: 0.36, my: 0.62 },
    { name: "Alemdağ", km: 18, mx: 0.48, my: 0.48 },
    { name: "Ömerli", km: 26, mx: 0.62, my: 0.37 },
    { name: "Darlık", km: 35, mx: 0.76, my: 0.26 },
    { name: "Şile Kampüs", km: 42, mx: 0.88, my: 0.15 }
  ];

  function drawMiniMap(progress) {
    const c = document.getElementById("gps-canvas");
    if (!c) return;
    const g = c.getContext("2d");
    const w = c.width;
    const h = c.height;
    g.clearRect(0, 0, w, h);

    g.fillStyle = "#0e1726";
    g.fillRect(0, 0, w, h);
    // Karadeniz
    g.fillStyle = "#163f6b";
    g.beginPath();
    g.moveTo(w * 0.55, 0);
    g.lineTo(w, 0);
    g.lineTo(w, h * 0.24);
    g.quadraticCurveTo(w * 0.75, h * 0.12, w * 0.55, 0);
    g.fill();
    // Ömerli Barajı
    g.fillStyle = "#1d5282";
    g.beginPath();
    g.ellipse(w * 0.58, h * 0.48, 26, 16, -0.35, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = "#334155";
    g.lineWidth = 8;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    WAYPOINTS.forEach((wp, i) => {
      if (i === 0) g.moveTo(wp.mx * w, wp.my * h);
      else g.lineTo(wp.mx * w, wp.my * h);
    });
    g.stroke();

    g.strokeStyle = "#38bdf8";
    g.lineWidth = 5;
    g.beginPath();
    const totalSeg = WAYPOINTS.length - 1;
    const fIdx = Math.min(totalSeg, progress * totalSeg);
    const curSeg = Math.floor(fIdx);
    const segT = fIdx - curSeg;
    WAYPOINTS.slice(0, curSeg + 1).forEach((wp, i) => {
      if (i === 0) g.moveTo(wp.mx * w, wp.my * h);
      else g.lineTo(wp.mx * w, wp.my * h);
    });
    let carX = WAYPOINTS[totalSeg].mx * w;
    let carY = WAYPOINTS[totalSeg].my * h;
    if (curSeg < totalSeg) {
      const a = WAYPOINTS[curSeg];
      const b = WAYPOINTS[curSeg + 1];
      carX = (a.mx + (b.mx - a.mx) * segT) * w;
      carY = (a.my + (b.my - a.my) * segT) * h;
      g.lineTo(carX, carY);
    }
    g.stroke();

    g.fillStyle = "#38bdf8";
    g.strokeStyle = "#fff";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(carX, carY, 6, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // Sürekli, ek yersiz (seamless BufferGeometry) kıvrımlı yol şeridi üretici!
  function buildRibbon(zStart, zEnd, step, centerFn, offsetLeft, offsetRight, y, mat) {
    const positions = [];
    const indices = [];
    let idx = 0;
    for (let z = zStart; z >= zEnd; z -= step) {
      const cx = centerFn(z);
      positions.push(cx + offsetLeft, y, z, cx + offsetRight, y, z);
      if (idx > 0) {
        const a = (idx - 1) * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
      idx++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  // 3D duvar/bariyer şeridi (sadece üst düzlem değil, yan yüzeyleriyle gerçek beton refüj!)
  function buildBarrier3D(zStart, zEnd, step, centerFn, halfW, h, mat) {
    const positions = [];
    const indices = [];
    let ring = 0;
    for (let z = zStart; z >= zEnd; z -= step) {
      const cx = centerFn(z);
      // 4 köşe: sol-alt, sol-üst, sağ-üst, sağ-alt
      positions.push(
        cx - halfW, 0, z,
        cx - halfW * 0.72, h, z,
        cx + halfW * 0.72, h, z,
        cx + halfW, 0, z
      );
      if (ring > 0) {
        const a = (ring - 1) * 4;
        const b = ring * 4;
        // sol yan
        indices.push(a + 0, b + 0, a + 1, a + 1, b + 0, b + 1);
        // üst kapak
        indices.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
        // sağ yan
        indices.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
      }
      ring++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    return mesh;
  }

  function makeHighwaySign(code, label, sub, bgHex) {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 160;
    const g = c.getContext("2d");
    g.fillStyle = bgHex || "#0f5132";
    g.fillRect(0, 0, 640, 160);
    g.strokeStyle = "#f8fafc";
    g.lineWidth = 10;
    g.strokeRect(8, 8, 624, 144);
    // Yol kodu kutusu (D020)
    g.fillStyle = "#1d4ed8";
    g.fillRect(28, 30, 108, 46);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 3;
    g.strokeRect(28, 30, 108, 46);
    g.fillStyle = "#ffffff";
    g.font = "900 28px sans-serif";
    g.textAlign = "center";
    g.fillText(code || "D020", 82, 62);
    // Ana yön yazısı
    g.fillStyle = "#ffffff";
    g.font = "900 44px sans-serif";
    g.textAlign = "left";
    g.fillText(label, 156, 70);
    // Alt mesafe & ok
    g.fillStyle = "#fde047";
    g.font = "800 30px sans-serif";
    g.fillText(sub, 156, 122);
    // Sağ büyük yön oku
    g.fillStyle = "#ffffff";
    g.font = "900 68px sans-serif";
    g.textAlign = "center";
    g.fillText("↑", 585, 104);
    return new THREE.CanvasTexture(c);
  }

  function makeChevronTex() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 96;
    const g = c.getContext("2d");
    g.fillStyle = "#111827";
    g.fillRect(0, 0, 128, 96);
    g.fillStyle = "#facc15";
    g.beginPath();
    g.moveTo(18, 12);
    g.lineTo(66, 12);
    g.lineTo(106, 48);
    g.lineTo(66, 84);
    g.lineTo(18, 84);
    g.lineTo(58, 48);
    g.closePath();
    g.fill();
    return new THREE.CanvasTexture(c);
  }

  let _trafficSeed = 11;
  function makeTrafficCar(kind, color) {
    _trafficSeed += 7;
    return Game.World3D.createRealisticCar({ kind, color, seed: _trafficSeed }).group;
  }

  // ═══════════════════════════════════════════════════════════
  // 6. BÖLÜM: UZUN (760m), KUSURSUZ SÜREKLİ VİRAJLI İSTANBUL YOLU + KORNA + RADYO!
  // ═══════════════════════════════════════════════════════════
  Game.Scenes3D.sancaktepe_drive = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    // Video 00:04 & 00:08 mavi saat (akşamüstü) Sancaktepe sokağı atmosferi!
    scene.background = new THREE.Color(0x1b345c);
    scene.fog = new THREE.Fog(0x263f68, 85, 290);

    const amb = new THREE.HemisphereLight(0xaad0ff, 0x4b4238, 1.15);
    const sun = new THREE.DirectionalLight(0xffe0b8, 1.18);
    sun.position.set(28, 34, 22);
    sun.castShadow = true;
    scene.add(amb, sun);

    const ROAD_LEN = 760; // ~3 kat daha uzun, gerçek sürüş keyfi!
    const ROAD_W = 15.2;  // 2 geliş + bariyer + 2 gidiş
    const GAS_Z = -292;

    function rawRoadCenterX(z) {
      if (z > -24) return 0;
      const d = -(z + 24);
      const ease = Math.min(1, d / 42);
      return ease * (Math.sin(d * 0.014) * 24 + Math.sin(d * 0.031) * 9);
    }
    const GAS_PLATEAU_X = rawRoadCenterX(GAS_Z);
    // Benzinlik tesisinin yanındaki 120m otoyol kesimi pürüzsüz düzleşir (sıfır boşluk, birebir hizalı!)
    function roadCenterX(z) {
      if (z >= -200 || z <= -390) return rawRoadCenterX(z);
      if (z <= -234 && z >= -354) return GAS_PLATEAU_X;
      if (z > -234) {
        const t = (-200 - z) / 34;
        const s = t * t * (3 - 2 * t);
        return rawRoadCenterX(z) * (1 - s) + GAS_PLATEAU_X * s;
      }
      const t = (z - (-390)) / 36;
      const s = t * t * (3 - 2 * t);
      return rawRoadCenterX(z) * (1 - s) + GAS_PLATEAU_X * s;
    }
    function roadSlope(z) {
      return (roadCenterX(z - 1) - roadCenterX(z + 1)) * 0.5;
    }

    // Geniş yeşil arazi & arka plan tepeleri
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(520, ROAD_LEN + 240),
      new THREE.MeshStandardMaterial({ color: 0x366e3d, roughness: 0.95 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.08, -ROAD_LEN / 2);
    scene.add(grass);

    // Alemdağ & Şile yumuşak yeşil tepeleri — tüm Z aralığını tarayarak yola ASLA taşmayacak güvenli mesafe!
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x2f6338, roughness: 0.96 });
    for (let hz = -85; hz >= -ROAD_LEN + 45; hz -= 92) {
      for (const side of [-1, 1]) {
        if (side === 1 && hz <= -175 && hz >= -490) continue; // Benzinlik & Ömerli Barajı tamamen açık!
        const r = 38 + (Math.abs(hz) % 14);
        const rx = r * 1.15;
        const rz = r * 0.85;
        let extremeX = roadCenterX(hz);
        for (let tz = hz - rz; tz <= hz + rz; tz += 12) {
          const tx = roadCenterX(Math.max(-ROAD_LEN, Math.min(18, tz)));
          if (side === 1 ? tx > extremeX : tx < extremeX) extremeX = tx;
        }
        const safeMargin = ROAD_W / 2 + 24;
        const hx = extremeX + side * (safeMargin + rx);
        const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), hillMat);
        hill.scale.set(1.15, 0.36 + (Math.abs(hz) % 10) * 0.014, 0.85);
        hill.position.set(hx, -2.5, hz);
        scene.add(hill);
      }
    }

    // SÜREKLİ, EK YERSİZ, SIFIR TAŞMALI YOL ŞERİTLERİ!
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x2c323d, roughness: 0.85, side: THREE.DoubleSide });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xc2c6cd, roughness: 0.9, side: THREE.DoubleSide });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55, roughness: 0.4, side: THREE.DoubleSide });

    scene.add(buildRibbon(18, -ROAD_LEN - 10, 4, roadCenterX, -ROAD_W / 2, ROAD_W / 2, 0.0, asphaltMat));
    scene.add(buildRibbon(18, -ROAD_LEN - 10, 4, roadCenterX, -ROAD_W / 2 - 2.6, -ROAD_W / 2, 0.12, curbMat));
    // Sağ kaldırım benzinlik cebi boyunca AÇIK (z = -238 .. -335 arası kesintisiz geçiş!)
    scene.add(buildRibbon(18, -236, 4, roadCenterX, ROAD_W / 2, ROAD_W / 2 + 2.6, 0.12, curbMat));
    scene.add(buildRibbon(-336, -ROAD_LEN - 10, 4, roadCenterX, ROAD_W / 2, ROAD_W / 2 + 2.6, 0.12, curbMat));
    // Orta sarı çift çizgi + gerçek 3D beton Jersey refüj!
    scene.add(buildRibbon(-22, -ROAD_LEN, 4, roadCenterX, -0.62, -0.40, 0.032, yellowMat));
    scene.add(buildRibbon(-22, -ROAD_LEN, 4, roadCenterX, 0.40, 0.62, 0.032, yellowMat));
    scene.add(buildBarrier3D(-22, -ROAD_LEN, 4, roadCenterX, 0.24, 0.56, barrierMat));
    // Dış beyaz kenar çizgileri
    scene.add(buildRibbon(18, -ROAD_LEN, 4, roadCenterX, -ROAD_W / 2 + 0.35, -ROAD_W / 2 + 0.55, 0.03, whiteMat));
    scene.add(buildRibbon(18, -ROAD_LEN, 4, roadCenterX, ROAD_W / 2 - 0.55, ROAD_W / 2 - 0.35, 0.03, whiteMat));

    // Kesik şerit çizgileri + sokak lambaları + ağaçlar + gerçekçi chevron viraj levhaları
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c22 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x226635 });
    const chevTex = makeChevronTex();
    const chevMat = new THREE.MeshBasicMaterial({ map: chevTex, side: THREE.DoubleSide });

    for (let z = 12; z >= -ROAD_LEN + 12; z -= 8) {
      const cx = roadCenterX(z);
      const yaw = Math.atan2(roadCenterX(z + 4) - roadCenterX(z - 4), 8);

      // Kesik şerit çizgileri
      for (const sx of [-ROAD_W * 0.25, ROAD_W * 0.25]) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 3.6), whiteMat);
        dash.rotation.x = -Math.PI / 2;
        dash.rotation.z = yaw;
        dash.position.set(cx + sx, 0.03, z);
        scene.add(dash);
      }

      // Sokak lambaları (benzinlik giriş-çıkış cebinde sağ taraf boş bırakılır!)
      if (Math.abs(z) % 24 === 0) {
        const side = Math.abs(z) % 48 === 0 ? 1 : -1;
        if (!(side === 1 && z <= -224 && z >= -348)) {
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.8, 6), poleMat);
          lamp.position.set(cx + side * (ROAD_W / 2 + 1.8), 2.9, z);
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.15, 0.24), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
          bulb.position.set(cx + side * (ROAD_W / 2 + 1.35), 5.75, z);
          scene.add(lamp, bulb);
        }
      }

      // Gerçekçi reflektörlü viraj yön okları
      if (Math.abs(roadSlope(z)) > 0.22 && Math.abs(z) % 16 === 0) {
        const outSide = roadSlope(z) > 0 ? -1 : 1;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), poleMat);
        post.position.set(cx + outSide * (ROAD_W / 2 + 1.05), 0.67, z);
        const chev = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.72), chevMat);
        chev.position.set(cx + outSide * (ROAD_W / 2 + 1.05), 1.4, z + 0.06);
        if (outSide === 1) chev.rotation.y = Math.PI;
        scene.add(post, chev);
      }

      // Yol kenarı ağaçları (Ömerli Barajı ve Benzinlik çıkışı açık!)
      if (z < -30 && Math.abs(z) % 16 === 0) {
        for (const side of [-1, 1]) {
          if (side === 1 && z < -310 && z > -460) continue; // Ömerli Barajı manzarası açık!
          if (side === 1 && z <= -220 && z >= -340) continue; // Benzinlik çıkışı açık!
          const tree = new THREE.Group();
          tree.position.set(cx + side * (ROAD_W / 2 + 5.2 + (Math.abs(z) % 4)), 0, z);
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 2.5, 6), trunkMat);
          tr.position.y = 1.25;
          const lf = new THREE.Mesh(new THREE.ConeGeometry(2.0, 5.0, 7), leafMat);
          lf.position.y = 4.1;
          tree.add(tr, lf);
          scene.add(tree);
        }
      }
    }

    // Gerçekçi çelik üst geçit karayolu tabelaları (çift direkli gantry!)
    [
      { z: -95,  code: "D020", t: "SAMANDIRA",     s: "ŞİLE • 35 KM",        bg: "#0f5132" },
      { z: -215, code: "D020", t: "PAŞAKÖY",       s: "ALEMDAĞ ORMANI",      bg: "#0f5132" },
      { z: -380, code: "D020", t: "ÖMERLİ BARAJI", s: "ŞİLE • 18 KM",        bg: "#0f5132" },
      { z: -560, code: "ŞİLE", t: "DARLIK • TEKE", s: "IŞIK ÜNİVERSİTESİ",   bg: "#1e3a8a" }
    ].forEach((sg) => {
      const cx = roadCenterX(sg.z);
      const tex = makeHighwaySign(sg.code, sg.t, sg.s, sg.bg);
      const board = new THREE.Mesh(new THREE.BoxGeometry(9.4, 2.25, 0.22), new THREE.MeshBasicMaterial({ map: tex }));
      board.position.set(cx, 6.2, sg.z);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 3.2, 0.28, 0.32), poleMat);
      beam.position.set(cx, 6.1, sg.z - 0.18);
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.5, 8), poleMat);
      pL.position.set(cx - ROAD_W / 2 - 1.2, 3.25, sg.z - 0.18);
      const pR = pL.clone();
      pR.position.x = cx + ROAD_W / 2 + 1.2;
      scene.add(board, beam, pL, pR);
    });

    // Gerçek Sancaktepe Mahallesi (video 00:04, 00:06, 00:08: krem/bej apartmanlar, sıcak yanan pencereler,
    // bina önü beyaz taş direkli siyah korkuluklu bahçe duvarı, turuncu sokak lambaları, park etmiş beyaz arabalar ve kapalı kasa kamyonet!)
    function makeApartmentTex(baseHex) {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 384;
      const g = c.getContext("2d");
      g.fillStyle = baseHex || "#dfd5c6";
      g.fillRect(0, 0, 256, 384);
      for (let ry = 28; ry < 350; ry += 62) {
        g.fillStyle = "rgba(0,0,0,0.08)";
        g.fillRect(0, ry + 48, 256, 3);
        for (let cx = 22; cx < 230; cx += 56) {
          const lit = ((cx * 3 + ry * 7) % 5 === 0);
          g.fillStyle = lit ? "#ffd580" : "#1f2b3d";
          g.fillRect(cx, ry, 34, 34);
          g.strokeStyle = "#f4f1ea";
          g.lineWidth = 2;
          g.strokeRect(cx, ry, 34, 34);
        }
      }
      return new THREE.CanvasTexture(c);
    }

    function makeApartment(bx, bz, bh, color, hasMarket) {
      const b = new THREE.Group();
      b.position.set(bx, 0, bz);
      const tex = makeApartmentTex("#" + color.toString(16).padStart(6, "0"));
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(7.6, bh, 8.6),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 })
      );
      body.position.y = bh / 2;
      b.add(body);
      // Kiremit/koyu çatı
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(8.0, 0.55, 9.0),
        new THREE.MeshStandardMaterial({ color: 0x5c3626, roughness: 0.88 })
      );
      roof.position.y = bh + 0.27;
      b.add(roof);
      if (hasMarket) {
        const signC = document.createElement("canvas");
        signC.width = 256;
        signC.height = 64;
        const sc = signC.getContext("2d");
        sc.fillStyle = "#b91c1c";
        sc.fillRect(0, 0, 256, 64);
        sc.fillStyle = "#fef08a";
        sc.font = "900 32px sans-serif";
        sc.textAlign = "center";
        sc.fillText("MARKET", 128, 43);
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 4.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signC) }));
        sign.position.set(bx > 0 ? -3.86 : 3.86, 2.5, 0);
        b.add(sign);
      }
      scene.add(b);
    }
    makeApartment(16.6, 5.5, 11.8, 0xe8dfd0, false);
    makeApartment(16.6, -5.5, 10.2, 0xd4c4b4, true);
    makeApartment(16.6, -18.5, 12.4, 0xdfe4ea, false);
    makeApartment(-16.6, 4.0, 11.0, 0xd8cec0, false);
    makeApartment(-16.6, -8.0, 13.0, 0xc7d2de, true);
    makeApartment(-16.6, -21.0, 10.6, 0xe5d8cc, false);

    // Bina önü ikonik beyaz taş duvar + siyah dikey demir korkuluk + merdiven ışık şeridi (video 00:06!)
    const wallCream = new THREE.MeshStandardMaterial({ color: 0xebe6dd, roughness: 0.8 });
    const railDark = new THREE.MeshStandardMaterial({ color: 0x1e2228, metalness: 0.6 });
    const gardenWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 34), wallCream);
    gardenWall.position.set(9.85, 0.45, -3.5);
    scene.add(gardenWall);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 34), railDark);
    topRail.position.set(9.85, 1.48, -3.5);
    scene.add(topRail);
    for (let wz = -20; wz <= 13; wz += 2.2) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.6, 0.42), wallCream);
      post.position.set(9.85, 0.8, wz);
      scene.add(post);
      for (let bz = wz + 0.45; bz < wz + 1.9; bz += 0.35) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.04), railDark);
        bar.position.set(9.85, 1.18, bz);
        scene.add(bar);
      }
    }
    // Kaldırıma sıcak turuncu sokak lambası ışıkları (video 00:04 & 00:08!)
    for (const lz of [8, -4, -18]) {
      const sLight = new THREE.PointLight(0xffb454, 1.8, 22);
      sLight.position.set(8.2, 5.4, lz);
      scene.add(sLight);
      const sLightL = new THREE.PointLight(0xffb454, 1.5, 22);
      sLightL.position.set(-8.2, 5.4, lz - 4);
      scene.add(sLightL);
    }

    // Kaldırım kenarı park etmiş beyaz kargo kamyonu + beyaz minibüs + beyaz sedanlar (yayayken içinden geçilmez!)
    const parkedCarBoxes = [
      { x: 6.2,  z: -6.2,  hw: 1.45, hd: 3.65 } // Beyaz kargo kamyonu
    ];
    const parkedTruck = makeTrafficCar("truck", 0xf4f6f9);
    parkedTruck.position.set(6.2, 0, -6.2);
    parkedTruck.rotation.y = Math.PI;
    scene.add(parkedTruck);
    [
      [-6.2, 6.2, "sedan", 0xf4f5f7],
      [-6.2, 0.4, "van",   0xf1f5f9],
      [-6.2, -6.2, "hatch", 0xe8ecf0],
      [-6.2, -12.6, "jeep", 0x1e2229]
    ].forEach(([px, pz, kind, col]) => {
      const pc = makeTrafficCar(kind, col);
      pc.position.set(px, 0, pz);
      pc.rotation.y = Math.PI;
      scene.add(pc);
      parkedCarBoxes.push({ x: px, z: pz, hw: 1.35, hd: kind === "van" ? 3.05 : 2.6 });
    });

    // Sancaktepe sokağında yürüyen 3 yaya (araba sürerken çarpılabilir!)
    const streetPeds = [
      { x: -1.5, z: -0.2, vx: 1.8, vz: 0, minX: -4.0, maxX: 4.0, role: "student" },
      { x: 8.6,  z: -10.5, vx: 0, vz: 1.5, minZ: -16, maxZ: 6, role: "professor" },
      { x: -8.6, z: -4.0,  vx: 0, vz: -1.6, minZ: -16, maxZ: 7, role: "student" }
    ].map((cfg) => {
      const ch = Game.Characters3D.create(cfg.role);
      ch.root.position.set(cfg.x, Math.abs(cfg.x) > ROAD_W / 2 ? 0.14 : 0, cfg.z);
      scene.add(ch.root);
      return Object.assign(cfg, { ch, hitCd: 0, knockTimer: 0, kvx: 0, kvy: 0, kvz: 0 });
    });

    for (let zx = -6.5; zx <= 6.5; zx += 1.45) {
      const zMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.8), whiteMat);
      zMesh.rotation.x = -Math.PI / 2;
      zMesh.position.set(zx, 0.04, 0.5);
      scene.add(zMesh);
    }

    // Ömerli Barajı gölü (sağda parlak mavi, yolun en sağ noktasından +16m uzakta -> ASLA yola taşmaz!)
    let maxLakeRoadX = roadCenterX(-350);
    for (let lz = -340; lz >= -485; lz -= 8) {
      const lx = roadCenterX(lz);
      if (lx > maxLakeRoadX) maxLakeRoadX = lx;
    }
    const lakeW = 90;
    const lake = new THREE.Mesh(
      new THREE.PlaneGeometry(lakeW, 138),
      new THREE.MeshStandardMaterial({ color: 0x1a78b8, metalness: 0.55, roughness: 0.18 })
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(maxLakeRoadX + ROAD_W / 2 + 16 + lakeW / 2, -0.02, -416);
    scene.add(lake);

    // Birebir Işık Üniversitesi Şile Kampüsü (yolun tam ucunda!)
    const campus = createIsikCampus(-ROAD_LEN);
    campus.position.x = roadCenterX(-ROAD_LEN);
    scene.add(campus);

    // 3D Çarpma kıvılcım & parça havuzu
    const crashSparks = [];
    const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    function spawnCrashSparks(x, y, z, count) {
      const cols = [0xffe066, 0xff7b29, 0xf8fafc, 0xef4444];
      for (let i = 0; i < (count || 18); i++) {
        const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
        m.position.set(x, y, z);
        scene.add(m);
        crashSparks.push({
          m,
          vx: (Math.random() - 0.5) * 14,
          vy: 3.5 + Math.random() * 6.5,
          vz: (Math.random() - 0.5) * 14,
          life: 0.55 + Math.random() * 0.35
        });
      }
    }

    // Gerçekçi trafik filosu (Taksi, SUV/Jeep, Mavi Crossover, Beyaz Minibüs, Kargo Kamyonu, Kırmızı Motosiklet!)
    const traffic = [
      { z: -65,  laneOff: -2.4, dir: 1, spd: 14, kind: "taxi",  color: 0xfacc15 },
      { z: -135, laneOff: -5.4, dir: 1, spd: 17, kind: "jeep",  color: 0x1e2229 },
      { z: -215, laneOff: -2.4, dir: 1, spd: 16, kind: "hatch", color: 0x1d4ed8 },
      { z: -305, laneOff: -5.4, dir: 1, spd: 13, kind: "van",   color: 0xf4f6f9 },
      { z: -405, laneOff: -2.4, dir: 1, spd: 15, kind: "taxi",  color: 0xfacc15 },
      { z: -495, laneOff: -5.4, dir: 1, spd: 12, kind: "truck", color: 0xf4f6f9 },
      { z: -585, laneOff: -2.4, dir: 1, spd: 18, kind: "moto",  color: 0xdc2626 },
      { z: -105, laneOff: 5.2,  dir: -1, spd: 14, kind: "moto",  color: 0xdc2626 },
      { z: -245, laneOff: 5.2,  dir: -1, spd: 12, kind: "suv",   color: 0x2563eb },
      { z: -395, laneOff: 5.2,  dir: -1, spd: 11, kind: "taxi",  color: 0xfacc15 },
      { z: -545, laneOff: 5.2,  dir: -1, spd: 11, kind: "van",   color: 0xf4f6f9 },
      { z: -645, laneOff: 5.2,  dir: -1, spd: 12, kind: "jeep",  color: 0x1e2229 }
    ].map((cfg) => {
      const m = makeTrafficCar(cfg.kind, cfg.color);
      m.position.set(roadCenterX(cfg.z) + cfg.laneOff, 0, cfg.z);
      scene.add(m);
      return Object.assign(cfg, { mesh: m, knockSpin: 0, knockOff: 0, hitCd: 0 });
    });

    const carObj = createMetallicSedan();
    const resumeState = Game.DriveState || null;
    const resuming = !!(resumeState && typeof resumeState.resumeZ === "number");
    carObj.group.position.set(resuming ? roadCenterX(resumeState.resumeZ) + 2.8 : 6.15, 0, resuming ? resumeState.resumeZ : 5.4);
    scene.add(carObj.group);

    // ─── GERÇEK, BİREBİR AYNI, SIFIR GEÇİŞLİ TOTAL BENZİNLİK TESİSİ (OTOYOL KENARINDA!) ───
    const gasCx = GAS_PLATEAU_X;
    const gasOx = gasCx + ROAD_W / 2 + 20.5;
    const gasStation = Game.GasStation ? Game.GasStation.create(scene, gasOx, GAS_Z, { embedded: true }) : null;

    // Güneyden giriş & hemen ilerisinden kuzeye çıkış asfalt bağlantısı!
    const gasApronJoin = new THREE.Mesh(
      new THREE.PlaneGeometry(14.0, 92.0),
      asphaltMat
    );
    gasApronJoin.rotation.x = -Math.PI / 2;
    gasApronJoin.position.set(gasCx + ROAD_W / 2 + 4.8, 0.014, GAS_Z);
    scene.add(gasApronJoin);

    // Giriş (beyaz) ve çıkış (yeşil) zemin okları
    for (let dz = 40; dz >= -40; dz -= 8) {
      const isExit = dz < -12;
      const isEntry = dz > 12;
      if (!isEntry && !isExit) continue;
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 3.6), isExit ? new THREE.MeshBasicMaterial({ color: 0x45ff79 }) : whiteMat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = isExit ? 0.28 : -0.28;
      strip.position.set(gasCx + ROAD_W / 2 + 2.8, 0.036, GAS_Z + dz);
      scene.add(strip);
    }

    const gasExitTex = makeHighwaySign("TOTAL", "BENZİNLİK • WC", "SAĞA DÖN • GİR →", "#b91c1c");
    const gasExitBoard = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.9, 0.22), new THREE.MeshBasicMaterial({ map: gasExitTex }));
    gasExitBoard.position.set(gasCx + ROAD_W / 2 + 6.2, 6.2, GAS_Z + 38);
    const gasExitPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.4, 8), poleMat);
    gasExitPole.position.set(gasCx + ROAD_W / 2 + 9.4, 3.2, GAS_Z + 38);
    scene.add(gasExitBoard, gasExitPole);

    const burak = Game.Characters3D.create("burak");
    burak.setAura(false);
    burak.root.position.set(8.5, 0.14, 5.4);
    burak.root.rotation.y = -Math.PI * 0.5;
    burak.root.visible = !resuming;
    scene.add(burak.root);

    let phase = resuming ? "driving" : "on_foot";
    let time = 0;
    let speed = resuming ? 14 : 0;
    let laneOffset = resuming ? 2.8 : 6.15;
    let lateralVel = 0;
    let carZ = resuming ? resumeState.resumeZ : 5.4;
    let carX = resuming ? roadCenterX(resumeState.resumeZ) + 2.8 : 6.15;
    let carHeading = 0;
    let steerAngle = 0;
    let fuel = (resumeState && typeof resumeState.fuel === "number") ? resumeState.fuel : 58;
    let stepTimer = 0;
    let radioIdx = (resumeState && typeof resumeState.radioIdx === "number") ? resumeState.radioIdx : -1;
    let camMode = (resumeState && typeof resumeState.camMode === "number") ? resumeState.camMode : 0; // 0: Dış Arka, 1: Yakın Takip, 2: İç Açı
    if (resuming) {
      carObj.group.visible = (camMode !== 2);
      if (Game.UI.setCockpitVisible) Game.UI.setCockpitVisible(camMode === 2);
    }
    const CAM_LABELS = ["KAMERA: DIŞ ARKA", "KAMERA: YAKIN TAKİP", "KAMERA: KOKPİT (İÇ AÇI)"];
    let steerAngleDeg = 0;
    let crashWobble = 0;
    let bodyRoll = 0;
    let carPitch = 0;
    let driftSlip = 0;
    let currentGear = 1;
    let currentRpm = 0.2;
    let turbo = 100;
    let enterAnim = 0;
    let makasScore = 0;
    let skidTimer = 0;
    let camFollowX = resuming ? roadCenterX(resumeState.resumeZ) + 2.8 : 6.15;
    let camLookX = resuming ? roadCenterX(resumeState.resumeZ) + 2.8 : 6.15;
    let camFov = 48;
    const skidMarks = [];
    const skidGeo = new THREE.PlaneGeometry(0.28, 1.45);
    const skidMat = new THREE.MeshBasicMaterial({ color: 0x0f1218, transparent: true, opacity: 0.42, depthWrite: false });
    const GEAR_KMH = [0, 22, 44, 68, 94, 120, 146, 175];

    function spawnSkidPair(cx, cz, ang) {
      for (const side of [-0.88, 0.88]) {
        const m = new THREE.Mesh(skidGeo, skidMat.clone());
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = ang;
        const ox = Math.cos(ang) * side;
        const oz = -Math.sin(ang) * side;
        m.position.set(cx + ox, 0.025, cz + oz);
        scene.add(m);
        skidMarks.push({ m, life: 4.5 });
      }
      if (skidMarks.length > 90) {
        const old = skidMarks.shift();
        scene.remove(old.m);
      }
    }

    Game.UI.setPlayMode("explore");
    Game.UI.setDriveHudVisible(true);
    Game.UI.setObjective(
      resuming ? "PAŞAKÖY → ŞİLE (D020)" : "SANCAKTEPE",
      resuming ? "W/S Gaz-Fren • A/D Yön • [C] Kamera • [Shift] TURBO • [R] Radyo" : "Kaldırımdan yürüyüp arabaya [E] ile bin!"
    );

    return {
      scene,
      onAction(type) {
        if (type === "horn") {
          if (phase === "driving") {
            if (Game.Audio.sfxHorn) Game.Audio.sfxHorn();
            if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("BİP BİP!", "#fde047");
            return true;
          }
          return false;
        }
        if (type === "camera") {
          if (phase !== "driving") return false;
          camMode = (camMode + 1) % 3;
          carObj.group.visible = (camMode !== 2);
          if (Game.UI.setCockpitVisible) Game.UI.setCockpitVisible(camMode === 2);
          if (Game.UI.showCombatPopup) Game.UI.showCombatPopup(CAM_LABELS[camMode], "#fde047");
          return true;
        }
        if (type === "radio") {
          if (phase !== "driving") return false;
          const tracks = (Game.Config && Game.Config.RADIO_TRACKS) || [];
          radioIdx = radioIdx + 1;
          if (radioIdx >= tracks.length) radioIdx = -1;
          const title = Game.Audio.playRadioTrack ? Game.Audio.playRadioTrack(radioIdx) : (radioIdx >= 0 ? tracks[radioIdx].title : "RADYO KAPALI");
          const ckRad = document.getElementById("ck-radio-title");
          if (ckRad) ckRad.textContent = title;
          if (Game.UI.showCombatPopup) {
            Game.UI.showCombatPopup(radioIdx >= 0 ? `♪ ${title}` : "RADYO KAPALI", "#38bdf8");
          }
          return true;
        }
        if (type === "interact") {
          if (phase === "on_foot") {
            const dist = Math.hypot(burak.root.position.x - carObj.group.position.x, burak.root.position.z - carObj.group.position.z);
            if (dist < 4.2) {
              phase = "entering_car";
              enterAnim = 0;
              if (Game.Audio.sfxCarDoor) Game.Audio.sfxCarDoor();
              Game.UI.setInteractPrompt(null);
              Game.UI.setObjective("ARABAYA BİNİLİYOR...", "Kapı açılıyor...");
              return true;
            }
          } else if (phase === "gas_foot" && gasStation) {
            const bl = gasStation.toLocal(burak.root.position.x, burak.root.position.z);
            const cl = gasStation.toLocal(carObj.group.position.x, carObj.group.position.z);
            const act = gasStation.nearestAction(bl.x, bl.z, cl.x, cl.z, fuel);
            if (act && act.key === "car") {
              phase = "driving";
              burak.root.visible = false;
              carObj.group.visible = (camMode !== 2);
              if (Game.UI.setCockpitVisible) Game.UI.setCockpitVisible(camMode === 2);
              Game.UI.setDriveHudVisible(true);
              if (Game.Audio.sfxCarDoor) Game.Audio.sfxCarDoor();
              return true;
            }
            return gasStation.handleInteract(act, fuel);
          } else if (phase === "driving" && gasStation && laneOffset > ROAD_W / 2 + 2.0 && carZ <= -255 && carZ >= -328 && Math.abs(speed) < 8) {
            // SIFIR SAHNE GEÇİŞİ: İstasyonun içinde arabadan direkt kapı hizasında in!
            phase = "gas_foot";
            speed = 0;
            burak.root.position.set(
              carObj.group.position.x - Math.cos(carHeading) * 1.5,
              0,
              carObj.group.position.z + Math.sin(carHeading) * 1.5
            );
            burak.root.rotation.y = carHeading + Math.PI * 0.5;
            burak.root.visible = true;
            carObj.group.visible = true;
            if (Game.UI.setCockpitVisible) Game.UI.setCockpitVisible(false);
            Game.UI.setDriveHudVisible(false);
            if (Game.Audio.sfxCarDoor) Game.Audio.sfxCarDoor();
            if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
            return true;
          } else if (carZ <= -ROAD_LEN + 42) {
            Game.DriveState = null;
            Game.UI.setDriveHudVisible(false);
            Game.Audio.stopDudu();
            if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
            Game.Engine3D.goToScene("campus_arrival");
            return true;
          }
        }
        return false;
      },
      update(dt, camera) {
        time += dt;
        const mv = Game.Input.getMoveVector();

        // Trafik arabaları kendi şeritlerinde akar (tekerlek dönüşü + çarpma savrulma!)
        traffic.forEach((tc) => {
          tc.hitCd = Math.max(0, tc.hitCd - dt);
          tc.nearMissCd = Math.max(0, (tc.nearMissCd || 0) - dt);
          tc.knockOff *= Math.pow(0.1, dt);
          tc.knockSpin *= Math.pow(0.08, dt);
          tc.z += tc.dir * tc.spd * dt;
          if (tc.dir === 1 && tc.z > carZ + 30) tc.z = carZ - 260 - Math.random() * 80;
          if (tc.dir === -1 && tc.z < -ROAD_LEN + 18) tc.z = -24;
          const tx = roadCenterX(tc.z) + tc.laneOff + tc.knockOff;
          tc.mesh.position.set(tx, 0, tc.z);
          const yaw = Math.atan2(roadCenterX(tc.z + 4) - roadCenterX(tc.z - 4), 8);
          tc.mesh.rotation.y = (tc.dir === 1 ? Math.PI : 0) + yaw + tc.knockSpin;
          if (tc.mesh.userData.wheels) {
            tc.mesh.userData.wheels.forEach((w) => (w.rotation.x -= tc.spd * dt * 2.1));
          }
          if (tc.mesh.userData.tailMat) {
            tc.mesh.userData.tailMat.emissiveIntensity = tc.hitCd > 0 ? 3.5 : 0.85;
          }
        });

        // Çarpma kıvılcım/parça fiziği güncelleme
        for (let i = crashSparks.length - 1; i >= 0; i--) {
          const sp = crashSparks[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            scene.remove(sp.m);
            crashSparks.splice(i, 1);
            continue;
          }
          sp.vy -= 18 * dt;
          sp.m.position.x += sp.vx * dt;
          sp.m.position.y = Math.max(0.06, sp.m.position.y + sp.vy * dt);
          sp.m.position.z += sp.vz * dt;
          sp.m.rotation.x += dt * 10;
          sp.m.rotation.y += dt * 8;
        }

        // Sancaktepe yayaları yürüyüş & çarpışma sonrası kalkış animasyonu
        streetPeds.forEach((p) => {
          p.hitCd = Math.max(0, p.hitCd - dt);
          if (p.knockTimer > 0) {
            p.knockTimer -= dt;
            if (p.knockTimer > 1.8) {
              p.kvy -= 18 * dt;
              p.ch.root.position.x += p.kvx * dt;
              p.ch.root.position.z += p.kvz * dt;
              p.ch.root.position.y = Math.max(0, p.ch.root.position.y + p.kvy * dt);
              if (p.ch.root.position.y === 0) { p.kvx *= 0.65; p.kvz *= 0.65; }
            }
            p.ch.animate(dt, { time, fainted: true });
            if (p.knockTimer <= 0) {
              p.ch.root.position.set(p.x, Math.abs(p.x) > ROAD_W / 2 ? 0.14 : 0, p.z);
              p.ch.root.rotation.z = 0;
            }
          } else {
            p.x += p.vx * dt;
            p.z += p.vz * dt;
            if (p.vx && (p.x < p.minX || p.x > p.maxX)) p.vx *= -1;
            if (p.vz && (p.z < p.minZ || p.z > p.maxZ)) p.vz *= -1;
            p.ch.root.position.set(p.x, Math.abs(p.x) > ROAD_W / 2 ? 0.14 : 0, p.z);
            p.ch.root.rotation.y = Math.atan2(p.vx, p.vz);
            p.ch.animate(dt, { time, speed: Math.hypot(p.vx, p.vz) });
          }
        });

        if (phase === "on_foot") {
          let spd = 0;
          if (mv.x !== 0 || mv.y !== 0) {
            spd = 4.9;
            const prevX = burak.root.position.x;
            const prevZ = burak.root.position.z;
            const tryX = Math.max(-8.5, Math.min(9.6, prevX + mv.x * spd * dt));
            const tryZ = Math.max(-8, Math.min(11, prevZ + mv.y * spd * dt));
            const hitsAnyCar = (px, pz) => {
              if (Math.abs(px - carObj.group.position.x) < 1.3 && Math.abs(pz - carObj.group.position.z) < 2.6) return true;
              for (let i = 0; i < parkedCarBoxes.length; i++) {
                const b = parkedCarBoxes[i];
                if (Math.abs(px - b.x) < b.hw && Math.abs(pz - b.z) < b.hd) return true;
              }
              return false;
            };
            let nx = tryX;
            let nz = tryZ;
            if (hitsAnyCar(nx, prevZ)) nx = prevX;
            if (hitsAnyCar(nx, nz)) nz = prevZ;
            burak.root.position.x = nx;
            burak.root.position.z = nz;
            burak.root.rotation.y = Math.atan2(mv.x, mv.y);
          }
          burak.root.position.y = Math.abs(burak.root.position.x) > ROAD_W / 2 ? 0.14 : 0;
          burak.animate(dt, { time, speed: spd });
          if (spd > 0.5) {
            stepTimer -= dt;
            if (stepTimer <= 0) {
              stepTimer = 0.31;
              Game.Audio.sfxStep();
            }
          }
          if (Game.Audio.updateEngineSound) Game.Audio.updateEngineSound(0, false);

          const distToCar = Math.hypot(burak.root.position.x - carObj.group.position.x, burak.root.position.z - carObj.group.position.z);
          Game.UI.setInteractPrompt(distToCar < 4.2 ? "E" : null, "Kapıyı Aç ve Arabaya Bin");

          camera.position.lerp(new THREE.Vector3(burak.root.position.x + 1.8, 4.4, burak.root.position.z + 8.8), Math.min(1, dt * 5));
          camera.lookAt(burak.root.position.x - 1.2, 1.2, burak.root.position.z - 1.2);
          drawMiniMap(0);
          document.getElementById("gps-speed").textContent = "0 km/h";
          document.getElementById("gps-dist").textContent = "Sancaktepe • Arabaya bin!";
          return;
        }

        // Kapı açılma -> koltuğa geçme -> kapı kapanma animasyonu!
        if (phase === "entering_car") {
          enterAnim += dt;
          const doorPivot = carObj.group.userData.driverDoorPivot;
          const doorX = carObj.group.position.x - 1.75;
          const doorZ = carObj.group.position.z - 0.15;
          if (enterAnim < 0.7) {
            const p = enterAnim / 0.7;
            if (doorPivot) doorPivot.rotation.y = -p * 1.12;
            burak.root.position.x += (doorX - burak.root.position.x) * Math.min(1, dt * 6);
            burak.root.position.z += (doorZ - burak.root.position.z) * Math.min(1, dt * 6);
            burak.root.rotation.y = Math.PI * 0.5;
            burak.animate(dt, { time, speed: 3.4 });
          } else if (enterAnim < 1.35) {
            const p = (enterAnim - 0.7) / 0.65;
            if (doorPivot) doorPivot.rotation.y = -1.12;
            burak.root.position.x += (carObj.group.position.x - 0.35 - burak.root.position.x) * Math.min(1, dt * 7);
            burak.root.position.y = Math.sin(p * Math.PI) * 0.15;
            burak.animate(dt, { time, sitting: p > 0.45 });
            if (p > 0.78) burak.root.visible = false;
          } else if (enterAnim < 1.85) {
            const p = (enterAnim - 1.35) / 0.5;
            if (doorPivot) doorPivot.rotation.y = -1.12 * (1 - p);
          } else {
            if (doorPivot) doorPivot.rotation.y = 0;
            phase = "driving";
            Game.UI.setObjective("SANCAKTEPE → ŞİLE (D020)", "W/S Gaz-Fren • A/D Yön • [C] Kamera • [Shift] TURBO • [H] Korna • [R] Radyo");
          }
          camera.position.lerp(new THREE.Vector3(carObj.group.position.x - 4.8, 3.3, carObj.group.position.z + 5.8), Math.min(1, dt * 4));
          camera.lookAt(carObj.group.position.x, 1.0, carObj.group.position.z);
          return;
        }

        // Benzinlik NPC'leri, otomatik kapılar ve yakıt dolumu her karede canlı!
        if (gasStation) {
          fuel = gasStation.tickRefuel(dt, fuel);
          const refPos = phase === "gas_foot" ? burak.root.position : carObj.group.position;
          const refLoc = gasStation.toLocal(refPos.x, refPos.z);
          gasStation.updateNpcAndDoors(dt, time, refLoc.x, refLoc.z);
          const inMarket = phase === "gas_foot" && refLoc.z < gasStation.SHOP_FRONT_Z + 0.55;
          const nearCan = (Math.abs(refPos.z - GAS_Z) < 18 && refPos.x > gasCx + ROAD_W / 2 + 2.0) || inMarket;
          gasStation.setExteriorVisibility(inMarket, nearCan);
        }

        // ─── BENZİNLİKTE YAYA DOLAŞIM (KAMERA-BAĞIMLI WASD — W İLERİ, D SAĞ, A SOL, S GERİ!) ───
        if (phase === "gas_foot" && gasStation) {
          if (gasStation.tickWcAnim(dt, time, burak)) {
            const wp = gasStation.toWorld(8.6, -13.0);
            const wcCam = gasStation.toWorld(9.1, -5.0);
            camera.position.lerp(new THREE.Vector3(wcCam.x, 6.8, wcCam.z), Math.min(1, dt * 5));
            camera.lookAt(wp.x, 0.9, wp.z);
            return;
          }
          const blNow = gasStation.toLocal(burak.root.position.x, burak.root.position.z);
          const insideShopNow = blNow.z < gasStation.SHOP_FRONT_Z + 0.55;

          // Hem dışarıda hem market içinde AYNI kamera ekseni (+X ileri, +Z sağ!) -> kapıda yön ASLA ters dönmez!
          const isSpr = Game.Input.isBoosting && Game.Input.isBoosting();
          let spd = 0;
          if (mv.x !== 0 || mv.y !== 0) {
            spd = isSpr ? 8.8 : 5.2;
            // Kamera ileri = (+1, 0), kamera sağ = (0, +1) -> W=+X (markete/ileri), S=-X (otoyola/geri), D=+Z (sağa/WC), A=-Z (sola/reyon)
            const moveWx = -mv.y;
            const moveWz = mv.x;
            const prevL = gasStation.toLocal(burak.root.position.x, burak.root.position.z);
            const nextW = {
              x: burak.root.position.x + moveWx * spd * dt,
              z: burak.root.position.z + moveWz * spd * dt
            };
            const nextL = gasStation.toLocal(nextW.x, nextW.z);
            const carLoc = gasStation.toLocal(carObj.group.position.x, carObj.group.position.z);
            const clampedL = gasStation.clampWalk(prevL.x, prevL.z, nextL.x, nextL.z, carLoc.x, carLoc.z);
            const clampedW = gasStation.toWorld(clampedL.x, clampedL.z);
            burak.root.position.x = clampedW.x;
            burak.root.position.z = clampedW.z;

            // Yumuşak yön dönüşü (ani sıçrama yok!)
            const targetYaw = Math.atan2(moveWx, moveWz);
            let dYaw = targetYaw - burak.root.rotation.y;
            while (dYaw > Math.PI) dYaw -= Math.PI * 2;
            while (dYaw < -Math.PI) dYaw += Math.PI * 2;
            burak.root.rotation.y += dYaw * Math.min(1, dt * 13);

            stepTimer -= dt;
            if (stepTimer <= 0) {
              stepTimer = isSpr ? 0.21 : 0.32;
              Game.Audio.sfxStep();
            }
          }
          burak.animate(dt, { time, speed: spd, dashing: isSpr && spd > 0.5 });
          const bl = gasStation.toLocal(burak.root.position.x, burak.root.position.z);
          const cl = gasStation.toLocal(carObj.group.position.x, carObj.group.position.z);
          const insideShop = bl.z < gasStation.SHOP_FRONT_Z + 0.55;
          const act = gasStation.nearestAction(bl.x, bl.z, cl.x, cl.z, fuel);
          Game.UI.setInteractPrompt(act ? "E" : null, act ? act.label : "");
          const bagTxt = gasStation.cartTotal() > 0 ? ` • Ödenecek: ${gasStation.cartTotal()} TL` : "";
          Game.UI.setObjective(
            "TOTAL BENZİNLİK • PAŞAKÖY",
            `Yakıt: %${Math.round(fuel)} • Bakiye: ${gasStation.getCardBalance()} TL • [Shift] Koş • [E] Etkileşim${bagTxt}`
          );
          if (insideShop || insideShopNow) {
            const camW = gasStation.toWorld(bl.x, bl.z + 6.4);
            const lookW = gasStation.toWorld(bl.x, bl.z - 1.6);
            camera.position.lerp(new THREE.Vector3(camW.x, 6.9, camW.z), Math.min(1, dt * 5.6));
            camera.lookAt(lookW.x, 0.7, lookW.z);
          } else {
            // Dışarıda da tam otoyoldan markete bakan tutarlı (+X) omuz üstü kamera!
            camera.position.lerp(new THREE.Vector3(burak.root.position.x - 8.2, 3.6, burak.root.position.z), Math.min(1, dt * 5.6));
            camera.lookAt(burak.root.position.x + 2.2, 1.3, burak.root.position.z);
          }
          return;
        }

        // ─── ARABA SÜRÜŞ MODU (GERÇEK BICYCLE / ACKERMAN FİZİĞİ — SIFIR YAN YAN GİTME!) ───
        const inGasZone = carZ <= -234 && carZ >= -354;
        const inGasApron = inGasZone && (carX - roadCenterX(carZ)) > ROAD_W / 2 + 0.8;
        const isBoosting = Game.Input.isBoosting && Game.Input.isBoosting() && mv.y <= 0 && turbo > 4 && speed > 1.5 && !inGasApron;
        if (isBoosting) turbo = Math.max(0, turbo - dt * 30);
        else turbo = Math.min(100, turbo + dt * 11);
        const topSpeed = isBoosting ? 58 : (inGasApron ? 16 : 45);
        const kmh = Math.abs(speed) * 3.6;

        // İvmelenme / Fren / HER YERDE doğal geri vites (S)!
        const minSpeed = -8.5;
        const accelCurve = (isBoosting ? 36.0 : 20.5) * (1 - Math.min(0.6, Math.max(0, speed) / (topSpeed + 12)));
        let targetAccel;
        if (isBoosting) targetAccel = accelCurve;
        else if (mv.y < 0) targetAccel = speed < 0 ? 24 : accelCurve;
        else if (mv.y > 0) targetAccel = speed > 0.35 ? -(22 + speed * 0.5) : -10.5;
        else targetAccel = -Math.sign(speed) * (Math.abs(speed) < 0.25 ? Math.abs(speed) / Math.max(dt, 0.016) : 3.2 + Math.abs(speed) * 0.09);
        speed = Math.max(minSpeed, Math.min(topSpeed, speed + targetAccel * dt));

        // Ön teker direksiyon açısı (hıza duyarlı, bırakınca kendini toplar!)
        const maxSteer = inGasApron ? 0.58 : (0.34 / (1 + Math.abs(speed) * 0.036));
        const targetSteer = -mv.x * maxSteer;
        steerAngle += (targetSteer - steerAngle) * Math.min(1, dt * (Math.abs(mv.x) > 0.05 ? 7.8 : 9.8));

        // Gerçek dingil mesafesi dönüş denklemi: omega = (v / L) * tan(steer)
        const WHEELBASE = 2.85;
        const turnRate = (speed / WHEELBASE) * Math.tan(steerAngle);
        carHeading += turnRate * dt;

        // Otoyolda direksiyon bırakıldığında hafif yol açısı hizalaması (istasyon içinde tamamen serbest!)
        const roadAngle = Math.atan2(roadCenterX(carZ + 5) - roadCenterX(carZ - 5), 10);
        if (!inGasApron && Math.abs(mv.x) < 0.05 && speed > 4) {
          let diff = roadAngle - carHeading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          carHeading += diff * Math.min(1, dt * 1.8);
        }
        // Aşırı ters dönmeyi sadece otoyolda sınırla (istasyonda rahat manevra!)
        if (!inGasApron) {
          let rel = carHeading - roadAngle;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          if (rel > 0.92) carHeading = roadAngle + 0.92;
          if (rel < -0.92) carHeading = roadAngle - 0.92;
        }

        // Araç DAİMA BURNUNUN baktığı yönde ilerler!
        const prevCarX = carX;
        const prevCarZ = carZ;
        carX -= Math.sin(carHeading) * speed * dt;
        carZ -= Math.cos(carHeading) * speed * dt;

        // Sancaktepe park etmiş araçlar (kamyonet + soldaki 4 araç) ARABA çarpışması!
        for (let i = 0; i < parkedCarBoxes.length; i++) {
          const b = parkedCarBoxes[i];
          if (Math.abs(carX - b.x) < b.hw + 0.95 && Math.abs(carZ - b.z) < b.hd + 0.95) {
            if (Math.abs(carX - b.x) < b.hw + 0.95 && Math.abs(prevCarZ - b.z) >= b.hd + 0.95) carZ = prevCarZ;
            else carX = prevCarX;
            if (Math.abs(speed) > 2.5) {
              speed *= -0.22;
              spawnCrashSparks((carX + b.x) * 0.5, 0.7, (carZ + b.z) * 0.5, 12);
              if (Game.Audio.sfxShield) Game.Audio.sfxShield();
              Game.Engine3D.shake(0.24, 0.16);
            } else {
              speed = 0;
            }
          }
        }

        // Benzinlik TÜM katı nesneler (4 pompa adası, qpet binası, park araçları, totem, peyzaj!) ARABA çarpışması!
        if (gasStation && gasStation.resolveCarCollision && carZ <= -230 && carZ >= -355) {
          const col = gasStation.resolveCarCollision(prevCarX, prevCarZ, carX, carZ);
          if (col.hit) {
            carX = col.x;
            carZ = col.z;
            if (Math.abs(speed) > 2.2) {
              speed *= -0.2;
              crashWobble = (Math.random() > 0.5 ? 1 : -1) * 0.16;
              spawnCrashSparks(carX, 0.65, carZ, 10);
              if (Game.Audio.sfxShield) Game.Audio.sfxShield();
              Game.Engine3D.shake(0.24, 0.14);
            } else {
              speed = 0;
            }
          }
        }

        // Otoyol çıkış tabela direği çarpışması
        const gasPoleX = gasCx + ROAD_W / 2 + 9.4;
        const gasPoleZ = GAS_Z + 38;
        if (Math.hypot(carX - gasPoleX, carZ - gasPoleZ) < 1.35) {
          carX = prevCarX; carZ = prevCarZ;
          speed *= -0.2;
          if (Game.Audio.sfxShield) Game.Audio.sfxShield();
        }

        laneOffset = carX - roadCenterX(carZ);
        lateralVel = -Math.sin(carHeading - roadAngle) * speed;

        if (carObj.group.userData.turboFlames) {
          carObj.group.userData.turboFlames.forEach((fm) => {
            fm.visible = isBoosting;
            if (isBoosting) fm.scale.set(1, 0.85 + Math.random() * 0.55, 1);
          });
        }
        if (Game.Audio.updateTurboSound) Game.Audio.updateTurboSound(isBoosting);

        // DSG 1..7 vites & devir hesaplama
        let g = 1;
        for (let i = 1; i <= 7; i++) {
          if (kmh >= GEAR_KMH[i - 1] - (i === currentGear ? 4 : 0)) g = i;
        }
        currentGear = Math.max(1, Math.min(7, g));
        const gLow = GEAR_KMH[currentGear - 1];
        const gHigh = GEAR_KMH[currentGear];
        const rawRpm = (kmh - gLow) / Math.max(12, gHigh - gLow);
        currentRpm += ((0.22 + Math.max(0, Math.min(1, rawRpm)) * 0.74) - currentRpm) * Math.min(1, dt * 8.0);

        // Orta 3D beton bariyer (z <= -22) çarpışma engeli — hangi şeritteysen o tarafta kalır, sürtünerek seker!
        if (carZ <= -22) {
          const prevLaneOff = prevCarX - roadCenterX(prevCarZ);
          const BARRIER_PAD = 1.24; // bariyer yarı genişliği (0.24) + araç yarı genişliği (~1.0)
          if (Math.abs(laneOffset) < BARRIER_PAD) {
            const side = prevLaneOff >= 0 ? 1 : -1;
            laneOffset = side * BARRIER_PAD;
            carX = roadCenterX(carZ) + laneOffset;
            carHeading += (roadAngle - carHeading) * 0.42;
            if (Math.abs(speed) > 4) {
              speed *= 0.9;
              crashWobble = side * 0.16;
              spawnCrashSparks(carX - side * 0.95, 0.48, carZ, 6);
              if (Game.Audio.sfxShield) Game.Audio.sfxShield();
              Game.Engine3D.shake(0.18, 0.12);
            }
          }
        }

        // Kaldırım / bariyer çarpma kıvılcımı (Benzinlik alanında sağ sınır istasyon genişliğine açılır!)
        const leftLimit = -(ROAD_W / 2 - 1.25);
        const rightLimit = inGasZone ? (ROAD_W / 2 + 23.0) : (ROAD_W / 2 - 1.25);
        if (laneOffset < leftLimit || laneOffset > rightLimit) {
          const side = laneOffset < leftLimit ? -1 : 1;
          laneOffset = side < 0 ? leftLimit : rightLimit;
          carX = roadCenterX(carZ) + laneOffset;
          if (!inGasApron) carHeading += (roadAngle - carHeading) * 0.45;
          if (Math.abs(speed) > 8) {
            speed *= 0.84;
            crashWobble = -side * 0.22;
            spawnCrashSparks(carX + side * 0.9, 0.55, carZ, 8);
            if (Game.Audio.sfxShield) Game.Audio.sfxShield();
            Game.Engine3D.shake(0.22, 0.14);
          }
        }
        // Ödenmemiş yakıt veya market sepetiyle benzinlikten çıkmaya çalışırsa engelle!
        if (gasStation && gasStation.cartTotal() > 0 && carZ < GAS_Z - 26 && laneOffset > ROAD_W / 2 + 1.0) {
          carZ = GAS_Z - 25.5;
          speed = 0;
          if (Game.UI.showCombatPopup) Game.UI.showCombatPopup(`ÖNCE KASADA KARTLA ÖDE! (${gasStation.cartTotal()} TL)`, "#ff6b6b");
        }

        traffic.forEach((tc) => {
          const dz = Math.abs(carZ - tc.z);
          const dxLane = Math.abs(laneOffset - (tc.laneOff + tc.knockOff));
          if (tc.hitCd <= 0 && dz < 4.15 && dxLane < 1.92) {
            tc.hitCd = 0.75;
            tc.nearMissCd = 2.0;
            const push = laneOffset >= tc.laneOff ? 1 : -1;
            tc.knockOff = -push * 1.45;
            tc.knockSpin = push * 0.42;
            carX += push * 0.9;
            laneOffset = carX - roadCenterX(carZ);
            speed = Math.max(4, speed * 0.52);
            crashWobble = push * 0.34;
            spawnCrashSparks((carX + tc.mesh.position.x) / 2, 0.8, (carZ + tc.z) / 2, 22);
            if (Game.Audio.sfxHit) Game.Audio.sfxHit();
            Game.Engine3D.hitStop(0.05);
            Game.Engine3D.shake(0.42, 0.28);
            Game.UI.setObjective("ÇARPTIN!", "Dikkatli sür! Şerit değiştirerek Işık Üniversitesi'ne ulaş.");
          } else if (tc.hitCd <= 0 && tc.nearMissCd <= 0 && speed > 14 && dz < 4.3 && dxLane >= 1.92 && dxLane < 3.45) {
            tc.nearMissCd = 3.5;
            makasScore += 50;
            camFov = Math.min(65, camFov + 2.8);
            if (Game.Audio.sfxNearMiss) Game.Audio.sfxNearMiss();
            if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("+50 MAKAS!", "#45ff79");
            Game.Engine3D.shake(0.14, 0.14);
          }
        });

        // Araç vs Yayalar & Benzinlik NPC'leri (komik çarpma/savrulma fiziği!)
        if (gasStation && gasStation.hitNpcByCar && gasStation.hitNpcByCar(carX, carZ, speed)) {
          speed *= 0.78;
          if (Game.Audio.sfxHit) Game.Audio.sfxHit();
          Game.Engine3D.hitStop(0.035);
          Game.Engine3D.shake(0.28, 0.2);
          if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("HOP! DİKKAT ET!", "#ff8c52");
        }
        streetPeds.forEach((p) => {
          if (p.hitCd > 0 || Math.abs(speed) < 2.2) return;
          if (Math.hypot(carX - p.ch.root.position.x, carZ - p.ch.root.position.z) < 2.15) {
            p.hitCd = 1.6;
            p.knockTimer = 3.2;
            const dx = p.ch.root.position.x - carX;
            const dz = p.ch.root.position.z - carZ;
            const len = Math.max(0.2, Math.hypot(dx, dz));
            const push = Math.min(13, 6.0 + Math.abs(speed) * 0.55);
            p.kvx = (dx / len) * push;
            p.kvz = (dz / len) * push;
            p.kvy = 6.2;
            speed *= 0.8;
            if (Game.Audio.sfxHit) Game.Audio.sfxHit();
            Game.Engine3D.hitStop(0.04);
            Game.Engine3D.shake(0.3, 0.2);
            if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("YAYAYA ÇARPTIN!", "#ff6b6b");
          }
        });

        crashWobble *= Math.pow(0.05, dt);
        const isBraking = mv.y > 0 && speed >= 0;
        const isDrifting = (isBraking && speed > 9) || (Math.abs(steerAngle) > 0.16 && speed > 21);
        const targetSlip = isDrifting && Math.abs(mv.x) > 0.1 ? -mv.x * 0.12 : 0;
        driftSlip += (targetSlip - driftSlip) * Math.min(1, dt * 6.5);

        const targetRoll = (steerAngle * Math.min(1, Math.abs(speed) / 14)) * 0.18;
        bodyRoll += (targetRoll - bodyRoll) * Math.min(1, dt * 7.8);
        const targetPitch = isBraking && speed > 1.5 ? -0.032 : mv.y < 0 && speed < 38 ? 0.022 : 0;
        carPitch += (targetPitch - carPitch) * Math.min(1, dt * 7.0);

        const carYaw = carHeading + driftSlip + crashWobble * 0.45;
        carObj.group.position.set(carX, 0, carZ);
        carObj.group.rotation.y = carYaw;
        carObj.group.rotation.z = bodyRoll + crashWobble * 0.35;
        carObj.group.rotation.x = carPitch;
        carObj.tailMat.emissiveIntensity = isBraking ? 4.4 : 1.05;
        if (carObj.group.userData.brakeLight) {
          carObj.group.userData.brakeLight.intensity = isBraking ? 3.5 : 0.45;
        }
        carObj.wheels.forEach((w, wi) => {
          w.rotation.x -= speed * dt * 2.65;
          if (wi < 2) w.rotation.y = steerAngle;
        });

        // Fren veya drift sırasında arka lastik izleri & lastik sesi!
        if (isDrifting && speed > 8) {
          skidTimer -= dt;
          if (skidTimer <= 0) {
            skidTimer = 0.045;
            spawnSkidPair(carX + Math.sin(carYaw) * 1.4, carZ + Math.cos(carYaw) * 1.4, carYaw);
          }
          if (Game.Audio.updateTireSound) Game.Audio.updateTireSound(isBraking ? 0.9 : 0.62);
        } else {
          if (Game.Audio.updateTireSound) Game.Audio.updateTireSound(0);
        }
        for (let si = skidMarks.length - 1; si >= 0; si--) {
          skidMarks[si].life -= dt;
          if (skidMarks[si].life <= 0) {
            scene.remove(skidMarks[si].m);
            skidMarks.splice(si, 1);
          } else {
            skidMarks[si].m.material.opacity = Math.min(0.42, skidMarks[si].life * 0.14);
          }
        }

        if (Game.Audio.updateEngineSound) Game.Audio.updateEngineSound(Math.abs(speed), true, currentRpm, currentGear);

        const hiShake = (kmh > 95 ? ((kmh - 95) / 70) * 0.055 : 0) + (isBoosting ? 0.07 : 0);
        // 3 Kamera Modu ([C]): Dış Arka / Yakın Takip / İç Açı — ARACIN GERÇEK BURUN AÇISINI takip eder!
        carObj.group.visible = (camMode !== 2);
        const fwdX = -Math.sin(carHeading);
        const fwdZ = -Math.cos(carHeading);
        if (camMode === 2) {
          camera.fov = 58 + (isBoosting ? 5 : 0);
          camera.updateProjectionMatrix();
          camera.position.set(
            carX + fwdX * 0.55 + (hiShake ? (Math.random() - 0.5) * hiShake * 0.5 : 0),
            1.42 + (hiShake ? (Math.random() - 0.5) * hiShake * 0.4 : 0),
            carZ + fwdZ * 0.55
          );
          camera.lookAt(
            carX + fwdX * 26,
            0.96,
            carZ + fwdZ * 26
          );
        } else if (camMode === 1) {
          const targetFov = 50 + Math.max(0, (kmh - 30) / 130) * 14 + (isBoosting ? 7 : 0);
          camFov += (targetFov - camFov) * Math.min(1, dt * 5.0);
          camera.fov = camFov;
          camera.updateProjectionMatrix();
          const wantX = carX - fwdX * (6.2 - Math.min(0.5, Math.abs(speed) / 55));
          const wantZ = carZ - fwdZ * (6.2 - Math.min(0.5, Math.abs(speed) / 55));
          camFollowX += (wantX - camFollowX) * Math.min(1, dt * 6.5);
          camLookX += ((carX + fwdX * 10) - camLookX) * Math.min(1, dt * 7.0);
          camera.position.set(
            camFollowX + (hiShake ? (Math.random() - 0.5) * hiShake : 0),
            2.35 + (hiShake ? (Math.random() - 0.5) * hiShake : 0),
            camera.position.z + (wantZ - camera.position.z) * Math.min(1, dt * 6.5)
          );
          camera.lookAt(camLookX, 1.05, carZ + fwdZ * 10);
        } else {
          const targetFov = 48 + Math.max(0, (kmh - 30) / 130) * 15 + (isBoosting ? 7 : 0);
          camFov += (targetFov - camFov) * Math.min(1, dt * 5.0);
          camera.fov = camFov;
          camera.updateProjectionMatrix();
          const dBack = inGasApron ? 8.6 : (9.8 - Math.min(0.6, Math.abs(speed) / 52));
          const wantX = carX - fwdX * dBack;
          const wantZ = carZ - fwdZ * dBack;
          camFollowX += (wantX - camFollowX) * Math.min(1, dt * 6.2);
          camLookX += ((carX + fwdX * 9.5) - camLookX) * Math.min(1, dt * 6.8);
          camera.position.set(
            camFollowX + (hiShake ? (Math.random() - 0.5) * hiShake : 0),
            (inGasApron ? 3.2 : 3.65) + (hiShake ? (Math.random() - 0.5) * hiShake : 0),
            camera.position.z + (wantZ - camera.position.z) * Math.min(1, dt * 6.2)
          );
          camera.lookAt(camLookX, 1.05, carZ + fwdZ * 9.5);
        }

        const progress = Math.max(0, Math.min(1, (4.5 - carZ) / ROAD_LEN));
        const kmLeft = Math.max(0, (1 - progress) * 42);
        const curWp = WAYPOINTS.reduce((acc, wp) => (progress * 42 >= wp.km ? wp : acc), WAYPOINTS[0]);

        // Passat Trendline kokpit göstergelerini canlı güncelle!
        const gearLabel = speed < -0.25 ? "R" : `D${currentGear}`;
        if (camMode === 2) {
          const targetSteer = mv.x * 78 + (driftSlip * -120);
          steerAngleDeg += (targetSteer - steerAngleDeg) * Math.min(1, dt * 10);
          const wheelEl = document.getElementById("ck-wheel");
          if (wheelEl) wheelEl.style.transform = `rotate(${steerAngleDeg.toFixed(1)}deg)`;
          const rpmDeg = -125 + Math.max(0, Math.min(1, currentRpm)) * 250;
          const spdDeg = -125 + Math.max(0, Math.min(1, kmh / 260)) * 250;
          const rpmEl = document.getElementById("ck-rpm-needle");
          const spdEl = document.getElementById("ck-spd-needle");
          if (rpmEl) rpmEl.setAttribute("transform", `rotate(${rpmDeg.toFixed(1)} 70 70)`);
          if (spdEl) spdEl.setAttribute("transform", `rotate(${spdDeg.toFixed(1)} 70 70)`);
          const mfaSpd = document.getElementById("ck-mfa-speed");
          const mfaGear = document.getElementById("ck-mfa-gear");
          const mfaTurbo = document.getElementById("ck-mfa-turbo");
          const mfaKm = document.getElementById("ck-mfa-km");
          if (mfaSpd) mfaSpd.textContent = Math.round(kmh);
          if (mfaGear) mfaGear.textContent = gearLabel;
          if (mfaKm) mfaKm.textContent = `${kmLeft.toFixed(1)} km`;
          if (mfaTurbo) mfaTurbo.classList.toggle("hidden", !isBoosting);
          const now = new Date();
          const hDeg = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;
          const mDeg = now.getMinutes() * 6;
          const chEl = document.getElementById("ck-clock-h");
          const cmEl = document.getElementById("ck-clock-m");
          if (chEl) chEl.style.transform = `rotate(${hDeg}deg)`;
          if (cmEl) cmEl.style.transform = `rotate(${mDeg}deg)`;
        }

        // Yakıt tüketimi (turbo ile biraz daha hızlı düşer, %5 altına düşüp kilitlemez)
        fuel = Math.max(5, fuel - dt * (0.14 + (speed / 45) * 0.28 + (isBoosting ? 0.35 : 0)));

        document.getElementById("gps-speed").textContent = `${Math.round(kmh)} km/h • ${gearLabel}${isBoosting ? " 🔥" : ""}`;
        document.getElementById("gps-dist").textContent = `${curWp.name} • Kalan: ${kmLeft.toFixed(1)} km • Yakıt: %${Math.round(fuel)} • Turbo: %${Math.round(turbo)}${makasScore > 0 ? ` • Makas: ${makasScore}` : ""}`;
        drawMiniMap(progress);
        if (gasStation && laneOffset > ROAD_W / 2 + 2.0 && carZ <= -255 && carZ >= -328 && speed < 8) {
          Game.UI.setInteractPrompt("E", "Arabadan İn (Yakıt • Market • WC)");
        } else if (carZ <= -ROAD_LEN + 42) {
          Game.UI.setInteractPrompt("E", "Işık Üniversitesi Kampüsüne Gir");
        } else {
          Game.UI.setInteractPrompt(null);
        }

        if (carZ <= -ROAD_LEN + 10) {
          Game.DriveState = null;
          Game.UI.setDriveHudVisible(false);
          if (Game.UI.setCockpitVisible) Game.UI.setCockpitVisible(false);
          Game.Audio.stopDudu();
          if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
          Game.Engine3D.goToScene("campus_arrival");
        }
      },
      skip() {
        Game.DriveState = null;
        Game.UI.setDriveHudVisible(false);
        if (Game.UI.setCockpitVisible) Game.UI.setCockpitVisible(false);
        Game.Audio.stopDudu();
        if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
        Game.Engine3D.goToScene("campus_arrival");
      }
    };
  };

  // ═══════════════════════════════════════════════════════════
  // 7. BÖLÜM: JİLET GİBİ HD 3D IŞIK ÜNİVERSİTESİ SINIFI, EMRE HOCA & ÖĞRENCİLER!
  // ═══════════════════════════════════════════════════════════
  Game.Scenes3D.classroom_presentation = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    scene.background = new THREE.Color(0xdbe8f5);

    const amb = new THREE.AmbientLight(0xffffff, 0.78);
    const sun = new THREE.DirectionalLight(0xfff6e0, 0.95);
    sun.position.set(8, 12, 10);
    sun.castShadow = true;
    scene.add(amb, sun);

    // Gerçekçi 3D sınıf mimarisi (bulanık 26KB JPEG kaldırıldı -> %100 HD 3D!)
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c2, roughness: 0.78 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Koyu gri koridor şeridi (Işık Üni sınıfındaki gibi!)
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 16),
      new THREE.MeshStandardMaterial({ color: 0x4b4c52, roughness: 0.45, metalness: 0.15 })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(2.4, 0.01, 0);
    scene.add(strip);

    // Krem duvarlar & tavan
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae0cf, roughness: 0.92 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 7, 0.4), wallMat);
    backWall.position.set(0, 3.5, -4.5);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 16), wallMat);
    leftWall.position.set(-9, 3.5, 0);
    scene.add(leftWall);

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), new THREE.MeshStandardMaterial({ color: 0xf4f1ea }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 6.5;
    scene.add(ceil);

    // Tavan floresan lambaları
    for (let lx = -5; lx <= 5; lx += 5) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      lamp.position.set(lx, 6.38, -1.2);
      scene.add(lamp);
    }

    // Geniş pencereler (arkasında Şile yeşili + mavi Karadeniz!)
    const viewCanvas = document.createElement("canvas");
    viewCanvas.width = 512;
    viewCanvas.height = 256;
    const vg = viewCanvas.getContext("2d");
    vg.fillStyle = "#87c5f5";
    vg.fillRect(0, 0, 512, 110);
    vg.fillStyle = "#1976b8";
    vg.fillRect(0, 110, 512, 42);
    vg.fillStyle = "#4d8a4f";
    vg.beginPath();
    vg.moveTo(0, 150);
    vg.quadraticCurveTo(160, 118, 340, 145);
    vg.quadraticCurveTo(440, 122, 512, 155);
    vg.lineTo(512, 256);
    vg.lineTo(0, 256);
    vg.closePath();
    vg.fill();
    const viewTex = new THREE.CanvasTexture(viewCanvas);

    for (const wx of [-4.2, 1.8]) {
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.7, 0.15), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      winFrame.position.set(wx, 3.6, -4.26);
      scene.add(winFrame);
      const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.3), new THREE.MeshBasicMaterial({ map: viewTex }));
      winGlass.position.set(wx, 3.6, -4.16);
      scene.add(winGlass);
    }

    // Sağ duvarda HD projektör sunum perdesi ("ZAMAN YOLCULUĞU • 1453")
    const slideCanvas = document.createElement("canvas");
    slideCanvas.width = 512;
    slideCanvas.height = 300;
    const sc = slideCanvas.getContext("2d");
    sc.fillStyle = "#162642";
    sc.fillRect(0, 0, 512, 300);
    sc.strokeStyle = "#d8b263";
    sc.lineWidth = 8;
    sc.strokeRect(10, 10, 492, 280);
    sc.fillStyle = "#f4e6c1";
    sc.font = "bold 40px Georgia, serif";
    sc.textAlign = "center";
    sc.fillText("ZAMANDA YOLCULUK", 256, 118);
    sc.fillStyle = "#d8b263";
    sc.font = "bold 24px sans-serif";
    sc.fillText("1453 • YÖBİ2213 PROJE SUNUMU", 256, 175);
    sc.fillStyle = "#94a3b8";
    sc.font = "18px sans-serif";
    sc.fillText("Hazırlayan: Burak ERŞARU", 256, 224);
    const slideTex = new THREE.CanvasTexture(slideCanvas);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.0), new THREE.MeshBasicMaterial({ map: slideTex }));
    screen.position.set(6.4, 3.1, -3.5);
    screen.rotation.y = -0.35;
    scene.add(screen);

    // Kürsü (sağda)
    const deskMat = new THREE.MeshStandardMaterial({ color: 0xb07c4f, roughness: 0.72 });
    const podium = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 0.75), deskMat);
    podium.position.set(4.5, 0.52, -0.6);
    podium.castShadow = true;
    scene.add(podium);

    // Amfi sıraları & ahşap koltuklar (sadece gerçek öğrenciler oturur!)
    const rowMat = new THREE.MeshStandardMaterial({ color: 0xedeae4, roughness: 0.7 });
    const seatWood = new THREE.MeshStandardMaterial({ color: 0xc28a52, roughness: 0.72 });
    const students = [];
    const studentCoords = [
      [-4.2, -0.5], [-2.5, -0.5], [-0.8, -0.5],
      [-4.2, 1.6],  [-2.5, 1.6],  [-0.8, 1.6]
    ];
    for (const rz of [-0.5, 1.6]) {
      const deskRow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.68), rowMat);
      deskRow.position.set(-2.5, 0.88, rz - 0.55);
      deskRow.castShadow = true;
      scene.add(deskRow);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.78, 0.08), new THREE.MeshStandardMaterial({ color: 0x9ca3af }));
      panel.position.set(-2.5, 0.44, rz - 0.86);
      scene.add(panel);
    }
    studentCoords.forEach(([sx, sz]) => {
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 0.1), seatWood);
      chair.position.set(sx, 0.52, sz + 0.3);
      scene.add(chair);
      const st = Game.Characters3D.create("student");
      st.root.position.set(sx, 0, sz);
      st.root.rotation.y = Math.PI * 0.72; // Kürsüye / tahtaya bakıyorlar!
      scene.add(st.root);
      students.push(st);
    });

    // Burak (sunumunu bitirip ön sandalyede oturuyor, ardından ayağa kalkıp kağıdı çıkarır — paşa yok!)
    const burakChair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 0.1), seatWood);
    burakChair.position.set(3.5, 0.52, -0.2);
    const burakSeat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.55), seatWood);
    burakSeat.position.set(3.5, 0.48, -0.45);
    scene.add(burakChair, burakSeat);

    const burak = Game.Characters3D.create("burak");
    burak.setAura(false);
    burak.root.position.set(3.4, 0, -0.48);
    burak.root.rotation.y = -0.68;
    scene.add(burak.root);

    // Burak'ın cebinden çıkardığı parşömen kağıdı (3D prop!)
    const pocketPaper = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.34, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf7e3a8, emissive: 0xf4c152, emissiveIntensity: 0.45 })
    );
    pocketPaper.position.set(2.95, 1.15, -0.15);
    pocketPaper.rotation.y = -0.5;
    pocketPaper.visible = false;
    scene.add(pocketPaper);

    // Emre Hoca (lacivert takım elbiseli, kravatlı, gözlüklü profesör!)
    const emre = Game.Characters3D.create("professor");
    emre.root.position.set(1.3, 0, 1.25);
    emre.root.rotation.y = 0.85;
    scene.add(emre.root);

    let time = 0;
    let burakFainted = false;
    let standingUp = false;

    Game.UI.setDriveHudVisible(false);
    Game.UI.setCinematic(true);
    Game.UI.setObjective("BÖLÜM 8 • FİNAL", "Işık Üniversitesi • Cuma Sunumu");

    Game.Dialogue.start(
      [
        { speakerId: "ANLATICI", speaker: "Işık Üniversitesi • DMF", text: "Burak DMF binasındaki sınıfa yetişir ve tüm sınıfın önünde sunumunu tamamlar..." },
        { speakerId: "EMRE", speaker: "Emre Hoca", text: "Süper hikaye bayıldım, bu hikayeye nerden esinlendin?" },
        { speakerId: "BURAK", speaker: "Burak", text: "Hocam rüyamda gördüm." },
        { speakerId: "EMRE", speaker: "Emre Hoca", text: "Hahaha iyi şakaydı!" },
        { speakerId: "ANLATICI", speaker: "Büyük Sürpriz", text: "Burak ayağa kalkıp elini cebine atar... Cebinden Bizans sarayında bulduğu o tarif kağıdı çıkar!" }
      ],
      {
        onLine: (entry, idx) => {
          if (idx === 4) {
            standingUp = true;
            pocketPaper.visible = true;
          }
        },
        onComplete: () => {
          Game.UI.showScroll(
            "CEBİNDEN ÇIKAN TARİF KAĞIDI",
            Game.Config.RECIPE_LINES,
            "Sınıf sessizliğe gömülür... Burak kağıda bakakalır ve düşüp bayılır!",
            () => {
              burakFainted = true;
              pocketPaper.visible = false;
              Game.Audio.sfxFaint();
              Game.Engine3D.shake(0.32, 0.3);
              setTimeout(() => {
                Game.Engine3D.gameOver(
                  "SON",
                  "1453'ten Şile'ye efsane yolculuk tamamlandı! Burak bayıldı ama sunumdan tam puan aldı!"
                );
              }, 1400);
            }
          );
        }
      }
    );

    return {
      scene,
      update(dt, camera) {
        time += dt;
        burak.animate(dt, { time, sitting: !standingUp && !burakFainted, fainted: burakFainted, reach: standingUp && !burakFainted ? 0.9 : 0 });
        emre.animate(dt, { time, reach: standingUp ? 0.45 : 0 });
        students.forEach((s) => s.animate(dt, { time, sitting: true }));
        if (pocketPaper.visible) {
          pocketPaper.position.y = 1.18 + Math.sin(time * 5) * 0.04;
        }
        camera.position.lerp(new THREE.Vector3(0.6, 2.7, 7.9), Math.min(1, dt * 3.5));
        camera.lookAt(0.4, burakFainted ? 0.65 : 1.5, -0.8);
      },
      skip() {
        Game.Dialogue.stop();
        Game.Engine3D.gameOver("SON • TEBRİKLER!", "1453'ten Şile'ye tüm hikaye tamamlandı!");
      }
    };
  };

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
})();
