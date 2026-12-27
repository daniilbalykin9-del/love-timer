/* ============================================================
   💗 СЕРДЦЕ ИЗ СЛОВ — ОПТИМИЗИРОВАННЫЙ ИНТЕРАКТИВНЫЙ ХОЛСТ
   ============================================================ */

(function () {
  'use strict';

  const App = window.LoveApp;

  const heartWordsScreen = document.getElementById('heartWordsScreen');
  const heartWordsBack = document.getElementById('heartWordsBack');
  const heartWordsHint = document.getElementById('heartWordsHint');
  const heartCanvas = document.getElementById('heartCanvas');
  const hctx = heartCanvas.getContext('2d', { alpha: false });
  const heartMusic = document.getElementById('heartMusic');

  const HEART_WORDS = ['love you', 'Love You', 'LOVE YOU'];
  const HEART_COLORS = [
    '#FF6B9D', '#FF8FB1', '#FFB6C1', '#FFD700', '#FFC0CB', '#E85D88', '#FF4D8D', '#87CEEB'
  ];

  const IS_MOBILE = App.isSmallScreen || App.isLowPower;
  const OUTLINE_COUNT = IS_MOBILE ? 105 : 170;
  const FILL_COUNT = IS_MOBILE ? 85 : 145;
  const MIN_GAP_OUTLINE = IS_MOBILE ? 30 : 22;
  const MIN_GAP_FILL = IS_MOBILE ? 40 : 32;
  const FRAMES_PER_STEP = 2.0;
  const FILL_FRAMES_PER_STEP = 1.5;
  const TARGET_FPS = IS_MOBILE ? 45 : 60;
  const FRAME_INTERVAL = 1000 / TARGET_FPS;

  let HEART_W = window.innerWidth;
  let HEART_H = window.innerHeight;
  let HEART_SCALE = Math.min(HEART_W, HEART_H) / 62;

  let heartParticles = [];
  let heartFrame = 0;
  let heartAnimId = null;
  let heartLastTime = 0;
  let heartCenterShown = false;
  let heartCenterTime = 0;
  let heartFillStartFrame = 0;
  let heartBursts = [];
  let touchWords = [];
  let heartFinalSalute = false;
  let heartStars = [];
  let heartFloatingHearts = [];

  function heartXY(t) {
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return { x, y: -y * 1.06 };
  }

  function toScreen(bx, by) {
    return { x: bx * HEART_SCALE + HEART_W / 2, y: by * HEART_SCALE + HEART_H / 2 };
  }

  function projectParticles() {
    for (let i = 0; i < heartParticles.length; i++) {
      const p = heartParticles[i];
      p.x = p.bx * HEART_SCALE + HEART_W / 2;
      p.y = p.by * HEART_SCALE + HEART_H / 2;
    }
  }

  function heartResize() {
    if (!heartWordsScreen.classList.contains('active')) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    HEART_W = window.innerWidth;
    HEART_H = window.innerHeight;
    heartCanvas.width = Math.round(HEART_W * dpr);
    heartCanvas.height = Math.round(HEART_H * dpr);
    heartCanvas.style.width = HEART_W + 'px';
    heartCanvas.style.height = HEART_H + 'px';
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    HEART_SCALE = Math.min(HEART_W, HEART_H) / 62;
    projectParticles();
  }

  window.addEventListener('resize', heartResize);

  function buildBackground() {
    heartStars = [];
    const starCount = IS_MOBILE ? 36 : 60;
    for (let i = 0; i < starCount; i++) {
      heartStars.push({
        x: Math.random() * HEART_W,
        y: Math.random() * HEART_H,
        size: 0.7 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2
      });
    }
    heartFloatingHearts = [];
    const fhCount = IS_MOBILE ? 7 : 12;
    const emojis = ['❤️', '💖', '💕', '💗', '💞'];
    for (let i = 0; i < fhCount; i++) {
      heartFloatingHearts.push({
        x: Math.random() * HEART_W,
        y: Math.random() * HEART_H,
        size: 14 + Math.random() * 13,
        speed: 0.16 + Math.random() * 0.28,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.01 + Math.random() * 0.02,
        emoji: emojis[(Math.random() * emojis.length) | 0],
        alpha: 0.14 + Math.random() * 0.14
      });
    }
  }

  function drawBackground(timestamp) {
    const t = timestamp * 0.001;
    hctx.fillStyle = '#ffffff';
    for (let i = 0; i < heartStars.length; i++) {
      const s = heartStars[i];
      const flick = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2 + s.phase));
      hctx.globalAlpha = flick * 0.7;
      hctx.beginPath();
      hctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      hctx.fill();
    }

    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    for (let i = 0; i < heartFloatingHearts.length; i++) {
      const f = heartFloatingHearts[i];
      f.y -= f.speed;
      f.wobblePhase += f.wobbleSpeed;
      if (f.y < -40) {
        f.y = HEART_H + 40;
        f.x = Math.random() * HEART_W;
      }
      const wobble = Math.sin(f.wobblePhase) * 18;
      hctx.globalAlpha = f.alpha;
      hctx.font = `${f.size}px Arial`;
      hctx.fillText(f.emoji, f.x + wobble, f.y);
    }
    hctx.globalAlpha = 1;
  }

  function drawHeartGlow(timestamp) {
    const t = timestamp * 0.0008;
    const breath = 0.5 + 0.5 * Math.sin(t);
    const cx = HEART_W / 2;
    const cy = HEART_H / 2;
    const r = Math.min(HEART_W, HEART_H) * (0.36 + breath * 0.08);
    const grad = hctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, `rgba(255, 107, 157, ${0.12 + breath * 0.06})`);
    grad.addColorStop(0.5, `rgba(120, 40, 120, ${0.06 + breath * 0.03})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    hctx.globalAlpha = 1;
    hctx.fillStyle = grad;
    hctx.fillRect(0, 0, HEART_W, HEART_H);
  }

  function buildOutlineParticles() {
    const particles = [];
    const placed = [];
    for (let i = 0; i < OUTLINE_COUNT; i++) {
      const t = (i / OUTLINE_COUNT) * 2 * Math.PI;
      const h = heartXY(t);
      const s = toScreen(h.x, h.y);
      let tooClose = false;
      for (let j = 0; j < placed.length; j++) {
        const dx = s.x - placed[j].x;
        const dy = s.y - placed[j].y;
        if (dx * dx + dy * dy < MIN_GAP_OUTLINE * MIN_GAP_OUTLINE) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      placed.push(s);
      particles.push({
        bx: h.x, by: h.y,
        x: s.x, y: s.y,
        order: i,
        word: HEART_WORDS[(Math.random() * HEART_WORDS.length) | 0],
        color: HEART_COLORS[(Math.random() * HEART_COLORS.length) | 0],
        alpha: 0, delay: 0,
        scaleFrom: 0.3, offsetY: -18,
        sizeMult: 0.85 + Math.random() * 0.3
      });
    }
    return particles;
  }

  function buildFillParticles() {
    const particles = [];
    const placed = [];
    let attempts = 0;
    const maxAttempts = FILL_COUNT * 70;
    while (particles.length < FILL_COUNT && attempts < maxAttempts) {
      attempts++;
      const t = Math.random() * 2 * Math.PI;
      const r = Math.random() * 0.82;
      const h = heartXY(t);
      const bx = h.x * r;
      const by = h.y * r;
      const s = toScreen(bx, by);
      let tooClose = false;
      for (let j = 0; j < placed.length; j++) {
        const dx = s.x - placed[j].x;
        const dy = s.y - placed[j].y;
        if (dx * dx + dy * dy < MIN_GAP_FILL * MIN_GAP_FILL) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      placed.push(s);
      particles.push({
        bx, by,
        x: s.x, y: s.y,
        order: (Math.random() * 300) | 0,
        word: HEART_WORDS[(Math.random() * HEART_WORDS.length) | 0],
        color: HEART_COLORS[(Math.random() * HEART_COLORS.length) | 0],
        alpha: 0, delay: 0,
        scaleFrom: 0.3, offsetY: -18,
        sizeMult: 0.85 + Math.random() * 0.3
      });
    }
    return particles;
  }

  function initHeartParticles() {
    const outline = buildOutlineParticles();
    const fill = buildFillParticles();
    const outlineSpan = outline.length > 0 ? Math.max(...outline.map(p => p.order)) : 0;
    const fillStartFrame = Math.floor(outlineSpan * FRAMES_PER_STEP) + 28;
    outline.forEach(p => { p.delay = Math.floor(p.order * FRAMES_PER_STEP); });
    fill.forEach(p => { p.delay = fillStartFrame + Math.floor(p.order * FILL_FRAMES_PER_STEP); });
    heartParticles = outline.concat(fill);
    return fillStartFrame;
  }

  function spawnBurst(x, y, color, count = 3) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 1.8;
      heartBursts.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color,
        size: 1.3 + Math.random() * 2.2
      });
    }
  }

  function spawnTouchInteraction(x, y) {
    heartWordsHint.classList.add('hidden');
    const col = HEART_COLORS[(Math.random() * HEART_COLORS.length) | 0];
    spawnBurst(x, y, col, IS_MOBILE ? 6 : 10);
    if (touchWords.length < 24) {
      touchWords.push({
        x, y,
        vy: -0.9 - Math.random() * 0.8,
        vx: (Math.random() - 0.5) * 0.8,
        life: 1,
        text: Math.random() < 0.45 ? '❤️' : 'love you',
        color: col
      });
    }
  }

  let lastDragSpawn = 0;
  heartCanvas.addEventListener('pointerdown', (e) => {
    App.hapticImpact('light');
    spawnTouchInteraction(e.clientX, e.clientY);
  });
  heartCanvas.addEventListener('pointermove', (e) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const now = performance.now();
    if (now - lastDragSpawn > 55) {
      lastDragSpawn = now;
      spawnTouchInteraction(e.clientX, e.clientY);
    }
  });

  function spawnFinalSalute() {
    const cx = HEART_W / 2;
    const cy = HEART_H / 2;
    const count = IS_MOBILE ? 48 : 85;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      heartBursts.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color: HEART_COLORS[(Math.random() * HEART_COLORS.length) | 0],
        size: 1.6 + Math.random() * 2.5
      });
    }
  }

  function drawHeart(timestamp) {
    if (!heartWordsScreen.classList.contains('active')) {
      heartAnimId = null;
      return;
    }
    heartAnimId = requestAnimationFrame(drawHeart);
    if (document.hidden || timestamp - heartLastTime < FRAME_INTERVAL) return;
    heartLastTime = timestamp;
    heartFrame++;

    hctx.fillStyle = 'rgba(5, 2, 8, 0.34)';
    hctx.fillRect(0, 0, HEART_W, HEART_H);
    drawBackground(timestamp);
    drawHeartGlow(timestamp);

    // Искры (без медленного shadowBlur на каждую точку)
    for (let i = heartBursts.length - 1; i >= 0; i--) {
      const b = heartBursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.95;
      b.vy *= 0.95;
      b.life -= 0.024;
      if (b.life <= 0) {
        heartBursts.splice(i, 1);
        continue;
      }
      hctx.globalAlpha = b.life * 0.95;
      hctx.fillStyle = b.color;
      hctx.beginPath();
      hctx.arc(b.x, b.y, b.size * b.life, 0, Math.PI * 2);
      hctx.fill();
    }

    // Слова от касания пальцем
    hctx.font = 'bold 14px Arial, sans-serif';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    for (let i = touchWords.length - 1; i >= 0; i--) {
      const tw = touchWords[i];
      tw.x += tw.vx;
      tw.y += tw.vy;
      tw.life -= 0.02;
      if (tw.life <= 0) {
        touchWords.splice(i, 1);
        continue;
      }
      hctx.globalAlpha = tw.life;
      hctx.fillStyle = tw.color;
      hctx.fillText(tw.text, tw.x, tw.y);
    }

    // Частицы сердца из слов
    const wordFontSize = IS_MOBILE ? 14 : 16;
    hctx.font = `bold ${wordFontSize}px Arial, sans-serif`;
    for (let i = 0; i < heartParticles.length; i++) {
      const p = heartParticles[i];
      const wasInvisible = p.alpha <= 0;
      if (heartFrame > p.delay && p.alpha < 1) {
        p.alpha = Math.min(1, p.alpha + 0.065);
        if (wasInvisible && p.alpha > 0.1) spawnBurst(p.x, p.y, p.color, IS_MOBILE ? 2 : 3);
      }
      if (p.alpha <= 0.02) continue;

      const t = p.alpha;
      const easeOut = 1 - Math.pow(1 - t, 3);
      const overshoot = 1 + 0.14 * Math.sin(t * Math.PI);
      const scaleNow = p.scaleFrom + (1 - p.scaleFrom) * easeOut * overshoot;
      const yOffset = p.offsetY * (1 - easeOut);

      hctx.globalAlpha = p.alpha;
      hctx.fillStyle = p.color;
      hctx.save();
      hctx.translate(p.x, p.y + yOffset);
      hctx.scale(p.sizeMult * scaleNow, p.sizeMult * scaleNow);
      hctx.fillText(p.word, 0, 0);
      hctx.restore();
    }
    hctx.globalAlpha = 1;

    if (!heartCenterShown && heartFrame > heartFillStartFrame + 160) {
      heartCenterShown = true;
      heartCenterTime = timestamp;
      if (!heartFinalSalute) {
        heartFinalSalute = true;
        spawnFinalSalute();
      }
      App.hapticNotify('success');
    }

    if (heartCenterShown) {
      const elapsed = (timestamp - heartCenterTime) / 1000;
      const t = Math.min(1, elapsed / 1.2);
      const easeOut = 1 - Math.pow(1 - t, 3);
      const scale = 0.5 + 0.5 * easeOut;
      const cx = HEART_W / 2;
      const cy = HEART_H / 2 + Math.min(HEART_W, HEART_H) / 40;
      const baseFont = Math.min(HEART_W / 4, HEART_H / 5, 108);

      hctx.save();
      hctx.translate(cx, cy);
      hctx.scale(scale, scale);
      hctx.font = `bold ${baseFont}px Georgia, serif`;
      hctx.globalAlpha = easeOut * 0.35;
      hctx.fillStyle = '#FF6B9D';
      hctx.shadowColor = '#FF6B9D';
      hctx.shadowBlur = 45;
      hctx.fillText('Love You', 0, 0);

      hctx.globalAlpha = easeOut;
      hctx.fillStyle = '#FFFFFF';
      hctx.shadowColor = '#FFFFFF';
      hctx.shadowBlur = 18;
      hctx.fillText('Love You', 0, 0);
      hctx.restore();
    }
  }

  function startHeartAnimation() {
    heartFrame = 0;
    heartLastTime = 0;
    heartCenterShown = false;
    heartCenterTime = 0;
    heartBursts = [];
    touchWords = [];
    heartFinalSalute = false;
    heartWordsHint.classList.remove('hidden');
    heartFillStartFrame = initHeartParticles();
    buildBackground();
    if (heartAnimId) cancelAnimationFrame(heartAnimId);
    heartAnimId = requestAnimationFrame(drawHeart);
  }

  function stopHeartAnimation() {
    if (heartAnimId) cancelAnimationFrame(heartAnimId);
    heartAnimId = null;
  }

  function openHeartWords() {
    App.stopAllAudioExcept(heartMusic);
    heartWordsScreen.classList.add('active');
    heartWordsScreen.setAttribute('aria-hidden', 'false');
    heartWordsBack.classList.add('show');
    App.registerScreenBack(closeHeartWords, '#050208');

    heartResize();
    heartMusic.currentTime = 0;
    heartMusic.volume = 0.4;
    heartMusic.play().catch(() => {});
    startHeartAnimation();
  }

  function closeHeartWords() {
    stopHeartAnimation();
    heartWordsScreen.classList.remove('active');
    heartWordsScreen.setAttribute('aria-hidden', 'true');
    heartWordsBack.classList.remove('show');
    heartMusic.pause();
    heartMusic.currentTime = 0;
    App.clearScreenBack();
    App.resumeBgMusicIfEnabled();
  }

  document.getElementById('openHeartWords').addEventListener('click', openHeartWords);
  heartWordsBack.addEventListener('click', closeHeartWords);
})();
