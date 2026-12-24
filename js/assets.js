window.Game = window.Game || {};

// Tüm yüksek kaliteli görsel varlıkları yükleyen merkezi modül (file:// uyumlu)
Game.Assets = (function () {
  const manifest = {
    cover: "assets/cover_final.png",
    cover_1453: "assets/cover_historic.jpg",
    bg_terrace: "assets/bg_terrace.jpg",
    bg_throne: "assets/bg_throne.jpg",
    bg_walls: "assets/bg_walls.jpg",
    bg_palace: "assets/bg_palace.jpg",
    bg_classroom: "assets/bg_classroom.jpg",
    bg_campus: "assets/bg_campus.jpg",
    char_burak: "assets/char_burak.png",
    char_pasa: "assets/char_pasa.png",
    char_janissary: "assets/char_janissary.png",
    char_fatih: "assets/char_fatih.png",
    char_guard: "assets/char_guard.png"
  };

  const images = {};
  const loaded = {};

  function preload() {
    Object.keys(manifest).forEach((key) => {
      const img = new Image();
      img.onload = () => {
        loaded[key] = true;
      };
      img.onerror = () => {
        loaded[key] = false;
      };
      img.src = manifest[key];
      images[key] = img;
    });
  }

  function get(key) {
    const img = images[key];
    return img && loaded[key] && img.naturalWidth > 0 ? img : null;
  }

  // Bir arka planı 1280x720'ye oran koruyarak (cover) çizer
  function drawCoverBG(ctx, key, x, y, w, h) {
    const img = get(key);
    if (!img) return false;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    return true;
  }

  // Geniş yan-kaydırmalı bölümler için ek yeri belli olmayan aynalı (mirror) döşeme!
  function drawTiledBG(ctx, key, worldW, h) {
    const img = get(key);
    if (!img) return false;
    const scale = h / img.naturalHeight;
    const tileW = img.naturalWidth * scale;
    let x = 0;
    let flip = false;
    while (x < worldW) {
      ctx.save();
      if (flip) {
        ctx.translate(x + tileW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, tileW, h);
      } else {
        ctx.drawImage(img, x, 0, tileW, h);
      }
      ctx.restore();
      x += tileW;
      flip = !flip;
    }
    return true;
  }

  preload();
  return { get, drawCoverBG, drawTiledBG, preload };
})();
