window.Game = window.Game || {};

Game.Audio = (function () {
  let ctx = null;
  let master = null;
  let compressor = null;
  let muted = false;
  let pausedAudio = false;
  let unlocked = false;
  let duduAudio = null;
  let duduReady = false;
  let duduUsingFallback = false;
  let fallbackTimer = null;
  let beatPulse = 0;
  let lastBeatTime = 0;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      compressor = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(compressor);
      compressor.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Safari / Chrome autoplay kilidini kullanıcı etkileşiminde %100 açar
  function unlock() {
    const ac = ensureContext();
    if (!ac) return;
    if (ac.state === "suspended") {
      ac.resume().catch(() => {});
    }
    if (!unlocked) {
      unlocked = true;
      try {
        const buf = ac.createBuffer(1, 1, 22050);
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.connect(ac.destination);
        src.start(0);
      } catch (_) {}
    }
  }

  function outNode() {
    const ac = ensureContext();
    return master || (ac ? ac.destination : null);
  }

  // Safari WebKit uyumlu linearRamp tone üretici (asla sessizliğe düşmez!)
  function tone(freq, duration, type, volume, slideTo) {
    if (muted) return;
    const ac = ensureContext();
    const out = outNode();
    if (!ac || !out) return;
    try {
      const now = ac.currentTime + 0.002;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(Math.max(30, freq), now);
      if (slideTo) {
        osc.frequency.linearRampToValueAtTime(Math.max(30, slideTo), now + duration);
      }
      const peak = Math.min(0.8, Math.max(0.02, volume || 0.2));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.01);
      gain.gain.linearRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    } catch (_) {}
  }

  function noiseBurst(duration, volume, filterFreq) {
    if (muted) return;
    const ac = ensureContext();
    const out = outNode();
    if (!ac || !out) return;
    try {
      const sampleCount = Math.max(128, Math.floor(ac.sampleRate * duration));
      const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
      }
      const src = ac.createBufferSource();
      src.buffer = buffer;

      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = filterFreq || 900;

      const gain = ac.createGain();
      gain.gain.value = Math.min(0.75, Math.max(0.02, volume || 0.16));

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(ac.currentTime + 0.002);
    } catch (_) {}
  }

  function sfxClickStart() {
    unlock();
    tone(440, 0.12, "triangle", 0.26, 660);
    setTimeout(() => tone(660, 0.2, "triangle", 0.24, 880), 90);
  }

  function sfxPortalOpen() {
    tone(110, 0.85, "sawtooth", 0.26, 520);
    tone(220, 0.85, "sine", 0.24, 780);
    setTimeout(() => tone(680, 0.42, "triangle", 0.2, 240), 260);
    noiseBurst(0.55, 0.2, 1100);
  }

  function sfxPortalTravel() {
    tone(180, 1.0, "sawtooth", 0.26, 920);
    tone(95, 1.1, "sine", 0.28, 48);
    noiseBurst(0.75, 0.22, 1200);
  }

  function sfxSword() {
    noiseBurst(0.16, 0.28, 1750);
    tone(360, 0.14, "triangle", 0.22, 115);
  }

  function sfxHit() {
    noiseBurst(0.14, 0.34, 620);
    tone(155, 0.16, "square", 0.24, 52);
  }

  function sfxParry() {
    tone(1180, 0.32, "triangle", 0.34, 1680);
    tone(790, 0.38, "sine", 0.24, 1320);
    noiseBurst(0.1, 0.22, 3200);
  }

  function sfxShield() {
    tone(190, 0.18, "triangle", 0.26, 90);
    noiseBurst(0.1, 0.2, 720);
  }

  function sfxDash() {
    noiseBurst(0.2, 0.22, 1500);
    tone(280, 0.14, "sine", 0.16, 520);
  }

  function sfxStep() {
    noiseBurst(0.065, 0.24, 440);
    tone(105 + Math.random() * 25, 0.055, "triangle", 0.16, 56);
  }

  function sfxHorn() {
    tone(415, 0.22, "sawtooth", 0.24);
    tone(520, 0.22, "sawtooth", 0.22);
    setTimeout(() => {
      tone(415, 0.24, "sawtooth", 0.24);
      tone(520, 0.24, "sawtooth", 0.22);
    }, 250);
  }

  // Komik ama kulağı yormayan Animal Crossing / çizgi film "bıdı-bop" konuşma motoru (vowel formant filtreli triangle)
  function softVoiceNote(freq, duration, volume, cutoffHz, rise) {
    if (muted || pausedAudio) return;
    const ac = ensureContext();
    const out = outNode();
    if (!ac || !out) return;
    try {
      const now = ac.currentTime + 0.002;
      const osc = ac.createOscillator();
      const filter = ac.createBiquadFilter();
      const gain = ac.createGain();
      osc.type = "triangle";

      const startF = Math.max(85, freq);
      const midF = Math.max(85, startF * (rise ? 1.24 : 0.88));
      const endF = Math.max(80, startF * (rise ? 1.06 : 0.8));
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.linearRampToValueAtTime(midF, now + duration * 0.45);
      osc.frequency.linearRampToValueAtTime(endF, now + duration);

      // Ağız açılıp kapanıyormuş gibi komik "bop / mwa" formant filtresi!
      filter.type = "lowpass";
      filter.Q.value = 3.2;
      const baseCut = cutoffHz || 950;
      filter.frequency.setValueAtTime(baseCut * 0.55, now);
      filter.frequency.linearRampToValueAtTime(baseCut * 1.45, now + duration * 0.42);
      filter.frequency.linearRampToValueAtTime(baseCut * 0.65, now + duration);

      const peak = Math.min(0.22, Math.max(0.06, volume || 0.145));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.014);
      gain.gain.linearRampToValueAtTime(peak * 0.72, now + duration * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.025);
    } catch (_) {}
  }

  let blipStep = 0;
  function sfxTalkBlip(speakerId) {
    if (muted || pausedAudio) return;
    const profiles = {
      BURAK:    { notes: [275, 325, 365, 310, 390], vol: 0.15,  dur: 0.088, cut: 1120 },
      PASA:     { notes: [155, 182, 204, 168],      vol: 0.16,  dur: 0.098, cut: 780 },
      FATIH:    { notes: [118, 138, 152, 128],      vol: 0.175, dur: 0.11,  cut: 680 },
      YENICERI: { notes: [220, 260, 285, 240],      vol: 0.135, dur: 0.078, cut: 960 },
      EMRE:     { notes: [228, 262, 294, 248],      vol: 0.145, dur: 0.088, cut: 980 },
      GUVENLIK: { notes: [185, 208, 224, 196],      vol: 0.14,  dur: 0.086, cut: 860 },
      POMPACI:  { notes: [178, 202, 228, 190],      vol: 0.145, dur: 0.09,  cut: 840 },
      KASIYER:  { notes: [355, 405, 455, 385],      vol: 0.135, dur: 0.082, cut: 1280 },
      MUSTERI:  { notes: [162, 192, 212, 174],      vol: 0.145, dur: 0.096, cut: 780 },
      MUHAFIZ:  { notes: [175, 198, 222, 188],      vol: 0.13,  dur: 0.082, cut: 820 },
      ANLATICI: { notes: [330, 385, 420, 355],      vol: 0.11,  dur: 0.075, cut: 1180 }
    };
    const p = profiles[speakerId] || profiles.BURAK;
    const base = p.notes[Math.floor(Math.random() * p.notes.length)];
    const jitter = 0.94 + Math.random() * 0.12;
    const rise = (blipStep++ % 3 !== 2);
    softVoiceNote(base * jitter, p.dur, p.vol, p.cut, rise);
  }

  // Canlı, komik kısa konuşma serisi (4 yumuşak hece)
  function playTalkBurst(speakerId, count) {
    const n = Math.min(4, count || 4);
    for (let i = 0; i < n; i++) {
      setTimeout(() => sfxTalkBlip(speakerId), i * 105);
    }
  }

  function sfxCannon() {
    tone(84, 0.85, "sine", 0.42, 26);
    tone(56, 1.0, "triangle", 0.32, 22);
    noiseBurst(0.75, 0.36, 260);
    setTimeout(() => noiseBurst(0.45, 0.18, 180), 210);
  }

  function sfxSwordClash() {
    tone(1480 + Math.random() * 520, 0.16, "triangle", 0.18, 880);
    noiseBurst(0.09, 0.16, 3200);
  }

  function sfxBattleShout() {
    const base = 138 + Math.random() * 55;
    tone(base, 0.36, "sawtooth", 0.12, base * 0.84);
    tone(base * 1.2, 0.32, "sawtooth", 0.1, base * 1.05);
    noiseBurst(0.38, 0.12, 640);
  }

  let battleTimer = null;
  let drumStep = 0;
  function startBattleAmbience() {
    stopBattleAmbience();
    sfxCannon();
    drumStep = 0;
    battleTimer = setInterval(() => {
      if (muted || pausedAudio) return;
      if (drumStep % 4 === 0) tone(86, 0.28, "sine", 0.26, 42);
      else if (drumStep % 4 === 2) tone(118, 0.16, "triangle", 0.18, 62);
      else noiseBurst(0.09, 0.12, 1200);

      if (drumStep % 5 === 0) sfxCannon();
      else if (drumStep % 3 === 1) sfxSwordClash();
      else if (drumStep % 4 === 3) sfxBattleShout();
      drumStep++;
    }, 520);
  }

  function stopBattleAmbience() {
    if (battleTimer) {
      clearInterval(battleTimer);
      battleTimer = null;
    }
  }

  function sfxCarDoor() {
    tone(140, 0.14, "triangle", 0.24, 58);
    noiseBurst(0.1, 0.2, 420);
  }

  function sfxFuelPump() {
    tone(220, 0.08, "sine", 0.14, 280);
    noiseBurst(0.08, 0.09, 1400);
  }

  function sfxWater() {
    noiseBurst(0.65, 0.18, 950);
    setTimeout(() => noiseBurst(0.45, 0.14, 650), 220);
    tone(480, 0.18, "sine", 0.09, 260);
  }

  function sfxCardBeep() {
    tone(1480, 0.12, "sine", 0.24);
    setTimeout(() => tone(1920, 0.18, "sine", 0.22), 140);
  }

  let engOsc = null;
  let engGain = null;
  let tireOsc = null;
  let tireGain = null;
  let turboOsc = null;
  let turboGain = null;
  let lastGear = 1;
  function updateEngineSound(speed, active, rpmNorm, gear) {
    if (!active || muted) {
      if (engGain && ctx) {
        engGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      }
      if (tireGain && ctx) {
        tireGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      }
      return;
    }
    const ac = ensureContext();
    const out = outNode();
    if (!ac || !out) return;
    if (!engOsc) {
      engOsc = ac.createOscillator();
      engGain = ac.createGain();
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;
      engOsc.type = "sawtooth";
      engOsc.frequency.value = 54;
      engGain.gain.value = 0.0001;
      engOsc.connect(filter);
      filter.connect(engGain);
      engGain.connect(out);
      engOsc.start();
    }
    const r = rpmNorm !== undefined ? Math.max(0.15, Math.min(1, rpmNorm)) : Math.min(1, speed / 40);
    const g = gear || 1;
    // DSG vites geçişinde kısa tok vites sesi & ton düşüşü
    if (g > lastGear && speed > 4) {
      tone(155, 0.065, "sawtooth", 0.14, 72);
      noiseBurst(0.055, 0.12, 320);
    }
    lastGear = g;
    const freq = 52 + r * 92 + g * 8.5;
    engOsc.frequency.setTargetAtTime(freq, ac.currentTime, 0.045);
    engGain.gain.setTargetAtTime(0.13 + r * 0.17, ac.currentTime, 0.055);
  }

  function updateTireSound(intensity) {
    if (muted || intensity <= 0.04) {
      if (tireGain && ctx) {
        tireGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      }
      return;
    }
    const ac = ensureContext();
    const out = outNode();
    if (!ac || !out) return;
    if (!tireOsc) {
      tireOsc = ac.createOscillator();
      tireGain = ac.createGain();
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1150;
      bp.Q.value = 3.2;
      tireOsc.type = "sawtooth";
      tireOsc.frequency.value = 690;
      tireGain.gain.value = 0.0001;
      tireOsc.connect(bp);
      bp.connect(tireGain);
      tireGain.connect(out);
      tireOsc.start();
    }
    const lvl = Math.min(1, intensity);
    tireOsc.frequency.setTargetAtTime(640 + lvl * 280, ac.currentTime, 0.04);
    tireGain.gain.setTargetAtTime(0.09 * lvl, ac.currentTime, 0.04);
  }

  function sfxNearMiss() {
    tone(520, 0.09, "triangle", 0.22, 860);
    setTimeout(() => tone(780, 0.14, "sine", 0.2, 1040), 70);
  }

  function updateTurboSound(active) {
    if (muted || !active) {
      if (turboGain && ctx) turboGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      return;
    }
    const ac = ensureContext();
    const out = outNode();
    if (!ac || !out) return;
    if (!turboOsc) {
      turboOsc = ac.createOscillator();
      turboGain = ac.createGain();
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1850;
      bp.Q.value = 1.6;
      turboOsc.type = "sawtooth";
      turboOsc.frequency.value = 420;
      turboGain.gain.value = 0.0001;
      turboOsc.connect(bp);
      bp.connect(turboGain);
      turboGain.connect(out);
      turboOsc.start();
    }
    turboOsc.frequency.setTargetAtTime(520 + Math.random() * 90, ac.currentTime, 0.05);
    turboGain.gain.setTargetAtTime(0.11, ac.currentTime, 0.06);
  }

  function stopEngineSound() {
    if (engGain && ctx) {
      engGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    }
    if (tireGain && ctx) {
      tireGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    }
    if (turboGain && ctx) {
      turboGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    }
  }

  function sfxAlert() {
    tone(520, 0.16, "square", 0.22, 880);
    setTimeout(() => tone(760, 0.22, "square", 0.22, 520), 120);
  }

  function sfxType() {
    tone(660 + Math.random() * 140, 0.04, "triangle", 0.12, 520);
  }

  function sfxVictory() {
    [392, 493.88, 587.33, 783.99].forEach((n, i) => {
      setTimeout(() => tone(n, 0.35, "triangle", 0.26), i * 110);
    });
  }

  function sfxFaint() {
    tone(360, 0.45, "sine", 0.24, 110);
    setTimeout(() => tone(190, 0.5, "triangle", 0.22, 65), 250);
  }

  function sfxTrap() {
    noiseBurst(0.18, 0.28, 480);
    tone(130, 0.22, "sawtooth", 0.24, 48);
  }

  function sfxPuzzleSuccess() {
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      setTimeout(() => tone(f, 0.28, "triangle", 0.26), idx * 90);
    });
  }

  function sfxPuzzleFail() {
    tone(210, 0.24, "sawtooth", 0.24, 140);
  }

  function tryLoadCandidate(index, onDone) {
    const list = Game.Config.DUDU_CANDIDATES;
    if (index >= list.length) {
      duduUsingFallback = true;
      if (onDone) onDone(false);
      return;
    }
    const audio = new Audio();
    const rawPath = list[index];
    audio.src = rawPath.split("/").map(encodeURIComponent).join("/");
    audio.preload = "auto";
    audio.loop = true;

    let settled = false;
    const fail = () => {
      if (settled) return;
      settled = true;
      audio.onerror = null;
      audio.oncanplay = null;
      tryLoadCandidate(index + 1, onDone);
    };
    const ok = () => {
      if (settled) return;
      settled = true;
      duduAudio = audio;
      duduReady = true;
      duduUsingFallback = false;
      if (onDone) onDone(true);
    };
    audio.addEventListener("canplay", ok, { once: true });
    audio.addEventListener("error", fail, { once: true });
    audio.load();
    setTimeout(() => { if (!settled) fail(); }, 1800);
  }

  function startFallbackDuduBeat() {
    stopFallbackDuduBeat();
    const scale = [293.66, 329.63, 349.23, 415.3, 440, 466.16, 554.37, 587.33];
    const pattern = [0, 3, 4, 3, 2, 1, 0, 2, 4, 5, 4, 3, 2, 3, 1, 0];
    let step = 0;
    fallbackTimer = setInterval(() => {
      if (muted || pausedAudio) return;
      const n = scale[pattern[step % pattern.length]];
      tone(n, 0.14, "sawtooth", 0.18, n * 1.01);
      if (step % 2 === 0) tone(92, 0.12, "sine", 0.28, 42);
      else noiseBurst(0.06, 0.14, 2400);
      beatPulse = 1;
      lastBeatTime = performance.now();
      step++;
    }, 220);
  }

  function stopFallbackDuduBeat() {
    if (fallbackTimer) {
      clearInterval(fallbackTimer);
      fallbackTimer = null;
    }
  }

  function playDuduHype() {
    stopDudu();
    unlock();
    const startPlayback = (loaded) => {
      if (loaded && duduAudio) {
        const dur = isFinite(duduAudio.duration) && duduAudio.duration > 20 ? duduAudio.duration : 180;
        const target = Math.min(
          Game.Config.DUDU_HYPE_START_SEC,
          Math.max(0, dur - 20)
        );
        try {
          duduAudio.currentTime = target;
        } catch (_) {}
        duduAudio.volume = muted ? 0 : Math.min(1, masterVolume * 0.92);
        const onPlayGuard = () => {
          try {
            if (duduAudio.currentTime < 2 && target > 5) duduAudio.currentTime = target;
          } catch (_) {}
        };
        duduAudio.addEventListener("playing", onPlayGuard, { once: true });
        const p = duduAudio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            duduUsingFallback = true;
            startFallbackDuduBeat();
          });
        }
        lastBeatTime = performance.now();
      } else {
        duduUsingFallback = true;
        startFallbackDuduBeat();
      }
    };
    if (duduReady && duduAudio) startPlayback(true);
    else if (duduUsingFallback) startPlayback(false);
    else tryLoadCandidate(0, startPlayback);
  }

  function stopDudu() {
    stopFallbackDuduBeat();
    if (duduAudio) {
      try { duduAudio.pause(); } catch (_) {}
    }
    stopRadio();
  }

  let radioAudio = null;
  let currentRadioTitle = "RADYO KAPALI";
  function playRadioTrack(index) {
    stopFallbackDuduBeat();
    if (duduAudio) {
      try { duduAudio.pause(); } catch (_) {}
    }
    stopRadio();
    unlock();
    const list = (Game.Config && Game.Config.RADIO_TRACKS) || [];
    if (index < 0 || index >= list.length) {
      currentRadioTitle = "RADYO KAPALI";
      return currentRadioTitle;
    }
    const track = list[index];
    currentRadioTitle = track.title;
    const encoded = track.path.split("/").map(encodeURIComponent).join("/");
    const audio = new Audio();
    audio.preload = "auto";
    audio.src = encoded;
    audio.loop = true;
    audio.volume = muted ? 0 : Math.min(1, masterVolume * 0.9);
    const rawStart = Number(track.startSec) || 0;
    let sought = false;
    const seekToHype = () => {
      if (rawStart <= 0 || sought) return;
      const dur = isFinite(audio.duration) && audio.duration > 15 ? audio.duration : 9999;
      const target = Math.min(rawStart, Math.max(0, dur - 12));
      try {
        if (Math.abs(audio.currentTime - target) > 1.5) {
          audio.currentTime = target;
        }
        if (audio.currentTime >= Math.max(0, target - 2)) sought = true;
      } catch (_) {}
    };
    audio.addEventListener("loadedmetadata", seekToHype, { once: true });
    audio.addEventListener("canplay", seekToHype, { once: true });
    audio.addEventListener("playing", seekToHype, { once: true });
    audio.addEventListener("error", () => {
      if (radioAudio === audio) startFallbackDuduBeat();
    }, { once: true });
    radioAudio = audio;
    seekToHype();
    const p = audio.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        if (radioAudio === audio) startFallbackDuduBeat();
      });
    }
    return currentRadioTitle;
  }

  function stopRadio() {
    currentRadioTitle = "RADYO KAPALI";
    if (radioAudio) {
      try { radioAudio.pause(); } catch (_) {}
      radioAudio = null;
    }
  }

  function updateBeat(dt) {
    if (duduAudio && !duduAudio.paused && !muted) {
      const now = performance.now();
      if (now - lastBeatTime >= 470) {
        lastBeatTime = now;
        beatPulse = 1;
      }
    }
    beatPulse = Math.max(0, beatPulse - dt * 3.1);
  }

  let masterVolume = 0.9;
  function setVolume(val) {
    masterVolume = Math.max(0, Math.min(1, val));
    if (master && ctx && !muted) master.gain.value = masterVolume;
    if (duduAudio && !muted) duduAudio.volume = Math.min(1, masterVolume * 0.92);
    if (radioAudio && !muted) radioAudio.volume = Math.min(1, masterVolume * 0.9);
  }

  function toggleMute() {
    muted = !muted;
    unlock();
    if (master && ctx) master.gain.value = muted ? 0 : masterVolume;
    if (duduAudio) duduAudio.volume = muted ? 0 : Math.min(1, masterVolume * 0.92);
    if (radioAudio) radioAudio.volume = muted ? 0 : Math.min(1, masterVolume * 0.9);
    if (!muted) tone(520, 0.1, "triangle", 0.2, 680);
    return muted;
  }

  let wasDuduPlayingBeforePause = false;
  function setPaused(p) {
    pausedAudio = !!p;
    if (pausedAudio) {
      stopEngineSound();
      if (duduAudio && !duduAudio.paused) {
        wasDuduPlayingBeforePause = true;
        try { duduAudio.pause(); } catch (_) {}
      } else {
        wasDuduPlayingBeforePause = false;
      }
    } else if (wasDuduPlayingBeforePause && duduAudio) {
      wasDuduPlayingBeforePause = false;
      try { duduAudio.play().catch(() => {}); } catch (_) {}
    }
  }

  return {
    ensureContext,
    unlock,
    isMuted: () => muted,
    setVolume,
    setPaused,
    toggleMute,
    getBeatPulse: () => beatPulse,
    isUsingFallback: () => duduUsingFallback,
    updateBeat,
    playDuduHype,
    stopDudu,
    playRadioTrack,
    stopRadio,
    getRadioTitle: () => currentRadioTitle,
    sfxClickStart,
    sfxPortalOpen,
    sfxPortalTravel,
    sfxSword,
    sfxHit,
    sfxParry,
    sfxShield,
    sfxDash,
    sfxStep,
    sfxHorn,
    sfxAlert,
    sfxType,
    sfxTalkBlip,
    playTalkBurst,
    sfxCannon,
    sfxSwordClash,
    sfxBattleShout,
    startBattleAmbience,
    stopBattleAmbience,
    sfxCarDoor,
    sfxFuelPump,
    sfxWater,
    sfxCardBeep,
    updateEngineSound,
    updateTireSound,
    updateTurboSound,
    sfxNearMiss,
    stopEngineSound,
    sfxVictory,
    sfxFaint,
    sfxTrap,
    sfxPuzzleSuccess,
    sfxPuzzleFail
  };
})();
