window.Game = window.Game || {};

// Yeniden tasarlanmış stilize/low-poly 3D karakter iskeleti ve detaylı silüet motoru
Game.Characters3D = (function () {
  // Malzeme kontrast kütüphanesi (mat kumaş, deri, fırçalanmış metal, parlak altın, yumuşak kürk)
  function clothMat(color, opts) {
    const o = opts || {};
    return new THREE.MeshStandardMaterial({
      color,
      roughness: o.roughness !== undefined ? o.roughness : 0.88,
      metalness: o.metalness !== undefined ? o.metalness : 0.02,
      emissive: o.emissive !== undefined ? o.emissive : 0x000000,
      emissiveIntensity: o.emissiveIntensity !== undefined ? o.emissiveIntensity : 0
    });
  }
  function leatherMat(color) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.56, metalness: 0.08 });
  }
  function metalMat(color, roughness) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: roughness !== undefined ? roughness : 0.24,
      metalness: 0.86
    });
  }
  function goldMat(color) {
    return new THREE.MeshStandardMaterial({
      color: color !== undefined ? color : 0xf0be48,
      roughness: 0.19,
      metalness: 0.94
    });
  }
  function furMat(color) {
    return new THREE.MeshStandardMaterial({
      color: color !== undefined ? color : 0xf2ece1,
      roughness: 0.96,
      metalness: 0.0
    });
  }
  function skinMatFn() {
    return new THREE.MeshStandardMaterial({ color: 0xe6b48a, roughness: 0.62, metalness: 0.02 });
  }

  // Omuz -> göğüs -> ince bel -> basen kıvrımlı stilize gövde profili (LatheGeometry!)
  function makeSculptedTorso(shoulderScale, waistPinch, robeFlare, material) {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(robeFlare || 0.23, 0.02),
      new THREE.Vector2(waistPinch || 0.2, 0.2),
      new THREE.Vector2(0.25 * (shoulderScale || 1), 0.48),
      new THREE.Vector2(0.285 * (shoulderScale || 1), 0.62),
      new THREE.Vector2(0.18 * (shoulderScale || 1), 0.72),
      new THREE.Vector2(0.095, 0.75)
    ];
    const geo = new THREE.LatheGeometry(pts, 14);
    geo.scale(1.06, 1.0, 0.78);
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Yuvarlak eklemli kol/bacak üretici (omuz/kalça küresi + dirsek/diz küresi + ayakkabı/el!)
  function makeJointedLimb(topR, midR, botR, len, upperMat, lowerMat, endOpts) {
    const eo = endOpts || {};
    const hip = new THREE.Group();

    const topJoint = new THREE.Mesh(new THREE.SphereGeometry(topR * 1.06, 10, 8), upperMat);
    topJoint.castShadow = true;
    hip.add(topJoint);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(topR, midR, len * 0.5, 10), upperMat);
    upper.position.y = -len * 0.25;
    upper.castShadow = true;
    hip.add(upper);

    const knee = new THREE.Group();
    knee.position.y = -len * 0.5;
    hip.add(knee);

    const midJoint = new THREE.Mesh(new THREE.SphereGeometry(midR * 1.04, 10, 8), eo.jointMat || lowerMat);
    midJoint.castShadow = true;
    knee.add(midJoint);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(midR, botR, len * 0.48, 10), lowerMat);
    lower.position.y = -len * 0.24;
    lower.castShadow = true;
    knee.add(lower);

    if (eo.type === "sneaker") {
      // Kot pantolon paça kıvrımı
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(botR * 1.18, botR * 1.16, 0.08, 10), clothMat(0x2d4a70));
      cuff.position.y = -len * 0.43;
      knee.add(cuff);
      // Tabanlı & bağcıklı modern spor ayakkabı
      const shoeMat = clothMat(eo.shoeColor || 0xf4f6f9, { roughness: 0.65 });
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.055, 0.35), clothMat(0xffffff, { roughness: 0.55 }));
      sole.position.set(0, -len * 0.52 - 0.02, 0.085);
      const upperShoe = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.1, 0.3), shoeMat);
      upperShoe.position.set(0, -len * 0.46 - 0.01, 0.07);
      upperShoe.castShadow = true;
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), clothMat(0xe2e8f0, { roughness: 0.5 }));
      toe.scale.set(1.0, 0.65, 1.1);
      toe.position.set(0, -len * 0.48, 0.2);
      // Bağcık şeritleri
      for (let lz = 0.03; lz <= 0.13; lz += 0.05) {
        const lace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.018), clothMat(0xf8fafc));
        lace.position.set(0, -len * 0.415, lz);
        knee.add(lace);
      }
      knee.add(sole, upperShoe, toe);
    } else if (eo.type === "boot") {
      const bootM = leatherMat(eo.bootColor || 0x3b2314);
      const bootTop = new THREE.Mesh(new THREE.CylinderGeometry(botR * 1.18, botR * 1.08, 0.14, 10), bootM);
      bootTop.position.y = -len * 0.42;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.33), bootM);
      foot.position.set(0, -len * 0.51, 0.08);
      foot.castShadow = true;
      knee.add(bootTop, foot);
    } else if (eo.type === "hand") {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(botR * 1.15, botR * 1.08, 0.06, 10), eo.cuffMat || upperMat);
      cuff.position.y = -len * 0.46;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(botR * 1.08, 10, 8), eo.handMat || skinMatFn());
      hand.scale.set(0.95, 1.15, 0.85);
      hand.position.y = -len * 0.53;
      knee.add(cuff, hand);
    }

    return { hip, knee };
  }

  // Kavisli Türk Palası / Yatağan (Yeniçeri & Paşa için!) vs düz şövalye kılıcı (Burak!)
  function makeSword(isCurved) {
    const g = new THREE.Group();
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.24, 8), leatherMat(0x4a2c16));
    grip.rotation.x = Math.PI / 2;
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), goldMat());
    pommel.position.z = -0.13;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.055), goldMat());
    guard.position.z = 0.12;
    g.add(grip, pommel, guard);

    if (isCurved) {
      // Kavisli yatağan / pala namlusu
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.1, 0.54), metalMat(0xe8eef5, 0.16));
      seg1.position.set(0, 0.02, 0.4);
      seg1.rotation.x = -0.05;
      const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.13, 0.52), metalMat(0xf0f5fa, 0.14));
      seg2.position.set(0, 0.09, 0.86);
      seg2.rotation.x = -0.22;
      seg1.castShadow = seg2.castShadow = true;
      g.add(seg1, seg2);
    } else {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.095, 1.0), metalMat(0xe6edf5, 0.18));
      blade.position.set(0, 0, 0.64);
      blade.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), metalMat(0xf0f5fa, 0.14));
      tip.rotation.x = Math.PI / 2;
      tip.position.set(0, 0, 1.22);
      g.add(blade, tip);
    }

    const trailGeo = new THREE.RingGeometry(0.55, 1.22, 18, 1, -0.8, 1.6);
    const trailMat = new THREE.MeshBasicMaterial({
      color: 0xffe99a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    const trail = new THREE.Mesh(trailGeo, trailMat);
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(0, 0.05, 0.45);
    g.add(trail);

    g.userData.trailMat = trailMat;
    return g;
  }

  // Osmanlı yuvarlak kalkanı (Burak için)
  function makeOttomanShield() {
    const g = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 20), goldMat());
    rim.rotation.x = Math.PI / 2;
    rim.castShadow = true;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.08, 20), clothMat(0x8a1c28, { roughness: 0.45 }));
    body.rotation.x = Math.PI / 2;
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), goldMat(0xffe082));
    boss.position.z = 0.04;
    g.add(rim, body, boss);

    const glowMat = new THREE.MeshBasicMaterial({ color: 0x45ff79, transparent: true, opacity: 0, wireframe: true });
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.49, 12, 10), glowMat);
    g.add(glow);
    g.userData.glowMat = glowMat;
    return g;
  }

  // Bizans haçlı/armalı uzun kalkanı (Bizans askeri & Komutan için net ayrım!)
  function makeByzantineShield(isBoss) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.88, 0.07),
      metalMat(isBoss ? 0x6b162a : 0x4f214a, 0.42)
    );
    body.castShadow = true;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.92, 0.05), goldMat(isBoss ? 0xffd54f : 0xc89e48));
    rim.position.z = -0.01;
    // Altın Bizans haçı / arması
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.09), goldMat());
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.09), goldMat());
    crossH.position.y = 0.1;
    g.add(body, rim, crossV, crossH);
    return g;
  }

  // Bizans askeri için daha uzun, sivri uçlu mızrak
  function makeLongSpear(isBoss) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, isBoss ? 2.55 : 2.35, 8), leatherMat(0x4e321b));
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.56;
    shaft.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.12, 8), goldMat());
    collar.rotation.x = Math.PI / 2;
    collar.position.z = isBoss ? 1.8 : 1.7;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), metalMat(0xe2e8f0, 0.15));
    tip.rotation.x = Math.PI / 2;
    tip.position.z = isBoss ? 2.02 : 1.92;
    g.add(shaft, collar, tip);
    return g;
  }

  // Katmanlı, kıvrımlı Osmanlı sarığı (kavuk) + yakut/zümrüt broş + sorguç tüyü!
  function makeWrappedTurban(isSultan) {
    const g = new THREE.Group();
    const wrapMat = clothMat(0xf8f3e8, { roughness: 0.9 });
    // Alt takke kubbe
    const cap = new THREE.Mesh(new THREE.SphereGeometry(isSultan ? 0.27 : 0.24, 16, 12), clothMat(isSultan ? 0x8b1426 : 0xa11f2c));
    cap.position.y = 0.48;
    g.add(cap);
    // 4 kat çapraz sarım kuşakları (gerçek sarık dokusu!)
    const rings = isSultan ? 4 : 3;
    for (let i = 0; i < rings; i++) {
      const r = (isSultan ? 0.28 : 0.24) + (i === 1 ? 0.035 : 0.015);
      const torus = new THREE.Mesh(new THREE.TorusGeometry(r, 0.082 - i * 0.008, 10, 20), wrapMat);
      torus.position.y = 0.34 + i * 0.075;
      torus.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.16 : -0.14);
      torus.rotation.y = i * 0.35;
      torus.scale.set(1.06, 0.98, 1.0);
      torus.castShadow = true;
      g.add(torus);
    }
    // Altın broş yuvası + Zümrüt (Fatih) / Yakut (Paşa) taş!
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 12), goldMat());
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(0, 0.43, isSultan ? 0.33 : 0.29);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.048, 0),
      new THREE.MeshStandardMaterial({
        color: isSultan ? 0x10b981 : 0xe11d48,
        roughness: 0.12,
        metalness: 0.3,
        emissive: isSultan ? 0x064e3b : 0x4c0519,
        emissiveIntensity: 0.45
      })
    );
    gem.position.set(0, 0.43, isSultan ? 0.35 : 0.31);
    // Dik sorguç tüyü
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.048, isSultan ? 0.42 : 0.36, 7),
      clothMat(isSultan ? 0xf8fafc : 0x45ff79, { roughness: 0.65 })
    );
    plume.scale.set(0.65, 1.0, 1.0);
    plume.position.set(0, isSultan ? 0.68 : 0.62, isSultan ? 0.28 : 0.24);
    plume.rotation.x = -0.18;
    g.add(bezel, gem, plume);
    return g;
  }

  // Kuşak & bele takılı hançer/kılıç kını (Fatih & Paşa)
  function makeDaggerSheath(x, z, rotZ) {
    const g = new THREE.Group();
    g.position.set(x, 0.05, z);
    g.rotation.set(0.35, 0, rotZ);
    const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.48, 8), goldMat(0xd4a948));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.06, 8), clothMat(0x881337));
    band.position.y = 0.08;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.16, 8), furMat(0xe8e2d5));
    hilt.position.y = 0.3;
    g.add(scabbard, band, hilt);
    return g;
  }

  function create(role) {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.92;
    root.add(bodyPivot);

    const skinMat = skinMatFn();
    const darkHair = clothMat(0x21150e, { roughness: 0.9 });

    let torsoColor = 0x197f69;
    let legColor = 0x26436e;
    let sleeveColor = 0x197f69;
    let shoulderScale = 1.0;
    let waistPinch = 0.2;
    let robeFlare = 0.24;
    let hasRobe = false;
    let scale = 1.0;
    let limbType = "boot";
    let shoeColor = 0xf4f6f9;

    if (role === "pasa") {
      torsoColor = 0x8f1829;
      sleeveColor = 0x9c1e30;
      legColor = 0x2c1b22;
      shoulderScale = 1.12;
      waistPinch = 0.24;
      robeFlare = 0.34;
      hasRobe = true;
      scale = 1.1;
    } else if (role === "fatih") {
      torsoColor = 0x681022;
      sleeveColor = 0x7a1428;
      legColor = 0x26141a;
      shoulderScale = 1.24;
      waistPinch = 0.26;
      robeFlare = 0.38;
      hasRobe = true;
      scale = 1.18;
    } else if (role === "janissary") {
      torsoColor = 0x9f1e24;
      sleeveColor = 0x9f1e24;
      legColor = 0x1d3154;
      shoulderScale = 1.06;
      robeFlare = 0.31;
      hasRobe = true;
      scale = 1.04;
    } else if (role === "musician") {
      torsoColor = 0xb45309;
      sleeveColor = 0x92400e;
      legColor = 0x1e293b;
      shoulderScale = 0.98;
      robeFlare = 0.29;
      hasRobe = true;
      scale = 1.0;
    } else if (role === "professor") {
      torsoColor = 0x1e2f4f;
      sleeveColor = 0x1e2f4f;
      legColor = 0x162033;
      shoulderScale = 1.08;
      scale = 1.08;
    } else if (role === "security") {
      torsoColor = 0x132642;
      sleeveColor = 0x162d4f;
      legColor = 0x0f172a;
      shoulderScale = 1.08;
      scale = 1.06;
    } else if (role === "student") {
      const palette = [0x3b5998, 0x7c3aed, 0xb45309, 0x0f766e, 0xbe123c, 0x334155];
      const pick = palette[Math.floor(Math.random() * palette.length)];
      torsoColor = pick;
      sleeveColor = pick;
      legColor = 0x1f2d45;
      limbType = "sneaker";
      shoeColor = 0xe5e7eb;
      scale = 0.96;
    } else if (role === "guard" || role === "commander") {
      torsoColor = role === "commander" ? 0x6f1224 : 0x56214c;
      sleeveColor = role === "commander" ? 0xb5892a : 0x6c788a;
      legColor = role === "commander" ? 0x2a141c : 0x2b2434;
      shoulderScale = role === "commander" ? 1.24 : 1.08;
      scale = role === "commander" ? 1.26 : 1.05;
    } else if (role === "burak") {
      torsoColor = 0x158068;
      sleeveColor = 0x158068;
      legColor = 0x294b78;
      limbType = "sneaker";
      shoeColor = 0xf4f6f9;
      shoulderScale = 1.02;
    }

    // Ana gövde (LatheGeometry omuz/göğüs/bel ayrımı!)
    const torsoMat = (role === "guard" || role === "commander")
      ? clothMat(torsoColor, { roughness: 0.72 })
      : clothMat(torsoColor);
    const torso = makeSculptedTorso(shoulderScale, waistPinch, robeFlare, torsoMat);
    bodyPivot.add(torso);

    // ─── ROL BAZLI GÖVDE & KIYAFET DETAYLARI ───
    if (role === "burak") {
      // Kanguru ön cebi
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), clothMat(0x106652));
      pocket.position.set(0, 0.2, 0.19);
      bodyPivot.add(pocket);
      // Arkada kapüşon kıvrımı
      const hoodRoll = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.072, 10, 16), clothMat(0x0f5c4a));
      hoodRoll.rotation.x = Math.PI / 2 + 0.18;
      hoodRoll.position.set(0, 0.7, -0.04);
      const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), clothMat(0x0f5c4a));
      hoodBack.scale.set(1.15, 0.72, 0.8);
      hoodBack.position.set(0, 0.65, -0.18);
      bodyPivot.add(hoodRoll, hoodBack);
      // Sarkan beyaz kapüşon ipleri + metal uçlar
      for (const sx of [-0.065, 0.065]) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 6), clothMat(0xf8fafc));
        cord.position.set(sx, 0.56, 0.22);
        const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.035, 6), metalMat(0xdce6f0));
        aglet.position.set(sx, 0.43, 0.22);
        bodyPivot.add(cord, aglet);
      }
      // Modern küçük sırt çantası + ön fermuar cebi + omuz askıları!
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.18), clothMat(0x28303d, { roughness: 0.82 }));
      pack.position.set(0, 0.39, -0.25);
      pack.castShadow = true;
      const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.05), clothMat(0x1f2530));
      packPocket.position.set(0, 0.28, -0.35);
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.02), metalMat(0xcbd5e1));
      zip.position.set(0, 0.36, -0.375);
      for (const sx of [-0.14, 0.14]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.035), clothMat(0x1e242f));
        strap.position.set(sx, 0.44, 0.2);
        bodyPivot.add(strap);
      }
      bodyPivot.add(pack, packPocket, zip);
    } else if (role === "fatih" || role === "pasa") {
      // Geniş katmanlı altın şeritli kaftan etekleri + iç elbise
      const innerRobe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.38, 0.68, 14),
        clothMat(role === "fatih" ? 0x162e4d : 0x263248)
      );
      innerRobe.position.y = -0.24;
      bodyPivot.add(innerRobe);

      // Açık önlü kaftan etek kanatları + altın bordür
      const outerSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, role === "fatih" ? 0.5 : 0.45, 0.66, 14, 1, false, 0.32, Math.PI * 1.8),
        clothMat(torsoColor)
      );
      outerSkirt.rotation.y = Math.PI - 0.22;
      outerSkirt.position.y = -0.23;
      outerSkirt.castShadow = true;
      const goldHem = new THREE.Mesh(
        new THREE.TorusGeometry(role === "fatih" ? 0.49 : 0.44, 0.028, 8, 20),
        goldMat()
      );
      goldHem.rotation.x = Math.PI / 2;
      goldHem.position.y = -0.55;
      bodyPivot.add(outerSkirt, goldHem);

      // Ön dikey altın işlemeli şeritler
      for (const sx of [-0.09, 0.09]) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.72, 0.44), goldMat());
        trim.position.set(sx, 0.36, 0.03);
        bodyPivot.add(trim);
      }

      // Omuzlarda geniş lüks kürk yaka (samur kürk!)
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(role === "fatih" ? 0.31 : 0.27, 0.095, 10, 18),
        furMat(role === "fatih" ? 0xf5f0e6 : 0xe9e1d2)
      );
      collar.rotation.x = Math.PI / 2;
      collar.scale.set(1.14, 0.9, 1.0);
      collar.position.set(0, 0.68, 0.0);
      bodyPivot.add(collar);

      // Kalın işlemeli kuşak + altın toka + sarkan hançer/kılıç kını
      const sash = new THREE.Mesh(new THREE.CylinderGeometry(waistPinch + 0.05, waistPinch + 0.06, 0.16, 14), goldMat(role === "fatih" ? 0xd9a738 : 0x1e3a5f));
      sash.scale.set(1.08, 1, 0.84);
      sash.position.y = 0.08;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.06), goldMat(0xffe082));
      buckle.position.set(0, 0.08, 0.24);
      bodyPivot.add(sash, buckle, makeDaggerSheath(-0.28, 0.08, 0.42));
    } else if (role === "janissary") {
      // Yeniçeri kırmızı-lacivert kuşaklı kaftan eteği + çapraz deri kayış
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.62, 12), clothMat(torsoColor));
      skirt.position.y = -0.22;
      skirt.castShadow = true;
      const sashRed = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.12, 12), clothMat(0xdc2626));
      sashRed.scale.set(1.06, 1, 0.84);
      sashRed.position.y = 0.14;
      const sashNavy = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.08, 12), clothMat(0x162e56));
      sashNavy.scale.set(1.06, 1, 0.84);
      sashNavy.position.y = 0.06;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.05), goldMat());
      buckle.position.set(0, 0.09, 0.23);
      const crossBelt = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.72, 0.42), leatherMat(0x3b2314));
      crossBelt.rotation.z = 0.42;
      crossBelt.position.set(0, 0.36, 0.01);
      bodyPivot.add(skirt, sashRed, sashNavy, buckle, crossBelt);
    } else if (role === "guard" || role === "commander") {
      // Bizans zırhlı göğüs plakası + metal omuzluklar (pauldron) + mor/bordo tunik eteği!
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.46, 0.34),
        metalMat(role === "commander" ? 0xe6b54c : 0x9aa5b5, 0.22)
      );
      plate.position.set(0, 0.4, 0.02);
      plate.castShadow = true;
      const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.36), goldMat(role === "commander" ? 0x991b1b : 0xd4a948));
      emblem.position.set(0, 0.42, 0.03);
      bodyPivot.add(plate, emblem);

      // Katmanlı metal omuzluklar (Pauldron!)
      for (const side of [-1, 1]) {
        const pauldron = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
          metalMat(role === "commander" ? 0xf0be48 : 0x8f9aaa, 0.2)
        );
        pauldron.position.set(side * (0.31 * shoulderScale), 0.63, 0);
        pauldron.rotation.z = -side * 0.48;
        pauldron.castShadow = true;
        bodyPivot.add(pauldron);
      }

      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.42, 12), clothMat(torsoColor));
      skirt.position.y = -0.1;
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.1, 12), leatherMat(0x2e1f16));
      belt.scale.set(1.06, 1, 0.84);
      belt.position.y = 0.06;
      bodyPivot.add(skirt, belt);
    } else if (role === "musician") {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.38, 0.58, 12), clothMat(torsoColor));
      skirt.position.y = -0.2;
      const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.11, 12), goldMat());
      sash.scale.set(1.06, 1, 0.84);
      sash.position.y = 0.1;
      bodyPivot.add(skirt, sash);
    } else if (role === "professor") {
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.38), clothMat(0xf8fafc));
      shirt.position.set(0, 0.4, 0.04);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.4), clothMat(0x9b1c2c, { roughness: 0.5 }));
      tie.position.set(0, 0.35, 0.05);
      bodyPivot.add(shirt, tie);
    } else if (role === "security") {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.075, 14), clothMat(0xfacc15, { roughness: 0.4, emissive: 0xca8a04, emissiveIntensity: 0.18 }));
      stripe.scale.set(1.06, 1, 0.84);
      stripe.position.y = 0.28;
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.05), goldMat());
      badge.position.set(-0.11, 0.49, 0.22);
      bodyPivot.add(stripe, badge);
    }

    // ─── BOYUN, KAFA & İFADELERİ ZENGİN YÜZ KATMANLARI ───
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.092, 0.16, 10), skinMat);
    neck.position.y = 0.76;
    bodyPivot.add(neck);

    const headPivot = new THREE.Group();
    headPivot.position.y = 0.82;
    bodyPivot.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), skinMat);
    head.scale.set(0.96, 1.06, 1.0);
    head.position.y = 0.2;
    head.castShadow = true;
    headPivot.add(head);

    // Kulaklar & burun
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
      ear.position.set(side * 0.195, 0.19, 0);
      headPivot.add(ear);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 6), skinMat);
    nose.rotation.x = Math.PI * 0.55;
    nose.position.set(0, 0.18, 0.215);
    headPivot.add(nose);

    // Göz akı + göz bebekleri + belirgin kaşlar!
    const scleraMat = clothMat(0xf8fafc, { roughness: 0.35 });
    const pupilMat = clothMat(0x141010, { roughness: 0.25 });
    const browMat = (role === "fatih" || role === "pasa" || role === "janissary") ? darkHair : clothMat(0x2a1d16);
    for (const side of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 8), scleraMat);
      sclera.scale.set(1.0, 0.9, 0.55);
      sclera.position.set(side * 0.072, 0.225, 0.185);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pupilMat);
      pupil.position.set(side * 0.072, 0.225, 0.202);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.019, 0.025), browMat);
      brow.position.set(side * 0.074, 0.272, 0.188);
      brow.rotation.z = (role === "guard" || role === "commander" || role === "janissary") ? -side * 0.22 : side * 0.05;
      headPivot.add(sclera, pupil, brow);
    }

    // ─── BAŞLIKLAR, SAÇLAR, BIYIK & SAKALLAR ───
    if (role === "burak" || role === "student") {
      const hairColors = [0x21150e, 0x3b2416, 0x1a1a1f, 0x5c3a21];
      const hMat = role === "burak" ? darkHair : clothMat(hairColors[Math.floor(Math.random() * hairColors.length)], { roughness: 0.88 });
      // Dağınık modern katmanlı saç (düz yarım küre değil!)
      const hairBase = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hMat);
      hairBase.position.set(0, 0.225, -0.02);
      headPivot.add(hairBase);
      const locks = [
        [0, 0.38, 0.11, -0.35, 0.08, 0.16, 0.11],
        [-0.1, 0.36, 0.08, -0.25, 0.22, 0.14, 0.1],
        [0.11, 0.37, 0.06, -0.2, -0.2, 0.14, 0.1],
        [-0.08, 0.4, -0.04, 0.12, 0.15, 0.13, 0.11],
        [0.08, 0.4, -0.06, 0.18, -0.18, 0.12, 0.11],
        [0, 0.31, -0.17, 0.38, 0, 0.18, 0.12]
      ];
      locks.forEach(([lx, ly, lz, rx, rz, lw, lh]) => {
        const tuft = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, 0.14), hMat);
        tuft.position.set(lx, ly, lz);
        tuft.rotation.set(rx, 0, rz);
        headPivot.add(tuft);
      });
      if (role === "burak") {
        const aura = new THREE.Mesh(
          new THREE.SphereGeometry(0.75, 16, 14),
          new THREE.MeshBasicMaterial({ color: 0x45ff79, transparent: true, opacity: 0.08, side: THREE.BackSide })
        );
        aura.scale.set(0.9, 1.55, 0.8);
        aura.position.y = 0.18;
        bodyPivot.add(aura);
        root.userData.auraMat = aura.material;
      }
    } else if (role === "fatih" || role === "pasa") {
      headPivot.add(makeWrappedTurban(role === "fatih"));
      // Bıyık
      for (const side of [-1, 1]) {
        const mst = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.06), darkHair);
        mst.position.set(side * 0.055, 0.125, 0.185);
        mst.rotation.z = -side * 0.18;
        headPivot.add(mst);
      }
      // Dolgun padişah sakalı (Fatih) / asil sivri sakal (Paşa)
      const beard = new THREE.Mesh(
        new THREE.ConeGeometry(role === "fatih" ? 0.185 : 0.14, role === "fatih" ? 0.28 : 0.2, 10),
        darkHair
      );
      beard.rotation.x = Math.PI;
      beard.scale.set(1.05, 1.0, 0.72);
      beard.position.set(0, role === "fatih" ? 0.01 : 0.04, 0.125);
      headPivot.add(beard);
    } else if (role === "janissary") {
      // Uzun kıvrımlı beyaz keçe börk + altın alın şeridi + pirinç kaşıklık + yatırtma!
      const bork = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.195, 0.44, 14), clothMat(0xf7f2e7, { roughness: 0.92 }));
      bork.position.y = 0.48;
      bork.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.2, 0.075, 14), goldMat());
      band.position.y = 0.31;
      const kasiklik = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.24, 8), goldMat(0xe5b84b));
      kasiklik.position.set(0, 0.45, 0.19);
      const spoonTop = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), goldMat(0xffe082));
      spoonTop.position.set(0, 0.59, 0.19);
      const yatirtma = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.09), clothMat(0xf3ece0, { roughness: 0.92 }));
      yatirtma.position.set(0, 0.42, -0.22);
      yatirtma.rotation.x = 0.42;
      // Pala bıyık!
      for (const side of [-1, 1]) {
        const stache = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.04, 0.06), darkHair);
        stache.position.set(side * 0.068, 0.125, 0.19);
        stache.rotation.z = -side * 0.28;
        headPivot.add(stache);
      }
      headPivot.add(bork, band, kasiklik, spoonTop, yatirtma);
    } else if (role === "guard" || role === "commander") {
      // Sorguçlu bronz/demir Bizans miğferi + yanak korumalığı + burunluk!
      const isBoss = role === "commander";
      const hMat = metalMat(isBoss ? 0xf0be48 : 0xb58644, 0.2);
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hMat);
      helm.position.y = 0.24;
      helm.castShadow = true;
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.028, 8, 16), goldMat());
      brim.rotation.x = Math.PI / 2;
      brim.position.y = 0.25;
      const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.15, 0.04), hMat);
      nasal.position.set(0, 0.19, 0.225);
      const crest = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, isBoss ? 0.28 : 0.17, 0.4),
        clothMat(isBoss ? 0xe11d48 : 0xb91c1c, { roughness: 0.78 })
      );
      crest.position.set(0, isBoss ? 0.55 : 0.49, -0.02);
      headPivot.add(helm, brim, nasal, crest);
    } else if (role === "musician") {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.18, 12), clothMat(0xd97706));
      cap.position.y = 0.36;
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 14), clothMat(0xf8f3e8));
      wrap.rotation.x = Math.PI / 2;
      wrap.position.y = 0.33;
      headPivot.add(cap, wrap);
    } else if (role === "professor") {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), clothMat(0x2e2520));
      hair.position.set(0, 0.22, -0.02);
      const gMat = metalMat(0x1f2937, 0.3);
      const gL = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.011, 6, 12), gMat);
      gL.position.set(-0.072, 0.22, 0.21);
      const gR = gL.clone();
      gR.position.x = 0.072;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.014, 0.014), gMat);
      bridge.position.set(0, 0.22, 0.21);
      headPivot.add(hair, gL, gR, bridge);
    } else if (role === "security") {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 14), clothMat(0x132642));
      cap.position.y = 0.35;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.16), leatherMat(0x090e1a));
      visor.position.set(0, 0.28, 0.21);
      const emb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), goldMat());
      emb.position.set(0, 0.36, 0.21);
      headPivot.add(cap, visor, emb);
    }

    // ─── EKLEMLİ KOLLAR VE BACAKLAR (yuvarlatılmış omuz/dirsek/diz küreleri + eller/ayakkabılar!) ───
    const legUpperMat = clothMat(legColor, { roughness: 0.85 });
    const legL = makeJointedLimb(0.105, 0.088, 0.076, 0.92, legUpperMat, legUpperMat, {
      type: limbType,
      shoeColor,
      bootColor: 0x3b2314
    });
    legL.hip.position.set(-0.12 * shoulderScale, 0.02, 0);
    const legR = makeJointedLimb(0.105, 0.088, 0.076, 0.92, legUpperMat, legUpperMat, {
      type: limbType,
      shoeColor,
      bootColor: 0x3b2314
    });
    legR.hip.position.set(0.12 * shoulderScale, 0.02, 0);
    bodyPivot.add(legL.hip, legR.hip);

    const armMat = clothMat(sleeveColor, { roughness: 0.84 });
    const armLowerMat = (role === "guard" || role === "commander") ? metalMat(0x9aa5b5, 0.3) : armMat;
    const armL = makeJointedLimb(0.084, 0.07, 0.058, 0.68, armMat, armLowerMat, {
      type: "hand",
      handMat: skinMat,
      cuffMat: (role === "fatih" || role === "pasa") ? goldMat() : armMat
    });
    armL.hip.position.set(-0.31 * shoulderScale, 0.63, 0);
    const armR = makeJointedLimb(0.084, 0.07, 0.058, 0.68, armMat, armLowerMat, {
      type: "hand",
      handMat: skinMat,
      cuffMat: (role === "fatih" || role === "pasa") ? goldMat() : armMat
    });
    armR.hip.position.set(0.31 * shoulderScale, 0.63, 0);
    bodyPivot.add(armL.hip, armR.hip);

    // ─── SİLAHLAR, KALKANLAR & ENSTRÜMANLAR ───
    let sword = null;
    let shield = null;
    if (role === "burak" || role === "pasa" || role === "janissary") {
      sword = makeSword(role !== "burak");
      sword.position.set(0, -0.34, 0.06);
      armR.knee.add(sword);
      if (role !== "burak") sword.visible = role === "janissary";
    }
    if (role === "burak") {
      shield = makeOttomanShield();
      shield.position.set(-0.08, -0.22, 0.18);
      armL.knee.add(shield);
      shield.visible = false;
      sword.visible = false;
    }
    if (role === "guard" || role === "commander") {
      sword = makeLongSpear(role === "commander");
      sword.position.set(0, -0.28, 0.08);
      armR.knee.add(sword);
      shield = makeByzantineShield(role === "commander");
      shield.position.set(-0.09, -0.22, 0.18);
      armL.knee.add(shield);
    }
    if (role === "musician") {
      const udBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), leatherMat(0x7c441e));
      udBody.scale.set(0.85, 1.1, 0.55);
      udBody.position.set(0.08, -0.26, 0.22);
      const udNeck = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.04), leatherMat(0x4a2810));
      udNeck.position.set(0.08, -0.02, 0.22);
      udNeck.rotation.z = -0.32;
      armL.knee.add(udBody, udNeck);
    }

    // Düşman baş üstü mini can barı
    let hpBarGroup = null;
    let hpBarFill = null;
    if (role === "guard" || role === "commander") {
      hpBarGroup = new THREE.Group();
      hpBarGroup.position.set(0, 2.4, 0);
      hpBarGroup.visible = false;
      const barW = role === "commander" ? 1.05 : 0.72;
      const bg = new THREE.Mesh(
        new THREE.PlaneGeometry(barW, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x111522, side: THREE.DoubleSide })
      );
      hpBarFill = new THREE.Mesh(
        new THREE.PlaneGeometry(barW - 0.04, 0.06),
        new THREE.MeshBasicMaterial({ color: role === "commander" ? 0xf4c152 : 0xef4444, side: THREE.DoubleSide })
      );
      hpBarFill.position.z = 0.01;
      hpBarFill.userData.maxW = barW - 0.04;
      hpBarGroup.add(bg, hpBarFill);
      root.add(hpBarGroup);
    }

    // CGI yumuşak sinematik kontak gölge diski
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 24),
      new THREE.MeshBasicMaterial({ color: 0x080a10, transparent: true, opacity: 0.36 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    root.scale.setScalar(scale);

    return {
      root,
      bodyPivot,
      headPivot,
      legL,
      legR,
      armL,
      armR,
      sword,
      shield,
      role,
      walkPhase: Math.random() * 6.28,
      setArmed(v) {
        if (sword) sword.visible = v;
        if (shield) shield.visible = v;
      },
      setAura(v) {
        if (root.userData.auraMat) root.userData.auraMat.opacity = v ? 0.18 : 0;
      },
      setFlash(active) {
        torso.material.emissive.setHex(active ? 0xff4444 : 0x000000);
        torso.material.emissiveIntensity = active ? 0.7 : 0;
      },
      setHealthBar(ratio) {
        if (!hpBarGroup || !hpBarFill) return;
        const clamped = Math.max(0, Math.min(1, ratio));
        hpBarGroup.visible = clamped > 0 && clamped < 0.999;
        hpBarFill.scale.x = Math.max(0.001, clamped);
        hpBarFill.position.x = -((1 - clamped) * hpBarFill.userData.maxW) * 0.5;
      },
      animate(dt, state) {
        const s = state || {};
        const t = s.time || 0;
        const speed = s.speed || 0;

        let hipY = 0.92;
        let bodyPitch = 0;
        let bodyRoll = 0;
        let rootRotX = 0;
        let rootRotZ = 0;

        if (s.fainted) {
          rootRotZ = Math.PI * 0.48;
          hipY = 0.25;
          legL.hip.rotation.x = 0.1;
          legR.hip.rotation.x = -0.1;
          armL.hip.rotation.x = -0.4;
          armR.hip.rotation.x = 0.3;
        } else if (s.climbing) {
          this.walkPhase += dt * 9.5;
          const p = this.walkPhase;
          legL.hip.rotation.x = -0.6 + Math.sin(p) * 0.55;
          legL.knee.rotation.x = 0.75 - Math.sin(p) * 0.35;
          legR.hip.rotation.x = -0.6 - Math.sin(p) * 0.55;
          legR.knee.rotation.x = 0.75 + Math.sin(p) * 0.35;
          armL.hip.rotation.x = -2.1 - Math.sin(p) * 0.5;
          armR.hip.rotation.x = -2.1 + Math.sin(p) * 0.5;
          bodyPitch = 0.15;
          hipY = 0.92 + Math.abs(Math.sin(p)) * 0.05;
        } else if (s.sitting) {
          hipY = 0.62;
          legL.hip.rotation.x = -1.45;
          legR.hip.rotation.x = -1.45;
          legL.knee.rotation.x = 1.4;
          legR.knee.rotation.x = 1.4;
          if (s.typing) {
            armL.hip.rotation.x = -0.95 + Math.sin(t * 24) * 0.14;
            armR.hip.rotation.x = -0.95 - Math.sin(t * 24) * 0.14;
            armL.knee.rotation.x = -0.45;
            armR.knee.rotation.x = -0.45;
            bodyPitch = 0.12;
          } else {
            armL.hip.rotation.x = -0.5;
            armR.hip.rotation.x = -0.5;
          }
        } else if (s.kneeling) {
          hipY = 0.62;
          legL.hip.rotation.x = -1.25;
          legL.knee.rotation.x = 1.35;
          legR.hip.rotation.x = 0.25;
          legR.knee.rotation.x = 1.5;
          armL.hip.rotation.x = -0.35;
          armR.hip.rotation.x = -0.35;
          bodyPitch = 0.18;
        } else if (speed > 0.15) {
          const freq = 6.5 + Math.min(8, speed * 1.4);
          this.walkPhase += dt * freq;
          const p = this.walkPhase;
          const amp = Math.min(0.88, 0.25 + speed * 0.14);
          legL.hip.rotation.x = Math.sin(p) * amp;
          legR.hip.rotation.x = -Math.sin(p) * amp;
          legL.knee.rotation.x = Math.max(0, -Math.cos(p)) * amp * 0.95;
          legR.knee.rotation.x = Math.max(0, Math.cos(p)) * amp * 0.95;
          armL.hip.rotation.x = -Math.sin(p) * amp * 0.85;
          armR.hip.rotation.x = Math.sin(p) * amp * 0.85;
          armL.knee.rotation.x = -0.35;
          armR.knee.rotation.x = -0.35;
          hipY = 0.92 + Math.abs(Math.sin(p)) * 0.085;
          bodyPitch = 0.06 + Math.min(0.14, speed * 0.02);
          bodyRoll = Math.sin(p) * 0.045;
        } else {
          const br = Math.sin(t * 2.6 + xSeed(root)) * 0.03;
          hipY = 0.92 + br * 0.5;
          legL.hip.rotation.x = 0.02;
          legR.hip.rotation.x = -0.02;
          legL.knee.rotation.x = 0.04;
          legR.knee.rotation.x = 0.04;
          armL.hip.rotation.x = 0.05 + br;
          armR.hip.rotation.x = -0.05 - br;
          armL.knee.rotation.x = -0.15;
          armR.knee.rotation.x = -0.15;
          if (s.reach) {
            armR.hip.rotation.x = -1.35 * s.reach;
            armR.knee.rotation.x = -0.25;
          }
          if (s.dance) {
            hipY = 0.92 + Math.abs(Math.sin(t * 8.5)) * 0.24;
            armL.hip.rotation.x = -1.6 + Math.sin(t * 8.5) * 0.6;
            armR.hip.rotation.x = -1.6 - Math.sin(t * 8.5) * 0.6;
            bodyRoll = Math.sin(t * 4.2) * 0.14;
          }
        }

        if (s.carrying && !s.fainted && !s.sitting) {
          // Doğal laptop / kutu taşıma animasyonu: iki kol öne & içe kapanır, dirsekler ~43° bükülür, eller tam laptop kenarlarını kavrar!
          const carrySway = speed > 0.15 ? Math.sin(this.walkPhase) * 0.045 : Math.sin(t * 2.2) * 0.018;
          armL.hip.rotation.x = -0.55 + carrySway;
          armR.hip.rotation.x = -0.55 - carrySway;
          armL.hip.rotation.z = 0.22;
          armR.hip.rotation.z = -0.22;
          armL.knee.rotation.x = -0.75;
          armR.knee.rotation.x = -0.75;
        } else {
          armL.hip.rotation.z = 0;
        }

        if (s.spinTimer > 0) {
          const prog = 1 - s.spinTimer / 0.36;
          bodyPivot.rotation.y = prog * Math.PI * 2.2;
          armR.hip.rotation.x = -1.45;
          armR.hip.rotation.z = -0.8;
          armL.hip.rotation.x = -1.2;
          if (sword && sword.userData.trailMat) {
            sword.userData.trailMat.color.setHex(0x45ff79);
            sword.userData.trailMat.opacity = 0.92;
          }
        } else if (s.heavyTimer > 0) {
          const prog = 1 - s.heavyTimer / 0.42;
          armR.hip.rotation.x = prog < 0.4 ? -2.45 : -2.45 + ((prog - 0.4) / 0.6) * 3.1;
          bodyPitch += prog < 0.4 ? -0.15 : 0.32;
          bodyPivot.rotation.y = prog < 0.4 ? -0.35 : 0.45;
          if (sword && sword.userData.trailMat) {
            sword.userData.trailMat.color.setHex(0xff6b3d);
            sword.userData.trailMat.opacity = prog >= 0.35 ? 0.95 : 0.15;
          }
        } else if (s.attackTimer > 0) {
          const prog = 1 - s.attackTimer / 0.28;
          const step = s.comboStep || 1;
          if (step === 2) {
            armR.hip.rotation.x = -1.35 + prog * 1.9;
            armR.hip.rotation.z = 0.7 - prog * 1.3;
            bodyPivot.rotation.y = (0.5 - prog) * 1.05;
          } else if (step === 3) {
            armR.hip.rotation.x = -2.35 + prog * 2.95;
            armR.hip.rotation.z = 0;
            bodyPitch += 0.24;
          } else {
            armR.hip.rotation.x = -1.75 + prog * 2.35;
            armR.hip.rotation.z = -0.55 + prog * 1.15;
            bodyPivot.rotation.y = (prog - 0.5) * 0.95;
          }
          if (sword && sword.userData.trailMat) {
            sword.userData.trailMat.color.setHex(step === 3 ? 0xffd54f : 0xffe99a);
            sword.userData.trailMat.opacity = Math.sin(prog * Math.PI) * 0.95;
          }
        } else {
          if (!s.carrying) armR.hip.rotation.z = 0;
          bodyPivot.rotation.y = 0;
          if (sword && sword.userData.trailMat) sword.userData.trailMat.opacity = 0;
        }

        if (s.bashTimer > 0) {
          armL.hip.rotation.x = -1.65;
          armL.knee.rotation.x = -0.15;
          bodyPitch += 0.28;
          if (shield && shield.userData.glowMat) {
            shield.userData.glowMat.color.setHex(0xffd54f);
            shield.userData.glowMat.opacity = 0.95;
          }
        } else if (s.blocking) {
          armL.hip.rotation.x = -1.25;
          armL.knee.rotation.x = -0.75;
          bodyPitch += 0.08;
          if (shield && shield.userData.glowMat) {
            shield.userData.glowMat.color.setHex(0x45ff79);
            shield.userData.glowMat.opacity = 0.72;
          }
        } else if (shield && shield.userData.glowMat) {
          shield.userData.glowMat.opacity = 0;
        }

        if (s.dashing) {
          bodyPitch += 0.35;
          hipY -= 0.08;
        }
        if (s.windup) {
          armR.hip.rotation.x = -2.2;
          armR.knee.rotation.x = -0.4;
        }
        if (s.hitRecoil > 0) {
          const r = Math.min(1, s.hitRecoil);
          bodyPitch -= 0.44 * r;
          bodyRoll += 0.22 * r;
          armL.hip.rotation.x -= 0.55 * r;
          armR.hip.rotation.x -= 0.35 * r;
        }
        if (s.stunned) {
          bodyPitch = -0.22;
          headPivot.rotation.z = Math.sin(t * 14) * 0.22;
        } else {
          headPivot.rotation.z = 0;
        }

        // CGI Motion: yumuşak nefes alma ve ince kafa denge hareketi
        const breath = Math.sin(t * 2.1 + xSeed(root));
        const targetSy = s.fainted ? 1 : 1 + breath * 0.012 + (speed > 0.2 ? Math.abs(Math.sin(this.walkPhase)) * 0.025 : 0);
        const curSy = bodyPivot.scale.y || 1;
        const smoothSy = curSy + (targetSy - curSy) * Math.min(1, dt * 10);
        bodyPivot.scale.set(1 / Math.sqrt(smoothSy), smoothSy, 1 / Math.sqrt(smoothSy));

        if (!s.stunned && !s.fainted) {
          headPivot.rotation.y = Math.sin(t * 1.15 + xSeed(root)) * (speed > 0.2 ? 0.05 : 0.09);
          headPivot.rotation.x = speed > 0.2 ? -0.04 : Math.sin(t * 1.4 + xSeed(root)) * 0.03;
        }

        bodyPivot.position.y = hipY;
        bodyPivot.rotation.x = bodyPitch;
        bodyPivot.rotation.z = bodyRoll;
        root.rotation.x = rootRotX;
        root.rotation.z = rootRotZ;
      }
    };
  }

  function xSeed(obj) {
    return (obj.id || 1) * 0.7;
  }

  return { create };
})();
