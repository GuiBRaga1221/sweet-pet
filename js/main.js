(() => {
const raiz = document.documentElement, $ = (s) => document.querySelector(s);
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- dia de hoje, sempre pelo horário do Rio
const dia = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "America/Sao_Paulo" }).format(new Date());
const hoje = String(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(dia));
for (const tr of document.querySelectorAll("tr[data-dias]")) {
  if (tr.dataset.dias.split(" ").includes(hoje)) {
    tr.classList.add("hoje");
    tr.querySelector("th").append(" (hoje)");
  }
}

// ---------- mapa do Google por cima do desenho
// Sem internet, ou num visualizador que bloqueia o Google, fica o desenho com o link.
const mapa = $(".mapa");
const GOOGLE = "https://www.google.com/maps?q=Rua%20Domingos%20Ferreira%2C%20122%2C%20Copacabana%2C%20Rio%20de%20Janeiro&z=16&hl=pt-BR&output=embed";
function ligaMapa() {
  const teste = new Image();
  teste.onload = () => {
    const f = document.createElement("iframe");
    f.title = "Mapa do Google com a localização da Sweet Pet";
    f.referrerPolicy = "no-referrer-when-downgrade";
    f.allowFullscreen = true;
    f.onload = () => setTimeout(() => f.classList.add("pronto"), 400);
    document.addEventListener("securitypolicyviolation", (e) => { if (/frame|child/.test(e.effectiveDirective)) f.remove(); });
    f.src = GOOGLE;
    mapa.append(f);
  };
  teste.src = "https://www.google.com/favicon.ico";
}
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(([i]) => { if (i.isIntersecting) { io.disconnect(); ligaMapa(); } }, { rootMargin: "900px" });
  io.observe(mapa);
} else ligaMapa();

if (calmo || !("IntersectionObserver" in window)) return;
raiz.classList.add("move");

// ---------- aparece ao descer, some ao subir
for (const h of document.querySelectorAll("h2")) {
  const fora = document.createElement("span"), dentro = document.createElement("span");
  fora.className = "mascara";
  dentro.append(...h.childNodes);
  fora.append(dentro);
  h.append(fora);
}
const revela = new IntersectionObserver((itens) => {
  for (const { target, isIntersecting, boundingClientRect: r } of itens) {
    if (isIntersecting) target.classList.add("visto");
    else if (r.top > 0) target.classList.remove("visto");
  }
}, { threshold: 0.12 });
document.querySelectorAll("h2, .adocao-foto, .gatos, .outros article, .mapa, .patas").forEach((el) => revela.observe(el));

const espia = $(".espia");
$(".cabeca").addEventListener("pointerenter", () => {
  espia.classList.remove("mexe");
  void espia.offsetWidth;
  espia.classList.add("mexe");
});

// ---------- relógio único: anda por tempo e para quando não há o que desenhar
const tarefas = new Set();
let antes = 0, rodando = false, lentos = 0, leve = false;
function quadro(t) {
  const real = Math.max(0, t - antes), dt = Math.min(real, 50) / 1000;
  antes = t;
  // aparelho que não dá conta passa a ter metade das partículas
  if (real < 200) lentos = Math.max(0, lentos + (real > 24 ? 1 : -1));
  if (lentos > 30) leve = true;
  for (const f of tarefas) if (!f(dt)) tarefas.delete(f);
  rodando = tarefas.size > 0;
  if (rodando) requestAnimationFrame(quadro);
}
const anima = (f) => {
  tarefas.add(f);
  if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); }
};
const entre = (a, b) => a + Math.random() * (b - a);

function ajusta(tela) {
  const e = Math.min(devicePixelRatio || 1, 2), w = tela.clientWidth, h = tela.clientHeight;
  const c = tela.getContext("2d");
  if (tela.width !== Math.round(w * e) || tela.height !== Math.round(h * e)) {
    tela.width = Math.round(w * e);
    tela.height = Math.round(h * e);
  }
  c.setTransform(e, 0, 0, e, 0, 0);
  return { c, w, h };
}

// ---------- bolhas de sabão: sobem, balançam e estouram
function pintaBolha(borda) {
  const s = document.createElement("canvas"), T = 160, m = T / 2, r = m - 4;
  s.width = s.height = T;
  const c = s.getContext("2d");
  const luz = (x, y, raio, cor) => {
    const g = c.createRadialGradient(x, y, 0, x, y, raio);
    g.addColorStop(0, cor);
    g.addColorStop(1, cor.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(0, 0, T, T);
  };
  c.beginPath(); c.arc(m, m, r, 0, 7); c.clip();
  luz(m * 1.5, m * 1.55, m * 0.95, "#ffa8ce70");
  luz(m * 0.45, m * 1.5, m * 0.9, "#8fd8ff78");
  luz(m * 1.45, m * 0.5, m * 0.8, "#fff0a055");
  const g = c.createRadialGradient(m, m, r * 0.62, m, m, r);
  g.addColorStop(0, "#ffffff00"); g.addColorStop(0.8, "#ffffff55"); g.addColorStop(1, "#ffffffcc");
  c.fillStyle = g; c.fillRect(0, 0, T, T);
  c.strokeStyle = borda; c.lineWidth = 3; c.beginPath(); c.arc(m, m, r - 1, 0, 7); c.stroke();
  c.strokeStyle = "#fff"; c.lineCap = "round"; c.lineWidth = 9;
  c.beginPath(); c.arc(m, m, r * 0.74, 3.55, 4.35); c.stroke();
  c.beginPath(); c.arc(m, m, r * 0.74, 4.62, 4.68); c.stroke();
  return s;
}

function Bolhas(tela, borda) {
  const sprite = pintaBolha(borda);
  let lista = [], pingos = [];
  const estoura = (b) => {
    b.fim = true;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28 + Math.random(), x = Math.cos(a), y = Math.sin(a);
      pingos.push({ x: b.x + x * b.r * 0.8, y: b.y + y * b.r * 0.8, vx: x * b.r * 2.4, vy: y * b.r * 2.4, r: 1.2 + b.r * 0.06, t: 0 });
    }
  };
  const passo = (dt) => {
    const { c, w, h } = ajusta(tela);
    c.clearRect(0, 0, w, h);
    for (const b of lista) {
      b.t += dt;
      if (b.t < 0) continue;
      b.y -= b.v * dt;
      b.x += Math.cos(b.t * b.f + b.fase) * b.balanco * dt;
      if (b.t > b.vida || b.y < b.r) { estoura(b); continue; }
      const k = 1 - (1 - Math.min(b.t / 0.35, 1)) ** 3, oscila = Math.sin(b.t * 5 + b.fase) * 0.035;
      const rx = b.r * k * (1 + oscila), ry = b.r * k * (1 - oscila);
      c.globalAlpha = k;
      c.drawImage(sprite, b.x - rx, b.y - ry, 2 * rx, 2 * ry);
    }
    c.fillStyle = borda;
    for (const p of pingos) {
      p.t += dt; p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.max(0, 1 - p.t / 0.4);
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    lista = lista.filter((b) => !b.fim);
    pingos = pingos.filter((p) => p.t < 0.4);
    return lista.length + pingos.length > 0;
  };
  return {
    total: () => lista.length,
    solta(o) {
      if (lista.length > 70) return;
      lista.push({ t: 0, vida: entre(3, 6), v: entre(60, 130), f: entre(1.2, 2.6), fase: entre(0, 6.28), balanco: entre(12, 40), ...o });
      anima(passo);
    },
    toca(x, y, folga) {
      for (const b of lista) if (!b.fim && b.t > 0 && Math.hypot(b.x - x, b.y - y) < b.r + folga) estoura(b);
    },
  };
}

// no topo, saem de trás da cabeça do gato
const telaTopo = $(".bolhas-topo"), topo = Bolhas(telaTopo, "#ffffffb0");
let relogioTopo = 0;
const soltaTopo = () => {
  if (document.hidden || topo.total() > 6) return;
  const w = telaTopo.clientWidth, h = telaTopo.clientHeight;
  topo.solta({ x: entre(0.22, 0.78) * w, y: h * 0.8, r: entre(0.018, 0.065) * w, v: entre(38, 70), vida: entre(4, 8) });
};
new IntersectionObserver(([i]) => {
  clearInterval(relogioTopo);
  if (i.isIntersecting) { soltaTopo(); relogioTopo = setInterval(soltaTopo, 1100); }
}).observe(espia);

// ao chegar no banho, uma leva sobe pela tela
const ar = Bolhas($("#bolhas"), "#64266580"), palco = $("#palco");
let ultimaLeva = -1e9;
function leva() {
  if (performance.now() - ultimaLeva < 12000) return;
  ultimaLeva = performance.now();
  const pequena = innerWidth < 640, total = (pequena ? 18 : 30) * (leve ? 0.5 : 1);
  for (let i = 0; i < total; i++) {
    const r = 7 + Math.random() ** 2 * (pequena ? 26 : 42);
    ar.solta({ t: -Math.random() * 1.8, x: Math.random() * innerWidth, y: innerHeight + r, r, v: entre(0.16, 0.3) * innerHeight, vida: entre(2, 5.5) });
  }
}
new IntersectionObserver(([i]) => {
  palco.classList.toggle("visto", i.isIntersecting);
  if (i.isIntersecting) leva();
}, { threshold: 0.3 }).observe(palco);

// encostar numa bolha estoura
const toca = (e) => {
  const folga = e.type === "pointerdown" ? 10 : 0;
  ar.toca(e.clientX, e.clientY, folga);
  if (!topo.total()) return;
  const b = telaTopo.getBoundingClientRect();
  topo.toca(e.clientX - b.left, e.clientY - b.top, folga);
};
addEventListener("pointerdown", toca, { passive: true });
addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") toca(e); }, { passive: true });

// ---------- o banho da Charlotte
const tela = $("#espuma"), botao = $("#enxaguar"), rotulo = botao.firstElementChild, recado = $("#recado");
const c = tela.getContext("2d");
if (!c) return;
raiz.classList.add("com-espuma");
const GRADE = 18, ROSTO = [0.575, 0.215];
const centro = (i) => [((i % GRADE) + 0.5) / GRADE, (Math.floor(i / GRADE) + 0.5) / GRADE];
// só contam os quadradinhos que ficam dentro da estrela
const uteis = [];
for (let i = 0; i < GRADE * GRADE; i++) if (Math.hypot(centro(i)[0] - 0.5, centro(i)[1] - 0.5) < 0.44) uteis.push(i);
let estado = "sujo", lado = 0, limpas = new Set(), ultimo = null, garante = 0;
const limpo = () => limpas.size / uteis.length;

const situacao = (e, texto, aviso) => {
  estado = e;
  rotulo.textContent = texto;
  if (aviso) recado.textContent = aviso;
  botao.setAttribute("aria-disabled", String(e === "ocupado"));
  palco.classList.toggle("ocupado", e === "ocupado");
  // enquanto há espuma ou água na foto, o dedo só faz isso: a página não rola junto
  tela.style.touchAction = e === "limpo" ? "" : "none";
};

// sorteio fixo: a espuma sai igual em toda visita
const sorteio = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const bolha = ([x, y, r]) => {
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, "#fff"); g.addColorStop(0.72, "#fbf6fc"); g.addColorStop(1, "#dcc6e2");
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
};
const apaga = (x, y, r) => {
  const g = c.createRadialGradient(x, y, r * 0.55, x, y, r);
  g.addColorStop(0, "#000"); g.addColorStop(1, "#0000");
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.globalCompositeOperation = "source-over";
  for (const i of uteis) {
    const [gx, gy] = centro(i);
    if (Math.hypot(gx * lado - x, gy * lado - y) < r) limpas.add(i);
  }
};

// bolhinha que escapa da espuma para o ar
function escapa(x, y) {
  const b = tela.getBoundingClientRect();
  ar.solta({ x: b.left + x, y: b.top + y, r: entre(4, 13), v: entre(50, 110), vida: entre(0.8, 2) });
}

function ensaboar(crescendo) {
  ({ w: lado } = ajusta(tela));
  if (!lado) return;
  c.clearRect(0, 0, lado, lado);
  tela.style.cssText = "";
  botao.style.setProperty("--limpo", 0);
  const r = sorteio(7), pts = [];
  for (let i = 0; i < 620; i++) pts.push([r() * lado, r() * lado, lado * (0.022 + r() * r() * 0.062)]);
  pts.sort((a, b) => b[2] - a[2]);
  const termina = () => {
    c.globalCompositeOperation = "destination-over";
    c.fillStyle = "#f6eef8";
    c.fillRect(0, 0, lado, lado);
    c.globalCompositeOperation = "source-over";
    // o rosto fica de fora, para já se ver que tem alguém ali
    apaga(ROSTO[0] * lado, ROSTO[1] * lado, lado * 0.2);
    limpas = new Set();
    ultimo = null;
    situacao("sujo", "Enxaguar", "Esfregue a foto para tirar a espuma dela.");
  };
  if (!crescendo) { pts.forEach(bolha); termina(); return; }

  situacao("ocupado", "Ensaboando");
  // a espuma cresce de baixo para cima
  pts.sort((a, b) => b[1] - a[1] + (b[2] - a[2]) * 3);
  const longeDoRosto = ([x, y]) => Math.hypot(x - ROSTO[0] * lado, y - ROSTO[1] * lado) > lado * 0.15;
  let t = 0, i = 0;
  anima((dt) => {
    t += dt;
    const ate = Math.min(1, t / 1.1) * pts.length;
    if (i < ate && Math.random() < dt * 14) escapa(pts[i][0], pts[i][1]);
    for (; i < ate; i++) if (longeDoRosto(pts[i])) bolha(pts[i]);
    if (i < pts.length) return true;
    termina();
    return false;
  });
}

// ---------- água, sacudida e brilhos, numa tela maior que a estrela
const telaAgua = $("#agua"), chuveiro = $(".chuveiro"), cano = $(".estrutura");
let gotas = [], soltas = [], brilhos = [];
const estrelinha = (a, r) => {
  a.beginPath();
  a.moveTo(0, -r);
  for (const [x, y] of [[r, 0], [0, r], [-r, 0], [0, -r]]) a.quadraticCurveTo(0, 0, x, y);
  a.closePath();
};
function desenhaAgua(dt) {
  const { c: a, w, h } = ajusta(telaAgua);
  a.clearRect(0, 0, w, h);
  a.lineCap = a.lineJoin = "round";
  // gotas do chuveiro: do furo até onde a água bate
  for (const g of gotas) {
    g.s += dt / 0.36;
    if (g.s < 1) continue;
    if (Math.random() < 0.5) soltas.push({ x: g.bx, y: g.by, vx: entre(-90, 90), vy: entre(-150, -30), r: entre(1.2, 3), t: 0, vida: 0.45 });
  }
  gotas = gotas.filter((g) => g.s < 1);
  const em = (g, s) => [g.ax + (g.bx - g.ax) * s, g.ay + (g.by - g.ay) * (0.72 * s + 0.28 * s * s)];
  for (const [cor, mais] of [["#4f9fd2", 2], ["#b4e4ff", 0]]) {
    a.strokeStyle = cor;
    for (const g of gotas) {
      a.lineWidth = g.r + mais;
      a.beginPath();
      a.moveTo(...em(g, Math.max(0, g.s - 0.1)));
      a.lineTo(...em(g, g.s));
      a.stroke();
    }
  }
  for (const s of soltas) {
    s.t += dt; s.vy += 620 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    a.globalAlpha = Math.max(0, 1 - (s.t / s.vida) ** 2);
    a.fillStyle = "#4f9fd2"; a.beginPath(); a.arc(s.x, s.y, s.r + 1, 0, 7); a.fill();
    a.fillStyle = "#b4e4ff"; a.beginPath(); a.arc(s.x, s.y, s.r, 0, 7); a.fill();
  }
  soltas = soltas.filter((s) => s.t < s.vida);
  a.globalAlpha = 1;
  a.lineWidth = 4; a.strokeStyle = "#5b2a63"; a.fillStyle = "#ffd21f";
  for (const b of brilhos) {
    b.t += dt;
    const p = b.t / 0.9, k = Math.sin(Math.max(0, Math.min(p, 1)) * Math.PI);
    if (k < 0.05) continue;
    a.save();
    a.translate(b.x, b.y);
    a.rotate(p * 0.9);
    estrelinha(a, b.r * k);
    a.stroke();
    a.fill();
    a.restore();
  }
  brilhos = brilhos.filter((b) => b.t < 0.9);
  return gotas.length + soltas.length + brilhos.length > 0;
}

// cachorro molhado se sacode: a moldura treme e voa água para todo lado
function sacudida() {
  const L = palco.clientWidth, m = L * 0.75;
  palco.classList.remove("sacode");
  void palco.offsetWidth;
  palco.classList.add("sacode");
  setTimeout(() => palco.classList.remove("sacode"), 800);
  for (let i = 0; i < (leve ? 30 : 64); i++) {
    const g = Math.random() * 6.28, v = entre(0.5, 1.5) * L;
    soltas.push({ x: m + Math.cos(g) * L * 0.4, y: m + Math.sin(g) * L * 0.4, vx: Math.cos(g) * v, vy: Math.sin(g) * v - L * 0.3, r: entre(2, 5), t: 0, vida: entre(0.4, 0.8) });
  }
  for (let i = 0; i < 9; i++) {
    const g = (i / 9) * 6.28 + entre(-0.2, 0.2), d = entre(0.42, 0.56) * L;
    brilhos.push({ x: m + Math.cos(g) * d, y: m + Math.sin(g) * d, r: entre(0.035, 0.07) * L, t: -0.45 - i * 0.07 });
  }
  anima(desenhaAgua);
}

function limpou() {
  clearTimeout(garante);
  if (estado === "limpo") return;
  tela.style.visibility = "hidden";
  botao.style.setProperty("--limpo", 0);
  situacao("limpo", "Ensaboar de novo", "Prontinho, limpinha!");
  sacudida();
}

// o que sobrou da espuma some antes da sacudida
function some() {
  let t = 0;
  anima((dt) => {
    t += dt;
    tela.style.opacity = Math.max(0, 1 - t / 0.3);
    if (t < 0.3) return true;
    limpou();
    return false;
  });
}

function recolhe() {
  for (const a of chuveiro.getAnimations()) a.cancel();
  chuveiro.style.visibility = "";
  cano.style.transform = "";
}

function enxaguar() {
  situacao("ocupado", "Enxaguando");
  const L = palco.clientWidth, folga = L * 0.25, DURA = 2.5, k = (L * 0.56) / 260;
  // boca do chuveiro no desenho: centro (88, 97) num quadro de 260 por 330
  const bocaX = L * 0.52 + 88 * k, bocaY = -L * 0.04 + 97 * k;
  chuveiro.style.visibility = "visible";
  chuveiro.animate([{ transform: "translateX(70%) rotate(16deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 620, easing: "cubic-bezier(.34,1.45,.5,1)" });
  let t = -0.5, sobra = 0, escorridos = [];
  anima((dt) => {
    t += dt;
    if (t < 0) return true;
    const p = Math.min(t / DURA, 1);
    // a água varre a foto de cima para baixo, de um lado para o outro
    const ax = 0.5 + 0.34 * Math.sin(p * 16.3 + 0.6), ay = 0.1 + 0.84 * p;
    cano.style.transform = `rotate(${(0.5 - ax) * 5}deg)`;
    for (sobra += dt * (leve ? 110 : 230); sobra > 1; sobra--) {
      const u = entre(-56, 56) * k;
      gotas.push({ ax: folga + bocaX + u * 0.79, ay: folga + bocaY + u * 0.62, bx: folga + (ax + entre(-0.13, 0.13)) * L, by: folga + (ay + entre(-0.09, 0.09)) * L, r: entre(2, 4.5), s: Math.random() * 0.1 });
    }
    anima(desenhaAgua);
    if (t > 0.3) {
      const x = (ax - 0.03) * L, y = (ay - 0.03) * L;
      apaga(x, y, lado * 0.17);
      if (Math.random() < dt * 14) escorridos.push({ x: x + entre(-0.15, 0.15) * lado, y, v: entre(0.35, 0.8) * lado, r: entre(0.025, 0.05) * lado });
      for (const e of escorridos) { e.y += e.v * dt; apaga(e.x + Math.sin(e.y * 0.05) * 4, e.y, e.r); }
      escorridos = escorridos.filter((e) => e.y < lado);
      if (Math.random() < dt * 8) escapa(x, y);
      botao.style.setProperty("--limpo", limpo());
    }
    if (p < 1) return true;
    some();
    chuveiro.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(70%) rotate(14deg)", opacity: 0 }], { duration: 480, delay: 120, easing: "cubic-bezier(.6,-.3,.8,.5)", fill: "forwards" }).onfinish = recolhe;
    return false;
  });
  // termina mesmo se o navegador pausar as animações
  garante = setTimeout(() => { limpou(); recolhe(); }, 6000);
}

let ultimaBolhinha = 0;
function esfregar(ev) {
  if (estado !== "sujo" || (ev.pointerType !== "mouse" && !ev.isPrimary)) return;
  const b = tela.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, raio = lado * 0.105;
  const de = ultimo || [x, y], passos = Math.max(1, Math.ceil(Math.hypot(x - de[0], y - de[1]) / (raio * 0.4)));
  for (let i = 1; i <= passos; i++) apaga(de[0] + ((x - de[0]) * i) / passos, de[1] + ((y - de[1]) * i) / passos, raio);
  ultimo = [x, y];
  if (ev.timeStamp - ultimaBolhinha > 70) { ultimaBolhinha = ev.timeStamp; escapa(x, y); }
  botao.style.setProperty("--limpo", limpo());
  if (limpo() > 0.93) {
    situacao("ocupado", "Enxaguar");
    garante = setTimeout(limpou, 1500);
    some();
  }
}
const solta = () => { ultimo = null; };
tela.addEventListener("pointermove", esfregar);
tela.addEventListener("pointerdown", (ev) => { solta(); esfregar(ev); });
for (const t of ["pointerleave", "pointerup", "pointercancel"]) tela.addEventListener(t, solta);
botao.addEventListener("click", () => {
  if (estado === "sujo") enxaguar();
  else if (estado === "limpo") ensaboar(true);
});

let largura = 0;
new ResizeObserver(() => {
  if (tela.clientWidth === largura) return;
  largura = tela.clientWidth;
  if (estado === "sujo") ensaboar();
}).observe(tela);
})();
