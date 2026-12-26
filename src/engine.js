// Treadquake: her hücresi fiziksel olan yan görünüş dünya. x sonsuz (halka tampon), y aşağı.
const RW = 1024, H = 220, MSK = RW - 1;
const A = 0, ROCK = 1, SAND = 2, WATER = 3, LAVA = 4, WOOD = 5, FIRE = 6, SMOKE = 7, TNT = 8, BED = 9;
const STATIC = [0, 1, 0, 0, 0, 1, 0, 0, 1, 1], SOLID = [0, 1, 1, 0, 0, 1, 0, 0, 1, 1];
// renk grupları (her biri 4 ton): palet çizimde
const P = { dirt: 0, rock: 4, sand: 8, water: 12, lava: 16, wood: 20, fire: 24, smoke: 28, grass: 32, tnt: 36, bed: 40, snow: 44, ice: 48, basalt: 52, ash: 56, steam: 60, red: 64, dune: 68 };
const BIOME = [{ ad: 'Orman', top: P.grass, mid: P.dirt, deep: P.rock }, { ad: 'Çöl', top: P.dune, mid: P.red, deep: P.red }, { ad: 'Buzul', top: P.snow, mid: P.ice, deep: P.rock }, { ad: 'Volkan', top: P.ash, mid: P.basalt, deep: P.basalt }];
const BL = 900;
// bölgelerin haritadaki sırası (halka): yol yalnızca komşu bölgeye çıkar
const HARITA = [0, 1, 3, 2];
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const UP = {
  buyuk: { ad: 'Koca barut', t: 'Patlama daha geniş', max: 4 },
  uclu: { ad: 'Çatal namlu', t: 'Fazladan bir mermi daha', max: 3 },
  delici: { ad: 'Delici uç', t: 'Mermi kayanın içine girip patlar', max: 2 },
  su: { ad: 'Su çekirdeği', t: 'Patlayan yerden su fışkırır', max: 3 },
  lav: { ad: 'Lav çekirdeği', t: 'Patlayan yere lav döker, sana zarar vermez', max: 3 },
  kum: { ad: 'Kum çekirdeği', t: 'Çukurları doldurur, düşmanı gömer', max: 3 },
  sek: { ad: 'Seken mermi', t: 'Bir kez seker, iki kez patlar', max: 2 },
  hizli: { ad: 'Çevik mürettebat', t: 'Top daha çabuk dolar', max: 3 },
  motor: { ad: 'Koca motor', t: 'Tank hızlanır, kayayı daha iyi ezer', max: 3 },
  tamir: { ad: 'Tamir', t: 'İki can geri gelir', max: 99 },
  miknatis: { ad: 'Mıknatıs', t: 'Cıvataları uzaktan çeker', max: 2, rank: 1 },
  zirh: { ad: 'Kalın zırh', t: 'Can çubuğun bir uzar', max: 3, rank: 2 },
  parca: { ad: 'Şarapnel', t: 'Yok ettiğin düşman da patlar', max: 2, rank: 3 },
  kor: { ad: 'Uzun coşku', t: 'Coşku iki saniye uzar', max: 2, rank: 5 },
  perde: { ad: 'Rüzgâr perdesi', t: 'Fırtına yavaşlar', max: 2, rank: 7 },
};
// Her şey dolunca sandığı bunlar doldurur, hiç bitmezler
const EK = {
  kasa: { ad: 'Cıvata kasası', t: 'Hemen 30 cıvata verir' },
  siper: { ad: 'Siper', t: 'Sıradaki darbeyi emer' },
  ofke: { ad: 'Öfke', t: 'Coşku hemen başlar' },
};
// Birleşimler: iki gelişme yeterince büyüyünce sandıktan altın kart olarak çıkar
const FUS = {
  buhar: { ad: 'Buhar bombası', t: 'Su ile lav buluşur, patlama çok büyür', need: { su: 2, lav: 1 } },
  cam: { ad: 'Cam yağmuru', t: 'Her patlama üç cam kıymığı saçar', need: { kum: 2, lav: 1 } },
  sarsinti: { ad: 'Yer sarsıntısı', t: 'Patlamanın altı bir kez daha patlar', need: { buyuk: 2, delici: 1 } },
  dolu: { ad: 'Dolu fırtınası', t: 'Her dördüncü atışta dört mermi fazla', need: { uclu: 2, sek: 1 } },
  roket: { ad: 'Roket palet', t: 'Bir kez daha zıplarsın, kalkışta yakındakiler yok olur', need: { hizli: 2, motor: 1 } },
  bataklik: { ad: 'Bataklık', t: 'Patlamanın yakınındaki düşmanlar ateş edemez', need: { su: 1, kum: 2 } },
};
// Yollar: durakta biri kolay, biri zor iki seçenek çıkar
const MODS = {
  sakin: { ad: 'Sakin yol', t: 'Daha az düşman' },
  ay: { ad: 'Hafif çekim', t: 'Çok daha yükseğe zıplarsın', g: 78 },
  sel: { ad: 'Sağanak', t: 'Yağmur çukurları doldurur, düşmanı boğar' },
  barut: { ad: 'Barut tarlası', t: 'Her yer patlayıcı fıçı dolu' },
  altin: { ad: 'Altın damarı', t: 'Fırtına hızlı, cıvatalar iki kat', zor: 1, gold: 2 },
  akin: { ad: 'Hava akını', t: 'Gök uçak dolu, fazladan bir sandık', zor: 1, kutu: 1 },
  meteor: { ad: 'Meteor yağmuru', t: 'Gökten ateş yağar, cıvatalar iki kat', zor: 1, gold: 2 },
  bolum: { ad: 'Zırhlı bölük', t: 'Kalkanlı tanklar, fazladan bir sandık', zor: 1, kutu: 1 },
};
// Tanklar: cıvata ile açılır, her biri başka oynanır
const TANKS = [
  { id: 'sari', ad: 'Demirbaş', t: 'Dengeli, sadık.', fiyat: 0, up: {} },
  { id: 'kurbaga', ad: 'Kurbağa', t: 'Havada bir kez daha zıplar.', fiyat: 120, up: {}, jump: 2 },
  { id: 'kirpi', ad: 'Kirpi', t: 'Çatal namluyla başlar, canı az.', fiyat: 250, up: { uclu: 1 }, hp: 4 },
  { id: 'kostebek', ad: 'Köstebek', t: 'Kayayı ezer, mermisi deler.', fiyat: 400, up: { delici: 1, motor: 1 }, dig: 5 },
  { id: 'balina', ad: 'Balina', t: 'Su mermisi atar, suda yavaşlamaz.', fiyat: 700, up: { su: 2 }, yuzer: 1 },
  { id: 'ejder', ad: 'Ejder', t: 'Lav mermisi atar, lavda yanmaz.', fiyat: 1100, up: { lav: 2 }, lav: 1 },
  { id: 'cekirge', ad: 'Çekirge', t: 'Coşkusu üç saniye uzun sürer.', fiyat: 1600, up: { hizli: 1 }, kor: 3 },
  { id: 'hayalet', ad: 'Hayalet', t: 'Üç canlı. Her bölgede ilk darbe içinden geçer.', fiyat: 2400, up: { hizli: 1, sek: 1 }, hp: 3, perde: 1 },
];
class World {
  constructor(seed, tank = TANKS[0], c = {}) {
    this.seed = seed; this.k = c.k || 0; this.X0 = this.k * BL; this.ST = this.X0 + BL + 60; this.bio = c.bio || 0; this.on = BIOME[c.on] && c.on !== this.bio ? c.on : null; this.g0 = this.X0 + 300; this.modk = c.mod || ''; this.mod = MODS[c.mod] || {}; this.rank = c.rank ?? 99; this.fus = [...(c.fus || [])]; this.nsh = 0; this.siper = c.siper || 0; this.arrived = false;
    this.tank = tank; this.coins = []; this.got = c.got || 0; this.rage = c.rage || 0; this.rageT = 0; this.jumps = 0; this.bossAt = this.X0 + BL - 440;
    const rs = seed + this.k * 7919 + this.bio * 131 + this.modk.length * 17; this.r = rng(rs); this.fr = rng(rs ^ 9e8); this.or = rng(rs ^ 77); this.M = new Uint8Array(RW * H); this.C = new Uint8Array(RW * H); this.L = new Uint8Array(RW * H);
    this.base = new Uint8Array(RW); this.deco = []; this.dr = rng(rs ^ 555); this.gen = this.X0; this.h = Math.max(112, Math.min(158, +c.h || 140)) | 0; this.ents = []; this.shots = []; this.deb = []; this.ev = []; this.t = c.t || 0; this.tick = 0; this.up = { ...(c.up || tank.up) }; this.kills = c.kills || 0; this.last = ''; this.next = this.X0 + (this.mod.kutu ? 110 : 270); this.dead = null; this.combo = 0; this.comboT = 0;
    this.p = { x: this.X0 + 60, y: 100, vy: 0, w: 6, a: 0, hp: c.hp || tank.hp || 5, max: c.max || tank.hp || 5, load: 0, me: true, inv: 0, air: 0, left: 1, kx: 0 }; this.storm = this.X0 - 28; this.trauma = 0;
    if (c.eski) this.devral(c.eski); else this.seg('duz', 170); while (this.gen < this.X0 + 420) this.segment(); let y = 60; while (!this.solid(this.p.x, y)) y++; this.p.y = this.y0 = y; if (c.eski) { this.p.y = c.eski.p.y; this.y0 = c.eski.dy; }
  }
  // önceki bölgenin durak çevresini ve ilerisini aynen devral: durakta dünya kesilmez
  devral(w) {
    const a = this.X0 - 130, z = w.gen, ic = d => d.x > a && d.x < z; for (let x = a; x < z; x++) { const q = x & MSK; for (let y = 0; y < H; y++) { const i = y * RW + q; this.M[i] = w.M[i]; this.C[i] = w.C[i]; this.L[i] = w.L[i]; } this.base[q] = w.base[q]; }
    this.deco = w.deco.filter(ic); this.coins = w.coins.filter(ic); this.ents = w.ents.filter(e => ic(e) && e.x > w.p.x && e.type !== 'boss'); this.gen = this.g0 = z; this.h = w.h; this.last = w.last; const p = this.p, o = w.p; p.x = o.x; p.a = o.a; p.la = o.la;
  }
  // yeni bölgeye geçiş oranı (0: eski, 1: yeni): zemin için x, gökyüzü için tankın yeri
  gec(x) { return this.on === null ? 1 : Math.max(0, Math.min(1, (x - this.g0) / 190)); }
  gok(x) { return this.on === null ? 1 : Math.max(0, Math.min(1, (x - this.g0 + 230) / 290)); }
  save() { const p = this.p; return { h: this.dy,  seed: this.seed, k: this.k, bio: this.bio, mod: this.modk, tank: this.tank.id, up: { ...this.up }, fus: [...this.fus], hp: p.hp, max: p.max, kills: this.kills, got: this.got, rage: this.rageT > 0 ? 0 : this.rage, t: this.t, siper: this.siper }; }
  routes() { const r = rng(this.seed + this.k * 131 + 5), K = Object.keys(MODS), pick = a => a.splice(r() * a.length | 0, 1)[0], n = HARITA.indexOf(this.bio), B = [HARITA[(n + 1) % 4], HARITA[(n + 3) % 4]]; return [pick(K.filter(k => !MODS[k].zor)), pick(K.filter(k => MODS[k].zor))].map(mod => ({ mod, bio: pick(B) })); }
  next2(o) { const s = this.save(); return { ...s, ...o, on: s.bio, k: s.k + 1, hp: s.k < 6 ? s.max : Math.min(s.max, s.hp + 2) }; }
  i(x, y) { return y * RW + (x & MSK); }
  get(x, y) { return y < 0 ? A : y >= H ? BED : this.M[y * RW + (x & MSK)]; }
  solid(x, y) { return SOLID[this.get(x | 0, y | 0)]; }
  set(x, y, m, c) { if (y < 0 || y >= H) return; const i = y * RW + (x & MSK); this.M[i] = m; this.C[i] = c; this.L[i] = m === FIRE ? 30 + this.fr() * 40 : m === SMOKE ? 40 + this.fr() * 90 : 0; }
  sh(g, r) { return g + ((r ? r() : this.fr()) * 4 | 0); }
  biome(x, y = 0) { const q = this.gec(x); return q >= 1 || q > 0 && q * 1.5 - .25 + (Math.sin(x * .09 + y * .16) + Math.sin(x * .037 - y * .11) + Math.sin(x * 1.9 + y * 2.7) * .5) * .2 > .5 ? this.bio : this.on; }
  column(x, h) {
    const g = this.gec(x); let b = BIOME[this.biome(x)]; const r = this.r; h = Math.round(h); const th = 3 + (Math.sin(x * .13) + 1) * 1.5, md = 14 + Math.sin(x * .05) * 6;
    for (let y = 0; y < H; y++) { let m = A, c = 0; if (y >= H - 4) { m = BED; c = this.sh(P.bed, r); } else if (y >= h) { if (g < 1) b = BIOME[this.biome(x, y)]; m = ROCK; const d = y - h; if (d < th) c = this.sh(b.top, r); else if (d < md) c = this.sh(b.mid, r); else c = b.deep + ((Math.sin(x * .11 + y * .21) + Math.sin(x * .05 - y * .13) + 2) * .95 | 0) % 4; if (d < 3 && (b.top === P.dune || b.top === P.snow || b.top === P.ash)) m = SAND; } this.set(x, y, m, c); }
  }
  box(x, y, w, h, m, g) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, m, m === WOOD ? g + ((i + j * 3) % 7 === 0 ? 3 : (j % 3)) : this.sh(g, this.r)); }
  foe(x, y, type) { if (this.dr() < (this.k ? this.modk === 'sakin' ? .45 : 0 : .3)) return; if (type === 'tank' && (this.k > 1 || this.modk === 'bolum') && this.dr() < (this.modk === 'bolum' ? .85 : .3)) type = 'kalkan'; this.ents.push({ x, y, type, vy: 0, w: type === 'tank' || type === 'kalkan' ? 6 : 4, a: 0, t: 1.5 + this.r() * 2, fall: 0, wet: 0, bury: 0, zr: type !== 'bomba' && this.k > 3 && this.dr() < .3 + this.k * .05 ? Math.min(7, 1 + (this.k - 3 >> 1)) : 0 }); }
  seg(k, w) {
    const s = this.gen, r = this.r, h0 = this.h, b = BIOME[this.biome(s)]; let h = h0; const e = w | 0;
    if (k === 'duz' || k === 'tepe') { const am = k === 'duz' ? 2 : 10 + r() * 12, tgt = 125 + r() * 30; for (let i = 0; i < e; i++) { const q = i / e, sm = q * q * (3 - 2 * q); h = h0 + (k === 'duz' ? 0 : (tgt - h0) * sm) - Math.sin(q * Math.PI) ** 2 * am; this.column(s + i, h); } if (k === 'tepe' && s > this.X0 + 200 && r() < .7) this.foe(s + e * .7 | 0, 20, 'tank'); }
    if (k === 'duvar') { const hh = 24 + r() * 16, a = 18, z = a + 16 + r() * 10; for (let i = 0; i < e; i++) this.column(s + i, i < a || i > z ? h0 : h0 - hh + Math.sin(i * .6) * 2); if (r() < .6) this.foe(s + (a + z) / 2 | 0, 10, 'top'); }
    if (k === 'kopru') { const a = 14, z = e - 14, dp = 34; for (let i = 0; i < e; i++) { const d = Math.min(i - a, z - i); this.column(s + i, d > 0 ? h0 + Math.min(dp, d * 4) : h0); } this.box(s + a - 3, h0, z - a + 6, 3, WOOD, P.wood); for (let i = a + 8; i < z; i += 14) this.box(s + i, h0 + 3, 2, dp, WOOD, P.wood); this.foe(s + (z + a >> 1), h0 + dp - 4, 'tank'); if (this.biome(s) === 3 || r() < .3 && this.k) for (let i = a + 4; i < z - 4; i++) for (let y = h0 + dp - 7; y < h0 + dp; y++) if (this.get(s + i, y) === A) this.set(s + i, y, LAVA, this.sh(P.lava, r)); }
    if (k === 'baraj') { const lk = 34, wl = 6, pit = 30; for (let i = 0; i < e; i++) { const q = i - 12 - lk - wl; this.column(s + i, i < 12 ? h0 - Math.min(i, 8) : i < 12 + lk ? h0 + 6 : i < 12 + lk + wl ? h0 - 9 : h0 + Math.max(0, Math.min(16, q, pit + 12 - q))); if (i >= 12 && i < 12 + lk) for (let y = h0 - 6; y < h0 + 6; y++) this.set(s + i, y, WATER, this.sh(P.water, r)); } this.foe(s + 12 + lk + wl + 20, h0 + 10, 'tank'); }
    if (k === 'lav') { const a = 14, z = e - 14; for (let i = 0; i < e; i++) { this.column(s + i, h0); if (i > a && i < z) { const d = Math.min(i - a, z - i, 14); for (let y = h0 + (d > 3 ? 1 : 4); y < h0 + 4 + d; y++) this.set(s + i, y, y < h0 + 7 && (i - a) % 22 > 4 ? ROCK : LAVA, this.sh(y < h0 + 7 && (i - a) % 22 > 4 ? P.basalt : P.lava, r)); } } this.foe(s + (a + z >> 1), h0 - 3, 'tank'); }
    if (k === 'kule') { for (let i = 0; i < e; i++) this.column(s + i, h0); const n = 1 + (r() * 2 | 0); for (let q = 0; q < n; q++) { const x = s + 22 + q * 34, th = 22 + r() * 16 | 0; this.box(x, h0 - th, 2, th, WOOD, P.wood); this.box(x + 12, h0 - th, 2, th, WOOD, P.wood); for (let y = 6; y < th; y += 9) this.box(x, h0 - y, 14, 1, WOOD, P.wood); this.box(x - 3, h0 - th - 2, 20, 2, WOOD, P.wood); this.foe(x + 7, h0 - th - 3, 'top'); if (r() < .6) this.box(x + 4, h0 - 5, 6, 5, TNT, P.tnt); } }
    if (k === 'magara') { for (let i = 0; i < e; i++) { const q = Math.min(i - 10, e - 10 - i); this.column(s + i, h0); if (q > 0) { const top = 22 + Math.sin(i * .3) * 2 | 0, tk = Math.min(20, 4 + q); for (let y = h0 - top - tk; y < h0 - top; y++) this.set(s + i, y, y < h0 - top - tk * .45 ? SAND : ROCK, this.sh(y < h0 - top - tk * .45 ? P.dune : b.deep, r)); if (q < 5) for (let y = h0 - top; y < h0; y++) this.set(s + i, y, WOOD, P.wood + y % 3); } } this.foe(s + e * .6 | 0, h0 - 1, 'tank'); }
    if (k === 'kamp') { for (let i = 0; i < e; i++) this.column(s + i, h0 + (i > 16 && i < e - 10 ? Math.min(5, i - 16, e - 10 - i) : 0)); this.foe(s + 34, h0, 'tank'); this.foe(s + 64, h0, 'tank'); this.box(s + 46, h0 - 1, 6, 6, TNT, P.tnt); this.box(s + 47, h0 - 6, 5, 5, TNT, P.tnt); }
    for (let x = s + 3; x < s + e - 3; x += 5 + this.dr() * 17 | 0) { let y = 40; while (y < H && this.get(x, y) !== ROCK && this.get(x, y) !== SAND) { if (this.get(x, y) !== A) { y = H; break; } y++; } if (y < H - 6 && Math.abs(this.get(x + 2, y) - ROCK) < 2 && !this.solid(x - 2, y - 3) && !this.solid(x + 2, y - 3)) this.deco.push({ x, y, b: this.biome(x), k: this.dr() * 64 | 0 }); }
    for (let i = 0; i < e; i++) this.base[s + i & MSK] = h0 + (h - h0) * i / e; this.gen += e; this.h = Math.max(112, Math.min(158, h)) | 0;
  }
  segment() {
    const d = this.gen, gap = this.ST - 30 - d; if (gap > -40 && gap < 160) { if (gap > 3) this.seg('duz', gap); this.dy = this.h; this.seg('duz', 80); return; }
    const L = [['tepe', 90], ['duvar', 70], ['kule', 90]]; if (d > 300) L.push(['kopru', 84], ['magara', 84]); if (this.k) L.push(['kamp', 90]); if (d > 500) L.push(['baraj', 124], ['duvar', 76]); if (this.k) L.push(['lav', 78]); if (this.biome(d) === 3) L.push(['lav', 78], ['lav', 84]);
    let q; do q = L[this.r() * L.length | 0]; while (q[0] === this.last); this.last = q[0]; this.seg(...q); this.seg('duz', 14 + this.r() * 16);
    if (d > 2700 && this.r() < Math.min(.7, (d - 2700) / 7000)) this.foe(this.gen - 10, this.h - 6, this.r() < .5 ? 'tank' : 'top');
    if (this.modk === 'barut') for (let q = 0; q < 2; q++) { const x = d + 14 + q * 34 + this.r() * 14 | 0; let y = 40; while (y < H - 9 && !this.solid(x + 3, y)) y++; this.box(x, y - 5, 6, 6, TNT, P.tnt); }
    if (this.k && this.r() < Math.min(.6, .2 + d / 4000)) this.foe(this.gen - 6, this.h - 6, 'bomba');
    if (this.r() < .75) { const x0 = d + 8 + this.r() * 30 | 0, n = 5; let y = 30; while (y < H - 20 && !this.solid(x0 + 14, y)) y++; for (let i = 0; i < n; i++) this.coins.push({ x: x0 + i * 7, y: y - 12 - Math.sin((i + .5) / n * Math.PI) * 13 }); }
    if ((this.k > 1 || this.modk === 'akin') && this.r() < (this.modk === 'akin' ? .95 : .3)) this.ents.push({ x: d + 60, y: 40 + this.r() * 15, type: 'ucak', w: 7, vy: 0, a: 0, t: 1, fall: 0, wet: 0, bury: 0 });
  }
  // --- hücre fiziği ---
  cells(x0, x1) {
    const M = this.M, C = this.C, L = this.L, f = this.fr, odd = this.tick & 1;
    const sw = (a, b) => { const m = M[a], c = C[a], l = L[a]; M[a] = M[b]; C[a] = C[b]; L[a] = L[b]; M[b] = m; C[b] = c; L[b] = l; };
    for (let y = H - 5; y >= 0; y--) { const row = y * RW, up = this.tick + y & 1;
      for (let k = 0, n = x1 - x0; k < n; k++) { const x = up ? x0 + k : x1 - 1 - k, i = row + (x & MSK), m = M[i]; if (m === A || m === ROCK || m === BED || m === WOOD || m === TNT || m === SMOKE) continue;
        const d = i + RW;
        if (m === SAND) { const u = M[d]; if (u === A || u === SMOKE || u === FIRE || (u === WATER && odd) || (u === LAVA && f() < .2)) { sw(i, d); continue; } if (SOLID[u]) { const s = f() < .5 ? 1 : -1; for (const q of [s, -s]) { const e = (y + 1) * RW + (x + q & MSK), z = row + (x + q & MSK); if ((M[e] === A || M[e] === WATER) && !SOLID[M[z]]) { sw(i, e); break; } } } }
        else if (m === WATER) { const u = M[d]; if (u === A || u === SMOKE || u === FIRE) { sw(i, d); continue; } if (u === LAVA) { M[d] = ROCK; C[d] = this.sh(P.basalt); M[i] = SMOKE; C[i] = this.sh(P.steam); L[i] = 90; continue; }
          let s = C[i] & 1 ? 1 : -1, to = -1; for (let q = 1; q <= 5; q++) { const e = row + (x + s * q & MSK), v = M[e]; if (v === LAVA) { M[e] = ROCK; C[e] = this.sh(P.basalt); break; } if (v !== A && v !== SMOKE && v !== FIRE) break; to = e; if (M[e + RW] === A) { to = e + RW; break; } } if (to >= 0) sw(i, to); else C[i] = P.water + (C[i] - P.water ^ 1); }
        else if (m === LAVA) { if (f() < .02) C[i] = this.sh(P.lava); const u = M[d]; if (u === A || u === SMOKE || u === FIRE) { if (f() < .7) sw(i, d); continue; } for (const q of [1, -1, -RW]) { const e = q === -RW ? i - RW : row + (x + q & MSK); if (e >= 0 && (M[e] === WOOD || M[e] === TNT) && f() < .06) { if (M[e] === TNT) this.fuse = [x + (q === -RW ? 0 : q), y]; else { M[e] = FIRE; C[e] = this.sh(P.fire); L[e] = 60; } } } if (f() < .35) { const s = f() < .5 ? 1 : -1, e = row + (x + s & MSK); if (M[e] === A || M[e] === SMOKE) sw(i, e); } }
        else if (m === FIRE) { if (L[i]-- <= 1) { M[i] = f() < .5 ? SMOKE : A; C[i] = this.sh(P.smoke); L[i] = 60; continue; } C[i] = this.sh(P.fire); const q = [1, -1, RW, -RW][f() * 4 | 0], e = Math.abs(q) === 1 ? row + (x + q & MSK) : i + q; if (e >= 0) { if (M[e] === WOOD && f() < .16) { M[e] = FIRE; L[e] = 45 + f() * 40; } else if (M[e] === TNT && f() < .2) this.fuse = [x, y]; else if (M[e] === WATER) { M[i] = SMOKE; C[i] = this.sh(P.steam); L[i] = 50; } else if (M[e] === A && q === -RW && f() < .3) sw(i, e); } }
      } }
    for (let y = 1; y < H; y++) { const row = y * RW; for (let x = x0; x < x1; x++) { const i = row + (x & MSK); if (M[i] !== SMOKE) continue; if (L[i]-- <= 1) { M[i] = A; continue; } const u = i - RW, s = row - RW + (x + (f() < .5 ? 1 : -1) & MSK); if (M[s] === A && f() < .5) sw(i, s); else if (M[u] === A && f() < .7) sw(i, u); } }
    if (this.fuse) { const [x, y] = this.fuse; this.fuse = null; this.boom(x, y, 15, false, true); }
  }
  // kopan kütleleri bul: yere bağlı olmayan her şey çöker
  collapse(cx) {
    const x0 = cx - 80, n = 160, seen = new Uint8Array(n * H), q = []; const ok = (x, y) => STATIC[this.M[y * RW + (x0 + x & MSK)]];
    const add = (x, y) => { const k = y * n + x; if (!seen[k] && ok(x, y)) { seen[k] = 1; q.push(k); } };
    for (let x = 0; x < n; x++) add(x, H - 1); for (let y = 0; y < H; y++) { add(0, y); add(n - 1, y); }
    while (q.length) { const k = q.pop(), x = k % n, y = k / n | 0; if (x) add(x - 1, y); if (x < n - 1) add(x + 1, y); if (y) add(x, y - 1); if (y < H - 1) add(x, y + 1); }
    let c = 0; for (let y = 0; y < H; y++) for (let x = 0; x < n; x++) if (!seen[y * n + x] && ok(x, y)) { this.M[y * RW + (x0 + x & MSK)] = SAND; c++; } if (c > 150) { this.trauma = Math.min(1, this.trauma + .4); this.ev.push({ e: 'cok', n: c, x: cx }); }
  }
  boom(x, y, r, mine, tnt) {
    x |= 0; y |= 0; this.ev.push({ e: 'boom', x, y, r }); this.trauma = Math.min(1, this.trauma + r * .025); const f = this.fr; let chain = null;
    for (let j = -r - 2; j <= r + 2; j++) for (let i = -r - 2; i <= r + 2; i++) { const d = Math.hypot(i, j); if (d > r + 2 || y + j < 0 || y + j >= H) continue; const k = this.i(x + i, y + j), m = this.M[k]; if (m === A || m === BED || (m === ROCK && y + j > this.base[x + i & MSK] + 14)) continue;
      if (d < r * .85 || f() < .5) { if (m === TNT) { if (!chain && d > 1) chain = [x + i, y + j]; this.M[k] = A; continue; } const c = this.C[k]; this.M[k] = A;
        if (m !== SMOKE && m !== FIRE && this.deb.length < 1400 && f() < (m === ROCK ? .34 : .6)) { const v = 30 + f() * 75; this.deb.push({ x: x + i, y: y + j, vx: i / (d + 1) * v + (f() - .5) * 20, vy: j / (d + 1) * v - 30 - f() * 25, m: m === ROCK || m === WOOD ? SAND : m, c, own: m === LAVA && this.L[k] > 0 }); } else if (m === WOOD) this.set(x + i, y + j, FIRE, this.sh(P.fire)); }
      else if (m === ROCK) this.M[k] = SAND; }
    for (let q = 0; q < r; q++) { const a = f() * 6.28, d = f() * r * .6, X = x + Math.cos(a) * d | 0, Y = y + Math.sin(a) * d | 0; if (this.get(X, Y) === A) this.set(X, Y, f() < .5 ? FIRE : SMOKE, this.sh(f() < .5 ? P.fire : P.smoke)); }
    for (const e of [this.p, ...this.ents]) if (!e.dead) { const d = Math.hypot(e.x - x, e.y - 4 - y); if (d < r + (e.type === 'boss' ? 12 : 5)) { if (e.type === 'kalkan' && mine && !tnt && x < e.x - 1 && y > e.y - 8) { this.ev.push({ e: 'tink', x: e.x - 6, y: e.y - 6 }); continue; } if (e.me) { if (!mine) this.hurt(1, tnt ? 'fıçı' : 'mermi'); } else this.kill(e, tnt ? 'Barut fıçısı' : mine ? 'İsabet' : 'Dost ateşi'); } }
    for (const d of this.deco) if (Math.hypot(d.x - x, d.y - 6 - y) < r + 4) { d.off = true; const g = [P.grass, P.dune, P.snow, P.ash][d.b]; for (let q = 0; q < 14; q++) this.deb.push({ x: d.x + (f() - .5) * 8, y: d.y - f() * 18, vx: (f() - .5) * 60, vy: -20 - f() * 50, m: 0, c: this.sh(f() < .7 ? g : P.wood), l: 1 }); }
    if (chain) this.fuse = chain; this.collapse(x);
  }
  hurt(n, why) { const p = this.p; if (p.inv > 0 || this.dead || this.rageT > 0) return; if (this.siper > 0) { this.siper--; p.inv = 1.1; this.ev.push({ e: 'siper', x: p.x, y: p.y }); return; } if (this.tank.perde && !this.pr) { this.pr = 1; p.inv = 1.1; this.ev.push({ e: 'perde', x: p.x, y: p.y }); return; } p.hp -= n; p.inv = 1.1; (this.hits ??= {})[why] = (this.hits[why] || 0) + 1; this.trauma = 1; this.ev.push({ e: 'hurt' }); if (p.hp <= 0) this.dead = 'Tankın dayanamadı'; }
  jump() { const p = this.p; if (this.dead || p.left <= 0) return false; p.left--; p.vy = -74; p.air = .2; p.y -= 1; this.jumps++; this.ev.push({ e: 'jump', x: p.x, y: p.y }); if (this.fus.includes('roket')) for (const e of this.ents) if (e.type !== 'boss' && Math.hypot(e.x - p.x, e.y - p.y) < 30) this.kill(e, 'İsabet'); return true; }
  addRage(v) { if (this.rageT > 0) return; this.rage += v; if (this.rage >= 1) { this.rage = 1; this.rageT = this.rageD = 5 + 2 * (this.up.kor || 0) + (this.tank.kor || 0); this.p.load = 0; this.ev.push({ e: 'rage' }); } }
  kill(e, how) { if (e.dead) return; if (e.zr > 0 && how === 'İsabet') { if (this.t - (e.zt || -1) < .1) return; e.zt = this.t; e.zr--; this.ev.push({ e: 'zirh', x: e.x, y: e.y }); return; }
    if (e.type === 'boss' && how !== 'son') { if (e.inv > 0) return; e.hp--; e.inv = .12; this.ev.push({ e: 'bosshit', x: e.x, y: e.y }); if (e.hp > 0) return; how = 'Zeplin düştü'; this.bossDead = true; for (let q = 0; q < 14; q++) this.coins.push({ x: e.x + (this.fr() - .5) * 26, y: e.y - this.fr() * 12, vx: (this.fr() - .6) * 40, vy: -30 * this.fr(), fly: 1 }); this.boom(e.x, e.y - 4, 13, true); }
    e.dead = true; if (e.x - this.p.x > 260 || e.x < this.storm) return; this.kills++; if (this.up.parca && e.type !== 'boss') this.boom(e.x, e.y - 4, 5 + 3 * this.up.parca, true); if (this.kills % (this.k ? this.k < 6 ? 3 : 5 : 2) === 0 && this.p.hp < this.p.max) { this.p.hp++; this.ev.push({ e: 'can' }); } this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 3.5; this.addRage((how === 'İsabet' ? .15 : .27) + Math.min(.15, this.combo * .03)); for (let q = 0; q < 2; q++) this.coins.push({ x: e.x, y: e.y - 6, vx: (this.fr() - .3) * 40, vy: -40 - this.fr() * 30, fly: 1 }); this.ev.push({ e: 'kill', x: e.x, y: e.y, how, n: this.combo }); const f = this.fr; for (let q = 0; q < (this.deb.length > 2400 ? 6 : 26); q++) this.deb.push({ x: e.x + (f() - .5) * 10, y: e.y - f() * 7, vx: (f() - .5) * 90, vy: -20 - f() * 70, m: 0, c: this.sh(f() < .5 ? P.fire : P.bed), l: 1 }); }
  fire(vx, vy) {
    const p = this.p; if (p.load > 0 || this.dead) return false; const F = k => this.fus.includes(k), n = 1 + (this.up.uclu || 0) + (F('dolu') && ++this.nsh % 4 === 0 ? 4 : 0); p.load = this.rageT > 0 ? .2 : .95 * .78 ** (this.up.hizli || 0);
    if (p.air > .05) { const a = Math.atan2(vy, vx); p.vy = Math.min(p.vy, 10) - Math.sin(a) * 52; p.kx = -Math.cos(a) * 26; this.ev.push({ e: 'tepme', x: p.x, y: p.y }); }
    for (let q = 0; q < n; q++) { const a = Math.atan2(vy, vx) + (q - (n - 1) / 2) * .1, v = Math.hypot(vx, vy), [X, Y] = this.muzzle(a); this.shots.push({ x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, me: true, r: Math.round((n > 1 ? 8 : 9) + 2.2 * (this.up.buyuk || 0) + (F('buhar') ? 4 : 0)), b: this.up.sek || 0, d: (this.up.delici || 0) * 9 }); }
    p.kick = 1; this.ev.push({ e: 'fire', x: p.x, y: p.y }); return true;
  }
  muzzle(a) { return [this.p.x + Math.cos(a) * 9, this.p.y - 7 + Math.sin(a) * 9]; }
  ground(e, dt) { // düşme, yamaç ve açı
    let sup = 0; for (let q = -e.w + 1; q < e.w; q += 2) if (this.solid(e.x + q, e.y)) sup++;
    if (e.vy < 0) { let s = Math.max(-3, e.vy * dt); for (let q = -3; q <= 3; q += 3) if (this.solid(e.x + q, e.y - 10)) { s = 0; e.vy = 0; } e.vy += (this.mod.g || 130) * dt; e.y += s; e.fall = 0; }
    else if (sup < 2) { e.vy += (this.mod.g || 130) * dt; const s = Math.min(3, e.vy * dt); e.fall += s; e.y += s; if (this.solid(e.x, e.y - 1)) e.y = Math.floor(e.y); } else { if (e.fall > 24 && !e.me && e.land) this.kill(e, 'Uçurum'); e.land = true; e.fall = 0; e.vy = 0; e.y = Math.floor(e.y); for (let q = 0; q < 2; q++) if (this.solid(e.x - 2, e.y - 1) && this.solid(e.x + 2, e.y - 1) || this.solid(e.x + e.w - 2, e.y - 2) && this.solid(e.x, e.y - 1)) e.y--; }
    const gy = x => { let y = e.y - 6 | 0; while (y < e.y + 8 && !this.solid(x, y)) y++; return y; }; const t = Math.atan2(gy(e.x + e.w) - gy(e.x - e.w), e.w * 2); e.a += (Math.max(-.7, Math.min(.7, t)) - e.a) * Math.min(1, dt * 9);
  }
  step(dt) {
    this.ev = []; this.t += dt; this.tick++; if (this.dead) { this.cells(this.p.x - 90 | 0, this.p.x + 180 | 0); this.debris(dt); return; } const p = this.p, f = this.fr;
    while (this.gen < Math.min(p.x + 420, this.ST + 250)) this.segment();
    this.cells(Math.max(this.gen - 1000, p.x - 110) | 0, p.x + 250 | 0);
    p.load -= dt; p.inv -= dt; this.comboT -= dt; this.trauma = Math.max(0, this.trauma - dt * 1.6); p.kick = Math.max(0, (p.kick || 0) - dt * 5);
    // sürüş: önü açıksa ilerle, kum ve tahtayı ez, kayayı yavaşça öğüt
    const mot = this.up.motor || 0; if (p.vy !== 0 || p.air > .1) p.air += dt; { let g = 0; for (let q = -4; q <= 4; q += 2) if (this.solid(p.x + q, p.y)) g++; if (g > 1 && p.vy >= 0) { if (p.air > .25) this.ev.push({ e: 'land', x: p.x, y: p.y }); p.air = 0; p.left = (this.tank.jump || 1) + (this.fus.includes('roket') ? 1 : 0); } }
    this.rageT -= dt; if (this.rageT <= 0 && this.rage >= 1) this.rage = 0; p.kx *= 1 - Math.min(1, dt * 2.2);
    const deep = p.y > this.base[(p.x | 0) & MSK] + 11; let sp = 17 + 2.5 * mot + (this.rageT > 0 ? 9 : 0) + (p.air > .1 ? 8 : 0), wall = 0, rock = 0; const fx = p.x + p.w + 1 | 0;
    for (let k = 0; k < 10; k++) { const m = this.get(fx, p.y - 1 - k | 0); if (SOLID[m]) { if (k > 3 || wall === k) wall = Math.max(wall, k + 1); if (m === ROCK || m === TNT) rock++; } }
    p.block = false; if (wall > 4) { const g = rock > 2; sp = g ? (this.rageT > 0 ? 14 : deep ? 9 : 1.1) + mot * .8 + (this.tank.dig || 0) : 9 + mot * 2; p.block = g && !deep; p.dig = (p.dig || 0) + sp * dt; if (p.dig >= 1) { p.dig = 0; for (let k = 2; k < 11; k++) { const y = p.y - 1 - k | 0; for (let q = 0; q < 2; q++) { const i = this.i(fx + q, Math.max(0, y)); if (SOLID[this.M[i]] && this.M[i] !== BED) { if (f() < .3) this.deb.push({ x: fx, y, vx: -20 - f() * 30, vy: -30 * f(), m: SAND, c: this.C[i] }); this.M[i] = A; } } } } }
    // derine inen tank kendi rampasını yapıp yüzeye döner
    if (p.y > this.base[(p.x | 0) & MSK] + 13 && p.air < .1 && p.vy >= 0 && (p.up = (p.up || 0) + Math.max(6, sp) * dt * .7) >= 1) { p.up = 0; for (let q = -p.w - 1; q <= p.w + 4; q++) { for (let k = 10; k < 14; k++) { const i = this.i(p.x + q | 0, Math.max(0, p.y - k | 0)); if (this.M[i] !== BED) this.M[i] = A; } const j = this.i(p.x + q | 0, p.y - 1 | 0); if (q <= p.w && !SOLID[this.M[j]]) { this.M[j] = ROCK; this.C[j] = this.sh(BIOME[this.bio].mid); } } p.y -= 1; if (f() < .4) this.deb.push({ x: p.x - 8, y: p.y - 2, vx: -30 - f() * 20, vy: -25 * f(), m: 0, c: this.sh(BIOME[this.bio].mid), l: .6 }); }
    let wet = 0, lava = 0, bur = 0; for (let y = 1; y < 8; y++) for (let q = -p.w; q <= p.w; q++) { const i = this.i(p.x + q | 0, Math.max(0, p.y - y | 0)), m = this.M[i]; if (m === WATER) wet++; if (m === LAVA && !this.L[i]) lava++; if (m === SAND && y > 2) { this.M[i] = A; bur++; if (f() < .5) this.deb.push({ x: p.x + q, y: p.y - 9, vx: (f() - .5) * 40, vy: -20 - f() * 20, m: SAND, c: this.C[i] }); } }
    if (wet > 25 && !this.tank.yuzer) sp *= .75; if (bur > 8) sp *= .6; if (lava > 3 && !this.tank.lav) { if (p.inv <= 0 && this.rageT <= 0) { p.vy = -62; p.air = .1; p.y -= 1; } this.hurt(1, 'lav'); } sp = Math.max(-10, sp + (p.block ? 0 : p.kx)); p.x += sp * dt; p.v = sp; this.ground(p, dt); if (p.y > H - 4) p.y = H - 4;
    // fırtına
    this.sv = (Math.min(16.5, 11.5 + p.x / 800) + Math.max(0, this.k - 6) * .75) * (this.modk === 'altin' ? 1.06 : 1) * (1 - .08 * (this.up.perde || 0)); this.storm = Math.max(this.storm + this.sv * dt * (this.rageT > 0 ? .3 : 1), p.x - 88); if (this.storm > p.x - 5) this.dead = 'Fırtına seni yuttu';
    if (this.modk === 'sel') for (let q = 0; q < 2; q++) { const x = p.x - 60 + f() * 220 | 0; if (this.get(x, 4) === A) this.set(x, 4, WATER, this.sh(P.water)); }
    if ((this.modk === 'meteor' || this.k > 5) && (this.mt = (this.mt ?? 2) - dt) < 0 && p.x < this.ST - 60) { this.mt = (1.1 + f() * 1.1) * (this.modk === 'meteor' ? 1 : Math.max(.8, 4 - this.k * .25)); this.shots.push({ x: p.x + 45 + f() * Math.min(95, (this.vr || 999) - 50), y: 2, vx: -22, vy: 34, r: 6, foe: 1, met: 1 }); }
    for (const e of this.ents) { if (e.dead) continue; const dx = e.x - p.x; if (dx > 240) continue; if (e.x < this.storm) { e.dead = true; continue; }
      if (e.type === 'boss') { e.inv -= dt; e.life -= dt; const go = e.life < 0; e.x += (p.x + (go ? 260 : Math.min(78, (this.vr || 999) - 42) + Math.sin(this.t * .9) * 18) - e.x) * dt * 1.4; e.y += (p.y - 62 + Math.sin(this.t * 1.7) * 7 - e.y) * dt * 1.2; e.y = Math.max(22, e.y); if (e.x - p.x > 200 && go) { e.dead = true; continue; } e.t -= dt; if (e.t < 0 && !go) { e.t = (e.hp < e.mhp / 2 ? 1.9 : 2.7) * [1, 1.1, .45][e.v]; if (e.v === 1) this.ents.push({ x: e.x, y: e.y + 10, type: 'bomba', vy: 0, w: 4, a: 0, t: 9, fall: 0, wet: 0, bury: 0 }); if (!this.k) e.t = 3.2; for (const q of this.k ? [[-1, 0, 1], [], [0]][e.v] : [0]) { const T = 1.25, tx = p.x + 17 * T + q * 19; this.shots.push({ x: e.x + q * 6, y: e.y + 5, vx: (tx - e.x) / T, vy: (p.y - e.y) / T - 35 * T, r: 5, foe: 1 }); } this.ev.push({ e: 'ates', x: e.x, y: e.y }); } continue; }
      if (e.type === 'bomba') { if (dx < 135) { let h = 0; while (h < 9 && this.solid(e.x - 5, e.y - 1 - h)) h++; if (h < 5) e.x -= Math.min(52, 24 + p.x / 300) * dt; e.y -= h && h < 5 ? h : 0; e.spin = (e.spin || 0) - dt * 9; } if (Math.abs(dx) < 11 && Math.abs(e.y - p.y) < 10) { e.dead = true; if (this.rageT > 0) { e.dead = false; this.kill(e, 'Ezildi'); } this.boom(e.x, e.y - 3, 8, this.rageT > 0); continue; } if (dx < -20) { e.dead = true; continue; } }
      if (e.type === 'ucak') { if (dx < 150) e.go = true; if (e.go) { if (e.y < p.y - 82 && !this.solid(e.x - 12, e.y + 16)) e.y += Math.min(30 * dt, p.y - 82 - e.y); e.x -= 34 * dt; e.t -= dt; if (e.t < 0 && Math.abs(dx - 12) < 40) { e.t = .8; this.shots.push({ x: e.x, y: e.y + 5, vx: -20, vy: 0, r: 5 }); } } if (this.solid(e.x, e.y)) this.kill(e, 'Dağa çarptı'); continue; }
      this.ground(e, dt); if (e.y > H - 4) e.y = H - 4; let s = 0, w = 0, l = 0; for (let y = 2; y < 7; y++) for (let q = -3; q <= 3; q++) { const m = this.get(e.x + q | 0, e.y - y | 0); if (m === SAND || m === ROCK) s++; if (m === WATER) w++; if (m === LAVA || m === FIRE) l++; }
      e.bury = s > 20 ? e.bury + dt : 0; e.wet = w > 24 ? e.wet + dt : 0; if (e.bury > .35) { this.kill(e, 'Gömüldü'); continue; } if (e.wet > .9) { this.kill(e, 'Boğuldu'); continue; } if (l > 8) { this.kill(e, 'Yandı'); continue; }
      if (e.type === 'bomba') continue; if (dx < -8) { e.t = 9; continue; } if (Math.abs(dx) < 11 && Math.abs(e.y - p.y) < 9) { this.kill(e, 'Ezildi'); this.hurt(1, 'çarpışma'); continue; }
      if (dx < Math.min(170, 125 + this.k * 5)) { e.t -= dt; if (e.t < 0 && dx < (this.vr || 999) - 4) { e.t = (Math.max(1.8, 3.6 - p.x / 4000) + f()) * ([2.2, 1.5, 1.2][this.k] || 1); const T = .9 + dx / 95, tx = p.x + 14 * T + (f() - .5) * 26, vx = (tx - e.x) / T, vy = (p.y - 4 - e.y + 8) / T - 35 * T; const N = 1 + (this.k > 4 && f() < .5) + (this.k > 9 && f() < .5); for (let q = 0; q < N; q++) this.shots.push({ x: e.x - 7, y: e.y - 9, vx: vx * (1 + q * .22), vy: vy * (1 + q * .06), r: 5 + (this.k > 7), foe: 1 }); this.ev.push({ e: 'ates', x: e.x, y: e.y }); } } }
    this.ents = this.ents.filter(e => !e.dead);
    for (const d of this.deco) { if (d.x < this.storm - 20) d.off = true; else if (Math.abs(d.x - p.x) < 8 && !d.a) { d.a = .01; d.va = 3; } if (d.a) { d.a += d.va * dt; d.va += dt * 5; if (d.a > 1.6) d.off = true; } if (!this.solid(d.x, d.y + 1)) { d.vy = (d.vy || 0) + 130 * dt; d.y += d.vy * dt; if (!d.a) { d.a = .01; d.va = 1; } if (d.y > H) d.off = true; } }
    this.deco = this.deco.filter(d => !d.off);
    for (const s of this.shots) { const n = Math.ceil(Math.hypot(s.vx, s.vy) * dt); for (let q = 0; q < n && !s.done; q++) { s.x += s.vx * dt / n; s.y += s.vy * dt / n; let hit = this.solid(s.x, s.y); if (s.me) for (const o of this.shots) if (!o.me && !o.done && Math.hypot(o.x - s.x, o.y - s.y) < 6) { o.done = true; hit = true; this.ev.push({ e: 'hava', x: s.x, y: s.y }); this.addRage(.2); } if (hit && s.d > 0) { s.d--; if (this.get(s.x | 0, s.y | 0) !== BED) this.M[this.i(s.x | 0, Math.max(0, s.y | 0))] = A; hit = s.d <= 0; }
        if (!hit) for (const e of s.me ? this.ents : [p]) if (Math.abs(e.x - s.x) < e.w + 1 && s.y < e.y + (e.type === 'boss' ? 5 : 1) && s.y > e.y - (e.type === 'boss' ? 12 : 9)) hit = true;
        if (hit) { this.burst(s); if (s.b > 0) { s.b--; s.vy = -Math.abs(s.vy) * .55 - 22; s.vx *= .75; s.y -= 4; s.r = Math.max(5, s.r - 1); } else s.done = true; } } s.vy += 70 * dt; if (s.y > H || s.x > p.x + 300 || s.x < p.x - 140) s.done = true; }
    this.shots = this.shots.filter(s => !s.done); this.debris(dt);
    for (const c of this.coins) { const dx = p.x - c.x, dy = p.y - 5 - c.y, d = Math.hypot(dx, dy); if (c.x < this.storm) c.off = true; if (d > 260) continue; if (c.fly) { c.vy += 110 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.age = (c.age || 0) + dt; if (this.solid(c.x, c.y + 2)) { c.vy = -Math.abs(c.vy) * .4; c.vx *= .6; c.y -= 1; } } if (d < (this.rageT > 0 ? 46 : 20) + 16 * (this.up.miknatis || 0) && (!c.fly || c.age > .35)) { c.x += dx / d * 95 * dt; c.y += dy / d * 95 * dt; } if (d < 8) { c.off = true; this.got += this.mod.gold || 1; this.ev.push({ e: 'civata', x: c.x, y: c.y }); } }
    this.coins = this.coins.filter(c => !c.off);
    if (p.x > this.bossAt) { const n = this.k, hp = n ? Math.min(18, 4 + n * 1.5 | 0) : 3; this.bossAt = 1e9; this.ents.push({ x: p.x + 190, y: 40, type: 'boss', w: 14, vy: 0, a: 0, t: 2.5, hp, mhp: hp, v: n % 3, life: 24, inv: 0, fall: 0 }); this.ev.push({ e: 'boss', v: n % 3 }); }
    if (this.bossDead) { this.bossDead = false; this.next = Math.min(this.next, p.x); }
    if (p.x >= this.ST && !this.arrived) { this.arrived = true; this.ev.push({ e: 'durak' }); return; }
    if (p.x > this.next && p.x < this.ST - 20) { this.next += this.mod.kutu ? 200 : 270; const K = Object.keys(UP).filter(k => (this.up[k] || 0) < UP[k].max && (UP[k].rank || 0) <= this.rank && (k !== 'tamir' || p.hp < p.max)); this.offer = []; while (this.offer.length < 3 && K.length) this.offer.push(K.splice(this.or() * K.length | 0, 1)[0]); const F = Object.keys(FUS).find(k => !this.fus.includes(k) && Object.entries(FUS[k].need).every(([q, n]) => (this.up[q] || 0) >= n)); if (F) this.offer[0] = F; for (const k of Object.keys(EK)) if (this.offer.length < 3) this.offer.push(k); }
  }
  burst(s) {
    this.boom(s.x, s.y, s.r, !!s.me); if (!s.me || s.kiy) return; const u = this.up, f = this.fr, F = k => this.fus.includes(k);
    if (F('sarsinti')) this.boom(s.x, s.y + 8, 8, true); if (F('bataklik')) for (const e of this.ents) if (e.type !== 'boss' && Math.hypot(e.x - s.x, e.y - s.y) < s.r + 22) e.t = Math.max(e.t, 4);
    if (F('cam')) for (const q of [-1, 0, 1]) this.shots.push({ x: s.x, y: s.y - 5, vx: 18 + q * 34, vy: -58 - f() * 14, me: true, kiy: 1, r: 5, b: 0, d: 0 });
    for (const [k, m, g] of [['su', WATER, P.water], ['lav', LAVA, P.lava], ['kum', SAND, P.dune]]) for (let q = 0; q < (u[k] || 0) * (k === 'kum' ? 75 : k === 'su' ? 60 : 34); q++) { if (this.deb.length > 2400) break; const a = f() * 6.28, v = f() * 38; this.deb.push({ x: s.x + Math.cos(a) * 2, y: s.y - 2 - f() * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 32, m, c: this.sh(g), own: m === LAVA }); }
  }
  debris(dt) { for (const d of this.deb) { d.vy += 110 * dt; const px = d.x, py = d.y; d.x += d.vx * dt; d.y += d.vy * dt; if (d.l) { d.l -= dt * 1.3; continue; } if (d.y >= H - 1) { d.l = -1; continue; } const m = this.get(d.x | 0, d.y | 0); if (SOLID[m] || m === WATER || m === LAVA) { if (this.get(px | 0, py | 0) === A && py > 0) { this.set(px | 0, py | 0, d.m, d.c); if (d.own) this.L[this.i(px | 0, py | 0)] = 1; } d.l = -1; } } this.deb = this.deb.filter(d => !(d.l <= 0)); }
  take(k) { if (k === 'kasa') this.got += 30; else if (k === 'siper') this.siper = (this.siper || 0) + 1; else if (k === 'ofke') this.addRage(1); else if (FUS[k]) this.fus.push(k); else if (k === 'zirh') { this.p.max++; this.p.hp++; this.up.zirh = (this.up.zirh || 0) + 1; } else if (k === 'tamir') this.p.hp = Math.min(this.p.max, this.p.hp + 2); else this.up[k] = (this.up[k] || 0) + 1; this.offer = null; }
}
if (typeof module !== 'undefined') module.exports = { World, TANKS, UP, EK, FUS, MODS, P, BIOME, RW, H, MSK, BL, rng };
