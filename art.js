/* ============================================================
   NATIONAL BANK OF MALDERA — Vektor-Werkstatt
   Erzeugt Scheine und Münzen als SVG. Alles prozedural, damit
   es auf jeder Auflösung scharf bleibt: Guillochen, Mikroschrift,
   Rosetten, Riffelrand.
   ============================================================ */

const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

/* ---------- Kurvenbausteine ---------- */

/** Guillochen-Rosette: r(t) = R + amp·cos(k·t), leicht gestaucht. */
function rosette(cx, cy, R, k, amp, rot = 0, squash = 1, steps = 480) {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2 + rot;
    const r = R + amp * Math.cos(k * a);
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a) * squash;
    d += (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
  }
  return d + 'Z';
}

/** Epizykloide — die typische ineinandergreifende Banknotenkurve. */
function spiro(cx, cy, R, r, d0, rot = 0, squash = 1, steps = 900) {
  let d = '';
  const k = (R - r) / r;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 * 6 + rot;
    const x = cx + (R - r) * Math.cos(t) + d0 * Math.cos(k * t);
    const y = cy + ((R - r) * Math.sin(t) - d0 * Math.sin(k * t)) * squash;
    d += (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
  }
  return d;
}

/** Wellenraster als Hintergrundfeld. */
function waveField(x0, y0, w, h, lines, amp, freq, phase = 0) {
  let d = '';
  for (let l = 0; l < lines; l++) {
    const y = y0 + (h * l) / (lines - 1);
    const ph = phase + l * 0.38;
    for (let i = 0; i <= 90; i++) {
      const x = x0 + (w * i) / 90;
      const yy = y + Math.sin((i / 90) * Math.PI * 2 * freq + ph) * amp
                   + Math.sin((i / 90) * Math.PI * 2 * freq * 2.7 + ph * 1.6) * amp * 0.35;
      d += (i ? 'L' : 'M') + x.toFixed(2) + ' ' + yy.toFixed(2);
    }
  }
  return d;
}

/** Strahlenkranz aus dem Mittelpunkt. */
function rays(cx, cy, r0, r1, n, squash = 1) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    d += `M${(cx + r0 * Math.cos(a)).toFixed(2)} ${(cy + r0 * Math.sin(a) * squash).toFixed(2)}`
       + `L${(cx + r1 * Math.cos(a)).toFixed(2)} ${(cy + r1 * Math.sin(a) * squash).toFixed(2)}`;
  }
  return d;
}

/** Handschriftartiger Zug für die Unterschrift. */
function signature(x, y, w, seed = 1) {
  let d = `M${x} ${y}`, px = x;
  const rnd = mulberry(seed);
  for (let i = 0; i < 7; i++) {
    const nx = x + (w * (i + 1)) / 7;
    const c1x = px + (nx - px) * 0.35, c2x = px + (nx - px) * 0.7;
    d += `C${c1x.toFixed(1)} ${(y - 5 - rnd() * 7).toFixed(1)},`
       + `${c2x.toFixed(1)} ${(y + 4 + rnd() * 6).toFixed(1)},`
       + `${nx.toFixed(1)} ${(y - rnd() * 3).toFixed(1)}`;
    px = nx;
  }
  return d;
}

/** Eingebettete Leuchtfasern — kurze Striche, zufällig über die Fläche gestreut. */
function uvFibers(w, h, seed, n = 150) {
  const rnd = mulberry(seed * 977 + 3);
  const cols = ['#7cff6b', '#5cf0ff', '#ff7ce8', '#fff36b'];
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h;
    const a = rnd() * Math.PI, len = 2.5 + rnd() * 7;
    const c = cols[(rnd() * cols.length) | 0];
    s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}`
       + `q${(Math.cos(a) * len / 2).toFixed(1)} ${(Math.sin(a) * len / 2 - 1.4).toFixed(1)} `
       + `${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len).toFixed(1)}" `
       + `stroke="${c}" stroke-width=".55" fill="none" opacity="${(.45 + rnd() * .55).toFixed(2)}"/>`;
  }
  return s;
}

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================================================
   SCHEIN
   viewBox 0 0 400 200 — klassisches 2:1-Banknotenformat
   ============================================================ */

function buildNote(n) {
  const id = 'n' + n.v;                       // eindeutige Präfixe für defs
  const ink = n.ink, paper = n.paper, tint = n.tint;
  const W = 400, H = 200;
  const rnd = mulberry(n.v);

  /* -- Guillochen-Hintergrund -- */
  let bg = '';
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    bg += `<path d="${spiro(300, 100, 62 - t * 4, 17 + t * 1.4, 34 - t * 9, t * 0.22, 0.86)}"/>`;
  }
  let bgL = '';
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    bgL += `<path d="${rosette(78, 100, 30 + t * 26, 9, 7 + t * 4, t * 0.3, 0.92)}"/>`;
  }

  /* -- Wertzahl-Ecken -- */
  const corner = (x, y, anchor, size) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" class="dn" font-size="${size}">${n.v}</text>`;

  /* -- Mikroschrift am Rand -- */
  const micro = ('NATIONALBANKVONMALDERA·' + n.v + 'NM·').repeat(14);

  /* -- Seriennummer -- */
  const serial = n.serial;

  return `
<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" class="note-svg" role="img"
     aria-label="${n.v} Neue Mark, Serie ${esc(n.name)}">
  <defs>
    <linearGradient id="${id}pap" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0"   stop-color="${paper}"/>
      <stop offset=".45" stop-color="${shade(paper, 1.03)}"/>
      <stop offset="1"   stop-color="${shade(paper, .93)}"/>
    </linearGradient>
    <radialGradient id="${id}vig" cx=".5" cy=".5" r=".72">
      <stop offset=".55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1"   stop-color="${ink}" stop-opacity=".16"/>
    </radialGradient>
    <linearGradient id="${id}ovi" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${tint}"/><stop offset=".5" stop-color="${ink}"/>
      <stop offset="1" stop-color="${tint}"/>
    </linearGradient>
    <clipPath id="${id}clip"><rect width="${W}" height="${H}" rx="7"/></clipPath>
    <path id="${id}mpTop" d="M14 9 H386"/>
    <path id="${id}mpBot" d="M14 193 H386"/>
    <path id="${id}arc"   d="M78 100 m-42 0 a42 42 0 0 1 84 0"/>
  </defs>

  <g clip-path="url(#${id}clip)">
    <rect width="${W}" height="${H}" fill="url(#${id}pap)"/>

    <!-- Wellenraster über die ganze Fläche -->
    <path d="${waveField(-10, 16, 420, 168, 30, 3.4, 3.2, n.v)}"
          fill="none" stroke="${tint}" stroke-width=".28" opacity=".5"/>

    <!-- Guillochen rechts und links -->
    <g fill="none" stroke="${ink}" stroke-width=".26" opacity=".4">${bg}</g>
    <g fill="none" stroke="${tint}" stroke-width=".3"  opacity=".65">${bgL}</g>

    <!-- Wasserzeichen-Feld -->
    <g opacity=".2">
      <path d="${rosette(196, 104, 30, 7, 8, .4, .95)}" fill="none" stroke="${ink}" stroke-width=".5"/>
      <path d="${rays(196, 104, 8, 27, 48, .95)}" fill="none" stroke="${ink}" stroke-width=".3"/>
      <text x="196" y="112" text-anchor="middle" class="wm">M</text>
    </g>

    <!-- Wappenmedaillon links -->
    <g>
      <circle cx="78" cy="100" r="45" fill="${shade(paper, .97)}" opacity=".55"/>
      <path d="${rays(78, 100, 12, 42, 72)}" fill="none" stroke="${ink}" stroke-width=".3" opacity=".55"/>
      <path d="${rosette(78, 100, 34, 7, 6, 0)}" fill="none" stroke="${ink}" stroke-width=".7" opacity=".9"/>
      <path d="${rosette(78, 100, 26, 5, 5, .5)}" fill="none" stroke="${ink}" stroke-width=".5" opacity=".8"/>
      <path d="${star(78, 100, 20, 8.5, 7)}" fill="${ink}" opacity=".88"/>
      <circle cx="78" cy="100" r="45" fill="none" stroke="${ink}" stroke-width="1.1" opacity=".9"/>
      <circle cx="78" cy="100" r="47.5" fill="none" stroke="${ink}" stroke-width=".4" opacity=".6"/>
      <text class="crestTxt" fill="${ink}">
        <textPath href="#${id}arc" startOffset="50%" text-anchor="middle">MALDERA</textPath>
      </text>
    </g>

    <!-- Kopfzeile -->
    <text x="140" y="30" class="bank">NATIONALBANK VON MALDERA</text>
    <text x="140" y="41" class="sub">BANCA NAZIONALE · ${n.year}</text>

    <!-- große Wertzahl -->
    <text x="386" y="86" text-anchor="end" class="big" fill="url(#${id}ovi)">${n.v}</text>
    <text x="386" y="86" text-anchor="end" class="bigOut">${n.v}</text>
    <text x="386" y="103" text-anchor="end" class="unit">NEUE MARK</text>

    <!-- Wert in Worten -->
    <text x="140" y="163" class="words">${esc(n.words)}</text>
    <text x="140" y="176" class="sub2">NEUE MARK · GESETZLICHES MUSTER</text>

    <!-- Ecken -->
    ${corner(16, 26, 'start', 13)}
    ${corner(384, 190, 'end', 13)}

    <!-- Seriennummern -->
    <text x="270" y="30" class="ser">${esc(serial)}</text>
    <text x="24" y="178" class="ser2" transform="rotate(-90 24 178)">${esc(serial)}</text>

    <!-- Unterschrift -->
    <path d="${signature(258, 172, 74, n.v)}" fill="none" stroke="${ink}"
          stroke-width="1.1" stroke-linecap="round" opacity=".85"/>
    <text x="258" y="182" class="sigCap">Der Gouverneur</text>

    <!-- Mikroschrift oben und unten -->
    <text class="micro"><textPath href="#${id}mpTop">${micro}</textPath></text>
    <text class="micro"><textPath href="#${id}mpBot">${micro}</textPath></text>

    <!-- Sicherheitsfaden -->
    <rect x="${STRIP_X}" y="0" width="${STRIP_W}" height="${H}" fill="${ink}" opacity=".1"/>
    <rect x="${STRIP_X}" y="0" width="${STRIP_W}" height="${H}" fill="none"
          stroke="${ink}" stroke-width=".3" opacity=".5"/>

    <!-- Fluoreszierende Sicherheitsfasern: im Tageslicht unsichtbar,
         unter UV leuchten sie auf (CSS schaltet die Gruppe sichtbar). -->
    <g class="uvOnly">${uvFibers(W, H, n.v)}</g>
    <g class="uvOnly uvGlow">
      <path d="${rosette(196, 104, 34, 7, 9, .4, .95)}" fill="none"
            stroke="#7cff6b" stroke-width="1.1"/>
      <path d="${rays(196, 104, 12, 30, 36, .95)}" fill="none"
            stroke="#5cf0ff" stroke-width=".6"/>
      <text x="196" y="150" text-anchor="middle" class="uvTxt">${n.v} · MALDERA</text>
      <text x="78" y="103" text-anchor="middle" class="uvBig">${n.v}</text>
    </g>

    <!-- Vignette -->
    <rect width="${W}" height="${H}" fill="url(#${id}vig)"/>
  </g>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="7"
        fill="none" stroke="${ink}" stroke-width=".8" opacity=".45"/>
</svg>`;
}

/* Sicherheitsfaden-Geometrie — CSS legt die Folie exakt darüber */
const STRIP_X = 318, STRIP_W = 15;

function star(cx, cy, R, r, points) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2);
  }
  return d + 'Z';
}

/** Hex aufhellen/abdunkeln. */
function shade(hex, f) {
  const m = hex.replace('#', '');
  const v = m.length === 3 ? m.split('').map(c => c + c).join('') : m;
  const c = [0, 2, 4].map(i => Math.max(0, Math.min(255, Math.round(parseInt(v.substr(i, 2), 16) * f))));
  return '#' + c.map(x => x.toString(16).padStart(2, '0')).join('');
}

/* ============================================================
   MÜNZE
   viewBox 0 0 200 200 — kreisrund, mit Riffelrand und Relief
   ============================================================ */

function buildCoin(c) {
  const id = 'c' + c.id;
  const M = c.metal;
  const R = 92;

  /* Riffelrand */
  let reeds = '';
  const N = 108;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x0 = 100 + 86 * Math.cos(a), y0 = 100 + 86 * Math.sin(a);
    const x1 = 100 + 92 * Math.cos(a), y1 = 100 + 92 * Math.sin(a);
    reeds += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }

  /* Guillochen im Feld */
  let field = '';
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    field += `<path d="${rosette(100, 100, 30 + t * 22, 9, 5 + t * 3, t * 0.3)}"/>`;
  }

  const bi = c.bimetal
    ? `<circle cx="100" cy="100" r="62" fill="url(#${id}core)"/>
       <circle cx="100" cy="100" r="62" fill="none" stroke="${M.line}" stroke-width="1" opacity=".55"/>`
    : '';

  return `
<svg viewBox="0 0 200 200" xmlns="${NS}" class="coin-svg" role="img"
     aria-label="${c.v} ${esc(c.unit)} Münze">
  <defs>
    <linearGradient id="${id}met" x1=".15" y1="0" x2=".85" y2="1">
      <stop offset="0"   stop-color="${M.hi}"/>
      <stop offset=".28" stop-color="${M.mid}"/>
      <stop offset=".5"  stop-color="${M.lo}"/>
      <stop offset=".72" stop-color="${M.mid}"/>
      <stop offset="1"   stop-color="${M.hi}"/>
    </linearGradient>
    <linearGradient id="${id}core" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0"   stop-color="${(c.core || M).hi}"/>
      <stop offset=".45" stop-color="${(c.core || M).lo}"/>
      <stop offset="1"   stop-color="${(c.core || M).hi}"/>
    </linearGradient>
    <radialGradient id="${id}dome" cx=".38" cy=".32" r=".78">
      <stop offset="0"   stop-color="#fff" stop-opacity=".55"/>
      <stop offset=".45" stop-color="#fff" stop-opacity=".05"/>
      <stop offset=".8"  stop-color="#000" stop-opacity=".18"/>
      <stop offset="1"   stop-color="#000" stop-opacity=".42"/>
    </radialGradient>
    <path id="${id}top" d="M100 100 m-70 0 a70 70 0 0 1 140 0"/>
    <path id="${id}bot" d="M100 100 m-66 0 a66 66 0 0 0 132 0"/>
  </defs>

  <circle cx="100" cy="100" r="${R}" fill="url(#${id}met)"/>
  <path d="${reeds}" stroke="${M.line}" stroke-width="1.5" opacity=".55"/>
  <circle cx="100" cy="100" r="84" fill="none" stroke="${M.line}" stroke-width="1.6" opacity=".5"/>
  <circle cx="100" cy="100" r="80" fill="none" stroke="${M.hi}"   stroke-width=".8" opacity=".6"/>
  ${bi}

  <g fill="none" stroke="${M.line}" stroke-width=".4" opacity=".45">${field}</g>
  <path d="${rays(100, 100, 26, 56, 60)}" stroke="${M.line}" stroke-width=".35" opacity=".3" fill="none"/>

  <path d="${star(100, 100, 30, 13, 7)}" fill="${M.line}" opacity=".3"/>
  <path d="${star(100, 100, 28, 12, 7)}" fill="none" stroke="${M.hi}" stroke-width="1.2" opacity=".7"/>

  <text x="100" y="112" text-anchor="middle" class="coinV" fill="${M.line}">${c.v}</text>
  <text x="100" y="112" text-anchor="middle" class="coinVh" fill="${M.hi}">${c.v}</text>
  <text x="100" y="130" text-anchor="middle" class="coinU" fill="${M.line}">${esc(c.unit)}</text>

  <text class="coinLeg" fill="${M.line}">
    <textPath href="#${id}top" startOffset="50%" text-anchor="middle">NATIONALBANK VON MALDERA</textPath>
  </text>
  <text class="coinLeg" fill="${M.line}">
    <textPath href="#${id}bot" startOffset="50%" text-anchor="middle">${c.year} · ${esc(c.name)}</textPath>
  </text>

  <circle cx="100" cy="100" r="${R}" fill="url(#${id}dome)"/>
  <circle cx="100" cy="100" r="${R - .5}" fill="none" stroke="#fff" stroke-width="1" opacity=".28"/>

  <!-- UV-reaktive Prägung -->
  <g class="uvOnly uvGlow">
    <circle cx="100" cy="100" r="80" fill="none" stroke="#7cff6b" stroke-width="1.4"/>
    <path d="${star(100, 100, 30, 13, 7)}" fill="none" stroke="#5cf0ff" stroke-width="1.4"/>
    <text x="100" y="112" text-anchor="middle" class="uvCoin">${c.v}</text>
  </g>
</svg>`;
}

/* ---------- Rückseiten ---------- */

function buildNoteBack(n) {
  const id = 'b' + n.v, ink = n.ink, paper = n.paper, tint = n.tint;
  let web = '';
  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    web += `<path d="${spiro(200, 100, 74 - t * 6, 13 + t * 2, 40 - t * 12, t * 0.28, 0.72)}"/>`;
  }
  const micro = ('MALDERA·' + n.v + '·').repeat(20);

  return `
<svg viewBox="0 0 400 200" xmlns="${NS}" class="note-svg" aria-hidden="true">
  <defs>
    <linearGradient id="${id}pap" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${shade(paper, .97)}"/>
      <stop offset="1" stop-color="${shade(paper, .89)}"/>
    </linearGradient>
    <clipPath id="${id}clip"><rect width="400" height="200" rx="7"/></clipPath>
    <path id="${id}mp" d="M14 193 H386"/>
  </defs>
  <g clip-path="url(#${id}clip)">
    <rect width="400" height="200" fill="url(#${id}pap)"/>
    <path d="${waveField(-10, 10, 420, 180, 34, 2.6, 4.1, n.v * 3)}"
          fill="none" stroke="${tint}" stroke-width=".26" opacity=".45"/>
    <g fill="none" stroke="${ink}" stroke-width=".24" opacity=".45">${web}</g>
    <path d="${rays(200, 100, 30, 92, 96, .72)}" fill="none" stroke="${tint}"
          stroke-width=".3" opacity=".35"/>
    <path d="${rosette(200, 100, 44, 11, 9, .3, .78)}" fill="none" stroke="${ink}"
          stroke-width=".8" opacity=".7"/>
    <text x="200" y="88"  text-anchor="middle" class="bank">NATIONALBANK VON MALDERA</text>
    <text x="200" y="130" text-anchor="middle" class="bigB" fill="${ink}">${n.v}</text>
    <text x="200" y="148" text-anchor="middle" class="unit">NEUE MARK · ${esc(n.words)}</text>
    <text x="200" y="170" text-anchor="middle" class="spec">MUSTER · KEIN ZAHLUNGSMITTEL</text>
    <text class="micro"><textPath href="#${id}mp">${micro}</textPath></text>
  </g>
  <rect x=".5" y=".5" width="399" height="199" rx="7" fill="none"
        stroke="${ink}" stroke-width=".8" opacity=".45"/>
</svg>`;
}

function buildCoinBack(c) {
  const id = 'cb' + c.id, M = c.metal;
  let reeds = '';
  for (let i = 0; i < 108; i++) {
    const a = (i / 108) * Math.PI * 2;
    reeds += `M${(100 + 86 * Math.cos(a)).toFixed(1)} ${(100 + 86 * Math.sin(a)).toFixed(1)}`
           + `L${(100 + 92 * Math.cos(a)).toFixed(1)} ${(100 + 92 * Math.sin(a)).toFixed(1)}`;
  }
  let web = '';
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    web += `<path d="${spiro(100, 100, 54 - t * 3, 11 + t, 26 - t * 8, t * 0.3)}"/>`;
  }
  return `
<svg viewBox="0 0 200 200" xmlns="${NS}" class="coin-svg" aria-hidden="true">
  <defs>
    <linearGradient id="${id}met" x1=".85" y1="0" x2=".15" y2="1">
      <stop offset="0" stop-color="${M.hi}"/><stop offset=".3" stop-color="${M.mid}"/>
      <stop offset=".5" stop-color="${M.lo}"/><stop offset=".7" stop-color="${M.mid}"/>
      <stop offset="1" stop-color="${M.hi}"/>
    </linearGradient>
    <radialGradient id="${id}dome" cx=".62" cy=".3" r=".78">
      <stop offset="0" stop-color="#fff" stop-opacity=".5"/>
      <stop offset=".5" stop-color="#fff" stop-opacity=".04"/>
      <stop offset="1" stop-color="#000" stop-opacity=".4"/>
    </radialGradient>
    <path id="${id}top" d="M100 100 m-70 0 a70 70 0 0 1 140 0"/>
  </defs>
  <circle cx="100" cy="100" r="92" fill="url(#${id}met)"/>
  <path d="${reeds}" stroke="${M.line}" stroke-width="1.5" opacity=".55"/>
  <circle cx="100" cy="100" r="84" fill="none" stroke="${M.line}" stroke-width="1.6" opacity=".5"/>
  <g fill="none" stroke="${M.line}" stroke-width=".4" opacity=".5">${web}</g>
  <path d="${rosette(100, 100, 40, 9, 7, .2)}" fill="none" stroke="${M.hi}"
        stroke-width="1" opacity=".7"/>
  <text x="100" y="96" text-anchor="middle" class="coinWm" fill="${M.line}">M</text>
  <text x="100" y="126" text-anchor="middle" class="coinU" fill="${M.line}">MALDERA</text>
  <text class="coinLeg" fill="${M.line}">
    <textPath href="#${id}top" startOffset="50%" text-anchor="middle">MUSTER · KEIN ZAHLUNGSMITTEL</textPath>
  </text>
  <circle cx="100" cy="100" r="92" fill="url(#${id}dome)"/>
</svg>`;
}
