import Phaser from "phaser";

// El juego se dibuja a 960x540 y se escala con pixeles nitidos (pixelArt + FIT)
const W = 960;
const H = 540;
const AREA = { x1: 20, x2: 940, y1: 58, y2: 522 };
const FUENTE = '"Press Start 2P", monospace';
const C = {
  fondo: 0x070714,
  panel: 0x11112a,
  panel2: 0x1a1a40,
  hover: 0x2c2c64,
  borde: 0x3c3c78,
  texto: 0xe8e8ff,
  acento: 0xffd24a,
  azul: 0x66ddff,
  rojo: 0xff5a5a,
  verde: 0x6aff8a,
  gris: 0x6a6a90,
  oscuro: 0x2a2a48,
};
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
const mezcla = (a, b, k) => {
  const ar = (a >> 16) & 255,
    ag = (a >> 8) & 255,
    ab = a & 255;
  const br = (b >> 16) & 255,
    bg = (b >> 8) & 255,
    bb = b & 255;
  return (
    (Math.round(ar + (br - ar) * k) << 16) |
    (Math.round(ag + (bg - ag) * k) << 8) |
    Math.round(ab + (bb - ab) * k)
  );
};

// ---------- datos ----------

// px/s; tiempo = segundos dentro del circulo para tragarla
const TIPOS = [
  {
    id: "polvo",
    nombre: "POLVO",
    tex: ["polvo"],
    masa: 1,
    tam: 18,
    vel: 28,
    tiempo: 0.4,
    huye: 0,
  },
  {
    id: "asteroide",
    nombre: "ASTEROIDE",
    tex: ["asteroide"],
    masa: 6,
    tam: 34,
    vel: 56,
    tiempo: 1.0,
    huye: 14,
  },
  {
    id: "planeta",
    nombre: "PLANETA",
    tex: ["planeta", "planeta2"],
    masa: 40,
    tam: 48,
    vel: 20,
    tiempo: 2.2,
    huye: 0,
  },
  {
    id: "estrella",
    nombre: "ESTRELLA",
    tex: ["estrella"],
    masa: 250,
    tam: 52,
    vel: 36,
    tiempo: 3.5,
    huye: 8,
  },
  {
    id: "galaxia",
    nombre: "GALAXIA",
    tex: ["galaxia"],
    masa: 2000,
    tam: 70,
    vel: 16,
    tiempo: 5,
    huye: 0,
  },
  {
    id: "neutron",
    nombre: "NEUTRON",
    tex: ["neutron"],
    masa: 0,
    tam: 30,
    vel: 32,
    peligro: true,
  },
];
const COMETA = {
  id: "cometa",
  nombre: "COMETA",
  tex: ["cometa"],
  masa: 0,
  tam: 44,
  vel: 340,
  tiempo: 0.6,
  cometa: true,
};

// cada zona tiene su propia mezcla de presas: [indice en TIPOS, peso]
const ZONAS = [
  {
    nombre: "NEBULOSA",
    coste: 0,
    fondo: 0x0b0b1a,
    anillo: 0xffaa00,
    pesos: [
      [0, 10],
      [1, 2],
    ],
  },
  {
    nombre: "CINTURON",
    coste: 300,
    fondo: 0x140d18,
    anillo: 0xffdd55,
    pesos: [
      [0, 4],
      [1, 8],
      [5, 1],
    ],
  },
  {
    nombre: "SISTEMA",
    coste: 2500,
    fondo: 0x0a1424,
    anillo: 0x66ccff,
    pesos: [
      [1, 4],
      [2, 6],
      [5, 1],
    ],
  },
  {
    nombre: "CUMULO",
    coste: 15000,
    fondo: 0x1a0d2a,
    anillo: 0xaa66ff,
    pesos: [
      [2, 4],
      [3, 6],
      [5, 2],
    ],
  },
  {
    nombre: "GALAXIA",
    coste: 120000,
    fondo: 0x020208,
    anillo: 0xff4488,
    pesos: [
      [3, 4],
      [4, 3],
      [5, 2],
    ],
  },
];

// arbol de mejoras: x,y son coordenadas dentro del panel; req = mejora padre
const MEJORAS = [
  {
    id: "tiempo",
    nombre: "TIEMPO",
    desc: "+4 SEGUNDOS POR PARTIDA",
    base: 20,
    max: 15,
    req: null,
    x: 310,
    y: 52,
    ef: (n) => 20 + 4 * n + " S",
  },
  {
    id: "radio",
    nombre: "RADIO",
    desc: "CIRCULO DE CAPTURA MAS GRANDE",
    base: 45,
    max: 10,
    req: "tiempo",
    x: 110,
    y: 144,
    ef: (n) => 56 + 12 * n + " PX",
  },
  {
    id: "valor",
    nombre: "HORIZONTE",
    desc: "+50 % DE MASA POR PRESA",
    base: 450,
    max: 12,
    req: "tiempo",
    x: 310,
    y: 144,
    ef: (n) => "X" + (1 + n * 0.5).toFixed(1),
  },
  {
    id: "motor",
    nombre: "MOTOR",
    desc: "TE MUEVES MAS RAPIDO",
    base: 90,
    max: 10,
    req: "tiempo",
    x: 510,
    y: 144,
    ef: (n) => "+" + n * 10 + " %",
  },
  {
    id: "succion",
    nombre: "SUCCION",
    desc: "CAPTURAS MAS RAPIDAS",
    base: 160,
    max: 10,
    req: "radio",
    x: 60,
    y: 236,
    ef: (n) => "X" + (1 + n * 0.2).toFixed(1),
  },
  {
    id: "gravedad",
    nombre: "GRAVEDAD",
    desc: "ATRAE A LAS PRESAS HACIA TI",
    base: 280,
    max: 10,
    req: "radio",
    x: 160,
    y: 236,
    ef: (n) => 12 + 6 * n + " PX/S",
  },
  {
    id: "combo",
    nombre: "FRENESI",
    desc: "EL COMBO DURA MAS TIEMPO",
    base: 700,
    max: 8,
    req: "valor",
    x: 310,
    y: 236,
    ef: (n) => (2.5 + 0.5 * n).toFixed(1) + " S",
  },
  {
    id: "dash",
    nombre: "IMPULSO",
    desc: "ESPACIO O SHIFT: SALTO RAPIDO",
    base: 600,
    max: 5,
    req: "motor",
    x: 460,
    y: 236,
    ef: (n) =>
      n ? "RECARGA " + Math.max(2, 6.5 - n * 0.9).toFixed(1) + " S" : "NO",
  },
  {
    id: "escudo",
    nombre: "ESCUDO",
    desc: "LOS NEUTRONES DUELEN MENOS",
    base: 1500,
    max: 8,
    req: "motor",
    x: 560,
    y: 236,
    ef: (n) => "-" + Math.round((1 - 0.75 ** n) * 100) + " % PERDIDA",
  },
  {
    id: "nova",
    nombre: "SUPERNOVA",
    desc: "E O CLICK: PULSO QUE CAPTURA Y REPELE NEUTRONES",
    base: 1800,
    max: 8,
    req: "gravedad",
    x: 160,
    y: 328,
    ef: (n) => (n ? "RECARGA " + Math.max(5, 14 - n) + " S" : "NO"),
  },
  {
    id: "materia",
    nombre: "MATERIA",
    desc: "APARECEN MAS PRESAS",
    base: 1000,
    max: 10,
    req: "combo",
    x: 260,
    y: 328,
    ef: (n) => "MAX " + (30 + n * 4),
  },
  {
    id: "cometa",
    nombre: "COMETAS",
    desc: "MAS COMETAS Y MAS BONUS",
    base: 2200,
    max: 8,
    req: "combo",
    x: 360,
    y: 328,
    ef: (n) => Math.round((0.5 + n * 0.1) * 100) + " % PROB.",
  },
];

const CLAVE = "agujero-negro-v4";
const STATS0 = () => ({
  capturas: 0,
  polvo: 0,
  asteroide: 0,
  planeta: 0,
  estrella: 0,
  galaxia: 0,
  cometas: 0,
  golpes: 0,
  partidas: 0,
  comboMax: 0,
  mejorRun: 0,
  novas: 0,
  dashes: 0,
  colapsos: 0,
  intocables: 0,
  segundos: 0,
  masaTotal: 0,
});
const nuevo = () => ({
  masa: 0,
  totalVida: 0,
  mo: 0,
  niveles: {},
  zonaMax: 1,
  zona: 0,
  sonido: true,
  musica: true,
  logros: {},
  stats: STATS0(),
});
const E = nuevo();

function cargar() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE));
    if (d) Object.assign(E, d);
  } catch (e) {
    /* partida nueva */
  }
  E.stats = { ...STATS0(), ...E.stats };
  E.niveles = E.niveles || {};
  E.logros = E.logros || {};
  MEJORAS.forEach((m) => {
    E.niveles[m.id] ??= 0;
  });
}
const guardar = () => {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(E));
  } catch (e) {
    /* sin almacenamiento */
  }
};

const coste = (m) => Math.floor(m.base * 1.55 ** E.niveles[m.id]);
const bloqueada = (i) => !!MEJORAS[i].req && E.niveles[MEJORAS[i].req] < 1;
const mult = () => (1 + E.niveles.valor * 0.5) * (1 + E.mo * 0.15);
const moGanada = () => Math.floor(Math.sqrt(E.totalVida / 20000));
const nivelesTotales = () =>
  Object.values(E.niveles).reduce((a, b) => a + b, 0);

// ---------- logros ----------

const LOGROS = [
  {
    id: "primero",
    n: "PRIMER BOCADO",
    d: "CAPTURA TU PRIMERA PRESA",
    ok: () => E.stats.capturas >= 1,
  },
  {
    id: "cien",
    n: "GLOTON",
    d: "CAPTURA 100 PRESAS",
    ok: () => E.stats.capturas >= 100,
  },
  {
    id: "mil",
    n: "INSACIABLE",
    d: "CAPTURA 1000 PRESAS",
    ok: () => E.stats.capturas >= 1000,
  },
  {
    id: "diez",
    n: "DEVORADOR",
    d: "CAPTURA 10000 PRESAS",
    ok: () => E.stats.capturas >= 10000,
  },
  {
    id: "combo10",
    n: "EN RACHA",
    d: "CONSIGUE COMBO X10",
    ok: () => E.stats.comboMax >= 10,
  },
  {
    id: "combo20",
    n: "FRENESI TOTAL",
    d: "CONSIGUE COMBO X20",
    ok: () => E.stats.comboMax >= 20,
  },
  {
    id: "cometa1",
    n: "CAZACOMETAS",
    d: "CAPTURA UN COMETA",
    ok: () => E.stats.cometas >= 1,
  },
  {
    id: "cometa10",
    n: "ESTELA DORADA",
    d: "CAPTURA 10 COMETAS",
    ok: () => E.stats.cometas >= 10,
  },
  {
    id: "golpe1",
    n: "AUCH",
    d: "TOCA UN NEUTRON",
    ok: () => E.stats.golpes >= 1,
  },
  {
    id: "intocable",
    n: "INTOCABLE",
    d: "30+ PRESAS SIN TOCAR NEUTRONES",
    ok: () => E.stats.intocables >= 1,
  },
  {
    id: "planeta",
    n: "ASTRONOMO",
    d: "CAPTURA 10 PLANETAS",
    ok: () => E.stats.planeta >= 10,
  },
  {
    id: "estrella",
    n: "CAZASOLES",
    d: "CAPTURA 10 ESTRELLAS",
    ok: () => E.stats.estrella >= 10,
  },
  {
    id: "galaxia",
    n: "DEVORAGALAXIAS",
    d: "CAPTURA UNA GALAXIA",
    ok: () => E.stats.galaxia >= 1,
  },
  {
    id: "galaxia2",
    n: "BANQUETE GALACTICO",
    d: "CAPTURA 25 GALAXIAS",
    ok: () => E.stats.galaxia >= 25,
  },
  {
    id: "masa1",
    n: "PRIMER KILO",
    d: "ACUMULA 1K DE MASA",
    ok: () => E.stats.masaTotal >= 1e3,
  },
  {
    id: "masa2",
    n: "MASA CRITICA",
    d: "ACUMULA 1M DE MASA",
    ok: () => E.stats.masaTotal >= 1e6,
  },
  {
    id: "masa3",
    n: "SUPERMASIVO",
    d: "ACUMULA 1B DE MASA",
    ok: () => E.stats.masaTotal >= 1e9,
  },
  {
    id: "run1",
    n: "BUEN DIA",
    d: "5K DE MASA EN UNA PARTIDA",
    ok: () => E.stats.mejorRun >= 5e3,
  },
  {
    id: "run2",
    n: "PARTIDAZO",
    d: "500K DE MASA EN UNA PARTIDA",
    ok: () => E.stats.mejorRun >= 5e5,
  },
  {
    id: "compras10",
    n: "COMPRADOR",
    d: "10 NIVELES DE MEJORAS",
    ok: () => nivelesTotales() >= 10,
  },
  {
    id: "compras50",
    n: "CONSUMISTA",
    d: "50 NIVELES DE MEJORAS",
    ok: () => nivelesTotales() >= 50,
  },
  {
    id: "arbol",
    n: "ARBOL FLORECIDO",
    d: "DESBLOQUEA TODO EL ARBOL",
    ok: () => MEJORAS.every((m) => E.niveles[m.id] > 0),
  },
  {
    id: "explorador",
    n: "EXPLORADOR",
    d: "DESBLOQUEA UNA NUEVA ZONA",
    ok: () => E.zonaMax >= 2,
  },
  {
    id: "conquistador",
    n: "CONQUISTADOR",
    d: "DESBLOQUEA TODAS LAS ZONAS",
    ok: () => E.zonaMax >= ZONAS.length,
  },
  {
    id: "colapso",
    n: "RENACIDO",
    d: "HAZ TU PRIMER COLAPSO",
    ok: () => E.stats.colapsos >= 1,
  },
  {
    id: "nova10",
    n: "SUPERNOVA",
    d: "USA 10 SUPERNOVAS",
    ok: () => E.stats.novas >= 10,
  },
  {
    id: "dash25",
    n: "RAYO NEGRO",
    d: "USA 25 IMPULSOS",
    ok: () => E.stats.dashes >= 25,
  },
  {
    id: "tiempo",
    n: "ETERNIDAD",
    d: "10 MINUTOS EN EL VACIO",
    ok: () => E.stats.segundos >= 600,
  },
];
const colaLogros = [];
function revisar() {
  let hay = false;
  for (const l of LOGROS) {
    if (!E.logros[l.id] && l.ok()) {
      E.logros[l.id] = 1;
      colaLogros.push(l);
      hay = true;
    }
  }
  if (hay) guardar();
}

// ---------- audio (todo sintetizado, sin archivos) ----------

const ACORDES = [
  [0, 3, 7],
  [-4, 0, 3],
  [3, 7, 10],
  [-2, 2, 5],
]; // Am F C G
const PISTAS = {
  menu: {
    bpm: 84,
    arp: [0, 1, 2, 3, 2, 1, 2, 1],
    paso: 2,
    bajo: 8,
    bat: false,
    mel: 0.5,
  },
  tienda: {
    bpm: 104,
    arp: [0, 2, 1, 3, 2, 4, 1, 3],
    paso: 2,
    bajo: 4,
    bat: "suave",
    mel: 0.4,
  },
  juego: {
    bpm: 138,
    arp: [0, 1, 2, 1, 3, 2, 4, 2],
    paso: 1,
    bajo: 2,
    bat: true,
    mel: 0.7,
  },
};
const PENTA = [0, 3, 5, 7, 10, 12, 15];

const A = {
  ctx: null,
  nombre: "menu",
  trans: 0,
  paso: 0,
  proximo: 0,
  timer: null,
  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.mus = this.ctx.createGain();
    this.mus.connect(this.master);
    this.fx = this.ctx.createGain();
    this.fx.connect(this.master);
    const n = this.ctx.sampleRate;
    this.ruido = this.ctx.createBuffer(1, n, n);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.ajustar();
    this.proximo = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.planificar(), 60);
  },
  ajustar() {
    if (!this.ctx) return;
    this.mus.gain.value = E.musica ? 0.4 : 0;
    this.fx.gain.value = E.sonido ? 1 : 0;
  },
  cambiar(nombre, trans = 0) {
    if (this.nombre === nombre && this.trans === trans) return;
    this.nombre = nombre;
    this.trans = trans;
    this.paso = 0;
  },
  voz(tipo, f, t, d, vol, dest, fin) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + d + 0.02);
  },
  ruidoV(t, d, vol, dest, hp = 1000) {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.ruido;
    const f = c.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f);
    f.connect(g);
    g.connect(dest);
    s.start(t, Math.random() * 0.5);
    s.stop(t + d + 0.02);
  },
  planificar() {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    if (!E.musica) {
      this.proximo = c.currentTime + 0.1;
      return;
    }
    if (this.proximo < c.currentTime - 0.1) this.proximo = c.currentTime + 0.05;
    const p = PISTAS[this.nombre];
    const d = 60 / p.bpm / 4;
    while (this.proximo < c.currentTime + 0.2) {
      this.nota(p, this.paso, this.proximo, d);
      this.proximo += d;
      this.paso++;
    }
  },
  nota(p, n, t, d) {
    const bar = Math.floor(n / 16) % 4;
    const s = n % 16;
    const ac = ACORDES[bar];
    const f = (semi, base) => base * 2 ** ((semi + this.trans) / 12);
    if (s % p.bajo === 0)
      this.voz("triangle", f(ac[0], 55), t, d * p.bajo * 0.9, 0.35, this.mus);
    if (s % p.paso === 0) {
      const k = p.arp[Math.floor(s / p.paso) % p.arp.length];
      const semi = ac[k % 3] + 12 * Math.floor(k / 3);
      this.voz("square", f(semi, 220), t, d * p.paso * 0.8, 0.05, this.mus);
    }
    if (s % 4 === 0 && Math.random() < p.mel) {
      const semi = PENTA[Math.floor(Math.random() * PENTA.length)];
      this.voz("triangle", f(semi, 440), t, d * 3, 0.06, this.mus);
    }
    if (p.bat) {
      if (s % 2 === 1) this.ruidoV(t, 0.03, 0.035, this.mus, 7000);
      if (p.bat === true) {
        if (s % 8 === 0) this.voz("sine", 150, t, 0.12, 0.45, this.mus, 40);
        if (s % 8 === 4) this.ruidoV(t, 0.1, 0.1, this.mus, 1800);
      }
    }
  },
};

const sfx = {
  ok: () => A.ctx && A.ctx.state === "running",
  tono(f, d = 0.08, tipo = "square", vol = 0.06, fin) {
    if (this.ok()) A.voz(tipo, f, A.ctx.currentTime, d, vol, A.fx, fin);
  },
  seq(fs, paso = 0.07, d = 0.1, tipo = "square", vol = 0.07) {
    if (!this.ok()) return;
    const t = A.ctx.currentTime;
    fs.forEach((f, i) => A.voz(tipo, f, t + i * paso, d, vol, A.fx));
  },
  click() {
    this.tono(520, 0.05, "square", 0.05);
  },
  error() {
    this.tono(140, 0.15, "sawtooth", 0.07);
  },
  compra() {
    this.seq([523, 659, 784, 1047], 0.06, 0.1);
  },
  zona() {
    this.seq([392, 523, 659, 784, 1047], 0.08, 0.16, "triangle", 0.12);
  },
  captura(combo, tam) {
    this.tono(
      Math.min(1400, 320 + combo * 28 + (70 - tam) * 3),
      0.07,
      "square",
      0.05,
    );
  },
  grande() {
    this.seq([196, 262, 330], 0.05, 0.2, "triangle", 0.12);
  },
  cometa() {
    this.seq([880, 1175, 1568, 1760], 0.06, 0.14, "square", 0.07);
  },
  golpe() {
    this.tono(120, 0.35, "sawtooth", 0.14, 40);
    if (this.ok()) A.ruidoV(A.ctx.currentTime, 0.25, 0.15, A.fx, 300);
  },
  nova() {
    this.tono(180, 0.5, "sawtooth", 0.1, 900);
    if (this.ok()) A.ruidoV(A.ctx.currentTime, 0.4, 0.1, A.fx, 800);
  },
  dash() {
    this.tono(300, 0.15, "square", 0.06, 900);
  },
  tic() {
    this.tono(880, 0.05, "square", 0.05);
  },
  logro() {
    this.seq([659, 784, 988, 1319, 1568], 0.09, 0.2, "square", 0.07);
  },
};

["pointerdown", "keydown", "touchstart"].forEach((ev) =>
  window.addEventListener(ev, () => A.init(), { passive: true }),
);
window.addEventListener("keydown", (e) => {
  if (e.code === "KeyM" && !e.repeat) {
    E.musica = !E.musica;
    A.ajustar();
    guardar();
  }
});

// ---------- utilidades graficas ----------

function formato(n) {
  if (n < 1000) return Math.floor(n).toString();
  const u = ["K", "M", "B", "T"];
  let i = -1;
  while (n >= 1000 && i < u.length - 1) {
    n /= 1000;
    i++;
  }
  return n.toFixed(1) + u[i];
}

const txt = (s, x, y, t, color = C.texto, size = 8, ancho = 0) =>
  s.add.text(x, y, t, {
    fontFamily: FUENTE,
    fontSize: size + "px",
    color: hex(color),
    lineSpacing: 4,
    wordWrap: ancho ? { width: ancho } : undefined,
  });

const caja = (s, x, y, w, h, borde = C.borde) =>
  s.add.rectangle(x, y, w, h, C.panel).setOrigin(0).setStrokeStyle(2, borde);

// boton clicable con hover; devuelve { bg, t, objs, texto(), estilo() }
function boton(s, x, y, w, h, label, fn, o = {}) {
  const d = o.depth ?? 0;
  const bg = s.add
    .rectangle(x, y, w, h, C.panel2)
    .setOrigin(0)
    .setStrokeStyle(2, o.color ?? C.borde)
    .setDepth(d);
  const t = txt(s, x + w / 2, y + h / 2, label, o.texto ?? C.texto, o.size ?? 8)
    .setOrigin(0.5)
    .setAlign("center")
    .setDepth(d + 1);
  const b = { bg, t, activo: true, objs: [bg, t] };
  bg.setInteractive({ useHandCursor: true });
  bg.on("pointerover", () => b.activo && bg.setFillStyle(C.hover));
  bg.on("pointerout", () => bg.setFillStyle(C.panel2));
  bg.on("pointerdown", () => {
    if (!b.activo) return sfx.error();
    sfx.click();
    fn();
  });
  b.texto = (v) => t.setText(v);
  b.estilo = (borde, color, activo = true) => {
    b.activo = activo;
    bg.setStrokeStyle(2, borde);
    t.setColor(hex(color));
  };
  return b;
}

// ventana de confirmacion con bloqueo del resto de la escena
function confirmar(s, titulo, lineas, okTxt, fn) {
  const o = [];
  o.push(
    s.add
      .rectangle(0, 0, W, H, 0x000000, 0.7)
      .setOrigin(0)
      .setDepth(100)
      .setInteractive(),
  );
  o.push(caja(s, W / 2 - 240, H / 2 - 100, 480, 200, C.acento).setDepth(101));
  o.push(
    txt(s, W / 2, H / 2 - 80, titulo, C.acento, 16)
      .setOrigin(0.5, 0)
      .setDepth(102),
  );
  o.push(
    txt(s, W / 2, H / 2 - 40, lineas.join("\n"), C.texto, 8)
      .setOrigin(0.5, 0)
      .setAlign("center")
      .setDepth(102),
  );
  const cerrar = () => o.forEach((x) => x.destroy());
  const b1 = boton(
    s,
    W / 2 - 220,
    H / 2 + 36,
    210,
    40,
    okTxt,
    () => {
      cerrar();
      fn();
    },
    { depth: 102, color: C.rojo, texto: C.rojo },
  );
  const b2 = boton(s, W / 2 + 10, H / 2 + 36, 210, 40, "CANCELAR", cerrar, {
    depth: 102,
  });
  o.push(...b1.objs, ...b2.objs);
}

// ruido de valor para nebulosas y planetas
function hash(x, y, s) {
  let h =
    Math.imul(x, 374761393) ^
    Math.imul(y, 668265263) ^
    Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vn(x, y, s) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const xf = x - xi,
    yf = y - yi;
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s),
    b = hash(xi + 1, yi, s),
    c = hash(xi, yi + 1, s),
    d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) =>
  vn(x, y, s) * 0.6 +
  vn(x * 2, y * 2, s + 7) * 0.3 +
  vn(x * 4, y * 4, s + 13) * 0.1;
const BAYER = [
  [0, 2],
  [3, 1],
];

// fondo pixelado por zona (nebulosa con dither + estrellas), generado una vez
function fondo(s, idx) {
  const clave = "bg" + idx;
  if (!s.textures.exists(clave)) {
    const z = ZONAS[idx];
    const g = s.make.graphics({ add: false });
    const cel = 6;
    g.fillStyle(z.fondo, 1);
    g.fillRect(0, 0, W, H);
    const c1 = mezcla(z.fondo, z.anillo, 0.1);
    const c2 = mezcla(z.fondo, z.anillo, 0.2);
    for (let y = 0; y < H / cel; y++) {
      for (let x = 0; x < W / cel; x++) {
        const n =
          fbm(x * 0.05, y * 0.05, idx * 11 + 3) +
          (BAYER[y & 1][x & 1] / 4 - 0.375) * 0.08;
        if (n > 0.66) {
          g.fillStyle(c2, 1);
          g.fillRect(x * cel, y * cel, cel, cel);
        } else if (n > 0.56) {
          g.fillStyle(c1, 1);
          g.fillRect(x * cel, y * cel, cel, cel);
        }
      }
    }
    for (let i = 0; i < 150; i++) {
      g.fillStyle([0x4a4a70, 0x8a8ab0, 0xffffff][i % 3], 1);
      const sz = i % 11 === 0 ? 4 : 2;
      g.fillRect(
        Phaser.Math.Between(0, W / 2 - 2) * 2,
        Phaser.Math.Between(0, H / 2 - 2) * 2,
        sz,
        sz,
      );
    }
    g.generateTexture(clave, W, H);
    g.destroy();
  }
  return s.add.image(0, 0, clave).setOrigin(0).setDepth(-10);
}

function parpadeos(s) {
  for (let i = 0; i < 26; i++) {
    const r = s.add
      .rectangle(
        Phaser.Math.Between(0, W / 2) * 2,
        Phaser.Math.Between(0, H / 2) * 2,
        2,
        2,
        0xffffff,
        0.9,
      )
      .setDepth(-9);
    s.tweens.add({
      targets: r,
      alpha: 0.1,
      yoyo: true,
      repeat: -1,
      duration: Phaser.Math.Between(600, 1800),
      delay: Phaser.Math.Between(0, 1500),
    });
  }
}

// agujero negro: halo, disco de acrecion orbitando (pixeles), cuerpo y anillo
function dibujarAgujero(g, x, y, r, color, t) {
  const luz = mezcla(color, 0xffffff, 0.55);
  const sombra = mezcla(color, 0x000000, 0.45);
  g.fillStyle(color, 0.08);
  g.fillCircle(x, y, r * 2.6);
  g.fillStyle(color, 0.12);
  g.fillCircle(x, y, r * 1.9);
  const N = 56;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + t * 0.9;
    pts.push([a, x + Math.cos(a) * r * 2.15, y + Math.sin(a) * r * 0.62]);
  }
  const punto = ([a, px, py]) => {
    const k = (Math.sin(a * 3 + t * 2) + 1) / 2;
    g.fillStyle(k > 0.66 ? luz : k > 0.33 ? color : sombra, 1);
    g.fillRect(Math.round(px / 2) * 2 - 2, Math.round(py / 2) * 2 - 2, 4, 4);
  };
  pts.filter((p) => Math.sin(p[0]) < 0).forEach(punto);
  g.fillStyle(0x000000, 1);
  g.fillCircle(x, y, r);
  g.lineStyle(2, luz, 1);
  g.strokeCircle(x, y, r);
  pts.filter((p) => Math.sin(p[0]) >= 0).forEach(punto);
}

// ---------- sprites: matrices de colores con contorno automatico ----------

const PAL = {
  w: 0xffffff,
  b: 0x66ddff,
  y: 0xffd24a,
  o: 0xff8c1a,
  c: 0xb8f4ff,
  p: 0xb066ff,
  k: 0x05050a,
  g: 0x8a8ab0,
  r: 0xff5a5a,
};
const mapa = (filas) => filas.map((f) => [...f].map((ch) => PAL[ch] ?? null));

function hornear(s, clave, g, esc = 2, borde = 0x0a0a16) {
  const pad = borde === null ? 0 : 1;
  const w = g[0].length + pad * 2;
  const h = g.length + pad * 2;
  const m = Array.from({ length: h }, () => Array(w).fill(null));
  g.forEach((fila, y) =>
    fila.forEach((c, x) => {
      m[y + pad][x + pad] = c;
    }),
  );
  if (pad) {
    const cont = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (m[y][x] !== null) continue;
        if (
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([dx, dy]) => m[y + dy]?.[x + dx] != null)
        )
          cont.push([x, y]);
      }
    }
    cont.forEach(([x, y]) => {
      m[y][x] = borde;
    });
  }
  const gr = s.make.graphics({ add: false });
  m.forEach((fila, y) =>
    fila.forEach((c, x) => {
      if (c !== null) {
        gr.fillStyle(c, 1);
        gr.fillRect(x * esc, y * esc, esc, esc);
      }
    }),
  );
  gr.generateTexture(clave, w * esc, h * esc);
  gr.destroy();
}

// esfera con 4 tonos, luz arriba-izquierda y dither ordenado
function esfera(n, tonos, o = {}) {
  const c = (n - 1) / 2;
  const r = n / 2;
  const g = [];
  for (let y = 0; y < n; y++) {
    const fila = [];
    for (let x = 0; x < n; x++) {
      const dx = x - c,
        dy = y - c;
      const rr = r * (o.rmod ? o.rmod(Math.atan2(dy, dx)) : 1);
      if (Math.hypot(dx, dy) > rr - 0.3) {
        fila.push(null);
        continue;
      }
      const nx = dx / rr,
        ny = dy / rr;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      let l = -0.55 * nx - 0.6 * ny + 0.65 * nz;
      l += (BAYER[y & 1][x & 1] / 4 - 0.375) * 0.22;
      const idx = l > 0.6 ? 0 : l > 0.25 ? 1 : l > -0.1 ? 2 : 3;
      let col = tonos[idx];
      if (o.extra) col = o.extra(x, y, dx, dy, idx) || col;
      fila.push(col);
    }
    g.push(fila);
  }
  return g;
}

function estrellaG(n) {
  const c = (n - 1) / 2;
  const g = [];
  for (let y = 0; y < n; y++) {
    const fila = [];
    for (let x = 0; x < n; x++) {
      const dx = x - c,
        dy = y - c,
        d = Math.hypot(dx, dy);
      let col = null;
      if (d <= 6.6)
        col =
          d < 2.4
            ? 0xffffff
            : d < 4.4
              ? 0xfff6a8
              : d < 5.7
                ? 0xffd84a
                : 0xff9a1a;
      else if ((Math.abs(dx) <= 0.8 || Math.abs(dy) <= 0.8) && d <= 12.4)
        col = d < 9.5 ? 0xffd84a : 0xff9a1a;
      else if (Math.abs(Math.abs(dx) - Math.abs(dy)) <= 0.8 && d <= 9.4)
        col = 0xff9a1a;
      else if (d <= 8.6 && (x + y) % 2 === 0) col = 0xe86a14;
      fila.push(col);
    }
    g.push(fila);
  }
  return g;
}

function galaxiaG(n) {
  const c = (n - 1) / 2;
  const R = n / 2 - 1;
  const g = [];
  for (let y = 0; y < n; y++) {
    const fila = [];
    for (let x = 0; x < n; x++) {
      const dx = x - c,
        dy = y - c,
        d = Math.hypot(dx, dy);
      let col = null;
      if (d <= R) {
        const arm = Math.cos(
          2 * (Math.atan2(dy, dx) - 1.7 * Math.log(d + 1.5)),
        );
        const dens = arm * 0.6 + (1 - d / R) * 0.9 - 0.15;
        if (d < 2.2) col = 0xffffff;
        else if (d < 4.6) col = (x + y) % 2 ? 0xffe8b0 : 0xe0b0ff;
        else if (dens > 0.75) col = 0xf0d8ff;
        else if (dens > 0.45) col = 0xb078f0;
        else if (dens > 0.2 && (x + y) % 2 === 0) col = 0x7040b8;
        else if (hash(x, y, 3) > 0.97) col = 0xffffff;
      }
      fila.push(col);
    }
    g.push(fila);
  }
  return g;
}

function neutronG(n) {
  const c = (n - 1) / 2;
  const g = [];
  for (let y = 0; y < n; y++) {
    const fila = [];
    for (let x = 0; x < n; x++) {
      const dx = x - c,
        dy = y - c,
        d = Math.hypot(dx, dy);
      let col = null;
      if (d <= 3.3) col = d < 1.6 ? 0xffffff : 0xcfe8ff;
      else if (d <= 5.4) col = (x + y) % 2 ? 0xb066ff : 0x6a3ac8;
      else if (Math.abs(dx) <= 0.8 && Math.abs(dy) <= 8.5) col = 0xe0b0ff;
      else if (Math.abs(dy) <= 0.8 && Math.abs(dx) <= 8.5) col = 0xff5a9a;
      else if (Math.abs(dx) <= 1.4 && Math.abs(dy) <= 7.5 && (x + y) % 2 === 0)
        col = 0x7a3ac8;
      fila.push(col);
    }
    g.push(fila);
  }
  return g;
}

function cometaG() {
  const w = 30,
    h = 12,
    hx = 23,
    hy = 5.5;
  const g = [];
  for (let y = 0; y < h; y++) {
    const fila = [];
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - hx, y - hy);
      let col = null;
      if (d <= 5) col = d < 2.5 ? 0xffffff : d < 4 ? 0xfff0a0 : 0xffc840;
      else if (x < hx - 2) {
        const t = (hx - 2 - x) / (hx - 2);
        if (Math.abs(y - hy) <= 4.5 * (1 - t)) {
          col =
            t < 0.35
              ? 0xffc840
              : t < 0.7
                ? (x + y) % 2
                  ? 0xff8c1a
                  : 0xffc840
                : (x + y) % 2
                  ? 0xff5a1a
                  : null;
        }
      }
      fila.push(col);
    }
    g.push(fila);
  }
  return g;
}

const ICONOS = {
  tiempo: [
    "..wwww..",
    ".w....w.",
    "w...b..w",
    "w...b..w",
    "w...bb.w",
    "w......w",
    ".w....w.",
    "..wwww..",
  ],
  radio: [
    "...bb...",
    "..b..b..",
    ".b....b.",
    "b..yy..b",
    "b..yy..b",
    ".b....b.",
    "..b..b..",
    "...bb...",
  ],
  motor: [
    "...y....",
    "...yy...",
    "yyyyyy..",
    "yyyyyyy.",
    "yyyyyy..",
    "...yy...",
    "...y....",
    "........",
  ],
  succion: [
    "wwwwwwww",
    "wbbbbbbw",
    ".wbbbbw.",
    "..wbbw..",
    "...ww...",
    "...ww...",
    "...ww...",
    "...ww...",
  ],
  gravedad: [
    "..pppp..",
    ".p....p.",
    "p..kk..p",
    "p.kkkk.p",
    "p.kkkk.p",
    "p..kk..p",
    ".p....p.",
    "..pppp..",
  ],
  valor: [
    "..cccc..",
    ".cwwccb.",
    "cwwcccbb",
    "ccccbbbb",
    ".ccbbbb.",
    "..cbbb..",
    "...bb...",
    "....b...",
  ],
  combo: [
    "...o....",
    "...oo...",
    "..ooyo..",
    ".ooyyoo.",
    ".oyyyyo.",
    ".oyywyo.",
    "..oyyo..",
    "...oo...",
  ],
  materia: [
    "..bb....",
    ".bwwb.cc",
    ".bwwb.cc",
    "..bb....",
    "....yy..",
    "cc..yy..",
    "cc......",
    "........",
  ],
  escudo: [
    "wwwwwwww",
    "wbbbbbbw",
    "wbbwbbbw",
    "wbbwbbbw",
    ".wbbbbw.",
    ".wbbbbw.",
    "..wbbw..",
    "...ww...",
  ],
  cometa: [
    "o.......",
    ".oo.....",
    "..ooyy..",
    "...yyyy.",
    "..oyyww.",
    ".o.yyww.",
    "....yyy.",
    "........",
  ],
  dash: [
    "....yy..",
    "...yy...",
    "..yy....",
    ".yyyyyy.",
    "...yy...",
    "..yy....",
    ".yy.....",
    "yy......",
  ],
  nova: [
    "o..y..o.",
    ".o.y.o..",
    "..oyo...",
    "yyywyyy.",
    "..oyo...",
    ".o.y.o..",
    "o..y..o.",
    "........",
  ],
  trofeo: [
    "y.yyyy.y",
    "y.yyyy.y",
    ".yyyyyy.",
    "..yyyy..",
    "...yy...",
    "...yy...",
    "..oooo..",
    ".oooooo.",
  ],
};

function generarTexturas(s) {
  const roca = [0xd8c4a8, 0x9a8468, 0x66564a, 0x3e342c];
  const crat = [
    [5, 6],
    [10, 9],
    [8, 3],
    [4, 11],
    [11, 5],
  ];
  hornear(
    s,
    "polvo",
    esfera(8, [0xf4f4ff, 0xc8c8e0, 0x9090b4, 0x606084], {
      rmod: (a) => 0.85 + 0.1 * Math.sin(a * 3 + 0.5),
    }),
  );
  hornear(
    s,
    "asteroide",
    esfera(16, roca, {
      rmod: (a) =>
        0.82 + 0.12 * Math.sin(a * 3 + 1.3) + 0.08 * Math.sin(a * 5 + 0.4),
      extra: (x, y) =>
        crat.some(([a, b]) => y === b && (x === a || x === a + 1))
          ? roca[3]
          : crat.some(([a, b]) => y === b - 1 && x === a)
            ? roca[0]
            : null,
    }),
  );
  const tierra = [0xb8f070, 0x58c04c, 0x3a9040, 0x226030];
  const hielo = [0xffffff, 0xe8f4ff, 0xc0d8f0, 0x90a8d0];
  hornear(
    s,
    "planeta",
    esfera(22, [0x8fd4ff, 0x3f8cf0, 0x2255aa, 0x143377], {
      extra: (x, y, dx, dy, i) =>
        Math.abs(dy) > 8.3
          ? hielo[i]
          : fbm(x * 0.22, y * 0.22, 5) > 0.55
            ? tierra[i]
            : null,
    }),
  );
  const banda = [0xfff0d0, 0xf0c080, 0xc88850, 0x885830];
  hornear(
    s,
    "planeta2",
    esfera(24, [0xffd8a0, 0xe8a060, 0xb06838, 0x704020], {
      extra: (x, y, dx, dy, i) =>
        Math.sin(y * 0.9 + Math.sin(x * 0.3) * 0.8) > 0.35 ? banda[i] : null,
    }),
  );
  hornear(s, "estrella", estrellaG(26));
  hornear(s, "galaxia", galaxiaG(34));
  hornear(s, "neutron", neutronG(18));
  hornear(s, "cometa", cometaG());
  Object.entries(ICONOS).forEach(([k, f]) =>
    hornear(s, "i_" + k, mapa(f), 4, null),
  );
}

// ---------- escenas ----------

class Boot extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create() {
    cargar();
    A.ajustar();
    generarTexturas(this);
    this.scene.launch("Toasts");
    this.scene.start("Menu");
  }
}

class Menu extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create() {
    A.cambiar("menu");
    this.t = 0;
    fondo(this, 0);
    parpadeos(this);
    this.gh = this.add.graphics().setDepth(2);

    const sombra = txt(
      this,
      W / 2 + 4,
      164,
      "AGUJERO NEGRO",
      0x6a3a00,
      32,
    ).setOrigin(0.5, 0);
    const titulo = txt(
      this,
      W / 2,
      160,
      "AGUJERO NEGRO",
      C.acento,
      32,
    ).setOrigin(0.5, 0);
    this.tweens.add({
      targets: [sombra, titulo],
      y: "+=6",
      yoyo: true,
      repeat: -1,
      duration: 1400,
      ease: "Sine.easeInOut",
    });

    const bx = W / 2 - 140;
    boton(this, bx, 290, 280, 44, "JUGAR", () => this.scene.start("Tienda"), {
      size: 16,
      color: C.acento,
      texto: C.acento,
    });
    const n = Object.keys(E.logros).length;
    boton(
      this,
      bx,
      346,
      280,
      44,
      "LOGROS " + n + "/" + LOGROS.length,
      () => this.scene.start("Logros"),
      { size: 16 },
    );
    boton(
      this,
      bx,
      402,
      280,
      44,
      "AJUSTES",
      () => this.scene.start("Ajustes"),
      { size: 16 },
    );

    txt(
      this,
      W / 2,
      476,
      "MASA " + formato(E.masa) + "     MO " + E.mo,
      C.azul,
    ).setOrigin(0.5, 0);
    txt(
      this,
      W / 2,
      500,
      "WASD MOVER  ESPACIO IMPULSO  E O CLICK SUPERNOVA  P PAUSA  M MUSICA",
      C.gris,
    ).setOrigin(0.5, 0);
    this.input.keyboard.on("keydown-ENTER", () => this.scene.start("Tienda"));
  }

  update(t, dt) {
    this.t += dt / 1000;
    this.gh.clear();
    dibujarAgujero(this.gh, W / 2, 96, 34, C.acento, this.t);
  }
}

class Ajustes extends Phaser.Scene {
  constructor() {
    super("Ajustes");
  }

  create() {
    A.cambiar("menu");
    fondo(this, 0);
    this.confirmar = false;
    txt(this, W / 2, 60, "AJUSTES", C.acento, 24).setOrigin(0.5, 0);
    const x = W / 2 - 200,
      w = 400,
      o = { size: 16 };
    this.b = {
      musica: boton(
        this,
        x,
        140,
        w,
        46,
        "",
        () => {
          E.musica = !E.musica;
          A.ajustar();
          guardar();
        },
        o,
      ),
      sonido: boton(
        this,
        x,
        200,
        w,
        46,
        "",
        () => {
          E.sonido = !E.sonido;
          A.ajustar();
          guardar();
        },
        o,
      ),
      pantalla: boton(
        this,
        x,
        260,
        w,
        46,
        "PANTALLA COMPLETA",
        () => this.scale.toggleFullscreen(),
        o,
      ),
      borrar: boton(this, x, 340, w, 46, "", () => this.borrar(), {
        ...o,
        color: C.rojo,
      }),
      volver: boton(
        this,
        x,
        430,
        w,
        46,
        "VOLVER",
        () => this.scene.start("Menu"),
        o,
      ),
    };
    this.input.keyboard.on("keydown-ESC", () => this.scene.start("Menu"));
  }

  borrar() {
    if (!this.confirmar) {
      this.confirmar = true;
      return;
    }
    localStorage.removeItem(CLAVE);
    Object.assign(E, nuevo());
    cargar();
    A.ajustar();
    this.scene.start("Menu");
  }

  update() {
    this.b.musica.texto("MUSICA: " + (E.musica ? "SI" : "NO"));
    this.b.sonido.texto("SONIDO: " + (E.sonido ? "SI" : "NO"));
    this.b.borrar.texto(
      this.confirmar ? "SEGURO? OTRA VEZ" : "BORRAR PROGRESO",
    );
  }
}

class Logros extends Phaser.Scene {
  constructor() {
    super("Logros");
  }

  create() {
    A.cambiar("menu");
    fondo(this, 0);
    const n = Object.keys(E.logros).length;
    txt(this, 16, 18, "LOGROS " + n + "/" + LOGROS.length, C.acento, 16);
    this.add
      .rectangle(360, 20, 300, 14, C.panel)
      .setOrigin(0)
      .setStrokeStyle(2, C.borde);
    this.add
      .rectangle(362, 22, 296 * (n / LOGROS.length), 10, C.acento)
      .setOrigin(0);
    boton(this, W - 128, 12, 112, 32, "VOLVER", () =>
      this.scene.start(this.registry.get("desde") || "Menu"),
    );
    this.input.keyboard.on("keydown-ESC", () =>
      this.scene.start(this.registry.get("desde") || "Menu"),
    );

    LOGROS.forEach((l, i) => {
      const x = 16 + (i % 4) * 234;
      const y = 64 + Math.floor(i / 4) * 60;
      const ok = !!E.logros[l.id];
      caja(this, x, y, 224, 54, ok ? C.acento : C.oscuro);
      const ic = this.add.image(x + 28, y + 27, "i_trofeo");
      if (!ok) ic.setTint(0x3a3a55);
      txt(this, x + 54, y + 8, l.n, ok ? C.acento : C.gris);
      txt(this, x + 54, y + 24, l.d, ok ? C.texto : 0x55557a, 8, 164);
    });
  }
}

class Tienda extends Phaser.Scene {
  constructor() {
    super("Tienda");
  }

  create() {
    A.cambiar("tienda");
    this.registry.set("desde", "Tienda");
    this.tab = "mejoras";
    this.sel = 0;
    this.hov = -1;
    fondo(this, 0);
    this.add.rectangle(0, 0, W, 78, 0x05050f, 0.85).setOrigin(0).setDepth(-5);
    parpadeos(this);

    this.tMasa = txt(this, 16, 14, "", C.acento, 16);
    this.tMo = txt(this, 340, 18, "", C.azul);
    boton(this, W - 112, 8, 96, 30, "MENU", () => this.scene.start("Menu"));
    boton(this, W - 224, 8, 104, 30, "LOGROS", () =>
      this.scene.start("Logros"),
    );
    this.tabs = {
      mejoras: boton(this, 16, 46, 128, 26, "MEJORAS", () =>
        this.cambiarTab("mejoras"),
      ),
      zonas: boton(this, 152, 46, 128, 26, "ZONAS", () =>
        this.cambiarTab("zonas"),
      ),
    };

    this.cM = this.add.container(0, 0);
    this.cZ = this.add.container(0, 0);
    this.construirArbol();
    this.construirZonas();

    this.bColapso = boton(this, 16, 466, 300, 58, "", () => this.colapsar());
    this.bJugar = boton(
      this,
      W - 316,
      466,
      300,
      58,
      "JUGAR  (ESPACIO)",
      () => this.scene.start("Juego"),
      {
        size: 16,
        color: C.acento,
        texto: C.acento,
      },
    );
    this.tZona = txt(this, 480, 480, "", C.azul).setOrigin(0.5, 0);
    txt(this, 480, 502, "SHIFT+CLICK: COMPRAR MAXIMO", C.gris).setOrigin(
      0.5,
      0,
    );

    this.input.keyboard.on("keydown-SPACE", () => this.scene.start("Juego"));
    this.input.keyboard.on("keydown-ESC", () => this.scene.start("Menu"));
    this.cambiarTab("mejoras");
  }

  cambiarTab(t) {
    this.tab = t;
    this.cM.setVisible(t === "mejoras");
    this.cZ.setVisible(t === "zonas");
    this.refrescar();
  }

  construirArbol() {
    const c = this.cM;
    c.add(caja(this, 16, 78, 620, 374));
    this.lineas = this.add.graphics();
    c.add(this.lineas);
    this.nodos = MEJORAS.map((m, i) => {
      const x = 16 + m.x,
        y = 78 + m.y;
      const cj = this.add
        .rectangle(x, y, 56, 56, C.panel2)
        .setStrokeStyle(2, C.borde);
      const icono = this.add.image(x, y - 7, "i_" + m.id);
      const nivel = txt(this, x, y + 15, "").setOrigin(0.5, 0);
      const nombre = txt(this, x, y + 34, m.nombre).setOrigin(0.5, 0);
      cj.setInteractive({ useHandCursor: true });
      cj.on("pointerover", () => {
        this.sel = i;
        this.hov = i;
        this.refrescar();
      });
      cj.on("pointerout", () => {
        this.hov = -1;
        this.refrescar();
      });
      cj.on("pointerdown", (p) =>
        this.comprar(i, !!(p.event && p.event.shiftKey)),
      );
      c.add([cj, icono, nivel, nombre]);
      return { cj, icono, nivel, nombre };
    });

    const px = 648;
    c.add(caja(this, px, 78, 296, 374, C.acento));
    this.dIcono = this.add.image(px + 48, 78 + 56, "i_tiempo").setScale(2);
    this.dNombre = txt(this, px + 92, 78 + 24, "", C.acento, 16);
    this.dNivel = txt(this, px + 92, 78 + 56, "", C.azul);
    this.dDesc = txt(this, px + 16, 78 + 112, "", C.texto, 8, 264);
    this.dEf = txt(this, px + 16, 78 + 176, "", C.texto, 8, 264);
    this.dCoste = txt(this, px + 16, 78 + 256, "", C.acento, 16, 264);
    this.dEstado = txt(this, px + 16, 78 + 300, "", C.gris, 8, 264);
    c.add([
      this.dIcono,
      this.dNombre,
      this.dNivel,
      this.dDesc,
      this.dEf,
      this.dCoste,
      this.dEstado,
    ]);
    c.add(
      txt(this, px + 16, 78 + 340, "CLICK EN EL NODO\nPARA COMPRAR", C.gris),
    );
  }

  construirZonas() {
    this.zc = ZONAS.map((z, j) => {
      const x = 16 + j * 184,
        y = 78;
      const cj = caja(this, x, y, 176, 374);
      const prev = this.add
        .rectangle(x + 8, y + 8, 160, 100, z.fondo)
        .setOrigin(0)
        .setStrokeStyle(2, z.anillo);
      const ring = this.add
        .ellipse(x + 88, y + 58, 100, 28)
        .setStrokeStyle(2, z.anillo);
      const core = this.add
        .circle(x + 88, y + 58, 15, 0x000000)
        .setStrokeStyle(2, z.anillo);
      const nombre = txt(this, x + 88, y + 124, "", C.texto, 16).setOrigin(
        0.5,
        0,
      );
      const cab = txt(this, x + 12, y + 160, "PRESAS:", C.gris);
      const lista = z.pesos.map(([ti], k) => {
        const tp = TIPOS[ti];
        return [
          this.add.image(x + 30, y + 196 + k * 34, tp.tex[0]).setScale(0.5),
          txt(this, x + 56, y + 191 + k * 34, tp.nombre),
        ];
      });
      const accion = boton(this, x + 8, y + 322, 160, 44, "", () =>
        this.accionZona(j),
      );
      this.cZ.add([
        cj,
        prev,
        ring,
        core,
        nombre,
        cab,
        ...lista.flat(),
        ...accion.objs,
      ]);
      return { cj, prev, ring, core, nombre, cab, lista, accion };
    });
  }

  comprar(i, max) {
    const m = MEJORAS[i];
    if (bloqueada(i) || E.niveles[m.id] >= m.max) return sfx.error();
    let n = 0;
    do {
      if (E.masa < coste(m)) break;
      E.masa -= coste(m);
      E.niveles[m.id]++;
      n++;
    } while (max && E.niveles[m.id] < m.max);
    if (!n) return sfx.error();
    sfx.compra();
    this.tweens.add({
      targets: this.nodos[i].cj,
      scale: 1.12,
      yoyo: true,
      duration: 90,
    });
    guardar();
    revisar();
    this.refrescar();
  }

  accionZona(j) {
    if (j < E.zonaMax) {
      E.zona = j;
    } else if (j === E.zonaMax && E.masa >= ZONAS[j].coste) {
      E.masa -= ZONAS[j].coste;
      E.zonaMax++;
      E.zona = j;
      sfx.zona();
    } else return sfx.error();
    guardar();
    revisar();
    this.refrescar();
  }

  colapsar() {
    const g = moGanada();
    if (g < 1) return sfx.error();
    confirmar(
      this,
      "COLAPSO",
      [
        "REINICIAS MASA, MEJORAS Y ZONAS",
        "GANAS +" + g + " MO (+15 % MASA CADA UNA)",
        "LOGROS Y ESTADISTICAS SE CONSERVAN",
      ],
      "COLAPSAR",
      () => {
        const keep = {
          mo: E.mo + g,
          sonido: E.sonido,
          musica: E.musica,
          logros: E.logros,
          stats: E.stats,
        };
        Object.assign(E, nuevo(), keep);
        cargar();
        E.stats.colapsos++;
        revisar();
        guardar();
        this.cameras.main.flash(500);
        sfx.zona();
        this.refrescar();
      },
    );
  }

  detalle() {
    const i = this.sel,
      m = MEJORAS[i];
    const niv = E.niveles[m.id],
      bloq = bloqueada(i),
      max = niv >= m.max;
    this.dIcono.setTexture("i_" + m.id);
    bloq ? this.dIcono.setTint(0x30304a) : this.dIcono.clearTint();
    this.dNombre.setText(m.nombre);
    this.dNivel.setText("NIVEL " + niv + " / " + m.max);
    this.dDesc.setText(m.desc);
    this.dEf.setText(
      "ACTUAL:    " +
        m.ef(niv) +
        (max ? "\nNIVEL MAXIMO" : "\nSIGUIENTE: " + m.ef(niv + 1)),
    );
    if (bloq) {
      this.dCoste.setText("");
      this.dEstado
        .setText("REQUIERE " + MEJORAS.find((q) => q.id === m.req).nombre)
        .setColor(hex(C.rojo));
    } else if (max) {
      this.dCoste.setText("MAXIMO").setColor(hex(C.acento));
      this.dEstado.setText("");
    } else {
      const ok = E.masa >= coste(m);
      this.dCoste
        .setText("COSTE " + formato(coste(m)))
        .setColor(hex(ok ? C.verde : C.rojo));
      this.dEstado
        .setText(ok ? "LISTO PARA COMPRAR" : "TE FALTA MASA")
        .setColor(hex(ok ? C.verde : C.gris));
    }
  }

  refrescar() {
    this.tMasa.setText("MASA " + formato(E.masa));
    this.tMo.setText(
      "MO " + E.mo + "  (X" + (1 + E.mo * 0.15).toFixed(2) + ")",
    );
    Object.entries(this.tabs).forEach(([k, b]) =>
      b.estilo(
        this.tab === k ? C.acento : C.borde,
        this.tab === k ? C.acento : C.texto,
      ),
    );

    // arbol
    MEJORAS.forEach((m, i) => {
      const n = this.nodos[i];
      const niv = E.niveles[m.id],
        bloq = bloqueada(i),
        max = niv >= m.max;
      const puede = !bloq && !max && E.masa >= coste(m);
      const borde = bloq
        ? C.oscuro
        : max
          ? C.acento
          : puede
            ? C.verde
            : niv > 0
              ? C.azul
              : C.borde;
      n.cj
        .setStrokeStyle(2, borde)
        .setFillStyle(bloq ? 0x0c0c1c : this.hov === i ? C.hover : C.panel2);
      bloq ? n.icono.setTint(0x30304a) : n.icono.clearTint();
      n.nivel
        .setText(bloq ? "" : max ? "MAX" : niv + "/" + m.max)
        .setColor(hex(max ? C.acento : puede ? C.verde : C.gris));
      n.nombre.setColor(hex(bloq ? C.oscuro : C.texto));
    });
    const lg = this.lineas;
    lg.clear();
    MEJORAS.forEach((m) => {
      if (!m.req) return;
      const p = MEJORAS.find((q) => q.id === m.req);
      const px = 16 + p.x,
        py = 78 + p.y + 44,
        cx = 16 + m.x,
        cy = 78 + m.y - 30;
      const my = Math.round((py + cy) / 2);
      lg.lineStyle(
        2,
        E.niveles[p.id] > 0
          ? E.niveles[m.id] > 0
            ? C.azul
            : C.acento
          : C.oscuro,
        1,
      );
      lg.lineBetween(px, py, px, my);
      lg.lineBetween(px, my, cx, my);
      lg.lineBetween(cx, my, cx, cy);
    });
    this.detalle();

    // zonas
    ZONAS.forEach((z, j) => {
      const c = this.zc[j];
      const libre = j < E.zonaMax,
        sig = j === E.zonaMax,
        vis = j <= E.zonaMax;
      c.cj.setStrokeStyle(2, libre && E.zona === j ? C.acento : C.borde);
      [c.prev, c.ring, c.core].forEach((o) => o.setAlpha(vis ? 1 : 0.25));
      c.nombre
        .setText(vis ? z.nombre : "???")
        .setColor(hex(libre ? C.texto : C.gris));
      c.cab.setVisible(vis);
      c.lista.forEach(([img, t]) => {
        img.setVisible(vis);
        t.setVisible(vis);
      });
      if (libre) {
        const el = E.zona === j;
        c.accion.texto(el ? "ELEGIDA" : "ELEGIR");
        c.accion.estilo(el ? C.azul : C.borde, el ? C.azul : C.texto);
      } else if (sig) {
        const ok = E.masa >= z.coste;
        c.accion.texto("COMPRAR\n" + formato(z.coste));
        c.accion.estilo(ok ? C.verde : C.rojo, ok ? C.verde : C.gris);
      } else {
        c.accion.texto("BLOQUEADA");
        c.accion.estilo(C.oscuro, C.oscuro, false);
      }
    });

    // barra inferior
    const g = moGanada();
    this.bColapso.texto(
      g >= 1
        ? "COLAPSO +" + g + " MO\n+15 % MASA POR MO"
        : "COLAPSO\nTOTAL " + formato(E.totalVida) + " / 20K",
    );
    this.bColapso.estilo(g >= 1 ? C.rojo : C.oscuro, g >= 1 ? C.rojo : C.gris);
    this.tZona.setText("ZONA: " + ZONAS[E.zona].nombre);
  }
}

class Juego extends Phaser.Scene {
  constructor() {
    super("Juego");
  }

  create() {
    const zona = ZONAS[E.zona];
    this.zona = zona;
    A.cambiar("juego", [0, 2, -2, 3, 5][E.zona] ?? 0);
    this.dur = 20 + E.niveles.tiempo * 4;
    this.t = 0;
    this.fin = false;
    this.pausa = false;
    this.runMasa = 0;
    this.runCaps = 0;
    this.runHits = 0;
    this.runCombo = 0;
    this.presas = [];
    this.hx = W / 2;
    this.hy = H / 2 + 20;
    this.vx = 0;
    this.vy = 0;
    this.combo = 0;
    this.tCombo = 0;
    this.buffHasta = 0;
    this.aturdidoHasta = 0;
    this.espera = 0;
    this.pitidoT = 0;
    this.ultSeg = -1;
    this.cdDash = 0;
    this.cdNova = 0;
    this.r = 10 + Math.min(Math.log10(E.totalVida + 1) * 3.2, 20);
    this.tCometa =
      Math.random() < 0.5 + E.niveles.cometa * 0.1
        ? Phaser.Math.Between(4, this.dur - 5)
        : -1;
    this.tLluvia =
      Math.random() < 0.6 ? Phaser.Math.Between(6, this.dur - 6) : -1;

    fondo(this, E.zona);
    parpadeos(this);
    this.gfx = this.add.graphics().setDepth(6);
    this.gH = this.add.graphics().setDepth(8);
    this.gHud = this.add.graphics().setDepth(12);

    // HUD
    this.add.rectangle(0, 0, W, 46, 0x05050f, 0.88).setOrigin(0).setDepth(9);
    this.add.rectangle(0, 46, W, 2, C.borde).setOrigin(0).setDepth(9);
    this.tMasa = txt(this, 16, 16, "", C.acento, 16).setDepth(10);
    this.tCombo2 = txt(this, 330, 16, "", C.azul, 16).setDepth(10);
    this.tTiempo = txt(this, W - 16, 16, "", C.texto, 16)
      .setOrigin(1, 0)
      .setDepth(10);
    this.tBonus = txt(this, W / 2, 56, "", C.acento, 16)
      .setOrigin(0.5, 0)
      .setDepth(10);

    // habilidades
    this.hab = [];
    [
      ["dash", "ESP"],
      ["nova", "E"],
    ].forEach(([id, tecla], k) => {
      if (E.niveles[id] < 1) return;
      const x = 16 + k * 60,
        y = H - 62;
      this.add
        .rectangle(x, y, 48, 48, C.panel)
        .setOrigin(0)
        .setStrokeStyle(2, C.borde)
        .setDepth(10);
      this.add
        .image(x + 24, y + 20, "i_" + id)
        .setScale(0.9)
        .setDepth(11);
      txt(this, x + 24, y + 38, tecla, C.texto)
        .setOrigin(0.5, 0)
        .setDepth(13);
      const ov = this.add
        .rectangle(x, y, 48, 48, 0x000000, 0.65)
        .setOrigin(0)
        .setDepth(12);
      this.hab.push({ id, ov });
    });

    this.keys = this.input.keyboard.addKeys(
      "W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,SHIFT,E",
    );
    this.input.keyboard.on("keydown-ESC", () => !this.fin && this.terminar());
    this.input.keyboard.on("keydown-P", () => this.alternarPausa());
    this.input.on("pointerdown", () => this.nova());

    for (let i = 0; i < 12; i++) this.aparecer();
    this.mostrar(zona.nombre, C.texto);
  }

  alternarPausa() {
    if (this.fin) return;
    this.pausa = !this.pausa;
    if (this.pausa) {
      this.pObjs = [
        this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0).setDepth(40),
        txt(this, W / 2, H / 2 - 24, "PAUSA", C.acento, 24)
          .setOrigin(0.5, 0)
          .setDepth(41),
        txt(this, W / 2, H / 2 + 24, "P: SEGUIR     ESC: TERMINAR", C.texto)
          .setOrigin(0.5, 0)
          .setDepth(41),
      ];
    } else {
      this.pObjs.forEach((o) => o.destroy());
    }
  }

  elegir() {
    let r = Math.random() * this.zona.pesos.reduce((a, p) => a + p[1], 0);
    for (const [i, w] of this.zona.pesos) {
      if ((r -= w) < 0) return TIPOS[i];
    }
    return TIPOS[0];
  }

  crearPresa(tipo, x, y) {
    const p = this.add
      .image(x, y, Phaser.Utils.Array.GetRandom(tipo.tex))
      .setDepth(4)
      .setAlpha(0);
    p.tipo = tipo;
    p.prog = 0;
    p.nacido = false;
    p.ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
    this.tweens.add({
      targets: p,
      alpha: 1,
      duration: 300,
      onComplete: () => {
        p.nacido = true;
      },
    });
    this.presas.push(p);
  }

  aparecer(tipo) {
    let x, y;
    for (let i = 0; i < 6; i++) {
      x = Phaser.Math.Between(AREA.x1, AREA.x2);
      y = Phaser.Math.Between(AREA.y1, AREA.y2);
      if (Math.hypot(x - this.hx, y - this.hy) > this.R() + 40) break;
    }
    this.crearPresa(tipo || this.elegir(), x, y);
  }

  R() {
    return 56 + E.niveles.radio * 12 + this.r;
  }

  mostrar(texto, color) {
    const t = txt(this, W / 2, 84, texto, color, 16)
      .setOrigin(0.5, 0)
      .setDepth(20)
      .setStroke("#000000", 4);
    this.tweens.add({
      targets: t,
      alpha: 0,
      delay: 1500,
      duration: 600,
      onComplete: () => t.destroy(),
    });
  }

  chispas(x, y, color, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Phaser.Math.Between(16, 40);
      const q = this.add.rectangle(x, y, 4, 4, color).setDepth(9);
      this.tweens.add({
        targets: q,
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        alpha: 0,
        duration: Phaser.Math.Between(300, 520),
        onComplete: () => q.destroy(),
      });
    }
  }

  capturar(p) {
    const tipo = p.tipo;
    const st = E.stats;
    this.combo++;
    this.runCombo = Math.max(this.runCombo, this.combo);
    this.tCombo = 2.5 + E.niveles.combo * 0.5;
    st.capturas++;
    this.runCaps++;
    if (st[tipo.id] !== undefined) st[tipo.id]++;
    st.comboMax = Math.max(st.comboMax, this.combo);

    const m =
      mult() *
      (1 + Math.min(this.combo, 20) * 0.05) *
      (this.t < this.buffHasta ? 3 : 1);
    let ganado = tipo.masa * m;
    if (tipo.cometa) {
      st.cometas++;
      ganado = (E.totalVida * 0.02 + 20) * m;
      this.buffHasta = this.t + 8 + E.niveles.cometa * 1.5;
      this.mostrar("COMETA! MASA X3", C.acento);
      sfx.cometa();
      this.chispas(p.x, p.y, C.acento, 14);
    } else if (tipo.masa >= 250) {
      sfx.grande();
    } else if (this.t - this.pitidoT > 0.06) {
      this.pitidoT = this.t;
      sfx.captura(this.combo, tipo.tam);
    }
    if (tipo.masa >= 250) this.cameras.main.shake(120, 0.004);
    this.runMasa += ganado;
    this.chispas(p.x, p.y, C.azul, tipo.masa >= 40 ? 12 : 6);

    const f = txt(this, p.x, p.y, "+" + formato(ganado), C.acento)
      .setDepth(9)
      .setStroke("#000000", 3);
    this.tweens.add({
      targets: f,
      y: f.y - 24,
      alpha: 0,
      duration: 600,
      onComplete: () => f.destroy(),
    });
    p.destroy();
    revisar();
  }

  golpe(p) {
    const perdida = this.runMasa * 0.15 * 0.75 ** E.niveles.escudo;
    this.runMasa -= perdida;
    this.combo = 0;
    this.runHits++;
    E.stats.golpes++;
    this.aturdidoHasta = this.t + 2;
    this.cameras.main.shake(250, 0.01);
    this.mostrar("NEUTRON! -" + formato(perdida), C.rojo);
    sfx.golpe();
    this.chispas(p.x, p.y, C.rojo, 14);
    p.destroy();
    revisar();
  }

  dash(ax, ay) {
    const n = E.niveles.dash;
    if (!n || this.t < this.cdDash) return;
    let dx = ax,
      dy = ay;
    if (!dx && !dy) {
      dx = this.vx;
      dy = this.vy;
    }
    if (!dx && !dy) dx = 1;
    const len = Math.hypot(dx, dy);
    this.vx += (dx / len) * (700 + n * 100);
    this.vy += (dy / len) * (700 + n * 100);
    this.cdDash = this.t + Math.max(2, 6.5 - n * 0.9);
    E.stats.dashes++;
    sfx.dash();
    this.chispas(this.hx, this.hy, C.azul, 10);
    revisar();
  }

  nova() {
    const n = E.niveles.nova;
    if (!n || this.fin || this.pausa || this.t < this.cdNova) return;
    this.cdNova = this.t + Math.max(5, 14 - n);
    E.stats.novas++;
    this.aturdidoHasta = 0;
    const R = this.R() * 1.7;
    const anillo = this.add
      .circle(this.hx, this.hy, 8)
      .setStrokeStyle(4, C.azul)
      .setDepth(9);
    const o = { r: 8 };
    this.tweens.add({
      targets: o,
      r: R,
      duration: 450,
      onUpdate: () => {
        anillo.setRadius(o.r);
        anillo.setAlpha(1 - o.r / R);
      },
      onComplete: () => anillo.destroy(),
    });
    for (const p of this.presas) {
      const d = Math.hypot(p.x - this.hx, p.y - this.hy);
      if (d > R) continue;
      if (p.tipo.peligro) {
        const a = Math.atan2(p.y - this.hy, p.x - this.hx);
        p.x = Phaser.Math.Clamp(p.x + Math.cos(a) * 180, AREA.x1, AREA.x2);
        p.y = Phaser.Math.Clamp(p.y + Math.sin(a) * 180, AREA.y1, AREA.y2);
      } else if (p.tipo.tiempo) {
        p.prog += p.tipo.tiempo * (0.55 + 0.07 * n);
      }
    }
    this.cameras.main.shake(150, 0.004);
    sfx.nova();
    revisar();
  }

  terminar() {
    if (this.fin) return;
    this.fin = true;
    const st = E.stats;
    E.masa += this.runMasa;
    E.totalVida += this.runMasa;
    st.masaTotal += this.runMasa;
    st.partidas++;
    st.segundos += Math.floor(this.t);
    st.mejorRun = Math.max(st.mejorRun, this.runMasa);
    if (this.runHits === 0 && this.runCaps >= 30) st.intocables++;
    revisar();
    guardar();

    this.gfx.clear();
    this.gHud.clear();
    const d = 30;
    this.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setDepth(d);
    caja(this, W / 2 - 230, 110, 460, 300, C.acento).setDepth(d + 1);
    txt(this, W / 2, 132, "FIN DE LA PARTIDA", C.texto, 16)
      .setOrigin(0.5, 0)
      .setDepth(d + 2);
    txt(this, W / 2, 174, "+" + formato(this.runMasa) + " MASA", C.acento, 24)
      .setOrigin(0.5, 0)
      .setDepth(d + 2);
    txt(
      this,
      W / 2,
      224,
      "PRESAS " + this.runCaps + "    COMBO MAX X" + this.runCombo,
      C.texto,
    )
      .setOrigin(0.5, 0)
      .setDepth(d + 2);
    txt(this, W / 2, 250, "TOTAL " + formato(E.masa), C.azul)
      .setOrigin(0.5, 0)
      .setDepth(d + 2);
    boton(
      this,
      W / 2 - 210,
      320,
      200,
      50,
      "TIENDA",
      () => this.scene.start("Tienda"),
      { depth: d + 2, size: 16, color: C.acento, texto: C.acento },
    );
    boton(
      this,
      W / 2 + 10,
      320,
      200,
      50,
      "OTRA VEZ",
      () => this.scene.restart(),
      { depth: d + 2, size: 16 },
    );
    txt(this, W / 2, 384, "ESPACIO: TIENDA", C.gris)
      .setOrigin(0.5, 0)
      .setDepth(d + 2);
    this.input.keyboard.once("keydown-SPACE", () => this.scene.start("Tienda"));
  }

  update(time, delta) {
    if (this.fin || this.pausa) return;
    const dt = Math.min(delta, 50) / 1000;
    this.t += dt;
    if (this.t >= this.dur) return this.terminar();
    const seg = Math.ceil(this.dur - this.t);
    if (seg !== this.ultSeg) {
      this.ultSeg = seg;
      if (seg <= 5) sfx.tic();
    }

    // WASD o flechas, con inercia
    const k = this.keys;
    const ax = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    const ay = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    const acc = 760 * (1 + E.niveles.motor * 0.1);
    const roce = Math.pow(0.02, dt);
    this.vx = (this.vx + ax * acc * dt) * roce;
    this.vy = (this.vy + ay * acc * dt) * roce;
    if (
      Phaser.Input.Keyboard.JustDown(k.SPACE) ||
      Phaser.Input.Keyboard.JustDown(k.SHIFT)
    )
      this.dash(ax, ay);
    if (Phaser.Input.Keyboard.JustDown(k.E)) this.nova();
    this.hx = Phaser.Math.Clamp(this.hx + this.vx * dt, AREA.x1, AREA.x2);
    this.hy = Phaser.Math.Clamp(this.hy + this.vy * dt, AREA.y1, AREA.y2);

    const R = this.R();
    const aturdido = this.t < this.aturdidoHasta;
    this.gH.clear();
    dibujarAgujero(this.gH, this.hx, this.hy, this.r, this.zona.anillo, this.t);

    // aparecen presas
    this.espera += dt;
    if (
      this.espera >= Math.max(0.25, 0.9 - E.niveles.materia * 0.07) &&
      this.presas.length < 30 + E.niveles.materia * 4
    ) {
      this.espera = 0;
      this.aparecer();
    }
    if (this.tCometa > 0 && this.t >= this.tCometa) {
      this.tCometa = -1;
      this.crearPresa(COMETA, -20, Phaser.Math.Between(80, 480));
      this.mostrar("UN COMETA!", C.acento);
    }
    if (this.tLluvia > 0 && this.t >= this.tLluvia) {
      this.tLluvia = -1;
      for (let i = 0; i < 14; i++) this.aparecer(TIPOS[0]);
      this.mostrar("LLUVIA DE POLVO!", C.azul);
    }

    // combo: si pasa el tiempo sin capturar, se pierde
    if (this.combo > 0) {
      this.tCombo -= dt;
      if (this.tCombo <= 0) this.combo = 0;
    }

    this.moverPresas(dt, R, aturdido);
    this.textos();
  }

  moverPresas(dt, R, aturdido) {
    const g = this.gfx;
    g.clear();

    // circulo de captura punteado
    g.fillStyle(aturdido ? C.rojo : 0xffffff, aturdido ? 0.8 : 0.3);
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2 + this.t * 0.2;
      g.fillRect(
        Math.round(this.hx + Math.cos(a) * R) - 1,
        Math.round(this.hy + Math.sin(a) * R) - 1,
        2,
        2,
      );
    }

    const gravedad = 12 + E.niveles.gravedad * 6;
    const velocidad = 1 + E.niveles.succion * 0.2;

    for (const p of this.presas) {
      const t = p.tipo;
      const dx = this.hx - p.x;
      const dy = this.hy - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;

      if (t.cometa) {
        p.x += t.vel * dt;
        if (p.x > AREA.x2 + 40) p.destroy();
      } else {
        p.ang += Phaser.Math.FloatBetween(-3, 3) * dt;
        p.x += Math.cos(p.ang) * t.vel * dt;
        p.y += Math.sin(p.ang) * t.vel * dt;

        if (t.peligro) {
          p.x += ux * 28 * dt;
          p.y += uy * 28 * dt;
        } else if (dist < R * 1.8) {
          const pull =
            gravedad * (1 - dist / (R * 1.8)) - (dist < R ? t.huye : 0);
          p.x += ux * pull * dt;
          p.y += uy * pull * dt;
        }

        if (p.x < AREA.x1 || p.x > AREA.x2) {
          p.ang = Math.PI - p.ang;
          p.x = Phaser.Math.Clamp(p.x, AREA.x1, AREA.x2);
        }
        if (p.y < AREA.y1 || p.y > AREA.y2) {
          p.ang = -p.ang;
          p.y = Phaser.Math.Clamp(p.y, AREA.y1, AREA.y2);
        }
      }
      if (!p.active) continue;

      if (t.peligro) {
        if (this.t % 0.5 < 0.25) p.setTint(0xffaaaa);
        else p.clearTint();
        if (dist < this.r + t.tam / 2) this.golpe(p);
        continue;
      }

      // captura: se llena dentro del circulo y se vacia si se escapa
      if (!aturdido && dist < R) {
        p.prog += dt * velocidad;
        g.lineStyle(2, 0xffffff, 0.3);
        g.lineBetween(this.hx, this.hy, p.x, p.y);
      } else {
        p.prog = Math.max(0, p.prog - dt * 1.5);
      }
      const frac = p.prog / t.tiempo;
      if (p.nacido) p.setAlpha(1 - Math.min(frac, 1) * 0.5);
      if (frac > 0) {
        g.lineStyle(2, C.azul, 1);
        g.beginPath();
        g.arc(
          p.x,
          p.y,
          t.tam / 2 + 5,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Math.min(frac, 1),
        );
        g.strokePath();
      }
      if (frac >= 1) this.capturar(p);
    }
    this.presas = this.presas.filter((p) => p.active);

    // barra de tiempo
    const h = this.gHud;
    h.clear();
    h.fillStyle(C.borde, 1);
    h.fillRect(0, 0, W, 4);
    h.fillStyle(this.dur - this.t < 5 ? C.rojo : C.azul, 1);
    h.fillRect(0, 0, W * (1 - this.t / this.dur), 4);
  }

  textos() {
    this.tMasa.setText("+" + formato(this.runMasa));
    this.tCombo2.setText(this.combo > 1 ? "COMBO X" + this.combo : "");
    this.tTiempo.setText(Math.ceil(this.dur - this.t) + "S");
    this.tBonus.setText(
      this.t < this.buffHasta
        ? "X3 " + Math.ceil(this.buffHasta - this.t) + "S"
        : "",
    );
    this.hab.forEach((h) => {
      const listo = this.t >= (h.id === "dash" ? this.cdDash : this.cdNova);
      const total =
        h.id === "dash"
          ? Math.max(2, 6.5 - E.niveles.dash * 0.9)
          : Math.max(5, 14 - E.niveles.nova);
      const resto = (h.id === "dash" ? this.cdDash : this.cdNova) - this.t;
      h.ov.setScale(1, listo ? 0 : Math.min(1, resto / total));
    });
  }
}

// avisos de logros: escena superpuesta que persiste entre escenas
class Toasts extends Phaser.Scene {
  constructor() {
    super("Toasts");
  }

  create() {
    this.activo = false;
  }

  update() {
    if (!this.activo && colaLogros.length) this.mostrar(colaLogros.shift());
  }

  mostrar(l) {
    this.activo = true;
    sfx.logro();
    const c = this.add.container(W + 10, 56).setDepth(1000);
    c.add([
      this.add
        .rectangle(0, 0, 310, 68, C.panel2)
        .setOrigin(0)
        .setStrokeStyle(2, C.acento),
      this.add.image(36, 34, "i_trofeo"),
      txt(this, 66, 10, "LOGRO DESBLOQUEADO", C.acento),
      txt(this, 66, 28, l.n, C.texto, 8, 236),
      txt(this, 66, 46, l.d, C.gris, 8, 236),
    ]);
    this.tweens.add({
      targets: c,
      x: W - 322,
      duration: 350,
      ease: "Back.easeOut",
      onComplete: () =>
        this.time.delayedCall(3200, () =>
          this.tweens.add({
            targets: c,
            x: W + 10,
            duration: 300,
            onComplete: () => {
              c.destroy();
              this.activo = false;
            },
          }),
        ),
    });
  }
}

// esperamos a la fuente pixel; si no carga, se usa monospace
document.fonts
  .load('8px "Press Start 2P"')
  .catch(() => {})
  .finally(() => {
    new Phaser.Game({
      type: Phaser.AUTO,
      width: W,
      height: H,
      parent: "juego",
      pixelArt: true,
      backgroundColor: hex(C.fondo),
      audio: { noAudio: true }, // el sonido lo generamos nosotros con WebAudio
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [Boot, Menu, Ajustes, Logros, Tienda, Juego, Toasts],
    });
  });
