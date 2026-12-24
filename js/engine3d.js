window.Game = window.Game || {};

Game.Input = (function () {
  const keys = {};
  let mouseRight = false;

  function init(rootEl) {
    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") {
        if (e.code === "Escape" && Game.UI && Game.UI.closeNpcChat) {
          Game.UI.closeNpcChat();
        }
        return;
      }
      const code = e.code;
      const wasDown = !!keys[code];
      keys[code] = true;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        e.preventDefault();
      }
      if (wasDown) return;

      if (code === "Escape") {
        const pzl = document.getElementById("puzzle-overlay");
        const shp = document.getElementById("shop-overlay");
        const pay = document.getElementById("card-pay-overlay");
        if (pay && !pay.classList.contains("hidden") && Game.UI.closeCardPay) {
          Game.UI.closeCardPay();
        } else if (shp && !shp.classList.contains("hidden") && Game.UI.closeShop) {
          Game.UI.closeShop();
        } else if (pzl && !pzl.classList.contains("hidden")) {
          Game.UI.closePuzzle();
        } else {
          Game.Engine3D.togglePause();
        }
        return;
      }
      if (Game.UI.isScrollOpen() && (code === "Space" || code === "Enter" || code === "KeyE")) {
        Game.UI.closeScroll();
        return;
      }
      if (Game.Dialogue.isActive() && (code === "Space" || code === "Enter")) {
        Game.Dialogue.advance();
        return;
      }
      if (code === "KeyJ" || code === "Space") {
        Game.Engine3D.triggerAction(isBlocking() ? "bash" : "attack");
      }
      if (code === "KeyF" || code === "KeyL") Game.Engine3D.triggerAction("heavy");
      if (code === "KeyQ") Game.Engine3D.triggerAction("spin");
      if (code === "KeyH") {
        const handledHorn = Game.Engine3D.triggerAction("horn");
        if (!handledHorn) Game.UI.toggleControls();
      }
      if (code === "KeyR") Game.Engine3D.triggerAction("radio");
      if (code === "KeyC") Game.Engine3D.triggerAction("camera");
      if (code === "ShiftLeft" || code === "ShiftRight") Game.Engine3D.triggerAction("dash");
      if (code === "KeyE") Game.Engine3D.triggerAction("interact");
    });

    window.addEventListener("keyup", (e) => {
      keys[e.code] = false;
    });

    window.addEventListener("blur", () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
      mouseRight = false;
    });

    rootEl.addEventListener("mousedown", (e) => {
      Game.Audio.ensureContext();
      if (Game.Dialogue.isActive()) {
        Game.Dialogue.advance();
        return;
      }
      if (e.button === 0) Game.Engine3D.triggerAction(isBlocking() ? "bash" : "attack");
      else if (e.button === 2) mouseRight = true;
    });

    window.addEventListener("mouseup", (e) => {
      if (e.button === 2) mouseRight = false;
    });

    rootEl.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  function getMoveVector() {
    if (Game.UI && (
      (Game.UI.isNpcChatOpen && Game.UI.isNpcChatOpen()) ||
      (Game.UI.isShopOpen && Game.UI.isShopOpen()) ||
      (Game.UI.isCardPayOpen && Game.UI.isCardPayOpen())
    )) {
      return { x: 0, y: 0 };
    }
    let x = 0;
    let y = 0;
    if (keys.KeyA || keys.ArrowLeft) x -= 1;
    if (keys.KeyD || keys.ArrowRight) x += 1;
    if (keys.KeyW || keys.ArrowUp) y -= 1;
    if (keys.KeyS || keys.ArrowDown) y += 1;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  function isBlocking() {
    return mouseRight || !!keys.KeyK;
  }

  function isBoosting() {
    return !!keys.ShiftLeft || !!keys.ShiftRight;
  }

  return { init, getMoveVector, isBlocking, isBoosting };
})();

Game.UI = (function () {
  let scrollCallback = null;
  let puzzleCallback = null;
  let puzzleSelection = [];
  const PUZZLE_CORRECT = ["Baklavaki", "Kebapi", "Sarmaki"];
  const PUZZLE_OPTIONS = [
    { id: "Baklavaki", label: " Baklavaki" },
    { id: "Kebapi", label: " Kebapi" },
    { id: "Sarmaki", label: " Sarmaki" },
    { id: "Pizzaki", label: " Pizzaki (Yanlış)" }
  ];

  function setPlayMode(mode) {
    const isCin = mode === "cinematic";
    const isCombat = mode === "combat";
    document.getElementById("letterbox-top").classList.toggle("hidden", !isCin);
    document.getElementById("letterbox-bottom").classList.toggle("hidden", !isCin);
    document.getElementById("hud").classList.toggle("hidden", isCin);
    const leftHud = document.querySelector("#hud .hud-left");
    if (leftHud) leftHud.classList.toggle("hidden", !isCombat);
    if (isCin) document.getElementById("interact-prompt").classList.add("hidden");
  }

  function setCinematic(isCinematic) {
    setPlayMode(isCinematic ? "cinematic" : "combat");
  }

  function setObjective(title, text) {
    document.getElementById("scene-title").textContent = title;
    document.getElementById("objective-text").textContent = text;
  }

  function updateHUD(hp, maxHp, stamina, stealth, customAlert) {
    const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    const stPct = Math.max(0, Math.min(100, stamina));
    document.getElementById("hp-bar").style.width = `${hpPct}%`;
    document.getElementById("hp-text").textContent = `${Math.ceil(hp)}/${maxHp}`;
    document.getElementById("stamina-bar").style.width = `${stPct}%`;
    document.getElementById("stamina-text").textContent = `${Math.round(stPct)}%`;

    const badge = document.getElementById("stealth-badge");
    if (customAlert) {
      badge.textContent = customAlert;
      badge.className = "badge alert";
    } else if (stealth) {
      badge.textContent = "GİZLİ";
      badge.className = "badge";
    } else {
      badge.className = "badge hidden";
    }
  }

  let parryTimeout = null;
  let dmgTimeout = null;
  let popupTimeout = null;
  function flashParry() {
    const el = document.getElementById("parry-badge");
    if (el) el.classList.remove("hidden");
    const fl = document.getElementById("parry-flash");
    if (fl) {
      fl.classList.add("active");
      setTimeout(() => fl.classList.remove("active"), 260);
    }
    showCombatPopup("PARRY!", "#45ff79");
    clearTimeout(parryTimeout);
    parryTimeout = setTimeout(() => { if (el) el.classList.add("hidden"); }, 700);
  }

  function flashDamage() {
    const dv = document.getElementById("damage-vignette");
    if (!dv) return;
    dv.classList.remove("active");
    void dv.offsetWidth; // animasyonu yeniden tetikle
    dv.classList.add("active");
    clearTimeout(dmgTimeout);
    dmgTimeout = setTimeout(() => dv.classList.remove("active"), 440);
  }

  function showCombatPopup(text, color) {
    const cp = document.getElementById("combat-popup");
    if (!cp) return;
    cp.textContent = text;
    cp.style.color = color || "#ffe285";
    cp.classList.add("hidden");
    void cp.offsetWidth;
    cp.classList.remove("hidden");
    clearTimeout(popupTimeout);
    popupTimeout = setTimeout(() => cp.classList.add("hidden"), 740);
  }

  function toggleControls() {
    const pill = document.getElementById("controls-pill");
    if (pill) pill.classList.toggle("collapsed");
  }

  function setPauseVisible(v) {
    const el = document.getElementById("pause-overlay");
    if (el) el.classList.toggle("hidden", !v);
  }

  function setInteractPrompt(key, label) {
    const el = document.getElementById("interact-prompt");
    if (!key) {
      el.classList.add("hidden");
      return;
    }
    document.getElementById("interact-key").textContent = key;
    document.getElementById("interact-label").textContent = label || "Etkileşim";
    el.classList.remove("hidden");
  }

  function showScroll(title, lines, caption, onClose, opts) {
    scrollCallback = onClose || null;
    const o = opts || {};
    const parch = document.querySelector("#scroll-overlay .parchment");
    if (parch) parch.classList.toggle("id-card-mode", o.mode === "id_card");
    document.getElementById("scroll-title").textContent = title;
    const bodyEl = document.getElementById("scroll-body");
    if (o.mode === "id_card") {
      const name = lines[0] || "";
      const dept = lines[1] || "";
      bodyEl.innerHTML =
        `<img class="id-card-photo" src="assets/burak_face.jpg" alt="Öğrenci" onerror="this.style.display='none'" />` +
        `<div>${name}</div>` +
        (dept ? `<div class="id-card-dept">${dept}</div>` : "");
    } else {
      bodyEl.innerHTML = lines.map((l) => `<div>${l}</div>`).join("");
    }
    document.getElementById("scroll-caption").textContent = caption || "";
    document.getElementById("scroll-overlay").classList.remove("hidden");
  }

  function closeScroll() {
    const overlay = document.getElementById("scroll-overlay");
    if (overlay.classList.contains("hidden")) return;
    overlay.classList.add("hidden");
    const parch = overlay.querySelector(".parchment");
    if (parch) parch.classList.remove("id-card-mode");
    const cb = scrollCallback;
    scrollCallback = null;
    if (cb) cb();
  }

  function isScrollOpen() {
    return !document.getElementById("scroll-overlay").classList.contains("hidden");
  }

  let npcChatHandler = null;
  function openNpcChat(npcName, npcRole, greeting, onSend) {
    const ov = document.getElementById("npc-chat-overlay");
    if (!ov) return;
    npcChatHandler = onSend || null;
    document.getElementById("npc-chat-name").textContent = npcName;
    document.getElementById("npc-chat-role").textContent = npcRole || "İstasyon";
    const log = document.getElementById("npc-chat-log");
    log.innerHTML = "";
    if (greeting) appendNpcChat("npc", npcName, greeting);
    ov.classList.remove("hidden");
    const inp = document.getElementById("npc-chat-input");
    if (inp) {
      inp.value = "";
      setTimeout(() => inp.focus(), 40);
    }
    setInteractPrompt(null);
  }

  function appendNpcChat(who, sender, text) {
    const log = document.getElementById("npc-chat-log");
    if (!log) return;
    const row = document.createElement("div");
    row.className = "npc-msg " + (who === "player" ? "me" : "them");
    const lbl = document.createElement("div");
    lbl.className = "npc-msg-sender";
    lbl.textContent = sender;
    const body = document.createElement("div");
    body.className = "npc-msg-text";
    body.textContent = text;
    row.appendChild(lbl);
    row.appendChild(body);
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }

  function sendNpcChat() {
    const inp = document.getElementById("npc-chat-input");
    if (!inp) return;
    const text = inp.value.trim();
    if (!text) return;
    inp.value = "";
    appendNpcChat("player", "Burak", text);
    if (Game.Audio && Game.Audio.playTalkBurst) Game.Audio.playTalkBurst("BURAK", 4);
    if (typeof npcChatHandler === "function") {
      const reply = npcChatHandler(text);
      if (reply) {
        setTimeout(() => {
          if (!isNpcChatOpen()) return;
          appendNpcChat("npc", reply.sender || document.getElementById("npc-chat-name").textContent, reply.text);
          if (Game.Audio && Game.Audio.playTalkBurst) Game.Audio.playTalkBurst(reply.speakerId || "POMPACI", 5);
        }, 280);
      }
    }
    inp.focus();
  }

  function closeNpcChat() {
    const ov = document.getElementById("npc-chat-overlay");
    if (ov) ov.classList.add("hidden");
    npcChatHandler = null;
    const inp = document.getElementById("npc-chat-input");
    if (inp) inp.blur();
  }

  function isNpcChatOpen() {
    const ov = document.getElementById("npc-chat-overlay");
    return !!(ov && !ov.classList.contains("hidden"));
  }

  function closeShop() {
    const ov = document.getElementById("shop-overlay");
    if (ov) ov.classList.add("hidden");
  }
  function isShopOpen() {
    const ov = document.getElementById("shop-overlay");
    return !!(ov && !ov.classList.contains("hidden"));
  }
  function closeCardPay() {
    const ov = document.getElementById("card-pay-overlay");
    if (ov) ov.classList.add("hidden");
  }
  function isCardPayOpen() {
    const ov = document.getElementById("card-pay-overlay");
    return !!(ov && !ov.classList.contains("hidden"));
  }

  function renderPuzzleState() {
    document.querySelectorAll("#puzzle-slots .puzzle-slot").forEach((slot, idx) => {
      const val = puzzleSelection[idx];
      slot.textContent = val ? `${idx + 1}. ${val}` : `${idx + 1}. ?`;
      slot.classList.toggle("filled", !!val);
    });
    document.querySelectorAll("#puzzle-buttons .puzzle-choice").forEach((b) => {
      b.disabled = puzzleSelection.includes(b.dataset.id);
    });
  }

  function openPuzzle(onSolved) {
    puzzleCallback = onSolved || null;
    puzzleSelection = [];
    const wrap = document.getElementById("puzzle-buttons");
    wrap.innerHTML = "";
    document.getElementById("puzzle-feedback").textContent = "";

    PUZZLE_OPTIONS.forEach((opt) => {
      const btn = document.createElement("button");
      btn.className = "puzzle-choice";
      btn.dataset.id = opt.id;
      btn.textContent = opt.label;
      btn.addEventListener("click", () => {
        if (puzzleSelection.length >= 3 || puzzleSelection.includes(opt.id)) return;
        puzzleSelection.push(opt.id);
        renderPuzzleState();
        if (puzzleSelection.length === 3) {
          const ok = PUZZLE_CORRECT.every((val, i) => puzzleSelection[i] === val);
          const fb = document.getElementById("puzzle-feedback");
          if (ok) {
            fb.style.color = "#45ff79";
            fb.textContent = "Mühür çözüldü! Duvar bölmesi açılıyor...";
            setTimeout(() => {
              closePuzzle();
              if (puzzleCallback) puzzleCallback();
            }, 650);
          } else {
            Game.Audio.sfxPuzzleFail();
            fb.style.color = "#ff6b6b";
            fb.textContent = "Yanlış sıra! Bilmeceyi tekrar oku.";
            setTimeout(() => {
              puzzleSelection = [];
              renderPuzzleState();
            }, 750);
          }
        }
      });
      wrap.appendChild(btn);
    });
    renderPuzzleState();
    document.getElementById("puzzle-overlay").classList.remove("hidden");
  }

  function resetPuzzle() {
    puzzleSelection = [];
    document.getElementById("puzzle-feedback").textContent = "";
    renderPuzzleState();
  }

  function closePuzzle() {
    document.getElementById("puzzle-overlay").classList.add("hidden");
  }

  function setHypeVisible(v) {
    document.getElementById("hype-meter").classList.toggle("hidden", !v);
  }

  function setDriveHudVisible(v) {
    const el = document.getElementById("drive-hud");
    if (el) el.classList.toggle("hidden", !v);
  }

  function setCockpitVisible(v) {
    const el = document.getElementById("cockpit-overlay");
    if (el) el.classList.toggle("hidden", !v);
    const sh = document.getElementById("game-shell");
    if (sh) sh.classList.toggle("cockpit-active", !!v);
  }

  function setHypeValue(val) {
    document.getElementById("hype-fill").style.width = `${Math.round(Math.max(0, Math.min(1, val)) * 100)}%`;
  }

  function showGameOver(title, text) {
    document.getElementById("gameover-title").textContent = title;
    document.getElementById("gameover-text").textContent = text;
    document.getElementById("gameover-overlay").classList.remove("hidden");
  }

  function hideGameOver() {
    document.getElementById("gameover-overlay").classList.add("hidden");
  }

  return {
    setPlayMode, setCinematic, setObjective, updateHUD, flashParry, flashDamage, showCombatPopup,
    toggleControls, setPauseVisible, setInteractPrompt,
    showScroll, closeScroll, isScrollOpen, openPuzzle, resetPuzzle, closePuzzle,
    openNpcChat, appendNpcChat, sendNpcChat, closeNpcChat, isNpcChatOpen,
    closeShop, isShopOpen, closeCardPay, isCardPayOpen,
    setHypeVisible, setDriveHudVisible, setCockpitVisible, setHypeValue, showGameOver, hideGameOver
  };
})();

Game.Engine3D = (function () {
  let renderer = null;
  let camera = null;
  let activeSceneObj = null;
  let currentSceneId = null;
  let paused = false;
  let transitioning = false;
  let hitStopTimer = 0;
  let shakeTime = 0;
  let shakeAmt = 0;
  let lastTs = 0;
  let isometricMode = true;

  // CGI Motion: pürüzsüz sinematik film kamera profilleri
  const ISO_PROFILES = {
    terrace_intro:          { dist: 9.0,  distScale: 1.0,  pitchBoost: 0.0,  yawOff: 0.0,  fov: 44 },
    palace_throne:          { dist: 8.8,  distScale: 1.0,  pitchBoost: 0.02, yawOff: 0.0,  fov: 42 },
    walls_battle:           { dist: 10.5, distScale: 1.02, pitchBoost: 0.04, yawOff: 0.0,  fov: 45 },
    byzantine_palace:       { dist: 10.5, distScale: 1.02, pitchBoost: 0.04, yawOff: 0.0,  fov: 45 },
    finale:                 { dist: 8.8,  distScale: 1.0,  pitchBoost: 0.02, yawOff: 0.0,  fov: 44 },
    sancaktepe_drive:       { dist: 9.8,  distScale: 1.0,  pitchBoost: 0.0,  yawOff: 0.0,  fovScale: 1.0 },
    gas_station:            { dist: 10.2, distScale: 1.02, pitchBoost: 0.03, yawOff: 0.0,  fov: 46 },
    campus_arrival:         { dist: 11.5, distScale: 1.02, pitchBoost: 0.04, yawOff: 0.0,  fov: 44 },
    classroom_presentation: { dist: 9.5,  distScale: 1.0,  pitchBoost: 0.02, yawOff: 0.0,  fov: 43 }
  };

  function setIsometric(v) {
    isometricMode = !!v;
  }

  function init(rootEl) {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rootEl.appendChild(renderer.domElement);

    camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 420);
    camera.position.set(0, 2.2, 8.8);

    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });

    Game.Input.init(rootEl);
    lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  function hitStop(dur) {
    hitStopTimer = Math.max(hitStopTimer, dur || 0.055);
  }

  function shake(amt, dur) {
    shakeAmt = Math.max(shakeAmt, amt || 0.25);
    shakeTime = Math.max(shakeTime, dur || 0.22);
  }

  function goToScene(sceneId) {
    if (transitioning) return;
    const factory = Game.Scenes3D[sceneId];
    if (!factory) return;
    transitioning = true;
    paused = false;
    hitStopTimer = 0;
    Game.UI.hideGameOver();
    Game.UI.closeScroll();
    Game.UI.closePuzzle();
    if (Game.UI.closeNpcChat) Game.UI.closeNpcChat();
    if (Game.UI.closeShop) Game.UI.closeShop();
    if (Game.UI.closeCardPay) Game.UI.closeCardPay();
    Game.Dialogue.stop();
    Game.Audio.stopDudu();
    if (Game.Audio.setPaused) Game.Audio.setPaused(false);
    if (Game.Audio.stopBattleAmbience) Game.Audio.stopBattleAmbience();
    if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
    Game.UI.setHypeVisible(false);
    Game.UI.setDriveHudVisible(false);
    if (Game.UI.setCockpitVisible) Game.UI.setCockpitVisible(false);
    Game.UI.setInteractPrompt(null);

    const layer = document.getElementById("transition-layer");
    layer.style.background = "#090b10";
    layer.style.opacity = "1";
    setTimeout(() => {
      try {
        if (camera && camera.fov !== 48) {
          camera.fov = 48;
          camera.updateProjectionMatrix();
        }
        currentSceneId = sceneId;
        activeSceneObj = factory();
        if (Game.TitleScreen) Game.TitleScreen.setVisible(false);
        document.getElementById("btn-skip").classList.remove("hidden");
        document.getElementById("btn-restart").classList.remove("hidden");
      } catch (err) {
        console.error("Scene transition error:", err);
      } finally {
        layer.style.opacity = "0";
        transitioning = false;
      }
    }, 280);
  }

  function triggerAction(type) {
    if (paused || !activeSceneObj || Game.Dialogue.isActive() || Game.UI.isScrollOpen() ||
        (Game.UI.isNpcChatOpen && Game.UI.isNpcChatOpen()) ||
        (Game.UI.isShopOpen && Game.UI.isShopOpen()) ||
        (Game.UI.isCardPayOpen && Game.UI.isCardPayOpen())) return false;
    if (typeof activeSceneObj.onAction === "function") return !!activeSceneObj.onAction(type);
    return false;
  }

  function skipCurrent() {
    if (activeSceneObj && typeof activeSceneObj.skip === "function") activeSceneObj.skip();
  }

  function restartScene() {
    if (currentSceneId) goToScene(currentSceneId);
  }

  function gameOver(title, text) {
    paused = true;
    Game.Audio.stopDudu();
    Game.UI.showGameOver(title, text);
  }

  function togglePause() {
    if (!currentSceneId) return;
    paused = !paused;
    Game.UI.setPauseVisible(paused);
    if (Game.Audio.setPaused) Game.Audio.setPaused(paused);
  }

  function returnToTitle() {
    paused = true;
    activeSceneObj = null;
    currentSceneId = null;
    Game.Dialogue.stop();
    Game.Audio.stopDudu();
    if (Game.Audio.setPaused) Game.Audio.setPaused(false);
    if (Game.Audio.stopBattleAmbience) Game.Audio.stopBattleAmbience();
    if (Game.Audio.stopEngineSound) Game.Audio.stopEngineSound();
    Game.UI.hideGameOver();
    Game.UI.setPauseVisible(false);
    if (Game.UI.closeNpcChat) Game.UI.closeNpcChat();
    Game.UI.setHypeVisible(false);
    Game.UI.setDriveHudVisible(false);
    if (Game.UI.setCockpitVisible) Game.UI.setCockpitVisible(false);
    Game.UI.setInteractPrompt(null);
    document.getElementById("letterbox-top").classList.add("hidden");
    document.getElementById("letterbox-bottom").classList.add("hidden");
    document.getElementById("hud").classList.add("hidden");
    document.getElementById("btn-skip").classList.add("hidden");
    document.getElementById("btn-restart").classList.add("hidden");
    if (Game.TitleScreen) Game.TitleScreen.setVisible(true);
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    Game.Audio.updateBeat(dt);
    Game.Dialogue.update(dt);

    if (hitStopTimer > 0) {
      hitStopTimer -= dt;
    } else if (activeSceneObj && !paused) {
      activeSceneObj.update(dt, camera);
    }

    if (activeSceneObj && activeSceneObj.scene) {
      let ox = 0, oy = 0;
      if (shakeTime > 0) {
        shakeTime -= dt;
        ox = (Math.random() - 0.5) * shakeAmt;
        oy = (Math.random() - 0.5) * shakeAmt;
      }

      const savedPos = camera.position.clone();
      const savedQuat = camera.quaternion.clone();
      const savedFov = camera.fov;

      if (isometricMode && currentSceneId) {
        const prof = ISO_PROFILES[currentSceneId] || { dist: 10, distScale: 1.4, pitchBoost: 0.3, yawOff: 0.28, fov: 29 };
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(savedQuat).normalize();
        const target = savedPos.clone().addScaledVector(fwd, prof.dist);
        const offset = savedPos.clone().sub(target);
        const r = offset.length();
        const baseYaw = Math.atan2(offset.x, offset.z);
        const basePitch = Math.asin(Math.max(-0.9, Math.min(0.9, offset.y / Math.max(0.001, r))));
        const isoYaw = baseYaw + prof.yawOff;
        const isoPitch = Math.min(0.92, basePitch + prof.pitchBoost);
        const isoDist = r * prof.distScale;

        camera.position.set(
          target.x + Math.sin(isoYaw) * Math.cos(isoPitch) * isoDist + ox,
          target.y + Math.sin(isoPitch) * isoDist + oy,
          target.z + Math.cos(isoYaw) * Math.cos(isoPitch) * isoDist
        );
        camera.lookAt(target);
        camera.fov = prof.fovScale ? Math.max(26, savedFov * prof.fovScale) : prof.fov;
        camera.updateProjectionMatrix();
      } else {
        camera.position.x += ox;
        camera.position.y += oy;
      }

      renderer.render(activeSceneObj.scene, camera);

      // Her karenin sonunda orijinal kamerayı geri yükle (sahne içi lerp'ler hiç sapmaz!)
      camera.position.copy(savedPos);
      camera.quaternion.copy(savedQuat);
      if (camera.fov !== savedFov) {
        camera.fov = savedFov;
        camera.updateProjectionMatrix();
      }
    }

    requestAnimationFrame(loop);
  }

  return {
    init, hitStop, shake, goToScene, triggerAction, skipCurrent, restartScene,
    togglePause, getSceneId: () => currentSceneId, setIsometric, isIsometric: () => isometricMode,
    gameOver, returnToTitle
  };
})();
