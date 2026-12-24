window.Game = window.Game || {};
Game.Scenes3D = Game.Scenes3D || {};

(function () {
  function setBackdrop(path, filter) {
    const el = document.getElementById("backdrop-layer");
    if (!el) return;
    el.style.backgroundImage = path ? `url("${path}")` : "none";
    el.style.filter = filter || "none";
  }

  // ═══════════════════════════════════════════════════════════
  // YÜKSEK ÇÖZÜNÜRLÜKLÜ PROSEDÜREL DOKU MOTORU (CORS'suz!)
  // ═══════════════════════════════════════════════════════════
  function makeSkyDomeTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, "#1d63b8");
    grad.addColorStop(0.32, "#4a92d9");
    grad.addColorStop(0.49, "#a7d3f5");
    grad.addColorStop(0.55, "#d8edfc");
    grad.addColorStop(1.0, "#7ea7c9");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    // İnce Şile yaz bulutları
    for (let i = 0; i < 24; i++) {
      const x = Math.random() * 512;
      const y = 90 + Math.random() * 145;
      const rx = 28 + Math.random() * 68;
      const ry = 6 + Math.random() * 14;
      const cg = g.createRadialGradient(x, y, 2, x, y, rx);
      cg.addColorStop(0, "rgba(255,255,255,0.42)");
      cg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeGrassTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#487f39";
    g.fillRect(0, 0, 512, 512);
    // Doğal çim şeritleri & organik renk lekeleri
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(95,148,66,0.22)" : "rgba(46,92,35,0.18)";
      g.fillRect(i * 32, 0, 32, 512);
    }
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1 + Math.random() * 3.5;
      g.fillStyle = Math.random() > 0.5 ? "rgba(128,175,78,0.24)" : "rgba(38,74,29,0.26)";
      g.fillRect(x, y, r, r);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    return tex;
  }

  function makeAsphaltTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#3c424c";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const v = 42 + Math.floor(Math.random() * 36);
      g.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    // Lastik aşınma izi
    g.fillStyle = "rgba(25,28,34,0.18)";
    g.fillRect(105, 0, 62, 512);
    g.fillRect(345, 0, 62, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 12);
    return tex;
  }

  function makePavingTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#d9d2c7";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        const shade = 205 + Math.floor(Math.random() * 26);
        g.fillStyle = `rgb(${shade},${shade - 6},${shade - 14})`;
        g.fillRect(x + 1, y + 1, 30, 30);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 3);
    return tex;
  }

  // kampüs_3.jpeg gerçek fotoğrafından alınan parlak beyaz cephe + ince bordo şerit + gerçek pencere & balkon dokusu!
  function makeIsikFacadeTex(cols, rows, opts) {
    const o = opts || {};
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 384;
    const g = c.getContext("2d");

    // Parlak güneşli beyaz dış cephe sıvası
    g.fillStyle = o.wallHex || "#f8f6f2";
    g.fillRect(0, 0, 512, 384);

    // Hafif sıva dokusu
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.015)" : "rgba(255,255,255,0.2)";
      g.fillRect(Math.random() * 512, Math.random() * 384, 3, 2);
    }

    const colW = 512 / cols;
    const rowH = 384 / rows;

    // Fotoğraftaki ince dikey bordo vurgulu kolon şeritleri
    if (o.burgundyStripes) {
      for (let cx = 0; cx < cols; cx++) {
        if (cx === 1 || cx === cols - 2 || (cols >= 7 && cx === Math.floor(cols / 2))) {
          g.fillStyle = "#7a232b";
          g.fillRect(cx * colW + 4, 0, colW - 8, 384);
          // Bordo merdiven kulesindeki ikonik beyaz elmas / yuvarlak dekor pencere!
          if (o.diamondStair && (cx === 1)) {
            g.fillStyle = "#f4f1ea";
            for (let ry = 0; ry < rows; ry++) {
              const cy = ry * rowH + rowH * 0.5;
              const mid = cx * colW + colW * 0.5;
              g.beginPath();
              g.moveTo(mid, cy - rowH * 0.24);
              g.lineTo(mid + colW * 0.22, cy);
              g.lineTo(mid, cy + rowH * 0.24);
              g.lineTo(mid - colW * 0.22, cy);
              g.closePath();
              g.fill();
              g.fillStyle = "#223d58";
              g.beginPath();
              g.arc(mid, cy, Math.min(colW, rowH) * 0.14, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = "#f4f1ea";
            }
            continue;
          }
        }
      }
    }

    // Katlar & detaylı cam pencereler
    for (let ry = 0; ry < rows; ry++) {
      const y0 = ry * rowH;
      // Beton kat döşeme çizgisi + alt gölge
      g.fillStyle = "#ebe6dd";
      g.fillRect(0, y0, 512, 6);
      g.fillStyle = "rgba(0,0,0,0.09)";
      g.fillRect(0, y0 + 6, 512, 2);

      for (let cx = 0; cx < cols; cx++) {
        if (o.diamondStair && o.burgundyStripes && cx === 1) continue;
        const wx = cx * colW + colW * 0.14;
        const ww = colW * 0.72;
        const wy = y0 + rowH * 0.2;
        const wh = o.balconies ? rowH * 0.64 : rowH * 0.56;

        // İç niş gölgesi
        g.fillStyle = "rgba(18,28,40,0.32)";
        g.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

        // Gökyüzü yansımalı gerçekçi pencere camı
        const cg = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
        cg.addColorStop(0, "#4c7aa3");
        cg.addColorStop(0.35, "#234361");
        cg.addColorStop(0.7, "#162b40");
        cg.addColorStop(1, "#2a4e6e");
        g.fillStyle = cg;
        g.fillRect(wx, wy, ww, wh);

        // Diyagonal parlama
        g.fillStyle = "rgba(255,255,255,0.12)";
        g.beginPath();
        g.moveTo(wx, wy + wh * 0.55);
        g.lineTo(wx + ww * 0.45, wy);
        g.lineTo(wx + ww * 0.65, wy);
        g.lineTo(wx, wy + wh * 0.8);
        g.closePath();
        g.fill();

        // Beyaz doğrama çıtaları
        g.fillStyle = "#f2f4f7";
        g.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
        g.fillRect(wx, wy + wh * 0.54, ww, 2);

        // Balkon korkulukları (yurt & ön sıra derslik blokları için!)
        if (o.balconies) {
          g.fillStyle = "rgba(40,46,56,0.72)";
          g.fillRect(wx - 2, wy + wh * 0.66, ww + 4, 3);
          for (let bx = wx; bx <= wx + ww; bx += ww / 5) {
            g.fillRect(bx, wy + wh * 0.66, 2, wh * 0.34);
          }
          g.fillStyle = "#e6dfd3";
          g.fillRect(wx - 4, wy + wh - 2, ww + 8, 5);
        } else {
          g.fillStyle = "#dad3c7";
          g.fillRect(wx - 3, wy + wh, ww + 6, 4);
        }
      }
    }

    // Zemin taş baza
    g.fillStyle = "#5d5852";
    g.fillRect(0, 372, 512, 12);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  // Parlak Akdeniz/Şile kiremit çatı dokusu (kampüs_3.jpeg sıcak turuncu-kiremit tonu!)
  function makeRoofTileTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#c05632";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 14) {
      g.fillStyle = y % 28 === 0 ? "#cf623a" : "#b04a29";
      g.fillRect(0, y, 256, 12);
      g.fillStyle = "rgba(48,14,4,0.28)";
      g.fillRect(0, y + 12, 256, 2);
      for (let x = (y % 28 === 0 ? 0 : 10); x < 256; x += 20) {
        g.fillStyle = "rgba(255,220,185,0.12)";
        g.fillRect(x, y, 9, 10);
        g.fillStyle = "rgba(42,10,4,0.24)";
        g.fillRect(x + 18, y, 2, 14);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2.5);
    return tex;
  }

  function makeSoccerTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 320;
    const g = c.getContext("2d");
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 === 0 ? "#2e823f" : "#38914a";
      g.fillRect(i * 51.2, 0, 51.2, 320);
    }
    g.strokeStyle = "rgba(255,255,255,0.92)";
    g.lineWidth = 4;
    g.strokeRect(20, 20, 472, 280);
    g.beginPath();
    g.moveTo(256, 20);
    g.lineTo(256, 300);
    g.stroke();
    g.beginPath();
    g.arc(256, 160, 40, 0, Math.PI * 2);
    g.stroke();
    g.strokeRect(20, 86, 66, 148);
    g.strokeRect(426, 86, 66, 148);
    return new THREE.CanvasTexture(c);
  }

  function makeLabelTex(title, sub, bg, border, fg) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = bg || "#162d59";
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = border || "#d8b263";
    g.lineWidth = 8;
    g.strokeRect(6, 6, 500, 116);
    g.fillStyle = fg || "#ffffff";
    g.textAlign = "center";
    if (sub) {
      g.font = "900 40px Georgia, serif";
      g.fillText(title, 256, 60);
      g.fillStyle = "#fde047";
      g.font = "700 24px sans-serif";
      g.fillText(sub, 256, 102);
    } else {
      g.font = "900 74px Georgia, serif";
      g.textBaseline = "middle";
      g.fillText(title, 256, 66);
      g.textBaseline = "alphabetic";
    }
    return new THREE.CanvasTexture(c);
  }

  function makeAsphaltMarkTex(text, bg, fg) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, 256, 256);
    }
    g.fillStyle = fg || "rgba(248,250,252,0.9)";
    g.font = "900 170px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 128, 134);
    return new THREE.CanvasTexture(c);
  }

  function makeHatchTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#3c424c";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#facc15";
    g.lineWidth = 20;
    for (let i = -256; i < 512; i += 54) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 256, 256);
      g.stroke();
    }
    g.strokeRect(8, 8, 240, 240);
    return new THREE.CanvasTexture(c);
  }

  function makeFlagTex(isTurkish) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 160;
    const g = c.getContext("2d");
    if (isTurkish) {
      g.fillStyle = "#e30a17";
      g.fillRect(0, 0, 256, 160);
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(98, 80, 38, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#e30a17";
      g.beginPath();
      g.arc(108, 80, 30, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(146, 80, 12, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = "#162d59";
      g.fillRect(0, 0, 256, 160);
      g.strokeStyle = "#d8b263";
      g.lineWidth = 10;
      g.strokeRect(10, 10, 236, 140);
      g.fillStyle = "#ffffff";
      g.font = "900 54px Georgia, serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("IŞIK", 128, 82);
    }
    return new THREE.CanvasTexture(c);
  }

  // Gerçekçi alçak eğimli, geniş saçaklı Akdeniz kiremit çatısı!
  function makeHipRoof(bw, bd, h, roofMat) {
    const grp = new THREE.Group();
    const soffit = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 1.15, 0.24, bd + 1.15),
      new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.72 })
    );
    soffit.castShadow = true;
    grp.add(soffit);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1, h, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set((bw + 1.25) / Math.SQRT2, 1, (bd + 1.25) / Math.SQRT2);
    roof.position.y = h / 2 + 0.08;
    roof.castShadow = true;
    roof.receiveShadow = true;
    grp.add(roof);

    // Çatı üstü havalandırma / baca kutuları (fotorealizm detayı!)
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.8 });
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 0.9), capMat);
    vent.position.set(bw * 0.22, h * 0.56, bd * 0.14);
    grp.add(vent);

    return grp;
  }

  // kampüs_3.jpeg'deki İKONİK beyaz dış yangın merdiveni!
  function makeExternalStairs(height) {
    const st = new THREE.Group();
    const wMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.7 });
    const floors = Math.max(2, Math.floor(height / 2.3));
    for (let i = 0; i < floors; i++) {
      const y0 = i * 2.3 + 0.4;
      const landing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 2.2), wMat);
      landing.position.set(0.7, y0 + 1.0, 0);
      st.add(landing);
      const flight = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 2.6), wMat);
      flight.position.set(0.7, y0 + 0.4, (i % 2 === 0 ? -0.35 : 0.35));
      flight.rotation.x = i % 2 === 0 ? -0.58 : 0.58;
      st.add(flight);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 2.2), wMat);
      rail.position.set(1.36, y0 + 1.45, 0);
      st.add(rail);
    }
    return st;
  }

  // Parlak, gökyüzü yansımalı mavi cam giydirme dokusu (envMap'siz bile ASLA siyah çıkmaz!)
  let _glassFacadeTex = null;
  function makeGlassFacadeTex() {
    if (_glassFacadeTex) return _glassFacadeTex;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0.0, "#6fb0e3");
    grad.addColorStop(0.35, "#366c9e");
    grad.addColorStop(0.7, "#1f4970");
    grad.addColorStop(1.0, "#4e8bc0");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.beginPath();
    g.moveTo(0, 140);
    g.lineTo(140, 0);
    g.lineTo(190, 0);
    g.lineTo(0, 190);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(232,240,248,0.68)";
    g.lineWidth = 4;
    for (let x = 0; x <= 256; x += 64) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1.5);
    _glassFacadeTex = tex;
    return tex;
  }

  // Gerçekçi cephe kaplamalı Işık Üniversitesi binası
  function makeRealisticBuilding(bx, bz, bw, bh, bd, roofMat, opts) {
    const o = opts || {};
    const b = new THREE.Group();
    b.position.set(bx, o.y || 0, bz);
    if (o.rotY) b.rotation.y = o.rotY;

    const cols = Math.max(4, Math.round(bw / 2.0));
    const rows = Math.max(2, Math.round(bh / 2.2));
    const frontTex = makeIsikFacadeTex(cols, rows, {
      burgundyStripes: o.burgundy !== false,
      diamondStair: !!o.diamondStair,
      balconies: !!o.balconies,
      wallHex: o.wallHex
    });
    const sideTex = makeIsikFacadeTex(Math.max(3, Math.round(bd / 2.2)), rows, {
      burgundyStripes: o.sideBurgundy !== false,
      diamondStair: !!o.diamondStair,
      wallHex: o.wallHex
    });
    const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.65, metalness: 0.08 });
    const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.68, metalness: 0.08 });
    const topMat = new THREE.MeshStandardMaterial({ color: 0xddd7cc, roughness: 0.9 });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      [sideMat, sideMat, topMat, topMat, frontMat, frontMat]
    );
    body.position.y = bh / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    b.add(body);

    // Alçak eğimli geniş saçaklı kiremit çatı (kampüs_3.jpeg ile birebir oran!)
    const roof = makeHipRoof(bw, bd, o.roofH || Math.min(1.85, Math.max(1.0, bd * 0.22)), roofMat);
    roof.position.y = bh;
    b.add(roof);

    // Köşe beyaz kolonlar
    const colMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.72 });
    for (const sx of [-bw / 2, bw / 2]) {
      for (const sz of [-bd / 2, bd / 2]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.45, bh + 0.08, 0.45), colMat);
        pil.position.set(sx, bh / 2, sz);
        b.add(pil);
      }
    }

    // Dış beyaz yangın merdiveni (kampüs_3.jpeg sol bina detayı!)
    if (o.withStairs) {
      const stairs = makeExternalStairs(bh);
      stairs.position.set(-bw / 2 - 0.1, 0, bd * 0.18);
      b.add(stairs);
    }

    // Modern cam giydirme giriş atriyumu + geniş merdivenli saçak (saçağın ALTINDA kalır, tabelayı ASLA kapatmaz!)
    if (o.withEntrance) {
      const glassWall = new THREE.Mesh(
        new THREE.BoxGeometry(5.8, 3.28, 0.36),
        new THREE.MeshStandardMaterial({ map: makeGlassFacadeTex(), metalness: 0.28, roughness: 0.22 })
      );
      glassWall.position.set(0, 1.64, bd / 2 + 0.14);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(7.6, 0.3, 2.8),
        new THREE.MeshStandardMaterial({ color: 0x7a232b, metalness: 0.22, roughness: 0.45 })
      );
      canopy.position.set(0, 3.35, bd / 2 + 1.3);
      canopy.castShadow = true;
      for (const cx of [-3.2, 3.2]) {
        const cPil = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.35, 12), colMat);
        cPil.position.set(cx, 1.67, bd / 2 + 2.35);
        b.add(cPil);
      }
      const step1 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.2, 2.7), new THREE.MeshStandardMaterial({ color: 0xe3ddd3, roughness: 0.85 }));
      step1.position.set(0, 0.1, bd / 2 + 1.35);
      const step2 = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 3.3), new THREE.MeshStandardMaterial({ color: 0xcbc3b8, roughness: 0.9 }));
      step2.position.set(0, 0.05, bd / 2 + 1.65);
      b.add(glassWall, canopy, step1, step2);
    }

    // Tabela (saçak & cam duvarın tamamen ÜSTÜNDE, net görünür!)
    if (o.label) {
      const tex = makeLabelTex(o.label, o.sub || "", "#162d59", "#d8b263", "#ffffff");
      const signW = o.sub ? Math.min(bw - 1.2, 7.6) : Math.min(bw - 2.0, 5.4);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(signW, 1.55, 0.24), new THREE.MeshBasicMaterial({ map: tex }));
      sign.position.set(0, o.withEntrance ? 4.65 : bh * 0.56, bd / 2 + 0.45);
      b.add(sign);
    }

    return b;
  }

  // kampüs_3.jpeg'in sağ-ortasındaki KAVİSLİ (yay şeklinde) kırmızı çatılı camlı kampüs binası!
  function makeCurvedWing(cx, cz, radius, height, roofMat) {
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    const segs = 7;
    const glassMat = new THREE.MeshStandardMaterial({ map: makeGlassFacadeTex(), metalness: 0.28, roughness: 0.2 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.7 });
    const burgMat = new THREE.MeshStandardMaterial({ color: 0x7a232b, roughness: 0.65 });

    for (let i = 0; i < segs; i++) {
      const ang = -0.75 + (i / (segs - 1)) * 1.5;
      const sx = Math.sin(ang) * radius;
      const sz = -Math.cos(ang) * radius;
      const seg = new THREE.Group();
      seg.position.set(sx, 0, sz);
      seg.rotation.y = -ang;

      const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, height, 5.0), whiteMat);
      body.position.y = height / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      const gBand = new THREE.Mesh(new THREE.BoxGeometry(4.46, height * 0.62, 5.12), glassMat);
      gBand.position.y = height * 0.48;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.6, height, 5.18), burgMat);
      stripe.position.y = height / 2;
      const roof = makeHipRoof(4.6, 5.4, 1.35, roofMat);
      roof.position.y = height;
      seg.add(body, gBand, stripe, roof);
      grp.add(seg);
    }
    return grp;
  }

  // kampüs maketindeki cam kubbeli silindirik bağlantı rotundası
  function makeRotunda(rx, rz, radius, height, roofMat) {
    const r = new THREE.Group();
    r.position.set(rx, 0, rz);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f2ec, roughness: 0.7 });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.02, height, 22), whiteMat);
    cyl.position.y = height / 2;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.05, radius + 0.05, height * 0.62, 22),
      new THREE.MeshStandardMaterial({ map: makeGlassFacadeTex(), metalness: 0.28, roughness: 0.2 })
    );
    glass.position.y = height * 0.48;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(radius + 0.65, 1.45, 22), roofMat);
    cap.position.y = height + 0.72;
    cap.castShadow = true;
    const skylight = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.46, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: 0x5cc3fa, metalness: 0.85, roughness: 0.1 })
    );
    skylight.position.y = height + 1.15;
    r.add(cyl, glass, cap, skylight);
    return r;
  }

  // Çok katmanlı, GERÇEKÇİ Şile yapraklı & çam ağaçları (koni/küre oyuncak gibi değil!)
  function makeRealisticTree(x, z, scale, variant) {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(scale || 1);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 2.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c422a, roughness: 0.92 })
    );
    trunk.position.y = 1.15;
    trunk.castShadow = true;
    t.add(trunk);

    const shades = [0x2e6132, 0x3b7638, 0x4c8a40, 0x255029, 0x5d8d3e];
    if (variant === "cypress") {
      // Şık katmanlı çam/selvi (küre yığını yerine temiz konik katmanlar!)
      for (let i = 0; i < 4; i++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.15 - i * 0.22, 1.8 - i * 0.15, 10),
          new THREE.MeshStandardMaterial({ color: shades[i % shades.length], roughness: 0.88 })
        );
        cone.position.y = 2.1 + i * 0.95;
        cone.castShadow = true;
        cone.receiveShadow = true;
        t.add(cone);
      }
    } else {
      const puffs = [
        [0, 3.2, 0, 1.45],
        [-0.95, 2.9, 0.45, 1.05],
        [0.95, 2.85, -0.35, 1.1],
        [0.2, 3.85, 0.55, 1.0],
        [-0.4, 3.7, -0.65, 1.05],
        [0.65, 3.1, 0.8, 0.92]
      ];
      puffs.forEach(([px, py, pz, pr], idx) => {
        const p = new THREE.Mesh(
          new THREE.SphereGeometry(pr, 9, 8),
          new THREE.MeshStandardMaterial({ color: shades[(idx + x) & 3] || shades[0], roughness: 0.9 })
        );
        p.position.set(px, py, pz);
        p.castShadow = true;
        p.receiveShadow = true;
        t.add(p);
      });
    }
    return t;
  }

  function makeSimpleCar(color, isTaxi, isPlayer, kind, seed) {
    return Game.World3D.createRealisticCar({
      isPlayer: !!isPlayer,
      kind: isTaxi ? "taxi" : (kind || "sedan"),
      color,
      seed: seed || 17
    }).group;
  }

  // ═══════════════════════════════════════════════════════════
  // IŞIK ÜNİVERSİTESİ ŞİLE KAMPÜSÜ (Gerçek Fotoğraf & Maket!)
  // ═══════════════════════════════════════════════════════════
  Game.Scenes3D.campus_arrival = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    scene.fog = new THREE.FogExp2(0xc4dff5, 0.0042);

    // Gerçekçi gökyüzü kubbesi (güneşli Şile mavisi + hafif yaz bulutları!)
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 24, 16),
      new THREE.MeshBasicMaterial({ map: makeSkyDomeTex(), side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    // Yüksek çözünürlüklü gerçekçi gündüz güneş ışığı + keskin gölgeler!
    const hemi = new THREE.HemisphereLight(0xdaf0ff, 0x3b6935, 0.78);
    const sun = new THREE.DirectionalLight(0xfff5de, 1.45);
    sun.position.set(34, 52, 32);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -56;
    sun.shadow.camera.right = 56;
    sun.shadow.camera.top = 56;
    sun.shadow.camera.bottom = -56;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 175;
    sun.shadow.bias = -0.0006;
    scene.add(hemi, sun);

    const roofMat = new THREE.MeshStandardMaterial({ map: makeRoofTileTex(), roughness: 0.76 });
    const grassTex = makeGrassTex();
    const asphaltTex = makeAsphaltTex();
    const pavingTex = makePavingTex();

    // Doğal çim dokulu geniş Şile arazisi
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 280),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    scene.add(grass);

    // kampüs_3.jpeg arkasındaki yemyeşil Şile tepeleri & koy ormanı
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x355c32, roughness: 0.98 });
    [
      [-58, -56, 48, 12], [-22, -62, 52, 13], [22, -64, 50, 14], [64, -58, 46, 12]
    ].forEach(([hx, hz, hr, hh]) => {
      const h = new THREE.Mesh(new THREE.SphereGeometry(hr, 18, 12), hillMat);
      h.scale.set(1.3, hh / hr, 0.7);
      h.position.set(hx, -2.5, hz);
      scene.add(h);
    });

    // Parıldayan Karadeniz + uzakta Şile Kalesi adası silüeti (kampüs_3.jpeg detayı!)
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 120),
      new THREE.MeshStandardMaterial({ color: 0x1578be, metalness: 0.42, roughness: 0.18 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, 0.15, -110);
    scene.add(sea);

    const islandMat = new THREE.MeshStandardMaterial({ color: 0x728a9c, roughness: 0.95 });
    const castleIsland = new THREE.Mesh(new THREE.ConeGeometry(9.5, 4.5, 10), islandMat);
    castleIsland.scale.set(1.8, 0.9, 0.8);
    castleIsland.position.set(14, 1.8, -112);
    const smallIsland = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.5, 8), islandMat);
    smallIsland.scale.set(1.9, 0.7, 0.7);
    smallIsland.position.set(-22, 0.8, -118);
    scene.add(castleIsland, smallIsland);

    // Gerçekçi asfalt dokulu giriş yolu ve çevre ring caddesi
    const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.86 });
    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 58), asphaltMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.02, 15);
    mainRoad.receiveShadow = true;
    scene.add(mainRoad);

    const ringRoad = new THREE.Mesh(new THREE.PlaneGeometry(110, 8.2), asphaltMat);
    ringRoad.rotation.x = -Math.PI / 2;
    ringRoad.position.set(0, 0.024, -7.2);
    ringRoad.receiveShadow = true;
    scene.add(ringRoad);

    // Ring yolu kesik beyaz orta çizgi
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let rx = -48; rx <= 48; rx += 6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.16), whiteMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(rx, 0.036, -7.2);
      scene.add(dash);
    }

    // Otopark alanı (sol tarafta çizgili DK / DMF Otoparkı!)
    const lotX = -13.5;
    const lotZ = 3.5;
    const lotPlane = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 17.6), asphaltMat);
    lotPlane.rotation.x = -Math.PI / 2;
    lotPlane.position.set(lotX, 0.02, lotZ);
    lotPlane.receiveShadow = true;
    scene.add(lotPlane);

    // Bordür taşları + yaya geçidi
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.88 });
    const curbBack = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.22, 0.45), curbMat);
    curbBack.position.set(lotX, 0.11, lotZ - 8.75);
    const curbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 17.8), curbMat);
    curbLeft.position.set(lotX - 9.75, 0.11, lotZ);
    scene.add(curbBack, curbLeft);

    for (let zx = 9.0; zx <= 14.0; zx += 1.0) {
      const zbar = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 3.6), whiteMat);
      zbar.rotation.x = -Math.PI / 2;
      zbar.position.set(zx, 0.04, -7.2);
      scene.add(zbar);
    }

    // Sarı taralı park yasak şeridi
    const hatchPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 5.2),
      new THREE.MeshBasicMaterial({ map: makeHatchTex() })
    );
    hatchPlane.rotation.x = -Math.PI / 2;
    hatchPlane.position.set(-4.9, 0.036, 0.2);
    scene.add(hatchPlane);

    // Asfalt yön oku
    const entryArrow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.8),
      new THREE.MeshBasicMaterial({ map: makeAsphaltMarkTex("←", null, "rgba(255,255,255,0.88)"), transparent: true })
    );
    entryArrow.rotation.x = -Math.PI / 2;
    entryArrow.position.set(0.0, 0.038, 8.2);
    scene.add(entryArrow);

    // Traverten taş döşeli kampüs meydanı & yürüyüş yolu (otoparktan DMF'ye!)
    const walkPath = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 4.4),
      new THREE.MeshStandardMaterial({ map: pavingTex, roughness: 0.86 })
    );
    walkPath.rotation.x = -Math.PI / 2;
    walkPath.position.set(3.5, 0.034, -12.0);
    walkPath.receiveShadow = true;
    scene.add(walkPath);

    // Kampüs ön çevreleme çiti (kampüs_3.jpeg yol kenarındaki beyaz direkli tel çit!)
    const GATE_Z = 22;
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.5 });
    for (let fx = -44; fx <= 44; fx += 4.5) {
      if (Math.abs(fx) < 7.5) continue;
      const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 0.18), fenceMat);
      fPost.position.set(fx, 0.9, GATE_Z);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 0.06), fenceMat);
      rail.position.set(fx + 2.25, 1.65, GATE_Z);
      const railLow = rail.clone();
      railLow.position.y = 0.55;
      scene.add(fPost, rail, railLow);
    }

    // ─── ANA GİRİŞ NİZAMİYESİ (Güvenlik Kulübesi + Bayrak Direkleri + Bariyer!) ───
    const pilMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.65 });
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.4, 1.3), pilMat);
    pL.position.set(-6.4, 3.2, GATE_Z);
    pL.castShadow = true;
    const pR = pL.clone();
    pR.position.x = 6.4;
    const archTex = makeLabelTex("IŞIK ÜNİVERSİTESİ", "ŞİLE KAMPÜSÜ • MEŞRUTİYET MAH.");
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(14.2, 2.0, 1.05), new THREE.MeshBasicMaterial({ map: archTex }));
    archBeam.position.set(0, 5.95, GATE_Z);
    archBeam.castShadow = true;
    scene.add(pL, pR, archBeam);

    // Dalgalanan Türk Bayrağı + Işık Üniversitesi Bayrağı
    const flagMeshes = [];
    [[11.8, true], [14.2, false]].forEach(([fx, isTR]) => {
      const fPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.09, 9.2, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
      );
      fPole.position.set(fx, 4.6, GATE_Z - 3.5);
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 1.65, 6, 1),
        new THREE.MeshBasicMaterial({ map: makeFlagTex(isTR), side: THREE.DoubleSide })
      );
      flag.position.set(fx + 1.32, 8.2, GATE_Z - 3.5);
      scene.add(fPole, flag);
      flagMeshes.push(flag);
    });

    // Kiremit çatılı güvenlik kulübesi
    const booth = new THREE.Group();
    booth.position.set(7.8, 0, GATE_Z + 1.2);
    const bBody = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.75, 2.7), pilMat);
    bBody.position.y = 1.37;
    bBody.castShadow = true;
    const bGlass = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.12, 1.9), new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.72, roughness: 0.14 }));
    bGlass.position.y = 1.78;
    const bRoof = makeHipRoof(2.9, 2.9, 0.78, roofMat);
    bRoof.position.y = 2.76;
    booth.add(bBody, bGlass, bRoof);
    scene.add(booth);

    // Bariyer kolu
    const barrierPivot = new THREE.Group();
    barrierPivot.position.set(5.4, 1.05, GATE_Z);
    const armWhite = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    armWhite.position.x = -5.3;
    barrierPivot.add(armWhite);
    for (let sx = -1; sx >= -9.8; sx -= 1.8) {
      const redBand = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
      redBand.position.x = sx;
      barrierPivot.add(redBand);
    }
    scene.add(barrierPivot);

    // 2 Güvenlik Görevlisi
    const guard1 = Game.Characters3D.create("security");
    guard1.root.position.set(4.9, 0, GATE_Z + 2.2);
    guard1.root.rotation.y = -Math.PI * 0.4;
    const guard2 = Game.Characters3D.create("security");
    guard2.root.position.set(-4.9, 0, GATE_Z + 2.0);
    guard2.root.rotation.y = Math.PI * 0.4;
    scene.add(guard1.root, guard2.root);

    // ─── OTOPARK ÇİZGİLERİ, BETON STOPERLER & PARLAYAN "P" ALANI ───
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.9 });
    const bumperStripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 });
    const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65 });
    const slotXs = [-20.2, -16.8, -13.4, -10.0, -6.6];
    const targetSlot = { x: -13.4, z: 0.2 };
    const parkedPositions = [];

    slotXs.forEach((sx) => {
      const l1 = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 5.4), whiteMat);
      l1.rotation.x = -Math.PI / 2;
      l1.position.set(sx - 1.65, 0.04, 0.2);
      scene.add(l1);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.26), bumperMat);
      bumper.position.set(sx, 0.08, -2.05);
      bumper.castShadow = true;
      const bTipL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.27), bumperStripeMat);
      bTipL.position.set(sx - 0.72, 0.08, -2.05);
      const bTipR = bTipL.clone();
      bTipR.position.x = sx + 0.72;
      scene.add(bumper, bTipL, bTipR);
      if (Math.abs(sx - targetSlot.x) > 0.5) {
        const colors = [0xf1f5f9, 0x1e3a8a, 0xdc2626, 0x334155];
        const kinds = ["hatch", "sedan", "suv", "sedan"];
        const idx = Math.abs(Math.round(sx)) % colors.length;
        const pc = makeSimpleCar(colors[idx], sx === -10.0, false, kinds[idx], idx * 13 + 9);
        pc.position.set(sx, 0, 0.2);
        scene.add(pc);
        parkedPositions.push({ x: sx, z: 0.2 });
      }
    });
    const endLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 5.4), whiteMat);
    endLine.rotation.x = -Math.PI / 2;
    endLine.position.set(-6.6 + 1.65, 0.04, 0.2);
    scene.add(endLine);

    const parkHighlightMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.36 });
    const parkHighlight = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 5.4), parkHighlightMat);
    parkHighlight.rotation.x = -Math.PI / 2;
    parkHighlight.position.set(targetSlot.x, 0.045, targetSlot.z);
    scene.add(parkHighlight);

    const pFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 2.0),
      new THREE.MeshBasicMaterial({ map: makeAsphaltMarkTex("P", null, "rgba(255,255,255,0.92)"), transparent: true })
    );
    pFloor.rotation.x = -Math.PI / 2;
    pFloor.position.set(targetSlot.x, 0.052, targetSlot.z + 0.4);
    scene.add(pFloor);

    const pSignTex = makeLabelTex("P", "BURAYA PARK ET", "#15803d", "#f8fafc", "#ffffff");
    const pSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.05), new THREE.MeshBasicMaterial({ map: pSignTex, side: THREE.DoubleSide }));
    pSign.position.set(targetSlot.x, 3.05, targetSlot.z - 2.6);
    const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8), lampPoleMat);
    pPost.position.set(targetSlot.x, 1.5, targetSlot.z - 2.65);
    scene.add(pSign, pPost);

    // Sokak aydınlatmaları
    for (const [lx, lz] of [[-22.2, -3.5], [-4.5, -4.5], [14.5, -4.5], [26, -11.5], [-26, -11.5]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8), lampPoleMat);
      pole.position.set(lx, 2.7, lz);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.32), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
      head.position.set(lx, 5.4, lz);
      scene.add(pole, head);
    }

    // ─── GERÇEKÇİ IŞIK ÜNİVERSİTESİ BİNALARI (kampüs_3.jpeg + Maket Birebir!) ───
    const DMF_X = 11.5;
    const DMF_Z = -21.0;

    // 1. DMF Binası (beyaz cephe + ince bordo şerit + elmas dekorlu merdiven kulesi + dış yangın merdiveni + sadece "DMF"!)
    scene.add(makeRealisticBuilding(DMF_X, DMF_Z, 18.5, 9.8, 8.6, roofMat, {
      withEntrance: true,
      withStairs: true,
      diamondStair: true,
      label: "DMF",
      roofH: 1.75
    }));

    // 2. İkonik cam kubbeli silindirik bağlantı rotundası
    scene.add(makeRotunda(0.8, -21.4, 2.7, 10.6, roofMat));

    // 3. Kütüphane bloğu (sol kanat!)
    scene.add(makeRealisticBuilding(-11.2, -21.5, 17.5, 9.4, 8.2, roofMat, {
      withEntrance: true,
      diamondStair: true,
      label: "KÜTÜPHANE",
      sub: "IŞIK ÜNİVERSİTESİ",
      roofH: 1.7
    }));

    // 4. Sol dış merdivenli yüksek blok (kampüs_3.jpeg sol üst köşedeki meşhur bina!)
    scene.add(makeRotunda(-22.0, -22.2, 2.4, 10.0, roofMat));
    scene.add(makeRealisticBuilding(-32.0, -23.0, 14.5, 11.2, 8.4, roofMat, {
      withStairs: true,
      diamondStair: true,
      rotY: 0.14,
      roofH: 1.75
    }));

    // 5. Sağ orta: kampüs_3.jpeg'in meşhur KAVİSLİ (yay şeklinde) kırmızı çatılı camlı kampüs binası!
    scene.add(makeCurvedWing(33.5, -26.0, 12.5, 8.8, roofMat));

    // 6. Ön sıra çiftler halinde balkonlu yurt / derslik blokları (kampüs_3.jpeg ön plan!)
    for (const [dx, dz] of [[-32, 13.5], [-23, 13.5], [22.5, 13.5], [31.5, 13.5]]) {
      scene.add(makeRealisticBuilding(dx, dz, 7.6, 5.8, 5.2, roofMat, {
        burgundy: false,
        balconies: true,
        sideBurgundy: false,
        roofH: 1.15
      }));
    }

    // 7. Üst teras akademik sıralar + arka silüet kule
    scene.add(makeRealisticBuilding(0.0, -39.0, 22.0, 11.0, 8.6, roofMat, {
      y: 1.0,
      diamondStair: true,
      label: "IŞIK ÜNİVERSİTESİ",
      sub: "ANA AKADEMİK BLOK",
      roofH: 1.85
    }));
    scene.add(makeRotunda(-15.5, -43.0, 3.2, 14.5, roofMat));

    // 8. Halı saha, açık yüzme havuzu ve ön süs havuzu
    const soccer = new THREE.Mesh(new THREE.PlaneGeometry(18, 11), new THREE.MeshBasicMaterial({ map: makeSoccerTex() }));
    soccer.rotation.x = -Math.PI / 2;
    soccer.position.set(48, 0.05, -28);
    scene.add(soccer);

    const poolRim = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.25, 16.5), new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.7 }));
    poolRim.position.set(44, 0.12, -46);
    const poolWater = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 14.6),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.48, roughness: 0.12 })
    );
    poolWater.rotation.x = -Math.PI / 2;
    poolWater.position.set(44, 0.27, -46);
    scene.add(poolRim, poolWater);

    // DMF kapısı önünde parlayan yön halkası (yürüyüş aşamasında görünür)
    const doorBeacon = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.44, 28),
      new THREE.MeshBasicMaterial({ color: 0x45ff79, transparent: true, opacity: 0.84, side: THREE.DoubleSide })
    );
    doorBeacon.rotation.x = -Math.PI / 2;
    doorBeacon.position.set(DMF_X, 0.06, DMF_Z + 6.4);
    doorBeacon.visible = false;
    scene.add(doorBeacon);

    // Kampüste yürüyen öğrenciler & güvenlikler (arabayla çarpılabilir!)
    const campusStudents = [
      [3.5, -11.5], [10.0, -12.4], [-3.8, -11.2], [18.5, -11.8]
    ].map(([sx, sz]) => {
      const st = Game.Characters3D.create("student");
      st.root.position.set(sx, 0, sz);
      st.root.rotation.y = Math.random() * Math.PI * 2;
      scene.add(st.root);
      return st;
    });
    const campusPedStates = [guard1, guard2, ...campusStudents].map((ch) => ({
      ch,
      hx: ch.root.position.x,
      hz: ch.root.position.z,
      hyaw: ch.root.rotation.y,
      knockTimer: 0, hitCd: 0, vx: 0, vy: 0, vz: 0
    }));

    // Gerçekçi çok katmanlı ağaçlık peyzaj (kampüs_3.jpeg çim tepeleri!)
    [
      [-26, 6, 1.05, "leaf"], [-27, -1, 0.9, "cypress"], [-25, -13, 1.15, "leaf"],
      [16, 6, 1.0, "leaf"], [21, -1, 1.1, "leaf"], [18, 11, 0.92, "cypress"],
      [-10, 15, 0.95, "cypress"], [26, -13, 1.05, "leaf"], [34, -14, 1.1, "leaf"],
      [22, -19, 0.95, "cypress"], [-36, -11, 1.2, "leaf"], [4, -14.5, 0.85, "cypress"],
      [-40, -34, 1.35, "leaf"], [-24, -46, 1.4, "leaf"], [28, -42, 1.3, "leaf"]
    ].forEach(([tx, tz, sc, vt]) => scene.add(makeRealisticTree(tx, tz, sc, vt)));

    // Oyuncunun arabası (TR 34 HGA 846, nizamiye önünde durur!)
    const playerCar = makeSimpleCar(0xb4bcc6, false, true);
    playerCar.position.set(2.0, 0, GATE_Z + 8.5);
    scene.add(playerCar);

    // Arabadan indikten sonra yürüyecek 3D Burak + elinde taşıyacağı bagaj laptopu!
    const burak = Game.Characters3D.create("burak");
    burak.setAura(false);
    burak.root.visible = false;
    const heldLaptop = new THREE.Group();
    const hLpB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.28), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.25 }));
    const hLpS = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.26), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.5 }));
    hLpS.position.y = 0.03;
    heldLaptop.add(hLpB, hLpS);
    heldLaptop.position.set(0.0, 1.17, 0.50);
    heldLaptop.rotation.x = 0.08;
    heldLaptop.visible = false;
    burak.root.add(heldLaptop);
    scene.add(burak.root);

    let phase = "gate_check";
    let exitAnim = 0;
    let trunkOpened = false;
    let barrierOpen = false;
    let barrierAngle = 0;
    let carSpeed = 0;
    let carYaw = 0;
    let time = 0;
    let stepTimer = 0;

    Game.UI.setDriveHudVisible(false);
    Game.UI.setPlayMode("explore");
    Game.UI.setObjective("IŞIK ÜNİVERSİTESİ • GİRİŞ", "Güvenlik kart kontrolü! [E] ile öğrenci kartını göster.");

    Game.Dialogue.start([
      {
        speakerId: "GUVENLIK",
        speaker: "Kampüs Güvenliği",
        text: "İyi günler, kampüse giriş için öğrenci kartınızı görebilir miyim?"
      }
    ]);

    function parkAndExit() {
      phase = "exiting_trunk";
      exitAnim = 0;
      trunkOpened = false;
      burak.root.position.set(playerCar.position.x - 1.15, 0, playerCar.position.z - 0.15);
      burak.root.rotation.y = -Math.PI * 0.5;
      burak.root.visible = true;
      if (Game.Audio.sfxCarDoor) Game.Audio.sfxCarDoor();
      if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
      Game.UI.setInteractPrompt(null);
      Game.UI.setObjective("PARK EDİLDİ!", "Burak bagajdan laptopunu alıyor...");
    }

    return {
      scene,
      onAction(type) {
        if (type === "horn" && phase === "drive_to_park") {
          if (Game.Audio.sfxHorn) Game.Audio.sfxHorn();
          return true;
        }
        if (type !== "interact") return false;
        if (phase === "gate_check") {
          Game.UI.showScroll(
            "IŞIK ÜNİVERSİTESİ ÖĞRENCİ KARTI",
            ["Burak ERŞARU", "Yönetim Bilişim Sistemleri"],
            "",
            () => {
              barrierOpen = true;
              phase = "drive_to_park";
              Game.Audio.sfxPuzzleSuccess();
              Game.UI.setObjective("KAMPÜS İÇİ • OTOPARK", "Arabayı soldaki 'P' işaretli boş alana düzgünce park et!");
              Game.Dialogue.start([
                {
                  speakerId: "GUVENLIK",
                  speaker: "Kampüs Güvenliği",
                  text: "Teşekkürler Burak, hoş geldiniz! Bariyeri açtım, otopark hemen solda!"
                }
              ]);
            },
            { mode: "id_card" }
          );
          return true;
        } else if (phase === "drive_to_park") {
          const dist = Math.hypot(playerCar.position.x - targetSlot.x, playerCar.position.z - targetSlot.z);
          const normYaw = Math.abs(Math.sin(carYaw));
          if (dist < 4.0 && normYaw < 0.65) {
            playerCar.position.set(targetSlot.x, 0, targetSlot.z);
            playerCar.rotation.y = 0;
            parkAndExit();
            return true;
          }
        } else if (phase === "walk_to_dmf") {
          const distDoor = Math.hypot(burak.root.position.x - DMF_X, burak.root.position.z - (DMF_Z + 6.2));
          if (distDoor < 5.6) {
            if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
            Game.Engine3D.goToScene("classroom_presentation");
            return true;
          }
        }
        return false;
      },
      update(dt, camera) {
        time += dt;
        const targetAng = barrierOpen ? -Math.PI * 0.48 : 0;
        barrierAngle += (targetAng - barrierAngle) * Math.min(1, dt * 3.5);
        barrierPivot.rotation.z = barrierAngle;

        // Hafif rüzgarda bayrak dalgalanması
        flagMeshes.forEach((fm, idx) => {
          fm.rotation.y = Math.sin(time * 2.8 + idx) * 0.14;
        });

        campusPedStates.forEach((p, idx) => {
          p.hitCd = Math.max(0, p.hitCd - dt);
          if (p.knockTimer > 0) {
            p.knockTimer -= dt;
            if (p.knockTimer > 1.8) {
              p.vy -= 18 * dt;
              p.ch.root.position.x += p.vx * dt;
              p.ch.root.position.z += p.vz * dt;
              p.ch.root.position.y = Math.max(0, p.ch.root.position.y + p.vy * dt);
              if (p.ch.root.position.y === 0) { p.vx *= 0.65; p.vz *= 0.65; }
            }
            p.ch.animate(dt, { time, fainted: true });
            if (p.knockTimer <= 0) {
              p.ch.root.position.set(p.hx, 0, p.hz);
              p.ch.root.rotation.y = p.hyaw;
              p.ch.root.rotation.z = 0;
            }
          } else {
            p.ch.animate(dt, { time, reach: idx === 0 && phase === "gate_check" ? 0.6 : 0 });
          }
        });

        const mv = Game.Input.getMoveVector();

        if (phase === "gate_check") {
          Game.UI.setInteractPrompt(Game.Dialogue.isActive() ? null : "E", "Öğrenci Kartını Göster");
          camera.position.lerp(new THREE.Vector3(4.5, 4.3, GATE_Z + 16), Math.min(1, dt * 4));
          camera.lookAt(0.5, 2.2, GATE_Z - 4);
          return;
        }

        if (phase === "drive_to_park") {
          if (mv.y < 0) {
            carSpeed = Math.min(12.5, carSpeed + 16 * dt);
          } else if (mv.y > 0) {
            carSpeed = Math.max(-6.5, carSpeed - 15 * dt);
          } else {
            const drag = 11 * dt;
            if (Math.abs(carSpeed) <= drag) carSpeed = 0;
            else carSpeed -= Math.sign(carSpeed) * drag;
          }
          if (Math.abs(carSpeed) > 0.2) {
            carYaw -= mv.x * 1.9 * dt * (carSpeed >= 0 ? 1 : -1);
          }
          const prevX = playerCar.position.x;
          const prevZ = playerCar.position.z;
          playerCar.position.x -= Math.sin(carYaw) * carSpeed * dt;
          playerCar.position.z -= Math.cos(carYaw) * carSpeed * dt;
          playerCar.position.x = Math.max(-21.8, Math.min(11.5, playerCar.position.x));
          playerCar.position.z = Math.max(-2.2, Math.min(GATE_Z + 9, playerCar.position.z));

          // Kampüs güvenlik kulübesi & giriş direkleri çarpışması
          const campusCarBoxes = [
            { x: 7.8, z: GATE_Z + 1.2, hw: 2.35, hd: 2.35 },
            { x: -6.4, z: GATE_Z, hw: 1.55, hd: 1.55 },
            { x: 6.4, z: GATE_Z, hw: 1.55, hd: 1.55 }
          ];
          for (const cb of campusCarBoxes) {
            if (Math.abs(playerCar.position.x - cb.x) < cb.hw && Math.abs(playerCar.position.z - cb.z) < cb.hd) {
              playerCar.position.x = prevX;
              playerCar.position.z = prevZ;
              carSpeed *= -0.22;
              if (Game.Audio.sfxShield) Game.Audio.sfxShield();
              Game.Engine3D.shake(0.18, 0.12);
              break;
            }
          }
          for (const pp of parkedPositions) {
            if (Math.abs(playerCar.position.x - pp.x) < 2.25 && Math.abs(playerCar.position.z - pp.z) < 4.6) {
              playerCar.position.x = prevX;
              playerCar.position.z = prevZ;
              carSpeed *= -0.25;
              if (Game.Audio.sfxShield) Game.Audio.sfxShield();
              Game.Engine3D.shake(0.18, 0.12);
              break;
            }
          }
          // Kampüs güvenlik/öğrenci çarpışma tepkisi!
          if (Math.abs(carSpeed) > 1.8) {
            campusPedStates.forEach((p) => {
              if (p.hitCd > 0) return;
              if (Math.hypot(playerCar.position.x - p.ch.root.position.x, playerCar.position.z - p.ch.root.position.z) < 2.15) {
                p.hitCd = 1.6;
                p.knockTimer = 3.2;
                const dx = p.ch.root.position.x - playerCar.position.x;
                const dz = p.ch.root.position.z - playerCar.position.z;
                const len = Math.max(0.2, Math.hypot(dx, dz));
                const push = Math.min(11, 5.0 + Math.abs(carSpeed) * 0.55);
                p.vx = (dx / len) * push;
                p.vz = (dz / len) * push;
                p.vy = 5.4;
                carSpeed *= 0.72;
                if (Game.Audio.sfxHit) Game.Audio.sfxHit();
                Game.Engine3D.shake(0.26, 0.18);
                if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("HOP! KAMPÜS YAYASI!", "#ff6b6b");
              }
            });
          }

          playerCar.rotation.y = carYaw;
          if (playerCar.userData.wheels) {
            playerCar.userData.wheels.forEach((w, idx) => {
              w.rotation.x -= carSpeed * dt * 2.2;
              if (idx < 2) w.rotation.y = -mv.x * 0.32;
            });
          }
          if (playerCar.userData.tailMat) {
            playerCar.userData.tailMat.emissiveIntensity = mv.y > 0 ? 3.2 : 0.8;
          }
          if (Game.Audio.updateEngineSound) Game.Audio.updateEngineSound(Math.abs(carSpeed), Math.abs(carSpeed) > 0.4);

          const distSlot = Math.hypot(playerCar.position.x - targetSlot.x, playerCar.position.z - targetSlot.z);
          const normYaw = Math.abs(Math.sin(carYaw));
          const inSlot = distSlot < 3.8 && normYaw < 0.55;
          parkHighlightMat.color.setHex(inSlot ? 0x45ff79 : distSlot < 4.2 ? 0x38bdf8 : 0xfacc15);
          parkHighlightMat.opacity = inSlot ? 0.68 : 0.34 + Math.sin(time * 4) * 0.12;
          Game.UI.setInteractPrompt(inSlot ? "E" : null, "Park Et ve Arabadan İn");

          camera.position.lerp(
            new THREE.Vector3(playerCar.position.x + Math.sin(carYaw) * 9.5, 5.2, playerCar.position.z + Math.cos(carYaw) * 9.5),
            Math.min(1, dt * 5)
          );
          camera.lookAt(playerCar.position.x, 1.4, playerCar.position.z - 2.0);
          return;
        }

        // Kapıdan in -> bagaja yürü -> bagajı aç -> laptopu al -> bagajı kapat!
        if (phase === "exiting_trunk") {
          exitAnim += dt;
          const dPivot = playerCar.userData.driverDoorPivot;
          const tPivot = playerCar.userData.trunkPivot;
          const tLap = playerCar.userData.trunkLaptop;
          const cx = playerCar.position.x;
          const cz = playerCar.position.z;

          if (exitAnim < 0.75) {
            const p = exitAnim / 0.75;
            if (dPivot) dPivot.rotation.y = -p * 1.12;
            burak.root.position.x = cx - 1.0 - p * 0.85;
            burak.root.position.z = cz - 0.1;
            burak.root.rotation.y = -Math.PI * 0.5;
            burak.animate(dt, { time, speed: 3.0 });
          } else if (exitAnim < 1.35) {
            const p = (exitAnim - 0.75) / 0.6;
            if (dPivot) dPivot.rotation.y = -1.12 * (1 - p);
            burak.root.position.x = cx - 1.85;
            burak.root.position.z = cz - 0.1 + p * 3.15;
            burak.root.rotation.y = 0;
            burak.animate(dt, { time, speed: 3.6 });
          } else if (exitAnim < 2.15) {
            const p = (exitAnim - 1.35) / 0.8;
            if (dPivot) dPivot.rotation.y = 0;
            burak.root.position.x = cx - 1.85 + p * 1.85;
            burak.root.position.z = cz + 3.05;
            burak.root.rotation.y = Math.PI * 0.5;
            burak.animate(dt, { time, speed: 3.2 });
          } else if (exitAnim < 2.95) {
            const p = (exitAnim - 2.15) / 0.8;
            if (!trunkOpened) {
              trunkOpened = true;
              if (Game.Audio.sfxCarDoor) Game.Audio.sfxCarDoor();
              if (tLap) tLap.visible = true;
            }
            if (tPivot) tPivot.rotation.x = -p * 1.12;
            burak.root.rotation.y = Math.PI;
            burak.animate(dt, { time, reach: p });
          } else if (exitAnim < 3.65) {
            const p = (exitAnim - 2.95) / 0.7;
            if (tLap) tLap.visible = p < 0.35;
            heldLaptop.visible = p >= 0.35;
            if (tPivot) tPivot.rotation.x = -1.12 * (1 - p);
            burak.animate(dt, { time, reach: 1 - p });
          } else {
            if (tPivot) tPivot.rotation.x = 0;
            heldLaptop.visible = true;
            phase = "walk_to_dmf";
            doorBeacon.visible = true;
            Game.UI.setObjective("LAPTOP ALINDI!", "Şimdi elinde laptopla DMF binasına yürüyüp [E] ile içeri gir!");
          }
          camera.position.lerp(new THREE.Vector3(cx - 4.4, 3.6, cz + 7.2), Math.min(1, dt * 4));
          camera.lookAt(cx - 0.3, 1.1, cz + 1.5);
          return;
        }

        // DMF Binasına Yürüyüş!
        doorBeacon.scale.setScalar(0.92 + Math.sin(time * 4.5) * 0.12);
        let spd = 0;
        if (mv.x !== 0 || mv.y !== 0) {
          spd = 5.4;
          const prevX = burak.root.position.x;
          const prevZ = burak.root.position.z;
          const tryX = Math.max(-24, Math.min(24, prevX + mv.x * spd * dt));
          const tryZ = Math.max(DMF_Z + 5.6, Math.min(10, prevZ + mv.y * spd * dt));
          const hitsCar = (px, pz) => {
            if (Math.abs(px - playerCar.position.x) < 1.3 && Math.abs(pz - playerCar.position.z) < 2.6) return true;
            for (const pp of parkedPositions) {
              if (Math.abs(px - pp.x) < 1.35 && Math.abs(pz - pp.z) < 2.6) return true;
            }
            return false;
          };
          let nx = tryX;
          let nz = tryZ;
          if (hitsCar(nx, prevZ)) nx = prevX;
          if (hitsCar(nx, nz)) nz = prevZ;
          burak.root.position.x = nx;
          burak.root.position.z = nz;
          burak.root.rotation.y = Math.atan2(mv.x, mv.y);
        }
        if (heldLaptop.visible) {
          heldLaptop.position.y = 1.17 + (spd > 0.5 ? Math.abs(Math.sin(time * 9)) * 0.032 : Math.sin(time * 2.2) * 0.012);
        }
        burak.animate(dt, { time, speed: spd, carrying: heldLaptop.visible });
        if (spd > 0.5) {
          stepTimer -= dt;
          if (stepTimer <= 0) {
            stepTimer = 0.3;
            Game.Audio.sfxStep();
          }
        }

        const distDoor = Math.hypot(burak.root.position.x - DMF_X, burak.root.position.z - (DMF_Z + 6.2));
        Game.UI.setInteractPrompt(distDoor < 5.6 ? "E" : null, "DMF'ye Gir");

        camera.position.lerp(new THREE.Vector3(burak.root.position.x + 1.5, 4.6, burak.root.position.z + 9.2), Math.min(1, dt * 5));
        camera.lookAt(burak.root.position.x + 1.0, 2.0, burak.root.position.z - 6.0);
      },
      skip() {
        if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
        Game.Engine3D.goToScene("classroom_presentation");
      }
    };
  };
})();
