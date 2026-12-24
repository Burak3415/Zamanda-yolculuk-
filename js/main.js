window.addEventListener("DOMContentLoaded", () => {
  const root = document.getElementById("three-root");
  Game.Engine3D.init(root);
  if (Game.TitleScreen) Game.TitleScreen.init();

  const toggleFS = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };
  document.getElementById("btn-fullscreen").addEventListener("click", toggleFS);

  // Her ilk etkileşimde Safari/Chrome ses kilidini garantili aç
  window.addEventListener("pointerdown", () => { if (Game.Audio && Game.Audio.unlock) Game.Audio.unlock(); }, { passive: true });
  window.addEventListener("keydown", () => { if (Game.Audio && Game.Audio.unlock) Game.Audio.unlock(); }, { passive: true });

  document.getElementById("btn-start").addEventListener("click", () => {
    if (Game.Audio.sfxClickStart) Game.Audio.sfxClickStart();
    else Game.Audio.ensureContext();
    Game.Engine3D.goToScene("terrace_intro");
  });

  document.querySelectorAll(".pick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      Game.Audio.ensureContext();
      Game.Engine3D.goToScene(btn.dataset.scene);
    });
  });

  document.getElementById("dialogue-box").addEventListener("click", () => {
    Game.Audio.ensureContext();
    Game.Dialogue.advance();
  });

  document.getElementById("btn-close-scroll").addEventListener("click", () => Game.UI.closeScroll());
  document.getElementById("btn-puzzle-reset").addEventListener("click", () => Game.UI.resetPuzzle());
  document.getElementById("btn-puzzle-close").addEventListener("click", () => Game.UI.closePuzzle());

  document.getElementById("btn-mute").addEventListener("click", (e) => {
    const isMuted = Game.Audio.toggleMute();
    e.currentTarget.textContent = isMuted ? "Ses: Kapalı" : "Ses: Açık";
    const pm = document.getElementById("btn-pause-mute");
    if (pm) pm.textContent = isMuted ? "Ses: Kapalı" : "Ses: Açık";
  });

  document.getElementById("controls-toggle").addEventListener("click", () => {
    Game.UI.toggleControls();
  });

  document.getElementById("btn-pause-resume").addEventListener("click", () => {
    Game.Engine3D.togglePause();
  });

  document.getElementById("btn-pause-menu").addEventListener("click", () => {
    Game.Engine3D.returnToTitle();
  });

  document.getElementById("btn-pause-mute").addEventListener("click", (e) => {
    const isMuted = Game.Audio.toggleMute();
    e.currentTarget.textContent = isMuted ? "Ses: Kapalı" : "Ses: Açık";
    const tm = document.getElementById("btn-mute");
    if (tm) tm.textContent = isMuted ? "Ses: Kapalı" : "Ses: Açık";
  });

  document.getElementById("pause-volume").addEventListener("input", (e) => {
    if (Game.Audio.setVolume) Game.Audio.setVolume(Number(e.target.value) / 100);
  });

  document.getElementById("btn-skip").addEventListener("click", () => Game.Engine3D.skipCurrent());
  document.getElementById("btn-restart").addEventListener("click", () => Game.Engine3D.restartScene());
  document.getElementById("btn-retry-scene").addEventListener("click", () => Game.Engine3D.restartScene());
  document.getElementById("btn-back-title").addEventListener("click", () => Game.Engine3D.returnToTitle());

  const npcSendBtn = document.getElementById("btn-npc-send");
  const npcCloseBtn = document.getElementById("btn-npc-close");
  const npcInput = document.getElementById("npc-chat-input");
  const shopCloseBtn = document.getElementById("btn-shop-close");
  const payCloseBtn = document.getElementById("btn-pay-close");
  if (shopCloseBtn) shopCloseBtn.addEventListener("click", () => Game.UI.closeShop());
  if (payCloseBtn) payCloseBtn.addEventListener("click", () => Game.UI.closeCardPay());
  if (npcSendBtn) npcSendBtn.addEventListener("click", () => Game.UI.sendNpcChat());
  if (npcCloseBtn) npcCloseBtn.addEventListener("click", () => Game.UI.closeNpcChat());
  if (npcInput) {
    npcInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        Game.UI.sendNpcChat();
      } else if (e.key === "Escape") {
        Game.UI.closeNpcChat();
      }
    });
  }
});
