window.Game = window.Game || {};

Game.Config = {
  WIDTH: 1280,
  HEIGHT: 720,
  DUDU_CANDIDATES: [
    "araba radyosu şarkılar/dudu dudu  kopyası.mp3",
    "tarkan dudu dudu /dudu dudu  kopyası.mp3",
    "şarkılar/dudu dudu.mp3",
    "şarkılar/dudu.mp3",
    "sarkilar/dudu.mp3"
  ],
  RADIO_TRACKS: [
    { title: "Tarkan - Dudu", path: "araba radyosu şarkılar/dudu dudu  kopyası.mp3", startSec: 58.0 },
    { title: "Modern Talking - Cheri Cheri Lady", path: "araba radyosu şarkılar/cheri cheri lady kopyası.mp3", startSec: 49.5 },
    { title: "Christina Aguilera - Genie in a Bottle", path: "araba radyosu şarkılar/genie in a botle kopyası.mp3", startSec: 47.0 },
    { title: "Justin Bieber - Confident", path: "araba radyosu şarkılar/Justin%20Bieber%20-%20Confident%20ft.%20Chance%20The%20Rapper(mp3j.cc) kopyası.mp3", startSec: 11.0 },
    { title: "Sıla - Muhbir", path: "araba radyosu şarkılar/Muhbir(mp3j.cc) kopyası.mp3", startSec: 100.8 }
  ],
  // Tarkan - Dudu en hype nakarat başlangıcı (saniye cinsinden)
  DUDU_HYPE_START_SEC: 58.0,
  RECIPE_LINES: [
    "1. baklavaki tarifi",
    "2. kebapi tarifi",
    "3. sarmaki tarifi"
  ],
  SPEAKER_STYLES: {
    BURAK: { color: "#45ff79", bg: "#1c3330", badge: "B" },
    PASA: { color: "#f4c152", bg: "#3b2c15", badge: "P" },
    YENICERI: { color: "#ff8c52", bg: "#3a2217", badge: "Y" },
    FATIH: { color: "#ffd54f", bg: "#422126", badge: "F" },
    EMRE: { color: "#38bdf8", bg: "#172c45", badge: "E" },
    GUVENLIK: { color: "#60a5fa", bg: "#132642", badge: "G" },
    POMPACI: { color: "#ff6b6b", bg: "#3b171b", badge: "P" },
    KASIYER: { color: "#fbbf24", bg: "#382a12", badge: "K" },
    MUSTERI: { color: "#a78bfa", bg: "#251c3d", badge: "M" },
    MUHAFIZ: { color: "#9db4ff", bg: "#1d2742", badge: "M" },
    ANLATICI: { color: "#d7b4ff", bg: "#261b3a", badge: "★" }
  }
};
