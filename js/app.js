/* ============================================================
   LOVE TIMER — CORE APP, TELEGRAM WEBAPP & DIARY
   ============================================================ */

(function () {
  'use strict';

  const DATA = window.LOVE_DATA;
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

  // --- Telegram Mini App инициализация ---
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
      if (typeof tg.enableClosingConfirmation === 'function') tg.enableClosingConfirmation();
    } catch (e) {}
  }

  function hapticImpact(style = 'light') {
    try {
      if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred(style);
    } catch (e) {}
  }

  function hapticNotify(type = 'success') {
    try {
      if (tg && tg.HapticFeedback) tg.HapticFeedback.notificationOccurred(type);
    } catch (e) {}
  }

  function setTgChromeColor(hex) {
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', hex);
    if (!tg) return;
    try {
      if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor(hex);
      if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor(hex);
    } catch (e) {}
  }

  // --- Безопасное хранилище ---
  const memoryFallback = {};
  const safeStorage = {
    get(key, fallback = null) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v;
      } catch (e) {
        return Object.prototype.hasOwnProperty.call(memoryFallback, key) ? memoryFallback[key] : fallback;
      }
    },
    set(key, value) {
      try { localStorage.setItem(key, String(value)); }
      catch (e) { memoryFallback[key] = String(value); }
    },
    remove(key) {
      try { localStorage.removeItem(key); }
      catch (e) { delete memoryFallback[key]; }
    },
    getJSON(key, fallback) {
      try {
        const raw = this.get(key, null);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    }
  };

  // --- Безопасная математика и утилиты ---
  function clamp(v, lo, hi) {
    if (!isFinite(v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function safeExp(x) {
    if (!isFinite(x)) return 0;
    return Math.exp(clamp(x, -30, 30));
  }
  function safePow(base, exp) {
    if (!isFinite(base) || !isFinite(exp)) return 0;
    if (base < 0 && Math.abs(exp - Math.round(exp)) > 1e-9) return 0;
    const r = Math.pow(base, exp);
    return isFinite(r) ? r : 0;
  }
  function safeCbrt(x) { return isFinite(x) ? Math.cbrt(x) : 0; }
  function safeSqrt(x) { return (isFinite(x) && x >= 0) ? Math.sqrt(x) : 0; }
  function safeDiv(a, b) { return (!isFinite(a) || !isFinite(b) || Math.abs(b) < 1e-12) ? 0 : a / b; }
  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmallScreen = window.matchMedia('(max-width: 480px)').matches;
  const isLowPower = Boolean(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

  // --- Уведомления (Toast) ---
  const toastContainer = document.getElementById('toastContainer');
  function showToast(text, duration = 2600) {
    if (!toastContainer) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  // --- Кастомные диалоги (Confirm / Prompt) ---
  const customModal = document.getElementById('customModal');
  const dialogTitle = document.getElementById('dialogTitle');
  const dialogDesc = document.getElementById('dialogDesc');
  const dialogInput = document.getElementById('dialogInput');
  const dialogCancel = document.getElementById('dialogCancel');
  const dialogConfirm = document.getElementById('dialogConfirm');
  let activeDialogResolve = null;

  function openDialog({ title, desc = '', withInput = false, placeholder = '', confirmText = 'Да' }) {
    return new Promise((resolve) => {
      activeDialogResolve = resolve;
      dialogTitle.textContent = title;
      dialogDesc.textContent = desc;
      dialogDesc.style.display = desc ? 'block' : 'none';
      dialogInput.style.display = withInput ? 'block' : 'none';
      dialogInput.value = '';
      dialogInput.placeholder = placeholder;
      dialogConfirm.textContent = confirmText;
      customModal.classList.add('active');
      customModal.setAttribute('aria-hidden', 'false');
      if (withInput) setTimeout(() => dialogInput.focus(), 80);
    });
  }

  function closeDialog(result) {
    customModal.classList.remove('active');
    customModal.setAttribute('aria-hidden', 'true');
    if (activeDialogResolve) {
      const res = activeDialogResolve;
      activeDialogResolve = null;
      res(result);
    }
  }

  dialogCancel.addEventListener('click', () => closeDialog(null));
  dialogConfirm.addEventListener('click', () => {
    if (dialogInput.style.display !== 'none') {
      closeDialog(dialogInput.value.trim());
    } else {
      closeDialog(true);
    }
  });
  customModal.addEventListener('click', (e) => {
    if (e.target === customModal) closeDialog(null);
  });

  function showConfirm(title, desc) {
    return openDialog({ title, desc, withInput: false, confirmText: 'Подтвердить' }).then(Boolean);
  }
  function showPrompt(title, desc, placeholder) {
    return openDialog({ title, desc, withInput: true, placeholder, confirmText: 'Добавить' });
  }

  // --- Партикл-всплеск сердечек ---
  function burstHeartsAt(originX, originY, count = 12, emojis = ['❤️', '💖', '💕', '💗', '💓', '💞', '✨']) {
    if (prefersReducedMotion) return;
    const fragment = document.createDocumentFragment();
    const created = [];
    for (let i = 0; i < count; i++) {
      const heart = document.createElement('div');
      heart.className = 'burst-heart';
      heart.textContent = emojis[(Math.random() * emojis.length) | 0];
      heart.style.left = originX + 'px';
      heart.style.top = originY + 'px';
      heart.style.fontSize = (16 + Math.random() * 18) + 'px';
      heart.style.transform = 'translate(-50%, -50%) scale(0.8)';
      heart.style.opacity = '1';
      heart.style.transition = 'transform 1.25s cubic-bezier(0.22, 0.8, 0.4, 1), opacity 1.25s ease-out';
      fragment.appendChild(heart);
      created.push(heart);
    }
    document.body.appendChild(fragment);
    created.forEach(heart => {
      const angle = Math.random() * Math.PI * 2;
      const distance = 90 + Math.random() * 170;
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance - 70;
      requestAnimationFrame(() => {
        heart.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1.45) rotate(${Math.random() * 360}deg)`;
        heart.style.opacity = '0';
      });
      setTimeout(() => heart.remove(), 1350);
    });
  }

  // --- Менеджер аудио (никогда не играют 2 трека одновременно) ---
  const bgMusic = document.getElementById('bgMusic');
  const songPlayer = document.getElementById('songPlayer');
  const heartMusic = document.getElementById('heartMusic');
  const blueMusic = document.getElementById('blueMusic');
  const musicBtn = document.getElementById('musicBtn');

  let musicStarted = false;
  let musicOn = safeStorage.get('musicOn') !== 'false';
  let bgBroken = false;
  bgMusic.volume = 0.25;
  heartMusic.volume = 0.4;
  blueMusic.volume = 0.5;

  bgMusic.addEventListener('error', () => {
    bgBroken = true;
  });

  function updateMusicIcon() {
    musicBtn.textContent = musicOn ? '🔊' : '🔇';
  }
  updateMusicIcon();

  function stopAllAudioExcept(keepAudio) {
    [bgMusic, songPlayer, heartMusic, blueMusic].forEach(a => {
      if (a && a !== keepAudio && !a.paused) {
        a.pause();
      }
    });
  }

  function playMusicOnFirstClick() {
    if (!musicStarted && musicOn && !bgBroken && !activeBackHandler) {
      bgMusic.play().catch(() => {});
      musicStarted = true;
    }
  }

  function resumeBgMusicIfEnabled() {
    if (musicOn && musicStarted && !bgBroken && !activeBackHandler) {
      bgMusic.play().catch(() => {});
    }
  }

  musicBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hapticImpact('light');
    musicOn = !musicOn;
    safeStorage.set('musicOn', musicOn);
    if (musicOn) {
      if (bgBroken) {
        showToast('Фоновый трек недоступен без сети, но музыка в сюрпризах работает 🎵');
      } else {
        bgMusic.play().catch(() => {});
        musicStarted = true;
      }
    } else {
      bgMusic.pause();
    }
    updateMusicIcon();
  });

  // Автопауза при сворачивании Telegram / вкладки
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!bgMusic.paused) bgMusic.pause();
    } else {
      if (!activeBackHandler) resumeBgMusicIfEnabled();
    }
  });

  // --- Навигация и Telegram BackButton ---
  let activeBackHandler = null;

  function registerScreenBack(handler, headerColor) {
    activeBackHandler = handler;
    if (headerColor) setTgChromeColor(headerColor);
    if (tg && tg.BackButton) {
      try { tg.BackButton.show(); } catch (e) {}
    }
  }

  function clearScreenBack() {
    activeBackHandler = null;
    applyThemeByTime();
    if (tg && tg.BackButton) {
      try { tg.BackButton.hide(); } catch (e) {}
    }
  }

  if (tg && tg.BackButton) {
    tg.BackButton.onClick(() => {
      if (activeBackHandler) activeBackHandler();
    });
  }

  // --- Вкладки (Bottom Tab Bar) ---
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabViews = document.querySelectorAll('.tab-view');

  function switchTab(tabId) {
    hapticImpact('light');
    tabBtns.forEach(b => {
      const isTarget = b.dataset.tab === tabId;
      b.classList.toggle('active', isTarget);
      b.setAttribute('aria-selected', String(isTarget));
    });
    tabViews.forEach(v => {
      v.classList.toggle('active', v.id === tabId);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (tabId === 'tabDiary') {
      subscribeToDiary();
    }
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // --- Тема по времени суток ---
  let currentThemeColor = '#c44569';
  function applyThemeByTime() {
    const h = new Date().getHours();
    document.body.classList.remove('theme-day', 'theme-night', 'theme-evening');
    if (h >= 6 && h < 18) {
      document.body.classList.add('theme-day');
      currentThemeColor = '#c44569';
    } else if (h >= 18 && h < 22) {
      document.body.classList.add('theme-evening');
      currentThemeColor = '#d64d6d';
    } else {
      document.body.classList.add('theme-night');
      currentThemeColor = '#1a1a3e';
    }
    if (!activeBackHandler) setTgChromeColor(currentThemeColor);
  }
  applyThemeByTime();
  setInterval(applyThemeByTime, 60000);

  // --- Фоновые сердечки ---
  if (!prefersReducedMotion) {
    const bgHearts = ['❤️', '💕', '💖', '💗', '💓'];
    const heartCount = isSmallScreen || isLowPower ? 7 : 14;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < heartCount; i++) {
      const h = document.createElement('div');
      h.className = 'heart-bg';
      h.textContent = bgHearts[(Math.random() * bgHearts.length) | 0];
      h.style.left = Math.random() * 100 + '%';
      h.style.fontSize = (14 + Math.random() * 20) + 'px';
      h.style.animationDuration = (11 + Math.random() * 9) + 's';
      h.style.animationDelay = (Math.random() * 10) + 's';
      fragment.appendChild(h);
    }
    document.body.appendChild(fragment);
  }

  // --- Таймер и статистика ---
  const daysEl = document.getElementById('days');
  const hoursEl = document.getElementById('hours');
  const minutesEl = document.getElementById('minutes');
  const secondsEl = document.getElementById('seconds');
  const milestoneCard = document.getElementById('milestoneCard');
  const statsModal = document.getElementById('statsModal');
  const closeStatsBtn = document.getElementById('closeStatsBtn');
  const timerGrid = document.getElementById('timerGrid');
  const quickOpenStats = document.getElementById('quickOpenStats');
  const milestonesList = document.getElementById('milestonesList');

  function pluralDays(n) {
    const mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'день';
    if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return 'дня';
    return 'дней';
  }

  function updateTimer() {
    const diff = Math.max(0, new Date() - DATA.START_DATE);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor(diff / 1000) % 60;

    const dStr = String(days);
    const hStr = String(hours).padStart(2, '0');
    const mStr = String(minutes).padStart(2, '0');
    const sStr = String(seconds).padStart(2, '0');

    if (daysEl.textContent !== dStr) daysEl.textContent = dStr;
    if (hoursEl.textContent !== hStr) hoursEl.textContent = hStr;
    if (minutesEl.textContent !== mStr) minutesEl.textContent = mStr;
    if (secondsEl.textContent !== sStr) secondsEl.textContent = sStr;

    if (statsModal && statsModal.classList.contains('active')) {
      updateStatsNumbers(diff);
    }
  }

  function updateMilestone() {
    const diffDays = Math.max(0, Math.floor((new Date() - DATA.START_DATE) / (1000 * 60 * 60 * 24)));
    const next = DATA.MILESTONES_DAYS.find(m => m > diffDays);
    if (next) {
      const left = next - diffDays;
      milestoneCard.textContent = `🎉 До ${next}-го дня вместе осталось ${left} ${pluralDays(left)}`;
    } else {
      milestoneCard.textContent = `💞 Мы вместе уже больше ${DATA.MILESTONES_DAYS[DATA.MILESTONES_DAYS.length - 1]} дней — и это только начало`;
    }
  }

  updateTimer();
  updateMilestone();
  setInterval(updateTimer, 1000);
  setInterval(updateMilestone, 60000);

  function updateStatsNumbers(diff) {
    const totalSecs = Math.floor(diff / 1000);
    const totalMins = Math.floor(totalSecs / 60);
    const totalHours = Math.floor(totalMins / 60);
    const totalWeeks = Math.floor(totalHours / (24 * 7));

    document.getElementById('statTotalHours').textContent = totalHours.toLocaleString('ru-RU');
    document.getElementById('statTotalMins').textContent = totalMins.toLocaleString('ru-RU');
    document.getElementById('statTotalSecs').textContent = totalSecs.toLocaleString('ru-RU');
    document.getElementById('statWeeks').textContent = totalWeeks.toLocaleString('ru-RU');
  }

  function renderMilestonesSheet() {
    const now = new Date();
    const diffDays = Math.max(0, (now - DATA.START_DATE) / (1000 * 60 * 60 * 24));
    const upcoming = DATA.MILESTONES_DAYS.filter(m => m > diffDays).slice(0, 4);
    milestonesList.innerHTML = '';

    upcoming.forEach(m => {
      const targetDate = new Date(DATA.START_DATE.getTime() + m * 86400000);
      const dateStr = targetDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
      const pct = Math.min(100, Math.round((diffDays / m) * 100));
      const left = Math.ceil(m - diffDays);

      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.innerHTML = `
        <div class="milestone-row-top">
          <span>✨ ${m} дней (${dateStr})</span>
          <span>осталось ${left} дн.</span>
        </div>
        <div class="milestone-row-bar">
          <div class="milestone-row-fill" style="width:${pct}%"></div>
        </div>
      `;
      milestonesList.appendChild(row);
    });
  }

  function openStatsModal() {
    hapticImpact('light');
    updateStatsNumbers(Math.max(0, new Date() - DATA.START_DATE));
    renderMilestonesSheet();
    statsModal.classList.add('active');
    statsModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }

  function closeStatsModal() {
    statsModal.classList.remove('active');
    statsModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  timerGrid.addEventListener('click', openStatsModal);
  milestoneCard.addEventListener('click', openStatsModal);
  quickOpenStats.addEventListener('click', openStatsModal);
  closeStatsBtn.addEventListener('click', closeStatsModal);
  statsModal.addEventListener('click', (e) => {
    if (e.target === statsModal) closeStatsModal();
  });

  // --- Послания и сюрприз ---
  let shownCount = parseInt(safeStorage.get('loveCount', '0'), 10) || 0;
  let usedIndexes = safeStorage.getJSON('usedIndexes', []);
  if (!Array.isArray(usedIndexes)) usedIndexes = [];
  let specialShown = safeStorage.get('specialShown') === 'true';

  const card = document.getElementById('messageCard');
  const loveBtn = document.getElementById('loveBtn');
  const resetBtn = document.getElementById('resetBtn');
  const counter = document.getElementById('counter');
  const progressWrap = document.getElementById('progressWrap');
  const progressLabel = document.getElementById('progressLabel');
  const progressFill = document.getElementById('progressFill');
  let msgTimeoutId = null;

  function updateCounterText() {
    if (shownCount === 0) counter.textContent = 'Нажми на кнопку — и получи послание 💌';
    else if (shownCount === 1) counter.textContent = 'Ты открыла 1 послание 💗';
    else counter.textContent = `Ты открыла ${shownCount} посланий 💗`;
  }

  function updateProgress() {
    const left = Math.max(0, 10 - shownCount);
    if (specialShown) {
      progressWrap.style.display = 'none';
    } else {
      progressWrap.style.display = 'flex';
      progressLabel.textContent = `🎁 До сюрприза осталось: ${left}`;
      progressFill.style.width = Math.min(100, (shownCount / 10) * 100) + '%';
    }
  }

  updateCounterText();
  updateProgress();
  if (shownCount > 0) loveBtn.textContent = '💖 Ещё послание!';

  function getRandomMessage() {
    if (usedIndexes.length >= DATA.MESSAGES.length) usedIndexes = [];
    let idx;
    let guard = 0;
    do {
      idx = Math.floor(Math.random() * DATA.MESSAGES.length);
      guard++;
    } while (usedIndexes.includes(idx) && guard < 300);
    usedIndexes.push(idx);
    safeStorage.set('usedIndexes', JSON.stringify(usedIndexes));
    return DATA.MESSAGES[idx];
  }

  loveBtn.addEventListener('click', () => {
    hapticImpact('medium');
    playMusicOnFirstClick();
    if (msgTimeoutId) clearTimeout(msgTimeoutId);

    card.classList.remove('show', 'special');
    const rect = loveBtn.getBoundingClientRect();

    msgTimeoutId = setTimeout(() => {
      if (shownCount >= 10 && !specialShown) {
        card.innerHTML = DATA.SPECIAL_MESSAGE;
        card.classList.add('show', 'special');
        specialShown = true;
        safeStorage.set('specialShown', 'true');
        progressWrap.style.display = 'none';
        burstHeartsAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 28);
        hapticNotify('success');
      } else {
        card.textContent = getRandomMessage();
        card.classList.add('show');
        burstHeartsAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
      }
      loveBtn.textContent = '💖 Ещё послание!';
    }, 120);

    shownCount++;
    safeStorage.set('loveCount', shownCount);
    updateCounterText();
    updateProgress();
  });

  resetBtn.addEventListener('click', async () => {
    const ok = await showConfirm('Сбросить счётчик?', 'Сбросить счётчик посланий и главный сюрприз?');
    if (!ok) return;
    shownCount = 0;
    usedIndexes = [];
    specialShown = false;
    safeStorage.remove('loveCount');
    safeStorage.remove('usedIndexes');
    safeStorage.remove('specialShown');
    card.classList.remove('show', 'special');
    card.textContent = '';
    loveBtn.textContent = '💌 Скажи мне что-то тёплое';
    updateCounterText();
    updateProgress();
    hapticNotify('success');
    showToast('Счётчик обновлён ✨');
  });

  // --- Идентификация пользователя (Telegram или локальный ID) ---
  const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user : null;
  let myUserId = tgUser && tgUser.id
    ? 'tg_' + tgUser.id
    : safeStorage.get('myUserId');
  if (!myUserId) {
    myUserId = 'user_' + Math.random().toString(36).slice(2, 11);
    safeStorage.set('myUserId', myUserId);
  }
  const myUserName = tgUser && tgUser.first_name ? tgUser.first_name : 'С любовью';

  // ============================================================
  // ДНЕВНИК И КАЛЕНДАРЬ (Firebase + локальный офлайн-кэш)
  // ============================================================
  const diaryInput = document.getElementById('diaryInput');
  const diarySaveBtn = document.getElementById('diarySaveBtn');
  const diaryList = document.getElementById('diaryList');
  const calendarGrid = document.getElementById('calendarGrid');
  const calendarMonth = document.getElementById('calendarMonth');
  const prevMonthBtn = document.getElementById('prevMonth');
  const nextMonthBtn = document.getElementById('nextMonth');
  const calendarFilterBar = document.getElementById('calendarFilterBar');
  const calendarFilterText = document.getElementById('calendarFilterText');
  const clearDateFilterBtn = document.getElementById('clearDateFilterBtn');
  const syncBadge = document.getElementById('syncBadge');
  const diaryCharCount = document.getElementById('diaryCharCount');
  const moodPicker = document.getElementById('moodPicker');

  const REACTIONS = ['❤️', '😍', '🥰', '😘', '💋', '🌸'];
  const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  const nowDate = new Date();
  let currentYear = nowDate.getFullYear();
  let currentMonth = nowDate.getMonth();
  let selectedDate = null;
  let selectedMood = '❤️';
  let allEntries = safeStorage.getJSON('diaryCache', []);
  let unsubscribeDiary = null;
  let isCloudMode = false;
  let fbRetryCount = 0;

  diaryInput.addEventListener('input', () => {
    diaryCharCount.textContent = `${diaryInput.value.length} / 500`;
  });

  moodPicker.addEventListener('click', (e) => {
    const chip = e.target.closest('.mood-chip');
    if (!chip) return;
    hapticImpact('light');
    selectedMood = chip.dataset.mood || '❤️';
    moodPicker.querySelectorAll('.mood-chip').forEach(c => c.classList.toggle('active', c === chip));
  });

  clearDateFilterBtn.addEventListener('click', () => {
    selectedDate = null;
    renderCalendar();
    renderDiary();
  });

  function subscribeToDiary() {
    if (unsubscribeDiary) return;
    const fb = window.firebaseDB;
    if (!fb) {
      if (fbRetryCount < 8 && !window.firebaseError) {
        fbRetryCount++;
        setTimeout(subscribeToDiary, 500);
      } else {
        isCloudMode = false;
        syncBadge.textContent = '📱 Офлайн-режим';
        renderCalendar();
        renderDiary();
      }
      return;
    }

    try {
      const q = fb.query(fb.collection(fb.db, 'diary'), fb.orderBy('timestamp', 'desc'));
      unsubscribeDiary = fb.onSnapshot(q, (snapshot) => {
        isCloudMode = true;
        syncBadge.textContent = '☁️ Облако онлайн';
        allEntries = [];
        snapshot.forEach(docSnap => {
          const data = docSnap.data();
          allEntries.push({
            id: docSnap.id,
            text: data.text || '',
            date: data.date || '',
            dateKey: data.dateKey || '',
            author: data.author || '',
            authorName: data.authorName || '',
            mood: data.mood || '',
            reactions: data.reactions || {}
          });
        });
        safeStorage.set('diaryCache', JSON.stringify(allEntries.slice(0, 100)));
        renderCalendar();
        renderDiary();
      }, (error) => {
        console.warn('Firebase snapshot error:', error);
        isCloudMode = false;
        syncBadge.textContent = '📱 Локальный кэш';
        renderCalendar();
        renderDiary();
      });
    } catch (e) {
      isCloudMode = false;
      syncBadge.textContent = '📱 Локальный кэш';
      renderCalendar();
      renderDiary();
    }
  }

  window.addEventListener('firebase-ready', () => {
    subscribeToDiary();
  });
  window.addEventListener('firebase-failed', () => {
    syncBadge.textContent = '📱 Локальный режим';
    renderCalendar();
    renderDiary();
  });

  let isSavingDiary = false;
  diarySaveBtn.addEventListener('click', async () => {
    if (isSavingDiary) return;
    const text = diaryInput.value.trim();
    if (!text) {
      showToast('Напиши хоть пару слов 💌');
      return;
    }

    isSavingDiary = true;
    diarySaveBtn.disabled = true;
    diarySaveBtn.textContent = '⏳ Сохраняю...';

    const now = new Date();
    const dateStr = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) +
      ', ' + now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    const dateKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

    const fb = window.firebaseDB;
    if (fb && isCloudMode) {
      try {
        await fb.addDoc(fb.collection(fb.db, 'diary'), {
          text,
          date: dateStr,
          dateKey,
          timestamp: fb.serverTimestamp(),
          author: myUserId,
          authorName: myUserName,
          mood: selectedMood,
          reactions: {}
        });
        diaryInput.value = '';
        diaryCharCount.textContent = '0 / 500';
        const r = diarySaveBtn.getBoundingClientRect();
        burstHeartsAt(r.left + r.width / 2, r.top, 12);
        hapticNotify('success');
        showToast('Запись сохранена в дневник 💖');
      } catch (e) {
        console.warn('Firestore save failed, saving locally:', e);
        saveDiaryLocal(text, dateStr, dateKey);
      }
    } else {
      saveDiaryLocal(text, dateStr, dateKey);
    }

    isSavingDiary = false;
    diarySaveBtn.disabled = false;
    diarySaveBtn.textContent = '💾 Сохранить';
  });

  function saveDiaryLocal(text, dateStr, dateKey) {
    const localEntry = {
      id: 'local_' + Date.now(),
      text,
      date: dateStr,
      dateKey,
      author: myUserId,
      authorName: myUserName,
      mood: selectedMood,
      reactions: {},
      local: true
    };
    allEntries.unshift(localEntry);
    safeStorage.set('diaryCache', JSON.stringify(allEntries.slice(0, 100)));
    diaryInput.value = '';
    diaryCharCount.textContent = '0 / 500';
    renderCalendar();
    renderDiary();
    hapticNotify('success');
    showToast('Сохранено локально на устройстве 📱');
  }

  function renderDiary() {
    diaryList.innerHTML = '';
    let entriesToShow = allEntries;
    if (selectedDate) {
      entriesToShow = allEntries.filter(e => e.dateKey === selectedDate);
      calendarFilterBar.style.display = 'flex';
      calendarFilterText.textContent = `📅 Выбрано: ${selectedDate}`;
    } else {
      calendarFilterBar.style.display = 'none';
    }

    if (entriesToShow.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'diary-empty';
      empty.textContent = selectedDate ? 'В этот день записей нет 📅' : 'Пока здесь пусто — напиши первую запись 💌';
      diaryList.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    entriesToShow.forEach(entry => {
      const item = document.createElement('div');
      item.className = 'diary-item';

      const metaEl = document.createElement('div');
      metaEl.className = 'diary-meta';

      if (entry.mood || entry.authorName) {
        const authorEl = document.createElement('span');
        authorEl.className = 'diary-author';
        authorEl.textContent = `${entry.mood ? entry.mood + ' ' : ''}${entry.authorName || 'Запись'}`;
        metaEl.appendChild(authorEl);
      }

      const dateEl = document.createElement('span');
      dateEl.className = 'diary-date';
      dateEl.textContent = entry.date;
      metaEl.appendChild(dateEl);

      const textEl = document.createElement('div');
      textEl.className = 'diary-text';
      textEl.textContent = entry.text;

      const reactionsWrap = document.createElement('div');
      reactionsWrap.className = 'diary-reactions';

      REACTIONS.forEach(emoji => {
        const users = (entry.reactions && entry.reactions[emoji]) || [];
        const count = users.length;
        const isMine = users.includes(myUserId);
        const rBtn = document.createElement('button');
        rBtn.type = 'button';
        rBtn.className = 'reaction-btn' + (isMine ? ' active' : '');
        rBtn.innerHTML = `<span>${emoji}</span>${count > 0 ? `<span class="reaction-count">${count}</span>` : ''}`;

        rBtn.addEventListener('click', async () => {
          hapticImpact('light');
          const fb = window.firebaseDB;
          if (fb && isCloudMode && !String(entry.id).startsWith('local_')) {
            try {
              const entryRef = fb.doc(fb.db, 'diary', entry.id);
              await fb.updateDoc(entryRef, {
                ['reactions.' + emoji]: isMine ? fb.arrayRemove(myUserId) : fb.arrayUnion(myUserId)
              });
            } catch (e) { console.warn('Reaction error:', e); }
          } else {
            entry.reactions = entry.reactions || {};
            entry.reactions[emoji] = entry.reactions[emoji] || [];
            if (isMine) {
              entry.reactions[emoji] = entry.reactions[emoji].filter(u => u !== myUserId);
            } else {
              entry.reactions[emoji].push(myUserId);
            }
            safeStorage.set('diaryCache', JSON.stringify(allEntries.slice(0, 100)));
            renderDiary();
          }
        });
        reactionsWrap.appendChild(rBtn);
      });

      item.appendChild(metaEl);
      item.appendChild(textEl);
      item.appendChild(reactionsWrap);

      if (entry.author === myUserId || !entry.author) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'diary-delete';
        delBtn.setAttribute('aria-label', 'Удалить запись');
        delBtn.textContent = '×';
        delBtn.addEventListener('click', async () => {
          const ok = await showConfirm('Удалить запись?', 'Эта запись исчезнет из дневника.');
          if (!ok) return;
          const fb = window.firebaseDB;
          if (fb && isCloudMode && !String(entry.id).startsWith('local_')) {
            try { await fb.deleteDoc(fb.doc(fb.db, 'diary', entry.id)); } catch (e) { console.warn(e); }
          } else {
            allEntries = allEntries.filter(e => e.id !== entry.id);
            safeStorage.set('diaryCache', JSON.stringify(allEntries.slice(0, 100)));
            renderCalendar();
            renderDiary();
          }
        });
        item.appendChild(delBtn);
      }

      fragment.appendChild(item);
    });
    diaryList.appendChild(fragment);
  }

  function renderCalendar() {
    calendarMonth.textContent = MONTH_NAMES[currentMonth] + ' ' + currentYear;
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startWeekday = (firstDay.getDay() + 6) % 7;
    const today = new Date();
    const todayKey = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    const daysWithEntries = new Set();
    allEntries.forEach(e => { if (e.dateKey) daysWithEntries.add(e.dateKey); });

    calendarGrid.innerHTML = '';
    DAY_NAMES.forEach(name => {
      const d = document.createElement('div');
      d.className = 'calendar-day-name';
      d.textContent = name;
      calendarGrid.appendChild(d);
    });
    for (let i = 0; i < startWeekday; i++) {
      calendarGrid.appendChild(document.createElement('div'));
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = currentYear + '-' + String(currentMonth + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      const cell = document.createElement('div');
      cell.className = 'calendar-day';
      cell.textContent = day;
      if (dateKey === todayKey) cell.classList.add('today');
      if (daysWithEntries.has(dateKey)) cell.classList.add('has-entry');
      if (dateKey === selectedDate) cell.classList.add('selected');
      cell.addEventListener('click', () => {
        hapticImpact('light');
        selectedDate = (selectedDate === dateKey) ? null : dateKey;
        renderCalendar();
        renderDiary();
      });
      calendarGrid.appendChild(cell);
    }
  }

  prevMonthBtn.addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    selectedDate = null;
    renderCalendar();
    renderDiary();
  });
  nextMonthBtn.addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    selectedDate = null;
    renderCalendar();
    renderDiary();
  });

  renderCalendar();
  renderDiary();

  // Экспортируем общие хелперы для остальных модулей
  window.LoveApp = {
    tg,
    hapticImpact,
    hapticNotify,
    safeStorage,
    clamp,
    safeExp,
    safePow,
    safeCbrt,
    safeSqrt,
    safeDiv,
    formatTime,
    prefersReducedMotion,
    isSmallScreen,
    isLowPower,
    showToast,
    showConfirm,
    showPrompt,
    burstHeartsAt,
    stopAllAudioExcept,
    resumeBgMusicIfEnabled,
    registerScreenBack,
    clearScreenBack,
    myUserId,
    myUserName,
    getActiveBackHandler: () => activeBackHandler
  };
})();
