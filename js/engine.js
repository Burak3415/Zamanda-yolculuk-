window.Game = window.Game || {};

// Girdi yöneticisi
Game.Input = (function () {
  const keys = {};
  let mouseRight = false;

  function init(canvas) {
    window.addEventListener("keydown", (e) => {
      const code = e.code;
      const wasDown = !!keys[code];
      keys[code] = true;

      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        e.preventDefault();
      }
      if (wasDown) return;

      if (code === "Escape") {
        Game.UI.closePuzzle();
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

      if (code === "KeyJ" || code === "Space") Game.Engine.triggerAction("attack");
      if (code === "ShiftLeft" || code === "ShiftRight") Game.Engine.triggerAction("dash");
      if (code === "KeyE") Game.Engine.triggerAction("interact");
    });

    window.addEventListener("keyup", (e) => {
      keys[e.code] = false;
    });

    canvas.addEventListener("mousedown", (e) => {
      Game.Audio.ensureContext();
      if (Game.Dialogue.isActive()) {
        Game.Dialogue.advance();
        return;
      }
      if (e.button === 0) Game.Engine.triggerAction("attack");
      else if (e.button === 2) mouseRight = true;
    });

    window.addEventListener("mouseup", (e) => {
      if (e.button === 2) mouseRight = false;
    });

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  function getMoveVector() {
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

  return { init, getMoveVector, isBlocking };
})();

// UI yöneticisi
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

  function setCinematic(isCinematic) {
    document.getElementById("letterbox-top").classList.toggle("hidden", !isCinematic);
    document.getElementById("letterbox-bottom").classList.toggle("hidden", !isCinematic);
    document.getElementById("hud").classList.toggle("hidden", isCinematic);
    document.getElementById("interact-prompt").classList.add("hidden");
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
  function flashParry() {
    const el = document.getElementById("parry-badge");
    el.classList.remove("hidden");
    clearTimeout(parryTimeout);
    parryTimeout = setTimeout(() => el.classList.add("hidden"), 700);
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

  function showScroll(title, lines, caption, onClose) {
    scrollCallback = onClose || null;
    document.getElementById("scroll-title").textContent = title;
    const body = document.getElementById("scroll-body");
    body.innerHTML = lines.map((l) => `<div>${l}</div>`).join("");
    document.getElementById("scroll-caption").textContent = caption || "";
    document.getElementById("scroll-overlay").classList.remove("hidden");
  }

  function closeScroll() {
    const overlay = document.getElementById("scroll-overlay");
    if (overlay.classList.contains("hidden")) return;
    overlay.classList.add("hidden");
    const cb = scrollCallback;
    scrollCallback = null;
    if (cb) cb();
  }

  function isScrollOpen() {
    return !document.getElementById("scroll-overlay").classList.contains("hidden");
  }

  function renderPuzzleState() {
    const slotEls = document.querySelectorAll("#puzzle-slots .puzzle-slot");
    slotEls.forEach((slot, idx) => {
      const val = puzzleSelection[idx];
      slot.textContent = val ? `${idx + 1}. ${val}` : `${idx + 1}. ?`;
      slot.classList.toggle("filled", !!val);
    });
    const btns = document.querySelectorAll("#puzzle-buttons .puzzle-choice");
    btns.forEach((b) => {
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
    setCinematic,
    setObjective,
    updateHUD,
    flashParry,
    setInteractPrompt,
    showScroll,
    closeScroll,
    isScrollOpen,
    openPuzzle,
    resetPuzzle,
    closePuzzle,
    setHypeVisible,
    setHypeValue,
    showGameOver,
    hideGameOver
  };
})();

// Ana oyun döngüsü (hit-stop + renkli sinematik geçiş + canlı kapak entegrasyonu)
Game.Engine = (function () {
  let canvas = null;
  let ctx = null;
  let currentScene = null;
  let currentSceneId = null;
  let lastTs = 0;
  let paused = false;
  let transitioning = false;
  let hitStopTimer = 0;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    Game.Input.init(canvas);
    lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  // Kılıç darbesi / parry mikro-donma (hit-stop)
  function hitStop(duration) {
    hitStopTimer = Math.max(hitStopTimer, duration || 0.055);
  }

  function goToScene(sceneId, transitionColor) {
    if (transitioning) return;
    const next = Game.Scenes[sceneId];
    if (!next) return;
    transitioning = true;
    paused = false;
    hitStopTimer = 0;
    Game.UI.hideGameOver();
    Game.UI.closeScroll();
    Game.UI.closePuzzle();
    Game.Dialogue.stop();
    Game.Audio.stopDudu();
    Game.UI.setHypeVisible(false);

    const layer = document.getElementById("transition-layer");
    layer.style.background =
      transitionColor || "radial-gradient(circle, rgba(69,255,121,0.55) 0%, #090b12 72%)";
    layer.style.opacity = "1";
    setTimeout(() => {
      currentSceneId = sceneId;
      currentScene = next;
      currentScene.init();
      if (Game.TitleScreen) Game.TitleScreen.setVisible(false);
      else document.getElementById("title-screen").classList.add("hidden");
      document.getElementById("btn-skip").classList.remove("hidden");
      document.getElementById("btn-restart").classList.remove("hidden");
      layer.style.opacity = "0";
      transitioning = false;
    }, 360);
  }

  function triggerAction(type) {
    if (paused || !currentScene || Game.Dialogue.isActive() || Game.UI.isScrollOpen()) return;
    if (typeof currentScene.onAction === "function") {
      currentScene.onAction(type);
    }
  }

  function skipCurrent() {
    if (currentScene && typeof currentScene.skip === "function") {
      currentScene.skip();
    }
  }

  function restartScene() {
    if (currentSceneId) goToScene(currentSceneId, "#090b12");
  }

  function gameOver(title, text) {
    paused = true;
    Game.Audio.stopDudu();
    Game.UI.showGameOver(title, text);
  }

  function returnToTitle() {
    paused = true;
    hitStopTimer = 0;
    currentScene = null;
    currentSceneId = null;
    Game.Dialogue.stop();
    Game.Audio.stopDudu();
    Game.UI.hideGameOver();
    Game.UI.setHypeVisible(false);
    Game.UI.setCinematic(true);
    document.getElementById("letterbox-top").classList.add("hidden");
    document.getElementById("letterbox-bottom").classList.add("hidden");
    document.getElementById("btn-skip").classList.add("hidden");
    document.getElementById("btn-restart").classList.add("hidden");
    if (Game.TitleScreen) Game.TitleScreen.setVisible(true);
    else document.getElementById("title-screen").classList.remove("hidden");
  }

  function loop(ts) {
    const rawDt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    Game.Audio.updateBeat(rawDt);
    Game.Dialogue.update(rawDt);

    if (hitStopTimer > 0) {
      hitStopTimer -= rawDt;
      // Donma sırasında hafif kamera titremesi devam etsin
      Game.Camera.update(rawDt * 0.35);
    } else {
      Game.Effects.update(rawDt);
      Game.Camera.update(rawDt);
      if (currentScene && !paused) {
        currentScene.update(rawDt);
      }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (currentScene) {
      currentScene.render(ctx);
    }

    requestAnimationFrame(loop);
  }

  return {
    init,
    hitStop,
    goToScene,
    triggerAction,
    skipCurrent,
    restartScene,
    gameOver,
    returnToTitle
  };
})();
