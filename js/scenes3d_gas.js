window.Game = window.Game || {};
Game.Scenes3D = Game.Scenes3D || {};
Game.GasStation = Game.GasStation || {};

(function () {
  function setBackdrop(path, filter) {
    const el = document.getElementById("backdrop-layer");
    if (!el) return;
    el.style.backgroundImage = path ? `url("${path}")` : "none";
    el.style.filter = filter || "none";
  }

  function makeCloudySkyTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, "#4e6d8c");
    grad.addColorStop(0.3, "#7b9bb8");
    grad.addColorStop(0.5, "#b7c9d9");
    grad.addColorStop(1.0, "#9ab0bf");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 32; i++) {
      const x = Math.random() * 512;
      const y = 70 + Math.random() * 190;
      const rx = 34 + Math.random() * 82;
      const ry = 10 + Math.random() * 24;
      const cg = g.createRadialGradient(x, y, 2, x, y, rx);
      cg.addColorStop(0, i % 3 === 0 ? "rgba(74,90,108,0.34)" : "rgba(255,255,255,0.48)");
      cg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeConcreteTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#c8cbd0";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3600; i++) {
      const v = 182 + Math.floor(Math.random() * 34);
      g.fillStyle = `rgb(${v},${v},${v - 2})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    g.strokeStyle = "rgba(85,92,102,0.38)";
    g.lineWidth = 3;
    for (let i = 0; i <= 512; i += 128) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 5);
    return tex;
  }

  function makeTileFloorTex(baseA, baseB) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        g.fillStyle = ((x / 32 + y / 32) % 2 === 0) ? baseA : baseB;
        g.fillRect(x, y, 32, 32);
        g.strokeStyle = "rgba(0,0,0,0.08)";
        g.strokeRect(x, y, 32, 32);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 4);
    return tex;
  }

  function makeTotemTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 640;
    const g = c.getContext("2d");
    g.fillStyle = "#f1f5f9";
    g.fillRect(0, 0, 256, 155);
    g.strokeStyle = "#cbd5e1";
    g.lineWidth = 6;
    g.strokeRect(3, 3, 250, 149);
    g.beginPath(); g.arc(128, 64, 42, 0, Math.PI * 2);
    g.strokeStyle = "#dc2626"; g.lineWidth = 10; g.stroke();
    g.beginPath(); g.arc(128, 64, 28, -0.5, 2.7);
    g.strokeStyle = "#1d4ed8"; g.lineWidth = 9; g.stroke();
    g.beginPath(); g.arc(128, 64, 15, 0.8, 4.2);
    g.strokeStyle = "#f97316"; g.lineWidth = 7; g.stroke();
    g.fillStyle = "#b91c1c";
    g.font = "900 34px sans-serif";
    g.textAlign = "center";
    g.fillText("TOTAL", 128, 138);

    g.fillStyle = "#141820";
    g.fillRect(8, 165, 240, 280);
    [
      ["LPG", "24.89", "#facc15"],
      ["BENZİN", "44.50", "#45ff79"],
      ["MOTORİN", "45.10", "#38bdf8"],
      ["EXCELLIUM", "45.90", "#fb923c"]
    ].forEach(([lbl, val, col], idx) => {
      const y = 216 + idx * 64;
      g.fillStyle = "#94a3b8";
      g.font = "bold 17px sans-serif";
      g.textAlign = "left";
      g.fillText(lbl, 22, y - 6);
      g.fillStyle = col;
      g.font = "900 34px monospace";
      g.textAlign = "right";
      g.fillText(val, 234, y);
      if (idx < 3) {
        g.fillStyle = "#2b3342";
        g.fillRect(20, y + 14, 216, 2);
      }
    });

    g.fillStyle = "#f1f5f9";
    g.fillRect(0, 452, 256, 188);
    g.fillStyle = "#1e293b";
    g.font = "900 26px sans-serif";
    g.textAlign = "center";
    g.fillText("MARKET • WC", 128, 502);
    g.fillStyle = "#b91c1c";
    g.font = "bold 22px sans-serif";
    g.fillText("7/24 AÇIK", 128, 542);
    g.fillStyle = "#0f172a";
    g.font = "bold 18px sans-serif";
    g.fillText("OTO YIKAMA", 128, 586);
    g.fillStyle = "#2563eb";
    g.fillText("HAVA • SU", 128, 616);
    return new THREE.CanvasTexture(c);
  }

  function makeSignTex(title, sub, bg, fg, border) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = bg || "#1e242e";
    g.fillRect(0, 0, 512, 128);
    if (border) {
      g.strokeStyle = border;
      g.lineWidth = 8;
      g.strokeRect(5, 5, 502, 118);
    }
    g.fillStyle = fg || "#ffffff";
    g.textAlign = "center";
    if (sub) {
      g.font = "900 44px sans-serif";
      g.fillText(title, 256, 62);
      g.fillStyle = "#fde047";
      g.font = "bold 24px sans-serif";
      g.fillText(sub, 256, 102);
    } else {
      g.font = "900 62px sans-serif";
      g.textBaseline = "middle";
      g.fillText(title, 256, 66);
      g.textBaseline = "alphabetic";
    }
    return new THREE.CanvasTexture(c);
  }

  function makeCanopyFasciaTex() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#2b3038";
    g.fillRect(0, 0, 1024, 128);
    g.fillStyle = "#b91c1c";
    g.fillRect(0, 96, 1024, 32);
    g.fillStyle = "#e2e8f0";
    g.fillRect(0, 0, 1024, 8);
    g.fillStyle = "#dc2626";
    g.font = "900 58px sans-serif";
    g.textAlign = "center";
    g.fillText("TOTAL", 310, 72);
    g.fillStyle = "#f8fafc";
    g.font = "bold 26px sans-serif";
    g.fillText("ŞİLE YOLU • PAŞAKÖY", 680, 68);
    return new THREE.CanvasTexture(c);
  }

  function makePumpScreenTex(liters, tl) {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 100;
    const g = c.getContext("2d");
    g.fillStyle = "#0d131a";
    g.fillRect(0, 0, 160, 100);
    g.fillStyle = "#45ff79";
    g.font = "bold 20px monospace";
    g.textAlign = "right";
    g.fillText(`${tl.toFixed(0)} TL`, 148, 38);
    g.fillStyle = "#fde047";
    g.fillText(`${liters.toFixed(1)} L`, 148, 76);
    return new THREE.CanvasTexture(c);
  }

  // Gerçekçi cam kapılı içecek buzdolabı dokusu (renkli şişe/kutu sıraları + LED ışık!)
  function makeFridgeDoorTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, "#10243b");
    bg.addColorStop(1, "#08121f");
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = "#0284c7";
    g.fillRect(0, 0, 256, 48);
    g.fillStyle = "#ffffff";
    g.font = "900 24px sans-serif";
    g.textAlign = "center";
    g.fillText("SOĞUK İÇECEK", 128, 32);

    const rowCols = [
      ["#ef4444", "#dc2626", "#f87171", "#b91c1c"],
      ["#38bdf8", "#0284c7", "#0ea5e9", "#7dd3fc"],
      ["#22c55e", "#16a34a", "#4ade80", "#facc15"],
      ["#f97316", "#fb923c", "#facc15", "#eab308"],
      ["#e2e8f0", "#cbd5e1", "#93c5fd", "#60a5fa"]
    ];
    for (let r = 0; r < 5; r++) {
      const y = 70 + r * 84;
      g.fillStyle = "#cbd5e1";
      g.fillRect(10, y + 62, 236, 8);
      for (let i = 0; i < 6; i++) {
        const x = 18 + i * 38;
        const col = rowCols[r][i % 4];
        g.fillStyle = col;
        g.fillRect(x, y + 14, 24, 48);
        g.fillStyle = "#ffffff";
        g.fillRect(x + 2, y + 30, 20, 12);
        g.fillStyle = "#0f172a";
        g.fillRect(x + 6, y + 6, 12, 8);
      }
    }
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.beginPath();
    g.moveTo(0, 160); g.lineTo(140, 48); g.lineTo(190, 48); g.lineTo(0, 240); g.closePath(); g.fill();
    g.strokeStyle = "#cbd5e1";
    g.lineWidth = 10;
    g.strokeRect(5, 52, 246, 455);
    return new THREE.CanvasTexture(c);
  }

  // Kasiyer Kız'ın arkasındaki aydınlatmalı sigara & tütün rafı (markasız stilize paket sıraları!)
  function makeCigaretteRackTex() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 384;
    const g = c.getContext("2d");
    g.fillStyle = "#161920";
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = "#b91c1c";
    g.fillRect(0, 0, 512, 46);
    g.fillStyle = "#fef08a";
    g.font = "900 22px sans-serif";
    g.textAlign = "center";
    g.fillText("18+  •  TÜTÜN & SİGARA REYONU", 256, 30);

    const packCols = ["#e2e8f0", "#1e3a8a", "#b91c1c", "#f59e0b", "#15803d", "#334155", "#0284c7", "#7c2d12"];
    for (let r = 0; r < 5; r++) {
      const y = 62 + r * 62;
      g.fillStyle = "#2b303a";
      g.fillRect(10, y + 48, 492, 8);
      for (let i = 0; i < 16; i++) {
        const x = 14 + i * 30;
        const col = packCols[(r * 3 + i) % packCols.length];
        g.fillStyle = col;
        g.fillRect(x, y + 6, 24, 42);
        g.fillStyle = "rgba(255,255,255,0.85)";
        g.fillRect(x + 2, y + 32, 20, 12);
        g.fillStyle = "#0f172a";
        g.fillRect(x + 4, y + 36, 16, 4);
      }
    }
    g.strokeStyle = "#475569";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 376);
    return new THREE.CanvasTexture(c);
  }

  function makeFreezerTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#dc2626";
    g.fillRect(0, 0, 256, 30);
    g.fillStyle = "#ffffff";
    g.font = "900 18px sans-serif";
    g.textAlign = "center";
    g.fillText("DONDURMA", 128, 21);
    const cols = ["#fda4af", "#fde047", "#93c5fd", "#86efac", "#fdba74", "#c4b5fd"];
    for (let i = 0; i < 6; i++) {
      g.fillStyle = cols[i];
      g.fillRect(14 + i * 38, 44, 30, 68);
      g.strokeStyle = "#94a3b8";
      g.strokeRect(14 + i * 38, 44, 30, 68);
    }
    return new THREE.CanvasTexture(c);
  }

  function makeNpcChatReply(npcId, rawMsg) {
    const m = rawMsg.toLocaleLowerCase("tr-TR");
    const has = (...words) => words.some((w) => m.includes(w));

    if (npcId === "pompaci") {
      if (has("selam", "merhaba", "naber", "günaydın", "iyi akşam", "kolay gel")) {
        return { speakerId: "POMPACI", sender: "Pompacı Abi", text: "Aleyküm selam delikanlı! Depoyu mu fullüyoruz yoksa sadece camı mı silelim?" };
      }
      if (has("benzin", "yakıt", "mazot", "motorin", "fulle", "doldur", "depo", "lpg")) {
        return { speakerId: "POMPACI", sender: "Pompacı Abi", text: "Pompanın yanında [E] bas hemen fulleyeyim, ödemeyi içeride kasiyer kıza kartla yaparsın!" };
      }
      if (has("fiyat", "zam", "pahalı", "kaç para", "tl", "lira", "ücret")) {
        return { speakerId: "POMPACI", sender: "Pompacı Abi", text: "Benzin 44.50, Motorin 45.10, LPG 24.89 TL kardeşim." };
      }
      if (has("wc", "tuvalet", "lavabo")) {
        return { speakerId: "POMPACI", sender: "Pompacı Abi", text: "Marketin içine gir, sağdaki koridorda tertemiz kabinler var." };
      }
      if (has("sigara", "paket", "tütün")) {
        return { speakerId: "POMPACI", sender: "Pompacı Abi", text: "İçeride kasanın arkasındaki rafta hepsi var kardeşim, kasiyer kıza söyle!" };
      }
      if (has("teşekkür", "sağol", "eyvallah", "görüşürüz")) {
        return { speakerId: "POMPACI", sender: "Pompacı Abi", text: "Eyvallah kardeşim, yolun açık olsun!" };
      }
      return { speakerId: "POMPACI", sender: "Pompacı Abi", text: "Valla haklısın kardeşim. Bir şeye ihtiyacın olursa 2 numaralı pompadayım!" };
    }

    if (npcId === "kasiyer") {
      if (has("selam", "merhaba", "naber", "kolay gel")) {
        return { speakerId: "KASIYER", sender: "Kasiyer Kız", text: "Hoş geldiniz! Reyonlardan, dolaptan ya da kahveden istediğinizi seçip burada kartla ödeyebilirsiniz." };
      }
      if (has("sigara", "paket", "tütün")) {
        return { speakerId: "KASIYER", sender: "Kasiyer Kız", text: "Arkamda ki raftan bakabilirsiniz, 18+ kimlik soruyoruz ama siz zaten üniversitelisiniz galiba!" };
      }
      if (has("kahve", "çay", "su", "kola", "içecek", "cips", "çikolata", "dondurma", "simit")) {
        return { speakerId: "KASIYER", sender: "Kasiyer Kız", text: "Buzdolabı arka duvarda, dondurma sol duvarda, kahve de hemen sağ köşede! Seçip gelin kartla geçelim." };
      }
      if (has("wc", "tuvalet", "lavabo")) {
        return { speakerId: "KASIYER", sender: "Kasiyer Kız", text: "Hemen sağ tarafta temiz kabinler var, ücretsiz kullanabilirsiniz." };
      }
      if (has("kart", "pos", "öde", "fiş", "para", "hesap")) {
        return { speakerId: "KASIYER", sender: "Kasiyer Kız", text: "Sepetinize ürün veya yakıt eklediğinizde [E] basınca POS cihazını açıyorum, temassız okutabilirsiniz!" };
      }
      if (has("teşekkür", "sağol", "eyvallah", "iyi günler")) {
        return { speakerId: "KASIYER", sender: "Kasiyer Kız", text: "Rica ederim, iyi yolculuklar! Şile'de başarılar!" };
      }
      return { speakerId: "KASIYER", sender: "Kasiyer Kız", text: "Anladım! İsterseniz reyonları gezin, dolaptan soğuk içecek ya da kahve alın, kasada kartla ödeyin." };
    }

    if (has("selam", "merhaba", "naber", "dayı", "abi")) {
      return { speakerId: "MUSTERI", sender: "Müşteri Dayı", text: "Selam yeğenim! Ben de Şile'ye gidiyorum, bi kahve molası verdim." };
    }
    if (has("benzin", "fiyat", "zam", "pahalı")) {
      return { speakerId: "MUSTERI", sender: "Müşteri Dayı", text: "Sorma yeğenim, eskiden 50 liraya depo doldurup üstüne baklava alıyorduk!" };
    }
    if (has("1453", "fatih", "baklava", "kebap", "sarma", "tarkan", "dudu")) {
      return { speakerId: "MUSTERI", sender: "Müşteri Dayı", text: "Ula baklava, kebap, sarma, bir de Tarkan mı?! Belli ki iyi rüya görmüşsün yeğenim!" };
    }
    return { speakerId: "MUSTERI", sender: "Müşteri Dayı", text: "Hadi bakalım yeğenim, yol uzun, kahveni iç dikkatli sür!" };
  }

  Game.GasStation.create = function (scene, originX, originZ, opts) {
    const o = opts || {};
    const embedded = !!o.embedded;
    const root = new THREE.Group();
    root.position.set(originX || 0, 0, originZ || 0);
    // Embedded modda ön cephe (-X, otoyola bakar!); standalone modda (+Z, kameraya bakar!)
    root.rotation.y = embedded ? -Math.PI / 2 : 0;
    scene.add(root);

    const SHOP_FRONT_Z = -5.2;
    const pumpXs = [-8.0, -1.6, 4.8, 11.2];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x262c34, metalness: 0.65, roughness: 0.35 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.86 });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x4b7f37, roughness: 0.96 });
    const concreteMat = new THREE.MeshStandardMaterial({ map: makeConcreteTex(), roughness: 0.88 });

    // Geniş beton istasyon zemini (grass ve otoyol üstünde -> SIFIR z-fighting!)
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(58, 38), concreteMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(1.5, 0.04, 2.0);
    apron.receiveShadow = true;
    root.add(apron);

    // Zemin yön okları: embedded modda güney (+x -> -273) GİRİŞ, kuzey (-x -> -306) ÇIKIŞ!
    const entryArrow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.2),
      new THREE.MeshBasicMaterial({ map: makeSignTex(embedded ? "ÇIKIŞ ↑" : "GİRİŞ ↑", embedded ? "ŞİLE OTOYOL" : "", embedded ? "#15803d" : "#1e3a8a", "#ffffff", "#f8fafc") })
    );
    entryArrow.rotation.x = -Math.PI / 2;
    entryArrow.position.set(-14.5, 0.04, 12.2);
    const exitArrow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 2.2),
      new THREE.MeshBasicMaterial({ map: makeSignTex(embedded ? "GİRİŞ ←" : "ÇIKIŞ →", embedded ? "İSTASYON" : "ŞİLE OTOYOL", embedded ? "#1e3a8a" : "#15803d", "#ffffff", "#f8fafc") })
    );
    exitArrow.rotation.x = -Math.PI / 2;
    exitArrow.position.set(18.5, 0.04, 12.2);
    root.add(entryArrow, exitArrow);

    // Çiçekli peyzaj adaları & siyah babalar
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, metalness: 0.5, roughness: 0.45 });
    const flowerMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    [[-19.5, 11.2, 5.2, 3.4], [1.5, 12.8, 12.0, 2.6]].forEach(([ix, iz, iw, id]) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(iw + 0.4, 0.18, id + 0.4), curbMat);
      curb.position.set(ix, 0.09, iz);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(iw, 0.22, id), grassMat);
      bed.position.set(ix, 0.11, iz);
      root.add(curb, bed);
      for (let i = 0; i < 12; i++) {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), flowerMat);
        fl.position.set(ix - iw / 2 + 0.5 + (i % 6) * (iw / 6), 0.28, iz + (i < 6 ? -id * 0.3 : id * 0.3));
        root.add(fl);
      }
      for (const bx of [-iw * 0.38, 0, iw * 0.38]) {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.72, 10), bollardMat);
        bol.position.set(ix + bx, 0.46, iz - id * 0.4);
        root.add(bol);
      }
    });

    // Sol önde büyük TOTAL fiyat totemi + Çıkış tabelası
    const totem = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 7.6, 0.55),
      new THREE.MeshBasicMaterial({ map: makeTotemTex() })
    );
    totem.position.set(-19.5, 3.8, 11.4);
    totem.rotation.y = 0.28;
    const totemLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 7.8, 0.62), new THREE.MeshStandardMaterial({ color: 0x374151 }));
    totemLeg.position.set(-18.15, 3.9, 11.1);
    const exitSign = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 1.35, 0.22),
      new THREE.MeshBasicMaterial({ map: makeSignTex("ÇIKIŞ →", "ŞİLE OTOYOL", "#15803d", "#ffffff", "#f8fafc") })
    );
    exitSign.position.set(22.5, 2.7, 11.2);
    const exitPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 8), poleMat);
    exitPole.position.set(22.5, 1.35, 11.2);
    root.add(totem, totemLeg, exitSign, exitPole);

    // Sokak lambaları
    [[-15.5, 6.2], [16.5, 6.2]].forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 8), poleMat);
      pole.position.set(lx, 3.1, lz);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.1), poleMat);
      arm.position.set(lx, 6.15, lz);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.22), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
      b1.position.set(lx - 1.0, 6.08, lz);
      const b2 = b1.clone(); b2.position.x = lx + 1.0;
      root.add(pole, arm, b1, b2);
    });

    // benzinlik örnek.jpeg sol önde küçük beyaz monolit "→ GİRİŞ" bloğu
    const girisMonolith = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.05, 0.28),
      new THREE.MeshBasicMaterial({ map: makeSignTex("→", "GİRİŞ", "#f4f6f9", "#dc2626", "#cbd5e1") })
    );
    girisMonolith.position.set(-15.8, 1.02, 12.6);
    root.add(girisMonolith);

    // Sol tarafta benzinlik örnek.jpeg beyaz çelik iskeletli Oto Yıkama kabini
    const wash = new THREE.Group();
    wash.position.set(-20.2, 0, -2.5);
    const wRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 8.2), new THREE.MeshStandardMaterial({ color: 0x2e343c }));
    wRoof.position.y = 3.55;
    const wBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.5, 0.25), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    wBack.position.set(0, 1.75, -3.95);
    const wSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.85), new THREE.MeshBasicMaterial({ map: makeSignTex("OTO YIKAMA", "", "#1d4ed8", "#ffffff") }));
    wSign.position.set(0, 3.55, 4.14);
    wash.add(wRoof, wBack, wSign);
    const steelW = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
    for (const wx of [-3.2, -1.0, 1.0, 3.2]) {
      const wp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.5, 0.14), steelW);
      wp.position.set(wx, 1.75, 3.85);
      wash.add(wp);
    }
    root.add(wash);

    // ─── DEV KONSOL ÇATI (CANOPY — yaklaşınca/içeride otomatik gizlenir!) ───
    const canopyGroup = new THREE.Group();
    canopyGroup.position.set(1.5, 0, 1.2);
    const fasciaMat = new THREE.MeshStandardMaterial({ map: makeCanopyFasciaTex(), roughness: 0.45, metalness: 0.25 });
    const soffitMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
    const canopyTop = new THREE.Mesh(
      new THREE.BoxGeometry(27.0, 0.82, 11.2),
      [fasciaMat, fasciaMat, new THREE.MeshStandardMaterial({ color: 0x374151 }), soffitMat, fasciaMat, fasciaMat]
    );
    canopyTop.position.y = 6.58;
    canopyTop.castShadow = true;
    canopyGroup.add(canopyTop);
    for (let ix = -9; ix <= 9; ix += 6) {
      for (const iz of [-2.4, 2.4]) {
        const led = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.55), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        led.rotation.x = Math.PI / 2;
        led.position.set(ix, 6.14, iz);
        canopyGroup.add(led);
      }
    }
    root.add(canopyGroup);

    // 4 Yakıt Pompa Adası
    const whitePillarMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.58 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 });
    const darkUnitMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.5, metalness: 0.35 });
    const pumpGroup = new THREE.Group();
    let pump2ScreenMesh = null;
    pumpXs.forEach((px, idx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 6.2, 0.62), whitePillarMat);
      col.position.set(px, 3.1, 1.2);
      pumpGroup.add(col);
      const island = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 5.6), curbMat);
      island.position.set(px, 0.1, 1.2);
      pumpGroup.add(island);
      const disp = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.0, 0.92), darkUnitMat);
      disp.position.set(px, 1.15, 2.45);
      const topRed = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.95), redMat);
      topRed.position.set(px, 2.15, 2.45);
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      hose.position.set(px + 0.6, 1.25, 2.45);
      hose.rotation.z = -Math.PI * 0.5;
      pumpGroup.add(disp, topRed, hose);
      const isLpg = idx === 3;
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.85, 0.16),
        new THREE.MeshBasicMaterial({ map: makeSignTex(isLpg ? "LPG" : String(idx + 1), isLpg ? "OTOGAZ" : "EXCELLIUM", isLpg ? "#1d4ed8" : "#b91c1c", "#ffffff", "#f8fafc") })
      );
      badge.position.set(px, 4.15, 1.95);
      pumpGroup.add(badge);
      if (idx === 1) {
        pump2ScreenMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.76, 0.48),
          new THREE.MeshBasicMaterial({ map: makePumpScreenTex(0, 0) })
        );
        pump2ScreenMesh.position.set(px, 1.55, 2.93);
        pumpGroup.add(pump2ScreenMesh);
      }
    });
    root.add(pumpGroup);

    // Park etmiş yakıt alan diğer araçlar (Pompa 1 & Pompa 3 — pompa adalarına paralel, burnu markete dönük!)
    const npcCar1 = Game.World3D.createRealisticCar({ kind: "suv", color: 0xe2e8f0, seed: 31 }).group;
    npcCar1.position.set(-10.4, 0, 1.8);
    npcCar1.rotation.y = 0;
    root.add(npcCar1);
    const npcCar2 = Game.World3D.createRealisticCar({ kind: "hatch", color: 0x94a3b8, seed: 53 }).group;
    npcCar2.position.set(7.2, 0, 2.2);
    npcCar2.rotation.y = 0;
    root.add(npcCar2);

    // ─── ZENGİN, DOPDOLU MARKET & WC BİNASI ───
    const shopWallDark = new THREE.MeshStandardMaterial({ color: 0x2c323c, roughness: 0.6 });
    const shopWallIn = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.85 });
    const tileFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(22.4, 10.6),
      new THREE.MeshStandardMaterial({ map: makeTileFloorTex("#f2efe9", "#e2ddd4"), roughness: 0.48 })
    );
    tileFloor.rotation.x = -Math.PI / 2;
    tileFloor.position.set(1.5, 0.03, -10.5);
    root.add(tileFloor);

    const wcFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 10.4),
      new THREE.MeshStandardMaterial({ map: makeTileFloorTex("#e0f2fe", "#bae6fd"), roughness: 0.36 })
    );
    wcFloor.rotation.x = -Math.PI / 2;
    wcFloor.position.set(9.9, 0.04, -10.4);
    root.add(wcFloor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(22.6, 4.2, 0.3), shopWallIn);
    backWall.position.set(1.5, 2.1, -15.6);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 10.6), shopWallDark);
    leftWall.position.set(-9.65, 2.1, -10.5);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 10.6), shopWallDark);
    rightWall.position.set(12.65, 2.1, -10.5);
    const wcDivTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.0, 5.2), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
    wcDivTop.position.set(7.1, 2.0, -13.0);
    const wcDivBot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.0, 1.8), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
    wcDivBot.position.set(7.1, 2.0, -6.1);
    const wcHBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });
    const wcHFace = new THREE.MeshBasicMaterial({ map: makeSignTex("WC • LAVABO", "", "#0284c7", "#ffffff") });
    const wcHeader = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 3.6), [wcHFace, wcHFace, wcHBlue, wcHBlue, wcHBlue, wcHBlue]);
    wcHeader.position.set(7.1, 3.35, -8.6);
    root.add(backWall, leftWall, rightWall, wcDivTop, wcDivBot, wcHeader);

  // Şeffaf modern vitrin/dükkan camı dokusu (diyagonal yansıma + buzlu güvenlik şeridi!)
  function makeStorefrontGlassTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.clearRect(0, 0, 256, 256);
    const tint = g.createLinearGradient(0, 0, 0, 256);
    tint.addColorStop(0.0, "rgba(186,230,253,0.42)");
    tint.addColorStop(0.55, "rgba(147,197,253,0.22)");
    tint.addColorStop(1.0, "rgba(30,58,95,0.34)");
    g.fillStyle = tint;
    g.fillRect(0, 0, 256, 256);
    // Diyagonal güneş yansıma şeritleri
    g.fillStyle = "rgba(255,255,255,0.26)";
    g.beginPath(); g.moveTo(20, 0); g.lineTo(70, 0); g.lineTo(0, 110); g.lineTo(0, 52); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.beginPath(); g.moveTo(120, 0); g.lineTo(148, 0); g.lineTo(0, 230); g.lineTo(0, 192); g.closePath(); g.fill();
    // İnce yatay buzlu güvenlik şeridi
    g.fillStyle = "rgba(241,245,249,0.52)";
    g.fillRect(0, 138, 256, 12);
    g.fillStyle = "rgba(248,250,252,0.88)";
    g.fillRect(0, 154, 256, 3);
    return new THREE.CanvasTexture(c);
  }

    // Ön cam duvar (alüminyum doğramalı, alt bazalı, diyagonal yansımalı) & sürgülü otomatik cam kapılar!
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f252e, metalness: 0.6, roughness: 0.35 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.16 });
    const frontGlassTex = makeStorefrontGlassTex();
    const frontGlassMat = new THREE.MeshStandardMaterial({
      map: frontGlassTex,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      metalness: 0.25,
      depthWrite: false
    });

    function buildGlassWallBay(cx, w, bays) {
      const grp = new THREE.Group();
      grp.position.set(cx, 0, SHOP_FRONT_Z);
      const kick = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, 0.22), frameMat);
      kick.position.y = 0.17;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.22), frameMat);
      topBar.position.y = 3.38;
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.18), frameMat);
      midRail.position.y = 2.58;
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 2.98, 0.06), frontGlassMat);
      pane.position.y = 1.83;
      grp.add(kick, topBar, midRail, pane);
      for (let i = 0; i <= bays; i++) {
        const mx = -w / 2 + (w / bays) * i;
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.45, 0.2), frameMat);
        mul.position.set(mx, 1.72, 0);
        grp.add(mul);
      }
      return grp;
    }

    function buildSlidingDoorLeaf(xPos) {
      const leaf = new THREE.Group();
      leaf.position.set(xPos, 0, SHOP_FRONT_Z + 0.03);
      const gPane = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.96, 0.05), frontGlassMat);
      gPane.position.y = 1.56;
      const bTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.1), frameMat);
      bTop.position.y = 3.06;
      const bBot = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.1), frameMat);
      bBot.position.y = 0.08;
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.12, 0.1), frameMat);
      sL.position.set(-0.91, 1.56, 0);
      const sR = sL.clone(); sR.position.x = 0.91;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.88, 8), chromeMat);
      handle.position.set(xPos < 2 ? 0.68 : -0.68, 1.38, 0.09);
      const sensorBand = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.35 }));
      sensorBand.position.set(0, 1.55, 0.03);
      leaf.add(gPane, bTop, bBot, sL, sR, handle, sensorBand);
      return leaf;
    }

    const frontL = buildGlassWallBay(-4.8, 9.6, 4);
    const frontR = buildGlassWallBay(8.2, 8.8, 4);
    const doorL = buildSlidingDoorLeaf(0.95);
    const doorR = buildSlidingDoorLeaf(2.85);
    const sensorBar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.24), frameMat);
    sensorBar.position.set(1.9, 3.22, SHOP_FRONT_Z + 0.14);
    const doorSill = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.05, 0.32), chromeMat);
    doorSill.position.set(1.9, 0.04, SHOP_FRONT_Z);
    root.add(doorSill);
    const shopSign = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.85, 0.25),
      new THREE.MeshBasicMaterial({ map: makeSignTex("qpet", "", "#1e242e", "#f8fafc", "#dc2626") })
    );
    shopSign.position.set(1.5, 3.9, SHOP_FRONT_Z + 0.12);
    shopSign.add(sensorBar);
    sensorBar.position.set(0.4, -0.68, 0.02);
    const shopRoof = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.45, 11.4), new THREE.MeshStandardMaterial({ color: 0x262b33 }));
    shopRoof.position.set(1.5, 4.3, -10.5);
    // benzinlik örnek.jpeg'deki 2 katlı modern koyu camlı üst ofis/bina cephesi!
    const upperBand = new THREE.Mesh(
      new THREE.BoxGeometry(22.8, 2.2, 10.6),
      new THREE.MeshStandardMaterial({ color: 0x2c333e, roughness: 0.55 })
    );
    const upperGlass = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 1.25, 0.16),
      new THREE.MeshStandardMaterial({ map: frontGlassTex, color: 0x6ba8d8, metalness: 0.35, roughness: 0.16 })
    );
    const upperBrow = new THREE.Mesh(
      new THREE.BoxGeometry(23.6, 0.38, 11.8),
      new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.6 })
    );
    shopRoof.add(upperBand, upperGlass, upperBrow);
    upperBand.position.set(0, 1.25, -0.1);
    upperGlass.position.set(0, 1.2, 5.25);
    upperBrow.position.set(0, 2.42, 0);
    // Kanban / kampanya afişi (benzinlik örnek.jpeg kanopi altı orta afiş!)
    const canopyBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 0.72),
      new THREE.MeshBasicMaterial({ map: makeSignTex("EXCELLIUM • YENİ", "DAHA UZUN MENZİL", "#f8fafc", "#dc2626", "#1d4ed8"), side: THREE.DoubleSide })
    );
    canopyBanner.position.set(-4.8, 5.65, 2.45);
    canopyGroup.add(canopyBanner);
    const shopLight = new THREE.PointLight(0xffffff, 1.55, 24);
    shopLight.position.set(1.5, 4.4, -10.2);
    root.add(frontL, frontR, doorL, doorR, shopSign, shopRoof, shopLight);

    // 1) Sol-Orta Atıştırmalık & Fırın Reyonları (kasa tezgahından ferah boşlukla ayrılmış!)
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const prodCols = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xf97316, 0xa855f7];
    [-6.7, -3.9].forEach((sx) => {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.85, 3.6), shelfMat);
      rack.position.set(sx, 0.92, -10.2);
      root.add(rack);
      for (let py = 0.48; py <= 1.65; py += 0.42) {
        for (let pz = -11.6; pz <= -8.8; pz += 0.56) {
          const item = new THREE.Mesh(
            new THREE.BoxGeometry(0.98, 0.28, 0.42),
            new THREE.MeshStandardMaterial({ color: prodCols[Math.abs(Math.round(pz * 3 + py * 5)) % prodCols.length] })
          );
          item.position.set(sx, py, pz);
          root.add(item);
        }
      }
    });

    // 2) Sol duvara yaslı DONDURMA dolabı + sol duvar rafı!
    const freezerTex = makeFreezerTex();
    const freezer = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 2.55),
      [
        new THREE.MeshBasicMaterial({ map: freezerTex }),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
        new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.3, roughness: 0.2 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc })
      ]
    );
    freezer.position.set(-8.85, 0.48, -8.5);
    root.add(freezer);

    const wallShelf = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.1, 3.4), shelfMat);
    wallShelf.position.set(-9.15, 1.05, -12.4);
    root.add(wallShelf);
    for (let py = 0.55; py <= 1.85; py += 0.44) {
      for (let pz = -13.6; pz <= -11.2; pz += 0.6) {
        const pkg = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.3, 0.42),
          new THREE.MeshStandardMaterial({ color: prodCols[Math.abs(Math.round(pz * 2 + py * 7)) % prodCols.length] })
        );
        pkg.position.set(-9.1, py, pz);
        root.add(pkg);
      }
    }

    // 3) ARKA DUVARDA 3 ADET GERÇEKÇİ CAM KAPILI SOĞUK İÇECEK BUZDOLABI!
    const fridgeTex = makeFridgeDoorTex();
    const fridgeFace = new THREE.MeshBasicMaterial({ map: fridgeTex });
    const fridgeBody = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45 });
    [-7.3, -5.5, -3.7].forEach((fx) => {
      const fUnit = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 2.75, 0.92),
        [fridgeBody, fridgeBody, fridgeBody, fridgeBody, fridgeFace, fridgeBody]
      );
      fUnit.position.set(fx, 1.38, -14.95);
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 })
      );
      handle.position.set(fx + 0.64, 1.35, -14.44);
      root.add(fUnit, handle);
    });

    // 4) KASİYER KIZ'IN HEMEN ARKASINDA AYDINLATMALI SİGARA & TÜTÜN RAFI!
    const cigTex = makeCigaretteRackTex();
    const cigFace = new THREE.MeshBasicMaterial({ map: cigTex });
    const cigRack = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.35, 0.38),
      [fridgeBody, fridgeBody, fridgeBody, fridgeBody, cigFace, fridgeBody]
    );
    cigRack.position.set(-0.6, 1.68, -15.22);
    root.add(cigRack);

    // 5) Kasiyer tezgahı + POS + krom çerçeveli ŞEFFAF cam poğaça/simit vitrini!
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.08, 1.05), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    counter.position.set(-0.6, 0.54, -12.95);
    const pos = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    pos.position.set(0.25, 1.25, -12.95);

    const pastryGlass = new THREE.Group();
    pastryGlass.position.set(-1.62, 1.08, -12.95);
    const vBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.72), frameMat);
    vBase.position.y = 0.04;
    const vShell = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.58, 0.68),
      new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.3, depthWrite: false })
    );
    vShell.position.y = 0.37;
    const vTopRim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 0.72), chromeMat);
    vTopRim.position.y = 0.66;
    const vShelf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.025, 0.58), chromeMat);
    vShelf.position.y = 0.34;
    pastryGlass.add(vBase, vShell, vTopRim, vShelf);
    for (const px of [-0.51, 0.51]) {
      for (const pz of [-0.34, 0.34]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.62, 0.035), chromeMat);
        post.position.set(px, 0.36, pz);
        pastryGlass.add(post);
      }
    }
    // Vitrin içi altın renkli poğaça & simit tepsileri!
    const pastryMat = new THREE.MeshStandardMaterial({ color: 0xd9943d, roughness: 0.72 });
    const simitMat = new THREE.MeshStandardMaterial({ color: 0xb9762e, roughness: 0.78 });
    for (const rowY of [0.13, 0.40]) {
      for (const bx of [-0.28, 0, 0.28]) {
        const bunMesh = new THREE.Mesh(
          rowY < 0.2 ? new THREE.SphereGeometry(0.095, 10, 8) : new THREE.TorusGeometry(0.085, 0.028, 8, 12),
          rowY < 0.2 ? pastryMat : simitMat
        );
        if (rowY < 0.2) bunMesh.scale.y = 0.68;
        else bunMesh.rotation.x = Math.PI / 2;
        bunMesh.position.set(bx, rowY, 0.02);
        pastryGlass.add(bunMesh);
      }
    }
    const promoMat = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 }));
    promoMat.rotation.x = -Math.PI / 2;
    promoMat.position.set(1.9, 0.04, -6.2);
    root.add(counter, pos, pastryGlass, promoMat);

    // 6) Kahve Köşesi + duvar tabelası (sağ-arka, market içinde)
    const coffeeBar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 0.9), new THREE.MeshStandardMaterial({ color: 0x5c3a21 }));
    coffeeBar.position.set(4.5, 0.52, -14.7);
    const coffeeMach = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.65), new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.6 }));
    coffeeMach.position.set(4.5, 1.52, -14.7);
    const coffeeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.05), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    coffeeGlow.position.set(4.5, 1.72, -14.36);
    const coffeeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.6),
      new THREE.MeshBasicMaterial({ map: makeSignTex("SICAK KAHVE", "", "#3e2723", "#fde047", "#d8b263") })
    );
    coffeeSign.position.set(4.5, 2.75, -15.42);
    root.add(coffeeBar, coffeeMach, coffeeGlow, coffeeSign);

    // 7) WC / Lavabo + klozet + menteşeli açılır kabin kapısı
    const vanity = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 3.2), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    vanity.position.set(11.9, 0.45, -8.8);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 2.8), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, metalness: 0.55, roughness: 0.12 }));
    mirror.position.set(12.35, 1.65, -8.8);
    root.add(vanity, mirror);

    let stallDoorPivot = null;
    [8.6, 10.9].forEach((sx, idx) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 2.4), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
      wall.position.set(sx - 1.05, 1.15, -14.2);
      const toiletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.46, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      toiletBase.position.set(sx, 0.23, -14.65);
      const toiletTank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.22), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
      toiletTank.position.set(sx, 0.62, -15.02);
      root.add(wall, toiletBase, toiletTank);
      if (idx === 0) {
        stallDoorPivot = new THREE.Group();
        stallDoorPivot.position.set(sx - 0.85, 1.08, -13.0);
        const dLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.15, 0.12), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
        dLeaf.position.x = 0.85;
        stallDoorPivot.add(dLeaf);
        root.add(stallDoorPivot);
      } else {
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.15, 0.12), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
        door.position.set(sx, 1.08, -13.0);
        root.add(door);
      }
    });
    const wcRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.05, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    wcRing.rotation.x = -Math.PI / 2;
    wcRing.position.set(8.6, 0.06, -11.55);
    root.add(wcRing);

    // ─── 3 NPC (Pompacı Abi, Kasiyer Kız + kırmızı önlük/topuz, Müşteri Dayı) ───
    const pompaci = Game.Characters3D.create("security");
    pompaci.root.position.set(-0.2, 0, 3.6);
    pompaci.root.rotation.y = -0.8;
    const kasiyer = Game.Characters3D.create("student");
    const kasiyerApron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.08), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 }));
    kasiyerApron.position.set(0, 1.18, 0.23);
    const longHair = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.18), new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.85 }));
    longHair.position.set(0, 1.72, -0.14);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.85 }));
    bun.position.set(0, 1.86, -0.2);
    kasiyer.root.add(kasiyerApron, longHair, bun);
    kasiyer.root.position.set(-0.6, 0, -14.3);
    kasiyer.root.rotation.y = 0;
    const musteri = Game.Characters3D.create("professor");
    musteri.root.position.set(2.2, 0, -2.1);
    musteri.root.rotation.y = 0.6;
    root.add(pompaci.root, kasiyer.root, musteri.root);

    const npcs = [
      { id: "pompaci", name: "Pompacı Abi", role: "Akaryakıt Görevlisi", char: pompaci, greeting: "Hoş geldin kardeşim! Depoyu mu fulleyelim, yoksa sormak istediğin bir şey mi var? Yaz bakalım!" },
      { id: "kasiyer", name: "Kasiyer Kız", role: "Market Kasası", char: kasiyer, greeting: "Hoş geldiniz! Reyonlardan, buzdolabından veya sigara rafından seçip kasada kartla ödeyebilirsiniz!" },
      { id: "musteri", name: "Müşteri Dayı", role: "Şile Yolcusu", char: musteri, greeting: "Selam yeğenim, ben de Şile yolcusuyum. Nasılsın bakalım?" }
    ];
    npcs.forEach((n) => {
      n.homeX = n.char.root.position.x;
      n.homeZ = n.char.root.position.z;
      n.homeRot = n.char.root.rotation.y;
      n.vx = 0; n.vy = 0; n.vz = 0;
      n.knockTimer = 0;
      n.hitCd = 0;
    });

    const AISLES = {
      snacks: {
        title: "Atıştırmalık Reyonu", x: -6.7, z: -10.2,
        items: [
          { id: "cips", name: "Patates Cipsi", price: 38, icon: "🥔" },
          { id: "cikolata", name: "Sütlü Çikolata", price: 28, icon: "🍫" },
          { id: "kuruyemis", name: "Karışık Kuruyemiş", price: 55, icon: "🥜" },
          { id: "kraker", name: "Tuzlu Kraker", price: 22, icon: "🥨" }
        ]
      },
      bakery: {
        title: "Bisküvi & Fırın Reyonu", x: -3.9, z: -10.2,
        items: [
          { id: "gofret", name: "Çikolatalı Gofret", price: 18, icon: "🧇" },
          { id: "kek", name: "Browni Kek", price: 24, icon: "🧁" },
          { id: "simit", name: "Taze Simit", price: 20, icon: "🥯" },
          { id: "bar", name: "Enerji Barı", price: 35, icon: "💪" }
        ]
      },
      drinks: {
        title: "Soğuk İçecek Buzdolabı", x: -5.5, z: -13.9,
        items: [
          { id: "su", name: "Soğuk Su (0.5L)", price: 12, icon: "💧" },
          { id: "kola", name: "Soğuk Kola", price: 34, icon: "🥤" },
          { id: "icecoffee", name: "Soğuk Kahve", price: 48, icon: "🧋" },
          { id: "enerji", name: "Enerji İçeceği", price: 52, icon: "⚡" }
        ]
      },
      freezer: {
        title: "Dondurma Dolabı", x: -8.1, z: -8.5,
        items: [
          { id: "kulah", name: "Külah Dondurma", price: 45, icon: "🍦" },
          { id: "cubuk", name: "Çikolatalı Çubuk", price: 38, icon: "🍨" },
          { id: "kutu", name: "Kutu Dondurma", price: 95, icon: "🍧" }
        ]
      },
      tobacco: {
        title: "Kasa Arkası Sigara & Tütün", x: -0.6, z: -14.8,
        items: [
          { id: "paket_mavi", name: "Mavi Paket (18+)", price: 72, icon: "📦" },
          { id: "paket_kirmizi", name: "Kırmızı Paket (18+)", price: 75, icon: "📦" },
          { id: "cakmak", name: "Çakmak", price: 25, icon: "🔥" }
        ]
      },
      coffee: {
        title: "Kahve Köşesi", x: 4.5, z: -13.8,
        items: [
          { id: "filtre", name: "Filtre Kahve", price: 45, icon: "☕" },
          { id: "latte", name: "Sıcak Latte", price: 62, icon: "🥛" },
          { id: "turk", name: "Türk Kahvesi", price: 40, icon: "🫖" }
        ]
      }
    };

    const cart = [];
    let unpaidFuelTl = 0;
    let cardBalance = 3500;
    let usingBackupCard = false;
    let isRefueling = false;
    let refuelSoundT = 0;
    let doorSlide = 0;
    let wcAnim = -1;
    let wcFlushed = false;

    const toLocal = (wx, wz) => {
      const dx = wx - (originX || 0);
      const dz = wz - (originZ || 0);
      if (!embedded) return { x: dx, z: dz };
      // root.rotation.y = -Math.PI/2 => x' = -lz, z' = +lx  ==>  lx = dz, lz = -dx
      return { x: dz, z: -dx };
    };
    const toWorld = (lx, lz) => {
      if (!embedded) return { x: (originX || 0) + lx, z: (originZ || 0) + lz };
      return { x: (originX || 0) - lz, z: (originZ || 0) + lx };
    };

    function cartTotal() {
      return cart.reduce((s, it) => s + it.price * it.qty, 0) + Math.round(unpaidFuelTl);
    }
    function cartCount() {
      return cart.reduce((s, it) => s + it.qty, 0);
    }
    function addToCart(item) {
      const ex = cart.find((c) => c.id === item.id);
      if (ex) ex.qty += 1;
      else cart.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
      if (Game.Audio.sfxClickStart) Game.Audio.sfxClickStart();
      if (Game.UI.showCombatPopup) Game.UI.showCombatPopup(`+1 ${item.name}`, "#45ff79");
    }
    function removeFromCart(itemId) {
      const idx = cart.findIndex((c) => c.id === itemId);
      if (idx < 0) return;
      const name = cart[idx].name;
      if (cart[idx].qty > 1) cart[idx].qty -= 1;
      else cart.splice(idx, 1);
      if (Game.UI.showCombatPopup) Game.UI.showCombatPopup(`-1 ${name} bırakıldı`, "#fbbf24");
    }

    function openAisleShop(aisle) {
      const ov = document.getElementById("shop-overlay");
      if (!ov) return;
      document.getElementById("shop-title").textContent = aisle.title;
      const renderAisle = () => {
        const list = document.getElementById("shop-items");
        list.innerHTML = "";
        aisle.items.forEach((it) => {
          const inCart = cart.find((c) => c.id === it.id);
          const qty = inCart ? inCart.qty : 0;
          const row = document.createElement("div");
          row.className = "shop-item";
          row.innerHTML = `<div class="shop-item-info"><span class="shop-ico">${it.icon}</span><div><div class="shop-name">${it.name}${qty > 0 ? ` <span class="shop-qty">(${qty})</span>` : ""}</div><div class="shop-price">${it.price} TL</div></div></div>`;
          const actions = document.createElement("div");
          actions.className = "shop-row-actions";
          if (qty > 0) {
            const rmBtn = document.createElement("button");
            rmBtn.className = "secondary-btn shop-rm-btn";
            rmBtn.type = "button";
            rmBtn.textContent = "− Bırak";
            rmBtn.addEventListener("click", () => {
              removeFromCart(it.id);
              renderAisle();
            });
            actions.appendChild(rmBtn);
          }
          const btn = document.createElement("button");
          btn.className = "primary-btn shop-add-btn";
          btn.type = "button";
          btn.textContent = "+ Ekle";
          btn.addEventListener("click", () => {
            addToCart(it);
            renderAisle();
          });
          actions.appendChild(btn);
          row.appendChild(actions);
          list.appendChild(row);
        });
        const badge = document.getElementById("shop-cart-summary");
        if (badge) badge.textContent = `Sepet: ${cartCount()} ürün • ${cartTotal()} TL • Bakiye: ${cardBalance} TL`;
      };
      renderAisle();
      ov.classList.remove("hidden");
    }

    function openCardCheckout() {
      const ov = document.getElementById("card-pay-overlay");
      if (!ov) return;
      const status = document.getElementById("pay-status");
      const tapCard = document.getElementById("pay-bank-card");
      const payBtn = document.getElementById("btn-pay-tap");
      const chatBtn = document.getElementById("btn-pay-chat");

      const renderReceipt = () => {
        const listEl = document.getElementById("pay-receipt-lines");
        listEl.innerHTML = "";
        cart.forEach((c) => {
          const line = document.createElement("div");
          line.className = "pay-line";
          line.innerHTML = `<span>${c.qty}x ${c.name}</span><span class="pay-line-right"><b>${c.price * c.qty} TL</b></span>`;
          const rm = document.createElement("button");
          rm.type = "button";
          rm.className = "pay-rm-btn";
          rm.title = "1 adet bırak";
          rm.textContent = "−";
          rm.addEventListener("click", () => {
            removeFromCart(c.id);
            renderReceipt();
          });
          line.querySelector(".pay-line-right").appendChild(rm);
          listEl.appendChild(line);
        });
        if (unpaidFuelTl > 0) {
          const fLine = document.createElement("div");
          fLine.className = "pay-line";
          fLine.innerHTML = `<span>Yakıt (Total Pompa)</span><span><b>${Math.round(unpaidFuelTl)} TL</b></span>`;
          listEl.appendChild(fLine);
        }
        if (cart.length > 0) {
          const clearRow = document.createElement("div");
          clearRow.className = "pay-clear-row";
          const clearBtn = document.createElement("button");
          clearBtn.type = "button";
          clearBtn.className = "pay-clear-btn";
          clearBtn.textContent = "🗑️ Tüm Market Ürünlerini Bırak";
          clearBtn.addEventListener("click", () => {
            cart.length = 0;
            if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("ÜRÜNLER BIRAKILDI", "#fbbf24");
            renderReceipt();
          });
          clearRow.appendChild(clearBtn);
          listEl.appendChild(clearRow);
        }

        const total = cartTotal();
        document.getElementById("pay-total").textContent = `${total} TL`;
        document.getElementById("pay-balance").textContent = `${usingBackupCard ? "Yedek Kart" : "Bakiye"}: ${cardBalance} TL`;
        if (tapCard) tapCard.classList.remove("tapped");

        if (total <= 0) {
          status.textContent = "Sepet boş! Ödenecek bir şey kalmadı.";
          status.className = "pay-status ok";
          payBtn.disabled = false;
          payBtn.textContent = "Kapat";
          payBtn.onclick = () => { if (Game.UI.closeCardPay) Game.UI.closeCardPay(); };
          return;
        }

        if (total > cardBalance) {
          status.textContent = `Yetersiz bakiye! (${total - cardBalance} TL eksik) Ürün bırakabilir veya yedek karta geçebilirsin.`;
          status.className = "pay-status err";
          payBtn.disabled = false;
          payBtn.textContent = "💳 Yedek Karta Geç (+2500 TL)";
          payBtn.onclick = () => {
            usingBackupCard = true;
            cardBalance += 2500;
            if (Game.Audio.sfxClickStart) Game.Audio.sfxClickStart();
            if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("YEDEK KART AKTİF! +2500 TL", "#38bdf8");
            renderReceipt();
          };
          return;
        }

        status.textContent = "Temassız ödeme için kartı POS cihazına okutun";
        status.className = "pay-status";
        payBtn.disabled = false;
        payBtn.textContent = "💳 Kartı POS'a Okut";
        payBtn.onclick = () => {
          payBtn.disabled = true;
          if (tapCard) tapCard.classList.add("tapped");
          status.textContent = "Kart okunuyor...";
          setTimeout(() => {
            if (Game.Audio.sfxCardBeep) Game.Audio.sfxCardBeep();
            cardBalance -= total;
            cart.length = 0;
            unpaidFuelTl = 0;
            status.textContent = `ONAYLANDI ✓  Kalan Bakiye: ${cardBalance} TL`;
            status.className = "pay-status ok";
            document.getElementById("pay-balance").textContent = `Bakiye: ${cardBalance} TL`;
            if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("ÖDEME ALINDI ✓", "#45ff79");
            setTimeout(() => {
              if (Game.UI.closeCardPay) Game.UI.closeCardPay();
            }, 1100);
          }, 520);
        };
      };

      if (chatBtn) {
        chatBtn.onclick = () => {
          if (Game.UI.closeCardPay) Game.UI.closeCardPay();
          Game.UI.openNpcChat("Kasiyer Kız", "Market Kasası", npcs[1].greeting, (msg) => makeNpcChatReply("kasiyer", msg));
        };
      }
      renderReceipt();
      ov.classList.remove("hidden");
    }

    function setExteriorVisibility(insideShop, nearCanopy) {
      canopyGroup.visible = !nearCanopy && !insideShop;
      shopRoof.visible = !insideShop;
      frontL.visible = !insideShop;
      frontR.visible = !insideShop;
      doorL.visible = !insideShop;
      doorR.visible = !insideShop;
      shopSign.visible = !insideShop;
      pumpGroup.visible = !insideShop;
    }

    function nearestAction(localBx, localBz, carLocalX, carLocalZ, fuel) {
      const items = [];
      pumpXs.forEach((px, idx) => {
        items.push({
          key: "fuel",
          dist: Math.hypot(localBx - px, localBz - 2.6),
          label: fuel < 99 ? `Pompa ${idx === 3 ? "LPG" : idx + 1}'den Yakıt Al (%${Math.round(fuel)})` : "Depo Dolu (%100)"
        });
      });
      if (carLocalX !== undefined) {
        items.push({ key: "car", dist: Math.hypot(localBx - carLocalX, localBz - carLocalZ), label: "Arabaya Bin" });
      }
      Object.entries(AISLES).forEach(([k, a]) => {
        items.push({ key: "aisle_" + k, aisle: a, dist: Math.hypot(localBx - a.x, localBz - a.z), label: `${a.title} (Seç)` });
      });
      items.push({ key: "wc", dist: Math.hypot(localBx - 8.6, localBz - (-11.6)), label: "Kabine Gir" });
      items.push({
        key: "cashier",
        dist: Math.hypot(localBx - (-0.6), localBz - (-12.3)),
        label: cartTotal() > 0 ? `Kasada Kartla Öde (${cartTotal()} TL)` : "Kasiyer Kız ile Konuş"
      });
      npcs.filter((n) => n.id !== "kasiyer").forEach((n) => {
        items.push({ key: "npc_" + n.id, npc: n, dist: Math.hypot(localBx - n.char.root.position.x, localBz - n.char.root.position.z), label: `${n.name} ile Konuş` });
      });
      items.sort((a, b) => a.dist - b.dist);
      return items[0] && items[0].dist < 2.85 ? items[0] : null;
    }

    function updateNpcAndDoors(dt, time, localBx, localBz) {
      npcs.forEach((n) => {
        n.hitCd = Math.max(0, n.hitCd - dt);
        if (n.knockTimer > 0) {
          n.knockTimer -= dt;
          if (n.knockTimer > 1.8) {
            n.vy -= 18 * dt;
            n.char.root.position.x += n.vx * dt;
            n.char.root.position.z += n.vz * dt;
            n.char.root.position.y = Math.max(0, n.char.root.position.y + n.vy * dt);
            if (n.char.root.position.y === 0) {
              n.vx *= 0.65;
              n.vz *= 0.65;
            }
          }
          n.char.animate(dt, { time, fainted: true });
          if (n.knockTimer <= 0) {
            n.char.root.position.set(n.homeX, 0, n.homeZ);
            n.char.root.rotation.y = n.homeRot;
            n.char.root.rotation.z = 0;
          }
        } else {
          n.char.animate(dt, { time });
        }
      });
      const distDoor = Math.hypot(localBx - 1.9, localBz - SHOP_FRONT_Z);
      const targetSlide = distDoor < 3.8 ? 1.55 : 0;
      doorSlide += (targetSlide - doorSlide) * Math.min(1, dt * 8);
      doorL.position.x = 0.9 - doorSlide;
      doorR.position.x = 2.9 + doorSlide;
      wcRing.scale.setScalar(0.92 + Math.sin(time * 4) * 0.1);
    }

    function hitNpcByCar(worldCarX, worldCarZ, carSpeed) {
      if (Math.abs(carSpeed) < 2.2) return false;
      const cl = toLocal(worldCarX, worldCarZ);
      let hitAny = false;
      npcs.forEach((n) => {
        if (n.id === "kasiyer" || n.hitCd > 0) return;
        const d = Math.hypot(cl.x - n.char.root.position.x, cl.z - n.char.root.position.z);
        if (d < 2.1) {
          n.hitCd = 1.6;
          n.knockTimer = 3.6;
          const dx = n.char.root.position.x - cl.x;
          const dz = n.char.root.position.z - cl.z;
          const len = Math.max(0.2, Math.hypot(dx, dz));
          const push = Math.min(11, 5.5 + Math.abs(carSpeed) * 0.6);
          n.vx = (dx / len) * push;
          n.vz = (dz / len) * push;
          n.vy = 5.6;
          hitAny = true;
        }
      });
      return hitAny;
    }

    // ═══ TEK KAYNAK KATI ÇARPIŞMA HARİTASI (hem YAYA hem ARABA hiç bir nesnenin içinden geçemez!) ═══
    const OBSTACLES = [
      // Market içi mobilyalar
      { x0: -7.35, x1: -6.05, z0: -12.15, z1: -8.25 }, // Atıştırmalık reyonu
      { x0: -4.55, x1: -3.25, z0: -12.15, z1: -8.25 }, // Bisküvi & fırın reyonu
      { x0: -2.75, x1: 1.55,  z0: -13.7,  z1: -12.2 }, // Kasiyer tezgahı
      { x0: -9.6,  x1: -8.1,  z0: -10.0,  z1: -7.0  }, // Dondurma dolabı
      { x0: -8.35, x1: -2.7,  z0: -15.6,  z1: -14.25 }, // İçecek buzdolapları
      { x0: 3.1,   x1: 5.9,   z0: -15.4,  z1: -14.05 }, // Kahve köşesi
      // Park etmiş araçlar
      { x0: -11.6, x1: -9.2,  z0: -0.7,   z1: 4.3  }, // SUV (Pompa 1)
      { x0: 6.0,   x1: 8.4,   z0: -0.2,   z1: 4.6  }, // Hatchback (Pompa 3)
      // 4 Yakıt pompa adası (direk + dispenser + ada bordürü!)
      { x0: -8.95, x1: -7.05, z0: -1.65,  z1: 4.05 }, // Pompa 1 adası
      { x0: -2.55, x1: -0.65, z0: -1.65,  z1: 4.05 }, // Pompa 2 adası
      { x0: 3.85,  x1: 5.75,  z0: -1.65,  z1: 4.05 }, // Pompa 3 adası
      { x0: 10.25, x1: 12.15, z0: -1.65,  z1: 4.05 }, // Pompa 4 LPG adası
      // Dış alan sabit yapılar (totem, monolit, oto yıkama arka duvar, peyzaj adaları)
      { x0: -21.0, x1: -17.8, z0: 10.6,   z1: 12.2 }, // TOTAL fiyat totemi
      { x0: -16.8, x1: -14.8, z0: 12.1,   z1: 13.1 }, // GİRİŞ monolit tabelası
      { x0: -23.8, x1: -16.6, z0: -6.8,   z1: -5.8 }, // Oto yıkama arka duvarı
      { x0: -22.2, x1: -16.8, z0: 9.4,    z1: 13.0 }, // Sol çiçekli peyzaj adası
      { x0: -4.7,  x1: 7.7,   z0: 11.3,   z1: 14.3 }  // Orta çiçekli peyzaj adası
    ];
    // Araba için ek katı kutular (tüm qpet market/WC binası + çıkış tabela direği!)
    const CAR_ONLY_OBSTACLES = [
      { x0: -9.9,  x1: 12.9,  z0: -16.0,  z1: -4.95 }, // qpet Market & WC binası (cam duvar dahil!)
      { x0: 21.8,  x1: 23.2,  z0: 10.5,   z1: 11.9 }   // ÇIKIŞ tabela direği
    ];

    function hitsObstacle(lx, lz, carLx, carLz) {
      for (let i = 0; i < OBSTACLES.length; i++) {
        const b = OBSTACLES[i];
        if (lx > b.x0 && lx < b.x1 && lz > b.z0 && lz < b.z1) return true;
      }
      if (carLx !== undefined && carLz !== undefined) {
        if (Math.abs(lx - carLx) < 1.25 && Math.abs(lz - carLz) < 2.55) return true;
      }
      return false;
    }

    function resolveCarCollision(prevWx, prevWz, nextWx, nextWz) {
      const prev = toLocal(prevWx, prevWz);
      const next = toLocal(nextWx, nextWz);
      const PAD = 1.12; // Araç yarı genişliği tampon payı
      const all = OBSTACLES.concat(CAR_ONLY_OBSTACLES);
      // Sadece dış mekan kutuları (market içi mobilyaları zaten CAR_ONLY binasının içinde!)
      const checkHit = (lx, lz) => {
        for (let i = 6; i < all.length; i++) {
          const b = all[i];
          if (lx > b.x0 - PAD && lx < b.x1 + PAD && lz > b.z0 - PAD && lz < b.z1 + PAD) return true;
        }
        return false;
      };
      if (!checkHit(next.x, next.z)) return { hit: false, x: nextWx, z: nextWz };
      let rx = next.x;
      let rz = next.z;
      if (checkHit(rx, prev.z)) rx = prev.x;
      if (checkHit(rx, rz)) rz = prev.z;
      // Güvenli acil geri itme: hâlâ içindeyse bir önceki kareye dön
      if (checkHit(rx, rz)) { rx = prev.x; rz = prev.z; }
      const out = toWorld(rx, rz);
      return { hit: true, x: out.x, z: out.z };
    }

    function clampWalk(prevLx, prevLz, nextLx, nextLz, carLx, carLz) {
      let tx = Math.max(-22.5, Math.min(12.0, nextLx));
      let tz = Math.max(-14.6, Math.min(15.5, nextLz));
      const inDoorX = tx > 0.1 && tx < 3.7;
      const crossesFront = (prevLz > SHOP_FRONT_Z && tz <= SHOP_FRONT_Z) || (prevLz <= SHOP_FRONT_Z && tz > SHOP_FRONT_Z);
      const inWcDoorZ = tz > -10.35 && tz < -6.85;
      const crossesWcDiv = (prevLx < 7.1 && tx >= 7.1) || (prevLx >= 7.1 && tx < 7.1);
      if (crossesFront && !inDoorX) tz = prevLz;
      if (crossesWcDiv && prevLz < SHOP_FRONT_Z && !inWcDoorZ) tx = prevLx;
      let outX = tx;
      let outZ = tz;
      if (hitsObstacle(outX, prevLz, carLx, carLz)) outX = prevLx;
      if (hitsObstacle(outX, outZ, carLx, carLz)) outZ = prevLz;
      return { x: outX, z: outZ };
    }

    function handleInteract(act, fuel) {
      if (!act) return false;
      if (act.key === "fuel") {
        if (fuel >= 99) {
          if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("DEPO ZATEN FULL!", "#45ff79");
        } else {
          isRefueling = true;
          if (Game.UI.showCombatPopup) Game.UI.showCombatPopup("YAKIT DOLUYOR...", "#fde047");
        }
        return true;
      }
      if (act.aisle) {
        openAisleShop(act.aisle);
        return true;
      }
      if (act.key === "cashier") {
        if (cartTotal() > 0) openCardCheckout();
        else Game.UI.openNpcChat("Kasiyer Kız", "Market Kasası", npcs[1].greeting, (msg) => makeNpcChatReply("kasiyer", msg));
        return true;
      }
      if (act.key === "wc") {
        if (wcAnim < 0) {
          wcAnim = 0;
          wcFlushed = false;
          Game.UI.setInteractPrompt(null);
        }
        return true;
      }
      if (act.npc) {
        const n = act.npc;
        Game.UI.openNpcChat(n.name, n.role, n.greeting, (msg) => makeNpcChatReply(n.id, msg));
        return true;
      }
      return false;
    }

    function tickRefuel(dt, fuel) {
      if (!isRefueling) return fuel;
      const prev = fuel;
      const nextFuel = Math.min(100, fuel + dt * 34);
      unpaidFuelTl += ((nextFuel - prev) / 100) * 52 * 44.5;
      refuelSoundT -= dt;
      if (refuelSoundT <= 0) {
        refuelSoundT = 0.22;
        if (Game.Audio.sfxFuelPump) Game.Audio.sfxFuelPump();
      }
      if (pump2ScreenMesh) {
        const liters = (nextFuel / 100) * 52;
        pump2ScreenMesh.material.map = makePumpScreenTex(liters, liters * 44.5);
        pump2ScreenMesh.material.needsUpdate = true;
      }
      if (nextFuel >= 100) {
        isRefueling = false;
        if (Game.Audio.sfxPuzzleSuccess) Game.Audio.sfxPuzzleSuccess();
        if (Game.UI.showCombatPopup) Game.UI.showCombatPopup(`DEPO FULL! (${Math.round(unpaidFuelTl)} TL - Kasada Öde)`, "#45ff79");
      }
      return nextFuel;
    }

    function tickWcAnim(dt, time, burak) {
      if (wcAnim < 0) return false;
      wcAnim += dt;
      let lx = 8.6, lz = -11.55, rot = Math.PI, spd = 0;
      if (wcAnim < 0.65) {
        if (stallDoorPivot) stallDoorPivot.rotation.y = (wcAnim / 0.65) * 1.48;
      } else if (wcAnim < 1.35) {
        const p = (wcAnim - 0.65) / 0.7;
        if (stallDoorPivot) stallDoorPivot.rotation.y = 1.48;
        lz = -11.55 - p * 2.45; spd = 3.8;
      } else if (wcAnim < 1.9) {
        const p = (wcAnim - 1.35) / 0.55;
        if (stallDoorPivot) stallDoorPivot.rotation.y = 1.48 * (1 - p);
        lz = -14.0;
      } else if (wcAnim < 3.0) {
        if (stallDoorPivot) stallDoorPivot.rotation.y = 0;
        lz = -14.0;
        if (!wcFlushed) {
          wcFlushed = true;
          if (Game.Audio.sfxWater) Game.Audio.sfxWater();
        }
      } else if (wcAnim < 3.65) {
        const p = (wcAnim - 3.0) / 0.65;
        if (stallDoorPivot) stallDoorPivot.rotation.y = p * 1.48;
        lz = -14.0 + p * 2.45; rot = 0; spd = 3.8;
      } else if (wcAnim < 4.2) {
        const p = (wcAnim - 3.65) / 0.55;
        if (stallDoorPivot) stallDoorPivot.rotation.y = 1.48 * (1 - p);
        lz = -11.55; rot = 0;
      } else {
        if (stallDoorPivot) stallDoorPivot.rotation.y = 0;
        wcAnim = -1;
        return false;
      }
      const w = toWorld(lx, lz);
      burak.root.position.set(w.x, 0, w.z);
      burak.root.rotation.y = embedded ? rot - Math.PI / 2 : rot;
      burak.animate(dt, { time, speed: spd });
      return true;
    }

    return {
      root,
      SHOP_FRONT_Z,
      toLocal,
      toWorld,
      cartTotal,
      cartCount,
      getCardBalance: () => cardBalance,
      setExteriorVisibility,
      nearestAction,
      updateNpcAndDoors,
      hitNpcByCar,
      resolveCarCollision,
      clampWalk,
      handleInteract,
      tickRefuel,
      tickWcAnim,
      isWcActive: () => wcAnim >= 0
    };
  };

  Game.Scenes3D.gas_station = function () {
    const scene = new THREE.Scene();
    setBackdrop("", "none");
    scene.fog = new THREE.Fog(0xcad5de, 48, 165);
    scene.add(new THREE.Mesh(
      new THREE.SphereGeometry(180, 22, 14),
      new THREE.MeshBasicMaterial({ map: makeCloudySkyTex(), side: THREE.BackSide, fog: false })
    ));
    scene.add(new THREE.HemisphereLight(0xeef5fc, 0x62705a, 0.92));
    const sun = new THREE.DirectionalLight(0xfff6e5, 1.15);
    sun.position.set(22, 34, 24);
    scene.add(sun);

    const gs = Game.GasStation.create(scene, 0, 0, { embedded: false });
    const playerCar = Game.World3D.createRealisticCar({ isPlayer: true }).group;
    playerCar.position.set(-4.6, 0, 12.6);
    scene.add(playerCar);

    const burak = Game.Characters3D.create("burak");
    burak.setAura(false);
    burak.root.visible = false;
    scene.add(burak.root);

    let mode = "driving", carSpeed = 0, carYaw = 0, fuel = 45, time = 0, stepTimer = 0;
    Game.UI.setDriveHudVisible(false);
    Game.UI.setPlayMode("explore");

    return {
      scene,
      onAction(type) {
        if (type !== "interact") return false;
        if (mode === "driving") {
          mode = "on_foot"; carSpeed = 0;
          burak.root.position.set(playerCar.position.x - 1.45, 0, playerCar.position.z);
          burak.root.visible = true;
          return true;
        }
        const act = gs.nearestAction(burak.root.position.x, burak.root.position.z, playerCar.position.x, playerCar.position.z, fuel);
        if (act && act.key === "car") { mode = "driving"; burak.root.visible = false; return true; }
        return gs.handleInteract(act, fuel);
      },
      update(dt, camera) {
        time += dt;
        fuel = gs.tickRefuel(dt, fuel);
        gs.updateNpcAndDoors(dt, time, burak.root.position.x, burak.root.position.z);
        if (mode === "on_foot" && gs.tickWcAnim(dt, time, burak)) {
          camera.position.lerp(new THREE.Vector3(9.1, 6.8, -5.2), Math.min(1, dt * 5));
          camera.lookAt(8.8, 0.9, -13.0);
          return;
        }
        const mv = Game.Input.getMoveVector();
        if (mode === "driving") {
          if (mv.y < 0) carSpeed = Math.min(11, carSpeed + 14 * dt);
          else if (mv.y > 0) carSpeed = Math.max(-5, carSpeed - 14 * dt);
          else carSpeed *= Math.pow(0.08, dt);
          if (Math.abs(carSpeed) > 0.2) carYaw -= mv.x * 2.0 * dt * (carSpeed >= 0 ? 1 : -1);
          playerCar.position.x -= Math.sin(carYaw) * carSpeed * dt;
          playerCar.position.z -= Math.cos(carYaw) * carSpeed * dt;
          playerCar.rotation.y = carYaw;
          gs.setExteriorVisibility(false, playerCar.position.z < 7.8);
          camera.position.lerp(new THREE.Vector3(playerCar.position.x + Math.sin(carYaw) * 8.2, 3.1, playerCar.position.z + Math.cos(carYaw) * 8.2), Math.min(1, dt * 5));
          camera.lookAt(playerCar.position.x, 1.15, playerCar.position.z - 2.5);
          if (playerCar.position.x > 16.5 && playerCar.position.z > 10.0 && gs.cartTotal() === 0) {
            Game.Engine3D.goToScene("sancaktepe_drive");
          }
          return;
        }
        const isSpr = Game.Input.isBoosting && Game.Input.isBoosting();
        let spd = 0;
        if (mv.x || mv.y) {
          spd = isSpr ? 8.8 : 5.0;
          const cl = gs.clampWalk(burak.root.position.x, burak.root.position.z, burak.root.position.x + mv.x * spd * dt, burak.root.position.z + mv.y * spd * dt);
          burak.root.position.x = cl.x; burak.root.position.z = cl.z;
          burak.root.rotation.y = Math.atan2(mv.x, mv.y);
          stepTimer -= dt;
          if (stepTimer <= 0) { stepTimer = isSpr ? 0.21 : 0.32; Game.Audio.sfxStep(); }
        }
        burak.animate(dt, { time, speed: spd, dashing: isSpr && spd > 0.5 });
        const inside = burak.root.position.z < gs.SHOP_FRONT_Z + 0.55;
        gs.setExteriorVisibility(inside, burak.root.position.z < 7.8);
        const act = gs.nearestAction(burak.root.position.x, burak.root.position.z, playerCar.position.x, playerCar.position.z, fuel);
        Game.UI.setInteractPrompt(act ? "E" : null, act ? act.label : "");
        camera.position.lerp(new THREE.Vector3(burak.root.position.x + 0.6, inside ? 6.9 : 3.05, burak.root.position.z + (inside ? 6.4 : 7.6)), Math.min(1, dt * 5));
        camera.lookAt(burak.root.position.x, inside ? 0.7 : 1.35, burak.root.position.z - 1.6);
      },
      skip() { Game.Engine3D.goToScene("sancaktepe_drive"); }
    };
  };
})();
