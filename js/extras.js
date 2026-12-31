/* ============================================================
   ИНТЕРАКТИВ: ЖИВЫЕ ПОЦЕЛУИ, ПЕЧЕНЬКА И МИНИ-ИГРА
   ============================================================ */

(function () {
  'use strict';

  const App = window.LoveApp;
  const DATA = window.LOVE_DATA;

  // ============================================================
  // 1. ЖИВЫЕ ПОЦЕЛУИ (Firebase + локальный счётчик)
  // ============================================================
  const kissCountBadge = document.getElementById('kissCountBadge');
  const topKissPill = document.getElementById('topKissPill');
  const sendKissBtn = document.getElementById('sendKissBtn');

  // Each browser owns a counter. The diary query orders by timestamp,
  // so these documents (without timestamp) never appear as diary entries.
  const storage = App.safeStorage;
  const device = storage.get('kissDevice') || Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  storage.set('kissDevice',device);
  const ownKey = 'kiss-' + device;
  kissCountBadge.textContent = storage.get('cloudKissCount','0');
  let unsubscribe, retry;
  function subscribeKisses() {
    const fb = window.firebaseDB;
    if (!fb || unsubscribe) return;
    const q = fb.query(fb.collection(fb.db,'diary'),fb.orderBy('kissTotal'));
    unsubscribe = fb.onSnapshot(q, {includeMetadataChanges:true}, snap => {
      if (snap.metadata.fromCache) return;
      let total = 0, incoming = 0;
      snap.forEach(row => {
        const d = row.data();
        if (!Number.isSafeInteger(d.kissTotal) || d.kissTotal < 0) return;
        total += d.kissTotal;
        if (row.id === ownKey || d.sender === App.myUserId || row.metadata.hasPendingWrites) return;
        const key = 'seen-' + row.id;
        const seen = storage.get(key);
        if (!document.hidden) {
          incoming += seen === null ? 1 : Math.max(0,d.kissTotal - Number(seen));
          storage.set(key,d.kissTotal);
        }
      });
      if (!snap.metadata.hasPendingWrites) {
        kissCountBadge.textContent = String(total);
        storage.set('cloudKissCount',total);
      }
      if (incoming) {
        App.hapticNotify('success');
        App.burstHeartsAt(innerWidth/2,innerHeight/3,22,['💋','❤️','💖','😘']);
        App.showToast(incoming === 1 ? '💋 Тебе прилетел поцелуй!' : '💋 Новых поцелуев — ' + incoming);
      }
    }, err => {
      console.warn('Kiss sync',err.code);
      unsubscribe = null;
      clearTimeout(retry);
      retry = setTimeout(subscribeKisses,30000);
    });
  }
  window.addEventListener('firebase-ready',subscribeKisses);
  subscribeKisses();
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) return;
    unsubscribe?.();
    unsubscribe = null;
    subscribeKisses();
  });

  async function triggerKiss(sourceEl) {
    const fb = window.firebaseDB;
    if (!fb || !navigator.onLine) {
      App.showToast('Нет связи. Попробуй отправить поцелуй ещё раз 💌');
      return;
    }
    const rect = sourceEl.getBoundingClientRect();
    App.hapticImpact('medium');
    App.burstHeartsAt(rect.left+rect.width/2,rect.top+rect.height/2,18,['💋','❤️','😘','💖','✨']);
    const timer = setTimeout(()=>App.showToast('Жду подтверждения от сервера…'),3500);
    try {
      await fb.setDoc(fb.doc(fb.db,'diary',ownKey),{
        kissTotal:fb.increment(1), sender:App.myUserId, updatedAt:fb.serverTimestamp()
      },{merge:true});
      App.showToast('💋 Поцелуй отправлен!');
    } catch (err) {
      console.warn('Kiss send',err.code);
      App.showToast(err.code === 'permission-denied' ? 'Firebase запретил отправку поцелуя' : 'Не удалось отправить поцелуй');
    } finally { clearTimeout(timer); }
  }

  sendKissBtn.addEventListener('click', () => triggerKiss(sendKissBtn));
  topKissPill.addEventListener('click', () => triggerKiss(topKissPill));

  // ============================================================
  // 2. ПЕЧЕНЬКА С СЮРПРИЗОМ
  // ============================================================
  const cookieBtn = document.getElementById('cookieBtn');
  const cookieEmoji = document.getElementById('cookieEmoji');
  const cookieText = document.getElementById('cookieText');
  const cookieCountLabel = document.getElementById('cookieCountLabel');

  let cookieCount = parseInt(App.safeStorage.get('cookieCount', '0'), 10) || 0;
  let lastCookieIdx = -1;
  cookieCountLabel.textContent = `Открыто: ${cookieCount}`;

  cookieBtn.addEventListener('click', () => {
    const list = DATA.COOKIE_FORTUNES;
    if (!list || list.length === 0) return;

    let idx;
    do {
      idx = Math.floor(Math.random() * list.length);
    } while (idx === lastCookieIdx && list.length > 1);
    lastCookieIdx = idx;

    cookieCount++;
    App.safeStorage.set('cookieCount', cookieCount);
    cookieCountLabel.textContent = `Открыто: ${cookieCount}`;

    cookieBtn.classList.remove('cracked');
    void cookieBtn.offsetWidth;
    cookieBtn.classList.add('cracked');
    cookieEmoji.textContent = '✨';
    setTimeout(() => { cookieEmoji.textContent = '🥠'; }, 450);

    cookieText.textContent = list[idx];
    App.hapticImpact('medium');
    const r = cookieBtn.getBoundingClientRect();
    App.burstHeartsAt(r.left + r.width / 2, r.top + r.height / 2, 10, ['✨', '🥠', '💖', '💫']);
  });

  // ============================================================
  // 3. МИНИ-ИГРА: ПОЙМАЙ СЕРДЕЧКИ (15 СЕКУНД)
  // ============================================================
  const gameArena = document.getElementById('gameArena');
  const gameOverlay = document.getElementById('gameOverlay');
  const gameOverlayText = document.getElementById('gameOverlayText');
  const gameStartBtn = document.getElementById('gameStartBtn');
  const gameScoreEl = document.getElementById('gameScore');
  const gameTimeEl = document.getElementById('gameTime');
  const gameBestLabel = document.getElementById('gameBestLabel');

  let bestScore = parseInt(App.safeStorage.get('heartGameBest', '0'), 10) || 0;
  gameBestLabel.textContent = `Рекорд: ${bestScore}`;

  let gameActive = false;
  let score = 0;
  let timeLeft = 15;
  let gameRafId = null;
  let timerIntervalId = null;
  let lastSpawnAt = 0;
  let lastFrameAt = 0;
  const activeItems = [];

  const HEART_TYPES = [
    { icon: '❤️', pts: 1 },
    { icon: '💖', pts: 2 },
    { icon: '💙', pts: 2 },
    { icon: '🌟', pts: 5 }
  ];

  function spawnGameHeart() {
    const roll = Math.random();
    const type = roll > 0.88 ? HEART_TYPES[3] : HEART_TYPES[Math.floor(Math.random() * 3)];
    const arenaW = gameArena.clientWidth || 300;
    const x = 26 + Math.random() * Math.max(40, arenaW - 52);

    const el = document.createElement('div');
    el.className = 'game-heart';
    el.textContent = type.icon;
    el.style.left = x + 'px';
    el.style.top = '-20px';

    const item = {
      el,
      x,
      y: -20,
      speed: 85 + Math.random() * 75,
      pts: type.pts,
      caught: false
    };

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (!gameActive || item.caught) return;
      item.caught = true;
      score += item.pts;
      gameScoreEl.textContent = String(score);
      App.hapticImpact(item.pts >= 5 ? 'medium' : 'light');

      const pop = document.createElement('div');
      pop.className = 'game-pop';
      pop.textContent = '+' + item.pts;
      pop.style.left = item.x + 'px';
      pop.style.top = item.y + 'px';
      gameArena.appendChild(pop);
      setTimeout(() => pop.remove(), 550);

      el.remove();
    });

    gameArena.appendChild(el);
    activeItems.push(item);
  }

  function clearArenaItems() {
    while (activeItems.length > 0) {
      const it = activeItems.pop();
      it.el.remove();
    }
  }

  function endGame() {
    gameActive = false;
    if (gameRafId) cancelAnimationFrame(gameRafId);
    if (timerIntervalId) clearInterval(timerIntervalId);
    gameRafId = null;
    timerIntervalId = null;
    clearArenaItems();

    let isNewRecord = false;
    if (score > bestScore) {
      bestScore = score;
      isNewRecord = true;
      App.safeStorage.set('heartGameBest', bestScore);
      gameBestLabel.textContent = `Рекорд: ${bestScore}`;
    }

    gameOverlayText.textContent = isNewRecord
      ? `🎉 Новый рекорд: ${score} очков! Круто!`
      : `💖 Ты набрал(а) ${score} очков! Сыграем ещё?`;
    gameStartBtn.textContent = '🔁 Ещё раз';
    gameOverlay.classList.remove('hidden');

    if (score > 0) {
      const r = gameArena.getBoundingClientRect();
      App.burstHeartsAt(r.left + r.width / 2, r.top + r.height / 2, 18);
      App.hapticNotify('success');
    }
  }

  function gameLoop(now) {
    if (!gameActive) return;
    if (!lastFrameAt) lastFrameAt = now;
    const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
    lastFrameAt = now;

    if (now - lastSpawnAt > 420) {
      lastSpawnAt = now;
      spawnGameHeart();
    }

    const arenaH = gameArena.clientHeight || 200;
    for (let i = activeItems.length - 1; i >= 0; i--) {
      const it = activeItems[i];
      if (it.caught) {
        activeItems.splice(i, 1);
        continue;
      }
      it.y += it.speed * dt;
      it.el.style.top = it.y + 'px';
      if (it.y > arenaH + 30) {
        it.el.remove();
        activeItems.splice(i, 1);
      }
    }

    gameRafId = requestAnimationFrame(gameLoop);
  }

  function startGame() {
    clearArenaItems();
    score = 0;
    timeLeft = 15;
    gameScoreEl.textContent = '0';
    gameTimeEl.textContent = '15';
    gameOverlay.classList.add('hidden');
    gameActive = true;
    lastFrameAt = 0;
    lastSpawnAt = 0;

    App.hapticImpact('medium');
    spawnGameHeart();

    timerIntervalId = setInterval(() => {
      if (!gameActive) return;
      timeLeft--;
      gameTimeEl.textContent = String(Math.max(0, timeLeft));
      if (timeLeft <= 0) endGame();
    }, 1000);

    gameRafId = requestAnimationFrame(gameLoop);
  }

  gameStartBtn.addEventListener('click', startGame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && gameActive) endGame();
  });
})();
