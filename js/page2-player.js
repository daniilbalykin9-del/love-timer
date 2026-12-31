/* ============================================================
   СТРАНИЦА «ДЛЯ ТЕБЯ»: ФОТО, ПЛЕЕР И СИНХРОННЫЙ ТЕКСТ
   ============================================================ */

(function () {
  'use strict';

  const App = window.LoveApp;
  const LYRICS = window.LOVE_DATA.LYRICS;

  const page2 = document.getElementById('page2');
  const backBtn = document.getElementById('backBtn');
  const songPlayer = document.getElementById('songPlayer');
  const lyricPrev = document.getElementById('lyricPrev');
  const lyricText = document.getElementById('lyricText');
  const lyricNext = document.getElementById('lyricNext');
  const eqBars = document.getElementById('eqBars');
  const finalScreen = document.getElementById('finalScreen');
  const replayBtn = document.getElementById('replayBtn');
  const finalExitBtn = document.getElementById('finalExitBtn');
  const seekRange = document.getElementById('seekRange');
  const curTimeEl = document.getElementById('curTime');
  const durTimeEl = document.getElementById('durTime');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const skipBackBtn = document.getElementById('skipBackBtn');
  const skipFwdBtn = document.getElementById('skipFwdBtn');
  const songVolBtn = document.getElementById('songVolBtn');
  const ourPhoto = document.getElementById('ourPhoto');
  const photoFrame = document.getElementById('photoFrame');

  const SYNC_WINDOW = 0.45;
  let lyricIndex = 0;
  let lastShownIndex = -1;
  let lyricSwitchTimer = null;
  let progressRafId = null;
  let finalShown = false;
  let isSeeking = false;
  let songMuted = false;

  // Запасной смайлик, если фото не загрузилось
  ourPhoto.addEventListener('error', function onPhotoError() {
    this.style.display = 'none';
    const fallback = document.createElement('span');
    fallback.className = 'photo-fallback';
    fallback.textContent = '❤️';
    this.insertAdjacentElement('afterend', fallback);
  }, { once: true });

  // Двойной тап или обычный тап по фото — всплеск сердечек
  let lastTap = 0;
  function photoBurst() {
    const rect = photoFrame.getBoundingClientRect();
    App.burstHeartsAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
    App.hapticImpact('light');
  }
  photoFrame.addEventListener('dblclick', photoBurst);
  photoFrame.addEventListener('touchend', () => {
    const now = Date.now();
    if (now - lastTap < 320) photoBurst();
    lastTap = now;
  }, { passive: true });

  function setLyricDisplay(idx, animate) {
    if (lyricSwitchTimer) {
      clearTimeout(lyricSwitchTimer);
      lyricSwitchTimer = null;
    }

    const applyContent = () => {
      if (idx < 0) {
        lyricPrev.textContent = '';
        lyricText.textContent = '♪ Вступление… ♪';
        lyricNext.textContent = LYRICS[0] ? LYRICS[0].text : '';
      } else {
        lyricPrev.textContent = idx > 0 ? LYRICS[idx - 1].text : '';
        lyricText.textContent = LYRICS[idx] ? LYRICS[idx].text : '';
        lyricNext.textContent = idx + 1 < LYRICS.length ? LYRICS[idx + 1].text : '✨';
      }
      lyricText.classList.remove('switching');
    };

    if (!animate) {
      applyContent();
      return;
    }

    lyricText.classList.add('switching');
    lyricSwitchTimer = setTimeout(applyContent, 180);
  }

  function resyncLyricsToTime(t) {
    let idx = -1;
    for (let i = 0; i < LYRICS.length; i++) {
      if (t >= LYRICS[i].time - SYNC_WINDOW) idx = i;
      else break;
    }
    lastShownIndex = idx;
    lyricIndex = idx + 1;
    setLyricDisplay(idx, false);
  }

  function updatePlayUI() {
    const playing = !songPlayer.paused && !songPlayer.ended;
    playPauseBtn.textContent = playing ? '⏸️' : '▶️';
    eqBars.classList.toggle('playing', playing);
  }

  songPlayer.addEventListener('play', updatePlayUI);
  songPlayer.addEventListener('pause', updatePlayUI);
  songPlayer.addEventListener('ended', () => {
    updatePlayUI();
    if (page2.classList.contains('active')) showFinal();
  });

  songPlayer.addEventListener('loadedmetadata', () => {
    if (isFinite(songPlayer.duration)) {
      durTimeEl.textContent = App.formatTime(songPlayer.duration);
    }
  });

  playPauseBtn.addEventListener('click', () => {
    App.hapticImpact('light');
    if (songPlayer.paused) songPlayer.play().catch(() => {});
    else songPlayer.pause();
  });

  skipBackBtn.addEventListener('click', () => {
    App.hapticImpact('light');
    songPlayer.currentTime = Math.max(0, songPlayer.currentTime - 10);
    resyncLyricsToTime(songPlayer.currentTime);
  });

  skipFwdBtn.addEventListener('click', () => {
    App.hapticImpact('light');
    const dur = isFinite(songPlayer.duration) ? songPlayer.duration : songPlayer.currentTime + 10;
    songPlayer.currentTime = Math.min(dur, songPlayer.currentTime + 10);
    resyncLyricsToTime(songPlayer.currentTime);
  });

  songVolBtn.addEventListener('click', () => {
    App.hapticImpact('light');
    songMuted = !songMuted;
    songPlayer.muted = songMuted;
    songVolBtn.textContent = songMuted ? '🔇' : '🔊';
  });

  function updateSeekVisual(pct) {
    seekRange.value = pct;
    seekRange.style.setProperty('--seek-pct', pct + '%');
  }

  seekRange.addEventListener('input', () => {
    isSeeking = true;
    seekRange.style.setProperty('--seek-pct', seekRange.value + '%');
    if (isFinite(songPlayer.duration) && songPlayer.duration > 0) {
      curTimeEl.textContent = App.formatTime((seekRange.value / 100) * songPlayer.duration);
    }
  });

  seekRange.addEventListener('change', () => {
    if (isFinite(songPlayer.duration) && songPlayer.duration > 0) {
      songPlayer.currentTime = (seekRange.value / 100) * songPlayer.duration;
      resyncLyricsToTime(songPlayer.currentTime);
    }
    isSeeking = false;
  });

  function showFinal() {
    if (finalShown) return;
    finalShown = true;
    songPlayer.pause();
    updatePlayUI();
    finalScreen.classList.add('active');
    finalScreen.setAttribute('aria-hidden', 'false');
    App.burstHeartsAt(window.innerWidth / 2, window.innerHeight / 2, 36, ['❤️', '💖', '💕', '💗', '✨', '🌸']);
    App.hapticNotify('success');
  }

  function hideFinal() {
    finalScreen.classList.remove('active');
    finalScreen.setAttribute('aria-hidden', 'true');
    finalShown = false;
  }

  function updateSongProgress() {
    if (!page2.classList.contains('active') || document.hidden) {
      progressRafId = null;
      return;
    }

    const currentTime = songPlayer.currentTime;
    if (!isSeeking && isFinite(songPlayer.duration) && songPlayer.duration > 0) {
      const pct = (currentTime / songPlayer.duration) * 100;
      updateSeekVisual(pct);
      curTimeEl.textContent = App.formatTime(currentTime);
    }

    while (lyricIndex < LYRICS.length) {
      const lyric = LYRICS[lyricIndex];
      if (currentTime >= lyric.time - SYNC_WINDOW) {
        if (lyricIndex !== lastShownIndex) {
          lastShownIndex = lyricIndex;
          setLyricDisplay(lyricIndex, true);
        }
        lyricIndex++;
      } else {
        break;
      }
    }

    if (isFinite(songPlayer.duration) && songPlayer.duration > 0 && !finalShown) {
      if (currentTime >= songPlayer.duration - 0.35 || songPlayer.ended) {
        showFinal();
      }
    }

    progressRafId = requestAnimationFrame(updateSongProgress);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && page2.classList.contains('active') && !progressRafId) {
      progressRafId = requestAnimationFrame(updateSongProgress);
    }
  });

  function openPage2() {
    App.stopAllAudioExcept(songPlayer);
    page2.classList.add('active');
    page2.setAttribute('aria-hidden', 'false');
    page2.scrollTop = 0;
    backBtn.classList.add('show');
    hideFinal();

    App.registerScreenBack(closePage2, '#1a0a2e');

    songPlayer.volume = 0.85;
    songPlayer.muted = songMuted;
    songPlayer.currentTime = 0;
    lyricIndex = 0;
    lastShownIndex = -1;
    setLyricDisplay(-1, false);
    updateSeekVisual(0);
    curTimeEl.textContent = '0:00';
    durTimeEl.textContent = isFinite(songPlayer.duration) ? App.formatTime(songPlayer.duration) : '0:00';

    songPlayer.play().then(updatePlayUI).catch(() => {
      updatePlayUI();
      const resumeOnTap = () => {
        songPlayer.play().then(updatePlayUI).catch(() => {});
      };
      document.addEventListener('touchstart', resumeOnTap, { once: true, passive: true });
      document.addEventListener('click', resumeOnTap, { once: true });
    });

    if (progressRafId) cancelAnimationFrame(progressRafId);
    progressRafId = requestAnimationFrame(updateSongProgress);
  }

  function closePage2() {
    page2.classList.remove('active');
    page2.setAttribute('aria-hidden', 'true');
    backBtn.classList.remove('show');
    hideFinal();
    songPlayer.pause();
    songPlayer.currentTime = 0;
    updatePlayUI();
    if (lyricSwitchTimer) {
      clearTimeout(lyricSwitchTimer);
      lyricSwitchTimer = null;
    }
    if (progressRafId) {
      cancelAnimationFrame(progressRafId);
      progressRafId = null;
    }
    App.clearScreenBack();
    App.resumeBgMusicIfEnabled();
  }

  document.getElementById('openPage2').addEventListener('click', openPage2);
  backBtn.addEventListener('click', closePage2);
  replayBtn.addEventListener('click', () => {
    hideFinal();
    openPage2();
  });
  finalExitBtn.addEventListener('click', () => {
    hideFinal();
    closePage2();
  });
})();
