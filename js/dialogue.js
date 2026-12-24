window.Game = window.Game || {};

Game.Dialogue = (function () {
  const box = () => document.getElementById("dialogue-box");
  const speakerEl = () => document.getElementById("dialogue-speaker");
  const textEl = () => document.getElementById("dialogue-text");
  const avatarImg = () => document.getElementById("dialogue-avatar-img");
  const progressEl = () => document.getElementById("dialogue-progress");

  // Fatih için kullanıcının gönderdiği gerçek portre (assets/fatih.jpeg)!
  // Burak için kullanıcı assets/burak_face.jpg koyarsa otomatik onu yükler; yoksa char_burak.png
  const PORTRAIT_MAP = {
    FATIH: "assets/fatih.jpeg",
    EMRE: "assets/emre_hoca_avatar.svg",
    GUVENLIK: "assets/guvenlik_avatar.svg",
    PASA: "assets/char_pasa.png",
    BURAK: "assets/char_burak.png",
    YENICERI: "assets/char_janissary.png",
    MUHAFIZ: "assets/char_guard.png",
    ANLATICI: "assets/cover.jpg"
  };

  let queue = [];
  let index = 0;
  let active = false;
  let fullText = "";
  let shownChars = 0;
  let currentSpeakerId = "BURAK";
  let typeTimer = 0;
  let blipTimer = 0;
  let onCompleteCb = null;
  let onLineCb = null;

  function setAvatar(speakerId) {
    const img = avatarImg();
    if (!img) return;
    if (speakerId === "BURAK") {
      img.onerror = () => {
        img.onerror = null;
        img.src = "assets/char_burak.png";
      };
      img.src = "assets/burak_face.jpg";
    } else if (speakerId === "FATIH") {
      img.onerror = () => {
        img.onerror = null;
        img.src = "Fatih Sultan Mehmed/fatih.jpeg";
      };
      img.src = "assets/fatih.jpeg";
    } else {
      img.onerror = null;
      img.src = PORTRAIT_MAP[speakerId] || "assets/cover.jpg";
    }
  }

  function showLine(entry) {
    const style = Game.Config.SPEAKER_STYLES[entry.speakerId] || {
      color: "#f4c152",
      bg: "#262b40",
      badge: "?"
    };
    speakerEl().textContent = entry.speaker.toUpperCase();
    speakerEl().style.color = style.color;
    currentSpeakerId = entry.speakerId || "BURAK";
    setAvatar(entry.speakerId);

    fullText = entry.text;
    shownChars = entry.instant ? fullText.length : 0;
    typeTimer = 0;
    blipTimer = 0;
    textEl().textContent = entry.instant ? fullText : "";
    progressEl().textContent = `${index + 1} / ${queue.length}`;
    if (entry.instant && Game.Audio && Game.Audio.playTalkBurst) {
      Game.Audio.playTalkBurst(currentSpeakerId, 6);
    }
    if (typeof onLineCb === "function") onLineCb(entry, index);
  }

  function start(lines, opts) {
    queue = lines || [];
    index = 0;
    active = queue.length > 0;
    onCompleteCb = (opts && opts.onComplete) || null;
    onLineCb = (opts && opts.onLine) || null;
    if (!active) {
      if (onCompleteCb) onCompleteCb();
      return;
    }
    box().classList.remove("hidden");
    showLine(queue[0]);
  }

  function stop() {
    active = false;
    queue = [];
    box().classList.add("hidden");
    onCompleteCb = null;
    onLineCb = null;
  }

  function advance() {
    if (!active) return false;
    if (shownChars < fullText.length) {
      shownChars = fullText.length;
      textEl().textContent = fullText;
      return true;
    }
    index++;
    if (index >= queue.length) {
      const cb = onCompleteCb;
      stop();
      if (cb) cb();
    } else {
      showLine(queue[index]);
    }
    return true;
  }

  function update(dt) {
    if (!active || shownChars >= fullText.length) return;
    typeTimer += dt;
    blipTimer -= dt;
    const add = Math.floor(typeTimer * 52);
    if (add > 0) {
      typeTimer -= add / 52;
      shownChars = Math.min(fullText.length, shownChars + add);
      textEl().textContent = fullText.slice(0, shownChars);
      if (blipTimer <= 0 && Game.Audio && Game.Audio.sfxTalkBlip) {
        blipTimer = 0.11;
        Game.Audio.sfxTalkBlip(currentSpeakerId);
      }
    }
  }

  return { start, stop, advance, update, isActive: () => active };
})();
