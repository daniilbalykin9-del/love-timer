/* ============================================================
   ✨ ASCII-ЛИЦО — СЛЕДИТ ВЗГЛЯДОМ ЗА ПАЛЬЦЕМ
   ============================================================ */

(function () {
  'use strict';

  const App = window.LoveApp;
  const screen = document.getElementById('asciiFaceScreen');
  const backBtn = document.getElementById('asciiFaceBack');
  const pre = document.getElementById('asciiFacePre');
  const hint = document.getElementById('asciiFaceHint');

  const COLS = 45;
  const ROWS = 27;

  let animId = null;
  let targetX = 0, targetY = 0;
  let gx = 0, gy = 0;
  let blinkUntil = 0;
  let nextBlinkAt = 0;
  let blushUntil = 0;

  function makeGrid() {
    const g = [];
    for (let r = 0; r < ROWS; r++) g.push(new Array(COLS).fill(' '));
    return g;
  }

  function plot(g, x, y, ch) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (iy >= 0 && iy < ROWS && ix >= 0 && ix < COLS) g[iy][ix] = ch;
  }

  function renderFrame(now) {
    if (!screen.classList.contains('active')) {
      animId = null;
      return;
    }
    animId = requestAnimationFrame(renderFrame);
    if (document.hidden) return;

    gx += (targetX - gx) * 0.14;
    gy += (targetY - gy) * 0.14;

    if (now > nextBlinkAt) {
      blinkUntil = now + 150;
      nextBlinkAt = now + 2600 + Math.random() * 2400;
    }
    const blinking = now < blinkUntil;
    const blushing = now < blushUntil;

    const g = makeGrid();
    const cx = COLS / 2 + gx * 1.4;
    const cy = ROWS / 2 + gy * 0.8;

    // Контур волос и лица
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const dx = (x - cx) / 14.5;
        const dy = (y - cy) / 10.2;
        const d = dx * dx + dy * dy;

        const hdx = (x - (cx - gx * 0.5)) / 18.2;
        const hdy = (y - (cy - 1.2)) / 12.2;
        const hd = hdx * hdx + hdy * hdy;

        if (hd >= 0.84 && hd <= 1.12 && y < cy + 8.5) {
          plot(g, x, y, ((x + y) % 2 === 0) ? '~' : '#');
        }
        if (d >= 0.86 && d <= 1.03) {
          if (y < cy - 5.2) plot(g, x, y, '^');
          else if (Math.abs(dx) > 0.8) plot(g, x, y, '|');
          else plot(g, x, y, '.');
        } else if (d < 0.86) {
          if (y < cy - 6.6 && ((x * 3 + y) % 5 === 0)) plot(g, x, y, '.');
        }
      }
    }

    // Брови
    const browY = cy - 4.2 + gy * 0.5;
    for (let i = -3; i <= 3; i++) {
      plot(g, cx - 5.5 + i, browY + Math.abs(i) * 0.14, '=');
      plot(g, cx + 5.5 + i, browY + Math.abs(i) * 0.14, '=');
    }

    // Глаза
    const drawEye = (ex, ey, wink) => {
      if (blinking || wink) {
        for (let i = -2; i <= 2; i++) plot(g, ex + i, ey, '_');
        return;
      }
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const ed = (dx / 3.2) ** 2 + (dy / 1.55) ** 2;
          if (ed <= 1.05 && ed >= 0.65) {
            plot(g, ex + dx, ey + dy, dy === -1 ? '~' : (dy === 1 ? '_' : '('));
          }
        }
      }
      // Зрачок следует за пальцем
      const px = ex + gx * 1.8;
      const py = ey + gy * 0.7;
      plot(g, px, py, '@');
      plot(g, px + 1, py, 'o');
      plot(g, px - 1, py, 'o');
    };

    const eyeY = cy - 1.7;
    drawEye(cx - 5.5, eyeY, false);
    drawEye(cx + 5.5, eyeY, blushing);

    // Румянец
    const blushCh = blushing ? '♥' : ':';
    plot(g, cx - 7.5, cy + 1.8, blushCh);
    plot(g, cx - 6.5, cy + 1.8, blushCh);
    plot(g, cx + 6.5, cy + 1.8, blushCh);
    plot(g, cx + 7.5, cy + 1.8, blushCh);

    // Нос
    plot(g, cx, cy + 0.6, '|');
    plot(g, cx - 0.8, cy + 1.8, '/');
    plot(g, cx + 0.8, cy + 1.8, '\\');

    // Улыбка
    const smileW = blushing ? 5 : 4;
    const smileY = cy + 4.4;
    for (let i = -smileW; i <= smileW; i++) {
      const curve = -(i * i) * (blushing ? 0.08 : 0.05);
      plot(g, cx + i, smileY + curve, i === -smileW || i === smileW ? (i < 0 ? '\\' : '/') : '_');
    }

    // Плавающие сердечки при тапе
    if (blushing) {
      plot(g, cx - 12, cy - 8, '♥');
      plot(g, cx + 12, cy - 7, '♥');
      plot(g, cx, cy - 11, '♥');
    }

    pre.textContent = g.map(row => row.join('')).join('\n');
  }

  function updateTarget(e) {
    targetX = Math.max(-1, Math.min(1, (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2));
    targetY = Math.max(-1, Math.min(1, (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2));
    hint.style.opacity = '0.45';
  }

  screen.addEventListener('pointerup', () => { targetX = targetY = 0; });
  screen.addEventListener('pointermove', updateTarget);
  screen.addEventListener('pointerdown', (e) => {
    if (backBtn.contains(e.target)) return;
    updateTarget(e);
    blushUntil = performance.now() + 950;
    App.hapticImpact('light');
    App.burstHeartsAt(e.clientX, e.clientY, 8, ['💙', '✨', '💖']);
  });

  function open() {
    App.stopAllAudioExcept(null);
    screen.classList.add('active');
    screen.setAttribute('aria-hidden', 'false');
    backBtn.classList.add('show');
    App.registerScreenBack(close, '#02060c');

    targetX = 0; targetY = 0; gx = 0; gy = 0;
    nextBlinkAt = performance.now() + 1800;
    blushUntil = 0;
    hint.style.opacity = '1';

    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(renderFrame);
  }

  function close() {
    if (animId) cancelAnimationFrame(animId);
    animId = null;
    screen.classList.remove('active');
    screen.setAttribute('aria-hidden', 'true');
    backBtn.classList.remove('show');
    App.clearScreenBack();
    App.resumeBgMusicIfEnabled();
  }

  document.getElementById('openAsciiFace').addEventListener('click', open);
  backBtn.addEventListener('click', close);
})();

