// Örnek verinin dosya içerikleri: üç küçük HTML5 oyun ve galeri görselleri. Hepsi bu proje için yazıldı.

/** Oyunların ortak sayfası; oyun kodu game.js dosyasındadır. */
export const gameHtml = (title: string) => `<!doctype html>
<html lang="tr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>html,body{margin:0;height:100%;background:#0b1020;color:#e2e8f0;font-family:sans-serif}canvas{display:block;margin:auto;max-width:100%;max-height:100%;touch-action:manipulation}</style>
</head>
<body><canvas id="oyun" width="640" height="360"></canvas><script src="game.js"></script></body>
</html>`;

// Uykusuz Gölge: ok tuşlarıyla bekçi hareket eder, gölgesi iki saniye geriden gelir.
export const SHADOW_GAME_JS = `const c = document.getElementById("oyun");
const g = c.getContext("2d");
const p = { x: 40, y: 300 }, keys = {}, trail = [];
addEventListener("keydown", (e) => (keys[e.key] = true));
addEventListener("keyup", (e) => (keys[e.key] = false));
function frame() {
  if (keys.ArrowLeft) p.x -= 3;
  if (keys.ArrowRight) p.x += 3;
  if (keys.ArrowUp) p.y -= 3;
  if (keys.ArrowDown) p.y += 3;
  p.x = (p.x + 640) % 640; p.y = Math.max(0, Math.min(340, p.y));
  trail.push({ ...p }); if (trail.length > 120) trail.shift();
  g.fillStyle = "#0b1020"; g.fillRect(0, 0, 640, 360);
  trail.forEach((t, i) => { g.fillStyle = "rgba(148,163,184," + i / 240 + ")"; g.fillRect(t.x, t.y, 20, 20); });
  g.fillStyle = "#38bdf8"; g.fillRect(p.x, p.y, 20, 20);
  g.fillStyle = "#e2e8f0"; g.fillText("Ok tuşlarıyla nöbet tut: gölgen iki saniye geriden geliyor", 12, 20);
  requestAnimationFrame(frame);
}
frame();`;

// Ateş Böceği Nöbeti: karanlıkta yanıp sönen ateş böceklerine süre bitmeden tıklanır.
export const FIREFLY_GAME_JS = `const c = document.getElementById("oyun");
const g = c.getContext("2d");
let score = 0, left = 0, played = false, fly = null, last = performance.now();
// Tuval dar ekranda küçülür; k, ekrandaki bir pikselin oyunda kaç birim olduğudur.
let k = 1;
const measure = () => (k = 640 / (c.getBoundingClientRect().width || 640));
const font = () => Math.round(16 * Math.min(Math.max(k, 1), 1.6)) + "px sans-serif";
addEventListener("resize", measure); measure();
const spawn = () => (fly = { x: 40 + Math.random() * 560, y: 70 + Math.random() * 220, a: Math.random() * 6.28, speed: 50 + score * 9 });
c.addEventListener("pointerdown", (e) => {
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
  if (left <= 0) { score = 0; left = 30; played = true; spawn(); return; }
  if (Math.hypot(x - fly.x, y - fly.y) < 26 * Math.max(k, 1)) { score++; spawn(); }
});
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  g.fillStyle = "#0b1020"; g.fillRect(0, 0, 640, 360);
  g.fillStyle = "#12233a"; for (let i = 0; i < 16; i++) g.fillRect(i * 42, 318 - (i * 37) % 60, 30, 100);
  if (left > 0) {
    left -= dt; fly.a += (Math.random() - 0.5) * 8 * dt;
    fly.x += Math.cos(fly.a) * fly.speed * dt; fly.y += Math.sin(fly.a) * fly.speed * dt;
    if (fly.x < 20 || fly.x > 620) { fly.a = Math.PI - fly.a; fly.x = Math.max(20, Math.min(620, fly.x)); }
    if (fly.y < 45 || fly.y > 320) { fly.a = -fly.a; fly.y = Math.max(45, Math.min(320, fly.y)); }
    const glow = 0.55 + 0.45 * Math.sin(now / 180), light = g.createRadialGradient(fly.x, fly.y, 2, fly.x, fly.y, 34);
    light.addColorStop(0, "rgba(253,224,71," + glow + ")"); light.addColorStop(1, "rgba(253,224,71,0)");
    g.fillStyle = light; g.fillRect(fly.x - 34, fly.y - 34, 68, 68);
    g.fillStyle = "#fde047"; g.beginPath(); g.arc(fly.x, fly.y, 5, 0, 6.29); g.fill();
  }
  g.fillStyle = "#e2e8f0"; g.font = font(); g.textAlign = "left";
  g.fillText("Kavanozdaki ateş böceği: " + score + "   Süre: " + Math.max(0, Math.ceil(left)), 12, 26);
  if (left <= 0) {
    g.textAlign = "center";
    g.fillText(played ? "Gün doğdu." : "Kaçan ateş böceklerini yakala.", 320, 165);
    g.fillText(played ? "Yeni nöbet için tıkla." : "Başlamak için tıkla.", 320, 200);
  }
  requestAnimationFrame(frame);
}
spawn();
requestAnimationFrame(frame);`;

// Fener Bekçisi: ışık denizi tarar; ışık geminin üstündeyken tek tuşa basılır. Üç gemi kayalara çarparsa oyun biter.
export const LIGHTHOUSE_GAME_JS = `const c = document.getElementById("oyun");
const g = c.getContext("2d");
let score = 0, lives = 0, played = false, ship = null, t = 0, flash = 0, last = performance.now();
const spawn = () => (ship = { x: -20, y: 170 + Math.random() * 120, v: 55 + score * 7 });
const font = () => Math.round(16 * Math.min(Math.max(640 / (c.getBoundingClientRect().width || 640), 1), 1.6)) + "px sans-serif";
const beamX = () => 300 + Math.sin(t * 1.4) * 260;
function press() {
  if (lives <= 0) { score = 0; lives = 3; played = true; t = 0; spawn(); return; }
  flash = 0.2;
  if (Math.abs(ship.x - beamX()) < 45) { score++; spawn(); }
}
addEventListener("keydown", (e) => { if (e.code === "Space" && !e.repeat) { e.preventDefault(); press(); } });
c.addEventListener("pointerdown", press);
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1); last = now; t += dt; flash = Math.max(0, flash - dt);
  g.fillStyle = "#0b1020"; g.fillRect(0, 0, 640, 360);
  g.fillStyle = "#0e2a47"; g.fillRect(0, 140, 640, 220);
  g.fillStyle = "#475569"; g.fillRect(585, 150, 55, 210);
  g.fillStyle = "#f1f5f9"; g.fillRect(600, 60, 22, 90);
  g.fillStyle = "#ef4444"; g.fillRect(600, 85, 22, 14); g.fillRect(600, 115, 22, 14);
  const x = beamX();
  g.fillStyle = "rgba(253,230,138," + (flash > 0 ? 0.75 : 0.28) + ")";
  g.beginPath(); g.moveTo(611, 66); g.lineTo(x - 45, 330); g.lineTo(x + 45, 330); g.fill();
  if (lives > 0) {
    ship.x += ship.v * dt;
    if (ship.x > 575) { lives--; spawn(); }
    g.fillStyle = "#f8fafc"; g.fillRect(ship.x - 14, ship.y, 28, 9); g.fillRect(ship.x - 1, ship.y - 20, 3, 20);
    g.fillStyle = "#fb923c"; g.fillRect(ship.x + 2, ship.y - 18, 11, 11);
  }
  g.fillStyle = "#e2e8f0"; g.font = font(); g.textAlign = "left";
  g.fillText("Kurtarılan gemi: " + score + "   Hak: " + lives, 12, 26);
  if (lives <= 0) {
    g.textAlign = "center";
    g.fillText(played ? "Fener söndü." : "Işık geminin üstündeyken boşluğa bas ya da dokun.", 300, 90);
    g.fillText(played ? "Yeniden yakmak için boşluğa bas ya da dokun." : "Başlamak için boşluğa bas ya da dokun.", 300, 124);
  }
  requestAnimationFrame(frame);
}
spawn();
requestAnimationFrame(frame);`;

/** Galerideki örnek görsel: başlığı yazan düz renkli bir kart (sharp ile üretilir). */
export async function demoPhoto(title: string, color: string): Promise<Buffer> {
  const sharp = (await import("sharp")).default;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <rect width="100%" height="100%" fill="${color}"/>
    <circle cx="950" cy="200" r="140" fill="rgba(255,255,255,0.15)"/>
    <text x="60" y="700" font-family="sans-serif" font-size="72" font-weight="bold" fill="#fff">${title}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}
