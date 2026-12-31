/* ============================================================
   💙 ГОЛУБЫЕ ГЛАЗА — ОПТИМИЗИРОВАННЫЙ ASCII-ШЕЙДЕР ДЛЯ ТЕЛЕФОНА
   ============================================================ */

(function () {
  'use strict';

  const App = window.LoveApp;
  const clamp = App.clamp;
  const safeExp = App.safeExp;
  const safePow = App.safePow;
  const safeCbrt = App.safeCbrt;
  const safeSqrt = App.safeSqrt;
  const safeDiv = App.safeDiv;

  const blueEyesScreen = document.getElementById('blueEyesScreen');
  const blueEyesBack = document.getElementById('blueEyesBack');
  const blueAsciiCanvas = document.getElementById('blueAsciiCanvas');
  const bac = blueAsciiCanvas.getContext('2d', { alpha: false });
  const blueMusic = document.getElementById('blueMusic');

  const blueProgressFill = document.getElementById('blueProgressFill');
  const blueTimeText = document.getElementById('blueTimeText');
  const blueSkipBtn = document.getElementById('blueSkipBtn');
  const blueFinalScreen = document.getElementById('blueFinalScreen');
  const blueFinalHomeBtn = document.getElementById('blueFinalHomeBtn');
  const blueFinalReplayBtn = document.getElementById('blueFinalReplayBtn');

  const T_OPEN = 0.9;
  const T_OPEN_D = 2.4;
  const T_BLINK = 4.0;
  const T_BLINK2 = 11.0;
  const T_BLINK3 = 18.0;
  const T_Z0 = 10.0;
  const T_ZD = 38.0;
  const ZEND = 14.0;
  const T_SPACE = 55.4;
  const T_HEART = 14.0;
  const T_HEART_D = 26.0;
  const T_FINAL_SCREEN = 48.0;

  const WO = 0.78;
  const HU = 0.30, HL = 0.20;
  const RI = 0.27;
  const RP0 = 0.098;
  const GS0 = 0.085;

  const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  const NR = RAMP.length - 1;
  const CIDX = {};
  for (let i = 0; i < RAMP.length; i++) CIDX[RAMP[i]] = i;

  // Кэш CSS-строк цветов (избавляет от тысяч string-аллокаций в каждом кадре)
  const COLOR_STR = new Array(24 * 24 * 24);
  function getRgbStr(R, G, B) {
    const key = (R * 576) + (G * 24) + B;
    let str = COLOR_STR[key];
    if (!str) {
      str = `rgb(${(R * 255 / 23) | 0},${(G * 255 / 23) | 0},${(B * 255 / 23) | 0})`;
      COLOR_STR[key] = str;
    }
    return str;
  }

  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const rng = makeRng(5);

  function ss(a, b, x) {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function ease(t) {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  }
  function zp(t) {
    return ease((t - T_Z0) / T_ZD);
  }
  function mix(a, b, k) {
    return a + (b - a) * k;
  }

  let CWp, CHp, ROWSp, COLSp, Wp, Hp, GWp, GHp, offX = 0, offY = 0;
  let Xg, Yg, XCg, YCg, HSCg;
  const ASPECT = 1.40;
  const SS = (App.isSmallScreen || App.isLowPower) ? 1 : 2;
  const TARGET_FRAME_MS = (App.isSmallScreen || App.isLowPower) ? 40 : 33;

  // Многократно используемые буферы
  let imgR, imgG, imgB, pmcArr, solidArr, cellR, cellG, cellB, idxArr, qArr;
  let bloomPasses = [];

  function initAscii(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const minDim = Math.min(w, h);
    const fontSize = Math.max(7, Math.min(11, Math.round(minDim / 78)));
    CWp = fontSize * 0.62;
    CHp = fontSize * 1.12;

    const maxCols = Math.floor((w - 8) / CWp);
    const maxRows = Math.floor((h - 8) / CHp);
    let cols = maxCols;
    let rows = Math.round(cols / ASPECT);
    if (rows > maxRows) {
      rows = maxRows;
      cols = Math.round(rows * ASPECT);
    }
    cols = Math.max(20, cols - (cols % 2));
    rows = Math.max(14, rows - (rows % 2));

    COLSp = cols;
    ROWSp = rows;
    Wp = COLSp * CWp;
    Hp = ROWSp * CHp;
    GWp = COLSp * SS;
    GHp = ROWSp * SS;

    offX = Math.max(0, (w - Wp) / 2);
    offY = Math.max(0, (h - Hp) / 2);

    Xg = new Float32Array(GWp);
    Yg = new Float32Array(GHp);
    for (let i = 0; i < GWp; i++) {
      Xg[i] = ((i + 0.5) * (CWp / SS) - Wp / 2) / Hp;
    }
    for (let j = 0; j < GHp; j++) {
      Yg[j] = ((j + 0.5) * (CHp / SS) - Hp / 2) / Hp;
    }

    XCg = new Float32Array(COLSp);
    YCg = new Float32Array(ROWSp);
    for (let c = 0; c < COLSp; c++) XCg[c] = ((c + 0.5) * CWp - Wp / 2) / Hp;
    for (let r = 0; r < ROWSp; r++) YCg[r] = ((r + 0.5) * CHp - Hp / 2) / Hp;

    HSCg = new Float32Array(COLSp * ROWSp);
    for (let r = 0; r < ROWSp; r++) {
      for (let c = 0; c < COLSp; c++) {
        const hh = ((r * 73856093) ^ (c * 19349663) ^ 0x5bd1e995) >>> 0;
        HSCg[r * COLSp + c] = (hh % 1009) / 1009;
      }
    }

    imgR = new Float32Array(GWp * GHp);
    imgG = new Float32Array(GWp * GHp);
    imgB = new Float32Array(GWp * GHp);
    pmcArr = new Float32Array(COLSp * ROWSp);
    solidArr = new Uint8Array(COLSp * ROWSp);
    cellR = new Float32Array(COLSp * ROWSp);
    cellG = new Float32Array(COLSp * ROWSp);
    cellB = new Float32Array(COLSp * ROWSp);
    idxArr = new Int32Array(COLSp * ROWSp);
    qArr = new Int16Array(COLSp * ROWSp * 3);

    bloomPasses = [2, 4].map(step => {
      const nw = Math.floor(GWp / step);
      const nh = Math.floor(GHp / step);
      return {
        step, nw, nh,
        wgt: step === 2 ? 0.40 : 0.30,
        sr: new Float32Array(Math.max(1, nw * nh)),
        sg: new Float32Array(Math.max(1, nw * nh)),
        sb: new Float32Array(Math.max(1, nw * nh)),
        br: new Float32Array(Math.max(1, nw * nh)),
        bg: new Float32Array(Math.max(1, nw * nh)),
        bb: new Float32Array(Math.max(1, nw * nh))
      };
    });

    blueAsciiCanvas.width = Math.round(w * dpr);
    blueAsciiCanvas.height = Math.round(h * dpr);
    blueAsciiCanvas.style.width = w + 'px';
    blueAsciiCanvas.style.height = h + 'px';
    bac.setTransform(dpr, 0, 0, dpr, 0, 0);
    bac.font = `bold ${fontSize}px "Courier New", Consolas, monospace`;
    bac.textAlign = 'center';
    bac.textBaseline = 'middle';
  }

  function tex2d(n, grids) {
    const out = new Float32Array(n * n);
    let amp = 1.0;
    for (const g of grids) {
      const base = new Float32Array(g * g);
      for (let i = 0; i < g * g; i++) base[i] = rng();
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const gx = x * g / n;
          const gy = y * g / n;
          const x0 = Math.floor(gx) % g;
          const y0 = Math.floor(gy) % g;
          const x1 = (x0 + 1) % g;
          const y1 = (y0 + 1) % g;
          const fx = gx - Math.floor(gx);
          const fy = gy - Math.floor(gy);
          const v = base[y0 * g + x0] * (1 - fx) * (1 - fy) +
                    base[y0 * g + x1] * fx * (1 - fy) +
                    base[y1 * g + x0] * (1 - fx) * fy +
                    base[y1 * g + x1] * fx * fy;
          out[y * n + x] += amp * v;
        }
      }
      amp *= 0.55;
    }
    let mean = 0;
    for (let i = 0; i < out.length; i++) mean += out[i];
    mean /= out.length;
    let sq = 0;
    for (let i = 0; i < out.length; i++) { const d = out[i] - mean; sq += d * d; }
    const std = Math.sqrt(sq / out.length) + 1e-9;
    for (let i = 0; i < out.length; i++) out[i] = clamp(0.5 + (out[i] - mean) / (std * 4), 0, 1);
    return { data: out, n };
  }

  function bil(tex, u, v) {
    const n = tex.n, d = tex.data;
    const u0 = Math.floor(u), v0 = Math.floor(v);
    const fu = u - u0, fv = v - v0;
    const i0 = ((u0 % n) + n) % n;
    const j0 = ((v0 % n) + n) % n;
    const i1 = (i0 + 1) % n;
    const j1 = (j0 + 1) % n;
    return (d[j0 * n + i0] * (1 - fu) + d[j0 * n + i1] * fu) * (1 - fv) +
           (d[j1 * n + i0] * (1 - fu) + d[j1 * n + i1] * fu) * fv;
  }

  const TS = tex2d(256, [6, 20, 64]);
  const TG = tex2d(256, [8, 24, 64]);
  const TW = new Float32Array(128 * 128);
  for (let i = 0; i < TW.length; i++) TW[i] = rng();
  const TWtex = { data: TW, n: 128 };
  const _tv = tex2d(128, [5, 12, 30]);
  const TV = { data: new Float32Array(_tv.data.length), n: _tv.n };
  for (let i = 0; i < TV.data.length; i++) TV.data[i] = 1 - Math.abs(2 * _tv.data[i] - 1);
  const _tv2 = tex2d(128, [3, 7, 16]);
  const TV2 = { data: new Float32Array(_tv2.data.length), n: _tv2.n };
  for (let i = 0; i < TV2.data.length; i++) TV2.data[i] = 1 - Math.abs(2 * _tv2.data[i] - 1);

  function noise1d(n, g) {
    const base = new Float32Array(g);
    for (let i = 0; i < g; i++) base[i] = rng();
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const idx = i * g / n;
      const i0 = Math.floor(idx) % g;
      const i1 = (i0 + 1) % g;
      const f = idx - Math.floor(idx);
      const ff = f * f * (3 - 2 * f);
      out[i] = base[i0] * (1 - ff) + base[i1] * ff;
    }
    return out;
  }
  function normArr(a, k = 4) {
    let mean = 0;
    for (let i = 0; i < a.length; i++) mean += a[i];
    mean /= a.length;
    let sq = 0;
    for (let i = 0; i < a.length; i++) { const d = a[i] - mean; sq += d * d; }
    const std = Math.sqrt(sq / a.length) + 1e-9;
    for (let i = 0; i < a.length; i++) a[i] = clamp(0.5 + (a[i] - mean) / (std * k), 0, 1);
    return a;
  }

  const NA = 2048;
  const _a1 = noise1d(NA, 900), _a2 = noise1d(NA, 300), _a3 = noise1d(NA, 120);
  const A1 = normArr(_a1.map((v, i) => v * 0.5 + _a2[i] * 0.3 + _a3[i] * 0.2), 3);
  const _b1 = noise1d(NA, 700), _b2 = noise1d(NA, 200), _b3 = noise1d(NA, 80);
  const A2 = normArr(_b1.map((v, i) => v * 0.5 + _b2[i] * 0.3 + _b3[i] * 0.2), 3);
  const A3 = normArr(noise1d(NA, 13), 3);
  const A4 = normArr(noise1d(NA, 48), 3);

  const NS = 1400;
  const SX = new Float32Array(NS);
  const SY = new Float32Array(NS);
  const SD = new Float32Array(NS);
  const SB = new Float32Array(NS);
  const SCOL = new Float32Array(NS * 3);
  const SPH = new Float32Array(NS);
  const SF = new Float32Array(NS);
  for (let i = 0; i < NS; i++) {
    SX[i] = rng() * 2 - 1;
    SY[i] = rng() * 2 - 1;
    SD[i] = 0.06 + rng() * 0.94;
    SB[i] = 0.10 + 0.90 * Math.pow(rng(), 3.5);
    const t1 = Math.pow(rng(), 1.5);
    SCOL[i * 3] = mix(0.55, 0.85, t1);
    SCOL[i * 3 + 1] = mix(0.78, 0.90, t1);
    SCOL[i * 3 + 2] = mix(1.0, 0.95, t1);
    SPH[i] = rng() * 6.28;
    SF[i] = 1.0 + rng() * 2.5;
  }

  const GZ = [[0, 0, 0]];
  let _tc = 1.3;
  const _gr = makeRng(4);
  while (_tc < 40) {
    GZ.push([_tc, (_gr() * 2 - 1) * 0.06, (_gr() * 2 - 1) * 0.03]);
    _tc += 0.7 + _gr() * 1.2;
  }

  const _lr = makeRng(21);
  const UP_L = [];
  for (let i = 0; i < 40; i++) UP_L.push([-0.92 + 1.84 * i / 39, 0.92 + _lr() * 0.16]);
  const LO_L = [];
  for (let i = 0; i < 18; i++) LO_L.push([-0.70 + 1.40 * i / 17, 0.90 + _lr() * 0.20]);

  function blinkAt(t, tb) {
    const d = t - tb;
    if (d < 0 || d > 0.36) return 0;
    if (d < 0.09) return ease(d / 0.09);
    if (d < 0.12) return 1;
    return 1 - ease((d - 0.12) / 0.24);
  }
  function blinkC(t) {
    return Math.max(blinkAt(t, T_BLINK), blinkAt(t, T_BLINK2), blinkAt(t, T_BLINK3));
  }
  function lidOpen(t) {
    let k = ease((t - T_OPEN) / T_OPEN_D);
    k = k * (1 + 0.035 * Math.sin(Math.PI * k));
    return Math.min(1, k) * (1 - 0.985 * blinkC(t));
  }
  function gaze(t) {
    let prevX = 0, prevY = 0, curX = 0, curY = 0, te = 0;
    for (let i = 0; i < GZ.length; i++) {
      if (GZ[i][0] <= t) {
        prevX = curX; prevY = curY;
        curX = GZ[i][1]; curY = GZ[i][2];
        te = GZ[i][0];
      } else break;
    }
    const k = ease((t - te) / 0.09);
    let gx = prevX + (curX - prevX) * k + 0.003 * Math.sin(t * 1.3);
    let gy = prevY + (curY - prevY) * k + 0.002 * Math.sin(t * 1.1 + 1);
    const amp = 1 - ease((t - T_Z0) / 4.0);
    gy -= 0.03 * blinkC(t);
    return [gx * amp, gy * amp];
  }

  function lidEdgesScalar(u0, ou) {
    const s = u0 / WO;
    const wu = s < -0.12 ? 0.88 : 1.12;
    const cu = safePow(Math.max(0, 1 - safePow((s + 0.12) / wu, 2)), 0.8);
    const cl = safePow(Math.max(0, 1 - safePow(s - 0.08, 2)), 0.9);
    const vc = 0.03 * cl;
    const vl = vc + (HL * cl - vc) * (0.35 + 0.65 * ou);
    const vu = vl + (-HU * cu - vl) * ou;
    return [vu, vl, cu, cl];
  }

  // Статический 3-элементный выход без создания массивов на каждом пикселе
  const _nbOut = [0, 0, 0];
  function heartNebula(xs, ys, sz, hm, t) {
    const hx = safeDiv(xs, sz);
    const hy = safeDiv(-ys, sz);
    const nC = bil(TG, hx * 16 + 400, hy * 16 + 100);
    const nD = bil(TG, hx * 16 + 90, hy * 16 + 530);
    const nA = bil(TG, hx * 42 + 300, hy * 42 + 700 + t * 0.8);
    const nB = bil(TG, hx * 110 + 80, hy * 110 + 200);
    const wob = 1 - 0.65 * hm;
    const hxw = hx + wob * 0.40 * (nC - 0.5) + 0.05 * (nA - 0.5);
    const hyw = hy + wob * 0.40 * (nD - 0.5) + 0.05 * (nA - 0.5);
    const qc = safeDiv(safeSqrt(hxw * hxw + hyw * hyw), 0.80) - 1.0;
    const hyh = hyw + 0.12;
    const fh = safePow(hxw * hxw + hyh * hyh - 1.0, 3) - hxw * hxw * safePow(hyh, 3);
    const qh = 0.5 * safeCbrt(fh);
    const q = qc * (1 - hm) + qh * hm;
    const ins = clamp(safeDiv(-q, 0.80 - 0.35 * hm), 0, 1);
    const k = 3.0 + 2.5 * hm;
    const qc10 = clamp(q, 0, 10);
    const body = q < 0 ? 0.50 + 0.50 * safeSqrt(ins) : safeExp(-qc10 * k) * 0.50;
    const tex = 1 + (0.62 + 0.80 * nB - 1) * 0.8;
    const t3 = safePow(ins, 0.8);
    const hcolR = mix(0.10, 0.55, t3);
    const hcolG = mix(0.35, 0.85, t3);
    const hcolB = mix(0.75, 1.00, t3);
    let cr = body * tex * hcolR;
    let cg = body * tex * hcolG;
    let cb = body * tex * hcolB;

    const halo = safeExp(-qc10 * 1.6) * 0.20 * (0.5 + nA) * (q > 0 ? 1 : 0);
    cr += halo * 0.30; cg += halo * 0.55; cb += halo * 0.95;

    const rim = safeExp(-safePow((q + 0.04) / 0.14, 2));
    const rid = clamp((bil(TV, hxw * 120 + 50, hyw * 120 + 300 + t * 0.6) - 0.86) * 7, 0, 1);
    cr += rim * (0.20 + 0.9 * rid) * (0.5 + nA) * 0.35;
    cg += rim * (0.20 + 0.9 * rid) * (0.5 + nA) * 0.75;
    cb += rim * (0.20 + 0.9 * rid) * (0.5 + nA) * 1.0;
    const negQ = clamp(-q, 0, 1);
    cr += rid * negQ * 0.10;
    cg += rid * negQ * 0.30;
    cb += rid * negQ * 0.55;

    _nbOut[0] = cr; _nbOut[1] = cg; _nbOut[2] = cb;
  }

  function eyeScenePointToBuffer(p, u, v, z, ou, gx, gy, Rp, px) {
    const pm_u = u - gx;
    const pm_v = v - gy;
    const r = Math.sqrt(pm_u * pm_u + pm_v * pm_v);
    const near = z < 3.4;

    const ang01 = ((Math.atan2(pm_v, pm_u) / (2 * Math.PI)) % 1 + 1) % 1;
    const ia = (ang01 * NA) | 0;
    const rn = clamp(safeDiv(r - Rp, RI - Rp), 0, 1.3);
    const rb = rn * 14;
    const i0 = Math.floor(rb);
    const fr = rb - i0;
    const fib = 0.55 * A1[ia] + 0.45 * (A2[(ia + i0 * 131) % NA] * (1 - fr) + A2[(ia + (i0 + 1) * 131) % NA] * fr);
    const zig = Math.abs((ang01 * 34) % 1 - 0.5) * 2 - 0.5;
    const cr = 0.34 + 0.20 * (A3[ia] - 0.5) + 0.035 * zig;
    const mm = ss(-0.10, 0.22, rn - cr);
    let irR = mix(0.40, 0.02, mm);
    let irG = mix(0.75, 0.18, mm);
    let irB = mix(1.00, 0.45, mm);
    const gain = 0.45 + 1.05 * fib;
    irR *= gain; irG *= gain; irB *= gain;
    const limb = safeExp(-safePow(safeDiv(rn - cr, 0.07), 2)) * (0.2 + fib);
    irR += 0.10 * limb; irG += 0.20 * limb; irB += 0.35 * limb;
    const cry = (A4[ia] > 0.72) ? ss(0.65, 0.18, rn) : 0;
    const cryK = 1 - 0.55 * cry;
    irR *= cryK; irG *= cryK; irB *= cryK;
    const edgeK = 1 - 0.82 * ss(0.62, 1.0, rn);
    irR *= edgeK; irG *= edgeK; irB *= edgeK;
    const innerK = 0.55 + 0.45 * ss(0, 0.07, rn);
    irR *= innerK; irG *= innerK; irB *= innerK;

    let du_in = 1e9, dl_in = 1e9, s = 0, cu = 0, cl = 0, vu = 0, vl = 0, vt = 0;
    if (near) {
      s = u / WO;
      const sa = clamp(s, -1.3, 1.3);
      const wu = sa < -0.12 ? 0.88 : 1.12;
      cu = safePow(Math.max(0, 1 - safePow((sa + 0.12) / wu, 2)), 0.8);
      cl = safePow(Math.max(0, 1 - safePow(sa - 0.08, 2)), 0.9);
      vt = v + 0.055 * s;
      const vc = 0.03 * cl;
      vl = vc + (HL * cl - vc) * (0.35 + 0.65 * ou);
      vu = vl + (-HU * cu - vl) * ou;
      du_in = vt - vu;
      dl_in = vl - vt;
      const kk = 0.30 + 0.70 * ss(0, 0.16, du_in);
      irR *= kk; irG *= kk; irB *= kk;
    }

    let inR, inG, inB;
    if (near) {
      const cw = ss(0.40, 0.95, Math.abs(s));
      const sh = (0.38 + 0.62 * ss(0, 0.22, du_in)) *
                 (0.72 + 0.28 * ss(0, 0.10, dl_in)) *
                 (1 - 0.30 * cw);
      let sclR = 0.80 * sh, sclG = 0.82 * sh, sclB = 0.86 * sh;
      sclR = mix(sclR, 0.70 * sh, cw * 0.35);
      sclG = mix(sclG, 0.80 * sh, cw * 0.35);
      sclB = mix(sclB, 0.95 * sh, cw * 0.35);
      const vein = clamp((bil(TV2, u * 85 + 40, v * 85 + 70) - 0.925) * 14, 0, 1) *
                   (0.25 + 0.75 * cw) * ss(0.12, 0.32, Math.abs(pm_u));
      sclR = mix(sclR, 0.30, vein * 0.65);
      sclG = mix(sclG, 0.55, vein * 0.65);
      sclB = mix(sclB, 0.85, vein * 0.65);
      const im = clamp(safeDiv(RI - r, 1.6 * px) + 0.5, 0, 1);
      inR = mix(sclR, irR, im);
      inG = mix(sclG, irG, im);
      inB = mix(sclB, irB, im);
    } else {
      inR = irR; inG = irG; inB = irB;
    }

    const Rps = Rp * z;
    const rHere = Math.sqrt(u * u + v * v);
    const vig = 0.25 + 0.75 * ss(0, 0.30 * Rps, Rps - rHere);
    const pmMask = clamp(safeDiv(Rp - r, 1.6 * px) + 0.5, 0, 1);
    inR = mix(inR, imgR[p] * vig, pmMask);
    inG = mix(inG, imgG[p] * vig, pmMask);
    inB = mix(inB, imgB[p] * vig, pmMask);

    const fade = clamp(1 - (z - 1.6) / 2.4, 0, 1);
    if (fade > 0) {
      const dd = Math.sqrt((pm_u - 0.075) * (pm_u - 0.075) + (pm_v + 0.040) * (pm_v + 0.040));
      const win = clamp(1 - (dd - 0.030) / (1.4 * px + 0.004), 0, 1);
      const dd2 = Math.sqrt((pm_u + 0.045) * (pm_u + 0.045) + (pm_v - 0.050) * (pm_v - 0.050));
      const win2 = clamp(1 - (dd2 - 0.009) / (1.4 * px + 0.003), 0, 1) * 0.5;
      const kk = (win + win2) * fade * 1.4;
      inR = Math.min(1.2, inR + kk);
      inG = Math.min(1.2, inG + kk * 0.98);
      inB = Math.min(1.2, inB + kk * 0.95);
    }

    if (near && z < 2.6) {
      const mid = 0.5 * (vu + vl);
      const upper = vt < mid;
      const du = Math.max(vu - vt, 0);
      const dl = Math.max(vt - vl, 0);
      const dd = upper ? du : dl;
      const tx = bil(TS, u * 120 + 100, v * 120 + 100);
      let sR = 0.55 * (0.90 + 0.20 * tx);
      let sG = 0.48 * (0.90 + 0.20 * tx);
      let sB = 0.50 * (0.90 + 0.20 * tx);
      let sh = 0.50 + 0.50 * ss(0, 0.30, dd);
      sh *= 1 + 0.10 * safeExp(-safePow((v + 0.20) / 0.09, 2));
      const crPos = 0.075 + 0.03 * (1 - ou);
      sh *= 1 - 0.42 * safeExp(-safePow((du - crPos) / 0.020, 2)) * (upper ? 1 : 0);
      sh *= 1 + 0.08 * safeExp(-safePow((dl - 0.09) / 0.04, 2)) * (upper ? 0 : 1);
      sR *= sh; sG *= sh; sB *= sh;
      const lidzone = ss(crPos, crPos * 0.4, du) * (upper ? 1 : 0);
      sR = mix(sR, 0.45 * sh, lidzone * 0.5);
      sG = mix(sG, 0.42 * sh, lidzone * 0.5);
      sB = mix(sB, 0.55 * sh, lidzone * 0.5);

      const sb = clamp(1 - Math.abs(s), 0, 1);
      const eb = safeExp(-safePow((vt + 0.42 + 0.10 * s * s) / (0.040 + 0.012 * sb), 2));
      const hair = 0.55 + 0.9 * bil(TWtex, u * 90, v * 30);
      const browK = clamp(eb * hair, 0, 0.92);
      sR = mix(sR, 0.05, browK);
      sG = mix(sG, 0.08, browK);
      sB = mix(sB, 0.14, browK);

      const line = safeExp(-safePow(du / 0.010, 2)) * (upper ? 1 : 0);
      const lineK = clamp(line * (1.0 - 0.3 * ou) * 0.9, 0, 1);
      sR = mix(sR, 0.02, lineK);
      sG = mix(sG, 0.04, lineK);
      sB = mix(sB, 0.08, lineK);
      const wl = ss(0.014, 0.0, dl) * (upper ? 0 : 1);
      sR = mix(sR, 0.55, wl * 0.7);
      sG = mix(sG, 0.55, wl * 0.7);
      sB = mix(sB, 0.70, wl * 0.7);
      const gl = safeExp(-safePow((dl - 0.016) / 0.006, 2)) * (upper ? 0 : 1) * (0.35 + 0.65 * bil(TWtex, u * 60, v * 60));
      const glK = gl * 0.55 * ss(0.12, 0.5, ou);
      sR += glK; sG += glK * 0.9; sB += glK * 0.85;
      const sp_ = bil(TWtex, u * 150 + 7, v * 150 + 3) > 0.985 ? 0.35 * (0.4 + tx) * ss(0, 0.3, dd) : 0;
      sR += sp_; sG += sp_ * 0.95; sB += sp_ * 0.9;

      const m_in = clamp(safeDiv(Math.min(du_in, dl_in), 1.6 * px) + 0.5, 0, 1);
      inR = mix(sR, inR, m_in);
      inG = mix(sG, inG, m_in);
      inB = mix(sB, inB, m_in);

      const cg = safeExp(-(safePow((u + WO * 0.90) / 0.045, 2) + safePow((vt - 0.025) / 0.032, 2))) * ss(0.1, 0.5, ou);
      inR = mix(inR, 0.50, cg * 0.85);
      inG = mix(inG, 0.65, cg * 0.85);
      inB = mix(inB, 0.90, cg * 0.85);
    }

    imgR[p] = inR;
    imgG[p] = inG;
    imgB[p] = inB;
  }

  const streaks = [];
  const Sstate = { next_shoot: 1e9, comet: false };
  function resetAsciiState() {
    Sstate.next_shoot = 1e9;
    Sstate.comet = false;
    streaks.length = 0;
    for (let i = 0; i < NS; i++) SD[i] = 0.06 + rng() * 0.94;
  }

  let lastFrameTime = 0;
  let lastRenderT = 0;
  let asciiAnimId = null;
  let asciiStartT = 0;
  let blueFinalShown = false;

  function renderAscii(t, dt) {
    const prog = zp(t);
    const idle = ease(t / T_Z0);
    const z = safeExp(Math.log(ZEND) * prog) * (1 + 0.05 * idle + 0.004 * Math.sin(t * 0.9));
    const zsp = t < T_SPACE ? z : ZEND * safeExp(0.03 * (t - T_SPACE));
    const gs = Math.min(6.0, GS0 * safePow(zsp, 1.25));
    const gh = Math.min(1.15, GS0 * safePow(z, 1.25));
    const ou = lidOpen(t);
    const [gx, gy] = gaze(t);
    const Rp = RP0 * (0.76 + 0.24 * ease((t - 1.8) / 3.5)) * (1 + 0.025 * Math.sin(1.9 * t)) * (1 + 0.30 * prog);
    const Rps = Rp * z;
    const full = Rps * 0.72 > 1.03;

    const starAmt = ease((t - (T_Z0 + 1.5)) / 4.5);
    const nebAmt = ease((t - (T_Z0 + 3.5)) / 8.0);
    const imgW = GWp, imgH = GHp;

    // Обновление звёзд и метеоров
    if (starAmt > 0.003 && dt > 0) {
      const vf = 0.010 + 0.05 * prog + (t > T_SPACE ? 0.015 : 0);
      for (let i = 0; i < NS; i++) {
        SD[i] -= vf * dt;
        if (SD[i] < 0.06) {
          SD[i] += 0.94;
          SX[i] = rng() * 2 - 1;
          SY[i] = rng() * 2 - 1;
        }
      }
      if (Sstate.next_shoot > 1e8 && t > T_SPACE - 4) Sstate.next_shoot = t + 1;
      if (t > Sstate.next_shoot) {
        Sstate.next_shoot = t + 2.2 + rng() * 2.3;
        const ang = (18 + rng() * 44) * Math.PI / 180;
        const sgn = rng() < 0.5 ? -1 : 1;
        const spd = 0.7 + rng() * 0.5;
        streaks.push({
          x: rng() * 1.4 - 0.7, y: rng() * 0.3 - 0.45,
          vx: sgn * Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          life: 0.9 + rng() * 0.5, tail: 0.14 + rng() * 0.12,
          colR: 0.75, colG: 0.88, colB: 1.0, soft: false, age: 0
        });
      }
      for (let i = streaks.length - 1; i >= 0; i--) {
        streaks[i].age += dt;
        if (streaks[i].age >= streaks[i].life) streaks.splice(i, 1);
      }
    }

    imgR.fill(0.004);
    imgG.fill(0.006);
    imgB.fill(0.016);

    if (nebAmt > 0.002) {
      const drift = ease((t - T_SPACE) / 20);
      const hm = ease((t - T_HEART) / T_HEART_D);
      const beat = 1 + 0.03 * Math.sin(t * 2.6) * hm * hm;
      const offx = gx * z, offy = gy * z;
      const sz = 0.17 * gh * beat;
      if (sz > 1e-6) {
        const k = 1.25 * safePow(nebAmt, 1.3);
        const driftX = 0.03 * drift * Math.sin(t * 0.07);
        for (let j = 0; j < imgH; j++) {
          const Yv = Yg[j] - offy;
          const rowOff = j * imgW;
          for (let i = 0; i < imgW; i++) {
            const Xv = Xg[i] - offx - driftX;
            heartNebula(Xv, Yv, sz, hm, t);
            const p = rowOff + i;
            imgR[p] += _nbOut[0] * k;
            imgG[p] += _nbOut[1] * k;
            imgB[p] += _nbOut[2] * k;
          }
        }
      }
    }

    const pmc = pmcArr;
    const solid = solidArr;
    if (!full) {
      const iz = 1 / z;
      const px = iz / GHp;
      for (let j = 0; j < imgH; j++) {
        const v = Yg[j] * iz;
        const rowOff = j * imgW;
        for (let i = 0; i < imgW; i++) {
          eyeScenePointToBuffer(rowOff + i, Xg[i] * iz, v, z, ou, gx, gy, Rp, px);
        }
      }
      for (let r = 0; r < ROWSp; r++) {
        for (let c = 0; c < COLSp; c++) {
          let acc = 0;
          for (let yy = 0; yy < SS; yy++) {
            for (let xx = 0; xx < SS; xx++) {
              const pm_u = Xg[c * SS + xx] * iz - gx;
              const pm_v = Yg[r * SS + yy] * iz - gy;
              const rr = Math.sqrt(pm_u * pm_u + pm_v * pm_v);
              acc += clamp(safeDiv(Rp - rr, 1.6 * px) + 0.5, 0, 1);
            }
          }
          const idx = r * COLSp + c;
          pmc[idx] = acc / (SS * SS);
          solid[idx] = pmc[idx] < 0.5 ? 1 : 0;
        }
      }
    } else {
      pmc.fill(1);
      solid.fill(0);
    }

    for (let i = 0; i < imgR.length; i++) {
      imgR[i] = imgR[i] > 0.45 ? imgR[i] - 0.45 : 0;
      imgG[i] = imgG[i] > 0.45 ? imgG[i] - 0.45 : 0;
      imgB[i] = imgB[i] > 0.45 ? imgB[i] - 0.45 : 0;
    }

    for (let pass = 0; pass < bloomPasses.length; pass++) {
      const bp = bloomPasses[pass];
      const { step, nw, nh, wgt, sr, sg, sb, br, bg, bb } = bp;
      if (nw < 1 || nh < 1) continue;
      for (let y = 0; y < nh; y++) {
        for (let x = 0; x < nw; x++) {
          let rr = 0, gg = 0, b2 = 0, cnt = 0;
          for (let yy = 0; yy < step; yy++) {
            const j = y * step + yy;
            if (j >= imgH) continue;
            for (let xx = 0; xx < step; xx++) {
              const i = x * step + xx;
              if (i < imgW) {
                const p = j * imgW + i;
                rr += imgR[p]; gg += imgG[p]; b2 += imgB[p]; cnt++;
              }
            }
          }
          if (cnt === 0) cnt = 1;
          const idx = y * nw + x;
          sr[idx] = rr / cnt; sg[idx] = gg / cnt; sb[idx] = b2 / cnt;
        }
      }
      for (let y = 0; y < nh; y++) {
        for (let x = 0; x < nw; x++) {
          let rr = 0, gg = 0, b2 = 0, cnt = 0;
          for (let dy = -1; dy <= 1; dy++) {
            const y2 = y + dy;
            if (y2 < 0 || y2 >= nh) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const x2 = x + dx;
              if (x2 >= 0 && x2 < nw) {
                const idx2 = y2 * nw + x2;
                rr += sr[idx2]; gg += sg[idx2]; b2 += sb[idx2]; cnt++;
              }
            }
          }
          if (cnt === 0) cnt = 1;
          const idx = y * nw + x;
          br[idx] = rr / cnt; bg[idx] = gg / cnt; bb[idx] = b2 / cnt;
        }
      }
      for (let j = 0; j < imgH; j++) {
        const y = Math.floor(j / step);
        if (y >= nh) continue;
        const jOff = j * imgW;
        const yOff = y * nw;
        for (let i = 0; i < imgW; i++) {
          const x = Math.floor(i / step);
          if (x >= nw) continue;
          const p = jOff + i;
          const bIdx = yOff + x;
          imgR[p] += wgt * br[bIdx];
          imgG[p] += wgt * bg[bIdx];
          imgB[p] += wgt * bb[bIdx];
        }
      }
    }

    const fadeT = ease(t / 1.2);
    for (let j = 0; j < imgH; j++) {
      const yv = Yg[j];
      const ySq = yv * yv;
      const rowOff = j * imgW;
      for (let i = 0; i < imgW; i++) {
        const xv = Xg[i];
        const rs = Math.sqrt(xv * xv + ySq);
        const p = rowOff + i;
        const r = 1 - safeExp(-2.0 * Math.max(0, imgR[p]));
        const g = 1 - safeExp(-2.0 * Math.max(0, imgG[p]));
        const b = 1 - safeExp(-2.0 * Math.max(0, imgB[p]));
        const vigFade = (1 - 0.30 * ss(0.4, 1.0, rs)) * fadeT;
        imgR[p] = r * vigFade;
        imgG[p] = g * vigFade;
        imgB[p] = b * vigFade;
      }
    }

    const qCount = SS * SS;
    for (let r = 0; r < ROWSp; r++) {
      for (let c = 0; c < COLSp; c++) {
        let rr = 0, gg = 0, bb = 0;
        for (let yy = 0; yy < SS; yy++) {
          const jOff = (r * SS + yy) * imgW + c * SS;
          for (let xx = 0; xx < SS; xx++) {
            const p = jOff + xx;
            rr += imgR[p]; gg += imgG[p]; bb += imgB[p];
          }
        }
        const idx = r * COLSp + c;
        cellR[idx] = rr / qCount;
        cellG[idx] = gg / qCount;
        cellB[idx] = bb / qCount;
      }
    }

    for (let p = 0; p < COLSp * ROWSp; p++) {
      const lum = 0.30 * cellR[p] + 0.60 * cellG[p] + 0.10 * cellB[p];
      const li = safePow(clamp(lum, 0, 1), 0.72);
      let ri = Math.round((li + (HSCg[p] - 0.5) * 0.07) * NR);
      ri = clamp(ri, 0, NR) | 0;
      if (solid[p]) ri = Math.max(ri, 3);
      idxArr[p] = ri;
      qArr[p * 3] = clamp(Math.round(cellR[p] * 23), 0, 23);
      qArr[p * 3 + 1] = clamp(Math.round(cellG[p] * 23), 0, 23);
      qArr[p * 3 + 2] = clamp(Math.round(cellB[p] * 23), 0, 23);
    }

    if (starAmt > 0.003) {
      const offx = gx * z, offy = gy * z;
      for (let k = 0; k < NS; k++) {
        const d = SD[k];
        if (d <= 0.06) continue;
        const c = Math.floor((Wp * 0.5 + (SX[k] * gs / d + offx) * Hp) / CWp);
        const r = Math.floor((Hp * 0.5 + (SY[k] * gs / d + offy) * Hp) / CHp);
        if (c < 0 || c >= COLSp || r < 0 || r >= ROWSp) continue;
        const p = r * COLSp + c;
        if (pmc[p] < 0.5) continue;
        const alpha = ss(1.0, 0.82, d) * (0.80 + 0.20 * Math.sin(t * SF[k] + SPH[k])) * starAmt;
        const b = SB[k] * alpha * (1 + 0.05 / d);
        if (b < 0.04) continue;
        const lumHere = 0.30 * cellR[p] + 0.60 * cellG[p] + 0.10 * cellB[p];
        if (b < lumHere * 0.7) continue;
        const ch = b < 0.20 ? '.' : (b < 0.42 ? '+' : '*');
        idxArr[p] = CIDX[ch];
        const bri = Math.min(1, 0.35 + 0.9 * b);
        qArr[p * 3] = clamp(Math.round(SCOL[k * 3] * bri * 23), 0, 23);
        qArr[p * 3 + 1] = clamp(Math.round(SCOL[k * 3 + 1] * bri * 23), 0, 23);
        qArr[p * 3 + 2] = clamp(Math.round(SCOL[k * 3 + 2] * bri * 23), 0, 23);
      }
    }

    for (let si = 0; si < streaks.length; si++) {
      const s_ = streaks[si];
      const hx = s_.x + s_.vx * s_.age;
      const hy = s_.y + s_.vy * s_.age;
      const sp = Math.hypot(s_.vx, s_.vy);
      if (sp < 1e-9) continue;
      const dx = s_.vx / sp, dy = s_.vy / sp;
      const fade = safePow(Math.sin(Math.PI * clamp(s_.age / s_.life, 0, 1)), 0.7);
      if (fade < 0.02) continue;
      let tc;
      if (Math.abs(dy) < 0.38 * Math.abs(dx)) tc = '-';
      else if (Math.abs(dx) < 0.38 * Math.abs(dy)) tc = '|';
      else if (dx * dy > 0) tc = '\\';
      else tc = '/';
      const n = Math.max(6, Math.floor(s_.tail * Hp / (CWp * 0.8)));
      for (let k = 0; k < n; k++) {
        const f = k / n;
        const c = Math.floor((Wp / 2 + (hx - dx * s_.tail * f) * Hp) / CWp);
        const r = Math.floor((Hp / 2 + (hy - dy * s_.tail * f) * Hp) / CHp);
        const b = safePow(1 - f, 1.3) * fade;
        if (b < 0.08 || c < 0 || c >= COLSp || r < 0 || r >= ROWSp) continue;
        const p = r * COLSp + c;
        if (pmc[p] < 0.5) continue;
        const ch = (k === 0) ? '@' : (b > 0.30 ? tc : '.');
        idxArr[p] = CIDX[ch];
        const kk = Math.min(1, 0.3 + b);
        qArr[p * 3] = clamp(Math.round(s_.colR * kk * 23), 0, 23);
        qArr[p * 3 + 1] = clamp(Math.round(s_.colG * kk * 23), 0, 23);
        qArr[p * 3 + 2] = clamp(Math.round(s_.colB * kk * 23), 0, 23);
      }
    }

    if (!full && ou >= 0 && z < 2.6) {
      const cl = 1 - safePow(ou, 0.8);
      const pick = (aa) => {
        let ang = (Math.atan2(-Math.sin(aa), Math.cos(aa)) * 180 / Math.PI) % 180;
        if (ang < 0) ang += 180;
        if (ang < 25 || ang >= 155) return '-';
        if (ang < 70) return '/';
        if (ang < 110) return '|';
        return '\\';
      };
      const drawLash = (baseU, baseV, a0, L, curl, rootC, tipC, nmax, tip) => {
        const n = Math.max(2, Math.min(nmax, Math.floor(L * z * Hp / (CWp * 0.85))));
        const step = L / n;
        let ue = baseU, ve = baseV;
        for (let k = 0; k < n; k++) {
          const tt = k / Math.max(1, n - 1);
          const aa = a0 + curl * tt * tt;
          ue += Math.cos(aa) * step;
          ve += Math.sin(aa) * step;
          const c = Math.floor((Wp / 2 + ue * z * Hp) / CWp);
          const r = Math.floor((Hp / 2 + ve * z * Hp) / CHp);
          if (c < 0 || c >= COLSp || r < 0 || r >= ROWSp) continue;
          const p = r * COLSp + c;
          idxArr[p] = CIDX[(k === n - 1 && n >= 4) ? tip : pick(aa)];
          qArr[p * 3] = clamp(Math.round(rootC[0] + (tipC[0] - rootC[0]) * tt), 0, 23);
          qArr[p * 3 + 1] = clamp(Math.round(rootC[1] + (tipC[1] - rootC[1]) * tt), 0, 23);
          qArr[p * 3 + 2] = clamp(Math.round(rootC[2] + (tipC[2] - rootC[2]) * tt), 0, 23);
        }
      };
      const upRoot = [6, 10, 18], upTip = [16, 22, 35];
      const loRoot = [6, 10, 18], loTip = [16, 24, 38];
      for (const [s0, lf_] of UP_L) {
        const u0 = s0 * WO;
        const [vu] = lidEdgesScalar(u0, ou);
        const bv = vu - 0.055 * s0;
        const a_open = (-90 + 26 * s0) * Math.PI / 180;
        const a_closed = (s0 >= 0 ? 90 - 20 * s0 : -270 - 20 * s0) * Math.PI / 180;
        const a0 = a_open + (a_closed - a_open) * cl;
        const edge = Math.sqrt(Math.max(0, 1 - s0 * s0));
        drawLash(u0, bv, a0, (0.070 + 0.050 * edge) * lf_, -22 * s0 * Math.PI / 180 * (1 - cl), upRoot, upTip, 14, "'");
      }
      for (const [s0, lf_] of LO_L) {
        const u0 = s0 * WO;
        const [, vl, , cl_] = lidEdgesScalar(u0, ou);
        drawLash(u0, vl - 0.055 * s0, (90 - 20 * s0) * Math.PI / 180, 0.034 * (0.5 + 0.8 * cl_) * lf_, 12 * Math.PI / 180 * (s0 > 0 ? 1 : -1), loRoot, loTip, 6, '.');
      }
    }

    bac.fillStyle = '#010203';
    bac.fillRect(0, 0, window.innerWidth, window.innerHeight);

    let prevStyle = '';
    for (let r = 0; r < ROWSp; r++) {
      const py = offY + (r + 0.5) * CHp;
      const rOff = r * COLSp;
      for (let c = 0; c < COLSp; c++) {
        const p = rOff + c;
        const id = idxArr[p];
        if (id === 0) continue;
        const ch = RAMP[id];
        if (ch === ' ') continue;
        const style = getRgbStr(qArr[p * 3], qArr[p * 3 + 1], qArr[p * 3 + 2]);
        if (style !== prevStyle) {
          bac.fillStyle = style;
          prevStyle = style;
        }
        bac.fillText(ch, offX + (c + 0.5) * CWp, py);
      }
    }

    if (nebAmt > 0.55 && t < T_FINAL_SCREEN) {
      const tNow = t - (T_HEART + 5);
      if (tNow > 0) {
        const alpha = Math.min(1, tNow / 1.5);
        const cx = offX + Wp / 2;
        const cy = offY + Hp / 2;
        bac.save();
        bac.textAlign = 'center';
        bac.textBaseline = 'middle';
        const text1 = 'Люблю только';
        const text2 = 'твои голубые глаза';
        let baseFont = Math.min(Wp / 7, Hp / 9, 52);
        bac.font = `bold ${baseFont}px Georgia, "Times New Roman", serif`;
        const maxW = Wp * 0.92;
        const maxTextW = Math.max(bac.measureText(text1).width, bac.measureText(text2).width);
        if (maxTextW > maxW) baseFont *= (maxW / maxTextW);
        const pulse = 1 + 0.02 * Math.sin(t * 2.2);
        bac.font = `bold ${baseFont * pulse}px Georgia, "Times New Roman", serif`;

        bac.globalAlpha = alpha * 0.5;
        bac.fillStyle = '#4FC3F7';
        bac.shadowColor = '#4FC3F7';
        bac.shadowBlur = 32;
        bac.fillText(text1, cx, cy - baseFont * 0.65);
        bac.fillText(text2, cx, cy + baseFont * 0.65);

        bac.globalAlpha = alpha;
        bac.fillStyle = '#FFFFFF';
        bac.shadowColor = '#81D4FA';
        bac.shadowBlur = 16;
        bac.fillText(text1, cx, cy - baseFont * 0.65);
        bac.fillText(text2, cx, cy + baseFont * 0.65);
        bac.restore();
      }
    }
  }

  function asciiLoop(now) {
    if (!blueEyesScreen.classList.contains('active')) {
      asciiAnimId = null;
      return;
    }
    asciiAnimId = requestAnimationFrame(asciiLoop);
    if (document.hidden || now - lastFrameTime < TARGET_FRAME_MS) return;

    lastFrameTime = now;
    const t = (now - asciiStartT) / 1000;
    const dt = clamp(t - lastRenderT, 0, 0.1);
    lastRenderT = t;

    const pct = clamp((t / T_FINAL_SCREEN) * 100, 0, 100);
    blueProgressFill.style.width = pct + '%';
    blueTimeText.textContent = `${App.formatTime(Math.min(t, T_FINAL_SCREEN))} / ${App.formatTime(T_FINAL_SCREEN)}`;

    if (t > T_FINAL_SCREEN - 2 && t < T_FINAL_SCREEN) {
      const k = (t - (T_FINAL_SCREEN - 2)) / 2;
      blueMusic.volume = Math.max(0, 0.5 * (1 - k));
    }

    try {
      if (t < T_FINAL_SCREEN) {
        renderAscii(t, dt);
      } else if (!blueFinalShown) {
        finishBlueEyes();
      }
    } catch (err) {
      console.warn('renderAscii error:', err);
      finishBlueEyes();
    }
  }

  function finishBlueEyes() {
    if (blueFinalShown) return;
    blueFinalShown = true;
    if (asciiAnimId) cancelAnimationFrame(asciiAnimId);
    asciiAnimId = null;
    blueMusic.pause();
    showBlueFinal();
  }

  function showBlueFinal() {
    blueFinalScreen.classList.add('active');
    blueFinalScreen.setAttribute('aria-hidden', 'false');
    App.burstHeartsAt(window.innerWidth / 2, window.innerHeight / 2, 48, ['💙', '💎', '✨', '💠', '🔹', '🩵']);
    App.hapticNotify('success');
  }

  function hideBlueFinal() {
    blueFinalScreen.classList.remove('active');
    blueFinalScreen.setAttribute('aria-hidden', 'true');
  }

  function openBlueEyes() {
    App.stopAllAudioExcept(blueMusic);
    blueEyesScreen.classList.add('active');
    blueEyesScreen.setAttribute('aria-hidden', 'false');
    blueEyesBack.classList.add('show');
    hideBlueFinal();

    App.registerScreenBack(closeBlueEyes, '#010203');

    initAscii(window.innerWidth, window.innerHeight);
    resetAsciiState();
    blueFinalShown = false;
    asciiStartT = performance.now();
    lastFrameTime = 0;
    lastRenderT = 0;
    blueProgressFill.style.width = '0%';
    blueTimeText.textContent = `0:00 / ${App.formatTime(T_FINAL_SCREEN)}`;

    if (asciiAnimId) cancelAnimationFrame(asciiAnimId);
    asciiAnimId = requestAnimationFrame(asciiLoop);

    blueMusic.currentTime = 0;
    blueMusic.volume = 0.5;
    blueMusic.play().catch(() => {});
  }

  function closeBlueEyes() {
    if (asciiAnimId) cancelAnimationFrame(asciiAnimId);
    asciiAnimId = null;
    blueEyesScreen.classList.remove('active');
    blueEyesScreen.setAttribute('aria-hidden', 'true');
    blueEyesBack.classList.remove('show');
    hideBlueFinal();
    blueMusic.pause();
    blueMusic.currentTime = 0;
    App.clearScreenBack();
    App.resumeBgMusicIfEnabled();
  }

  window.addEventListener('resize', () => {
    if (blueEyesScreen.classList.contains('active')) {
      initAscii(window.innerWidth, window.innerHeight);
    }
  });

  blueSkipBtn.addEventListener('click', () => {
    App.hapticImpact('light');
    finishBlueEyes();
  });

  blueFinalHomeBtn.addEventListener('click', () => {
    hideBlueFinal();
    closeBlueEyes();
  });
  blueFinalReplayBtn.addEventListener('click', () => {
    hideBlueFinal();
    openBlueEyes();
  });

  document.getElementById('openBlueEyes').addEventListener('click', openBlueEyes);
  blueEyesBack.addEventListener('click', closeBlueEyes);
})();
