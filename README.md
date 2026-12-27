# Love Timer — Telegram Mini App ❤️

Романтическое веб-приложение для пары, оптимизированное под смартфоны и **Telegram Mini App**.

## Структура проекта

- `index.html` — главная страница и разметка приложения
- `css/styles.css` — адаптивные мобильные стили (поддержка `safe-area`, `100dvh`, темы дня/вечера/ночи)
- `js/data.js` — послания, важные даты, текст песни, идеи свиданий и купоны
- `js/app.js` — таймер отношений, статистика, интеграция с Telegram WebApp SDK, дневник (Firebase + офлайн-кэш)
- `js/extras.js` — живые поцелуи, печенька с сюрпризом и мини-игра «Поймай сердечки»
- `js/page2-player.js` — музыкальный плеер «Для тебя» с живым текстом и эквалайзером
- `js/heart-words.js` — интерактивное неоновое сердце из слов
- `js/blue-eyes.js` — оптимизированная ASCII-анимация «Голубые глаза»
- `assets/` — фото и аудиофайлы (`photo1.jpg`, `music-love.mp3`, `love_you.mp3`, `blue_eyes.mp3`)
- `.nojekyll` — отключает обработку Jekyll на GitHub Pages

## Как загрузить на GitHub и подключить в Telegram

1. **Загрузи содержимое папки `Love-timer` в репозиторий GitHub** (например, `Love-timer`):
   - На GitHub создай новый репозиторий `Love-timer` (Public).
   - Загрузи все файлы и папки (`index.html`, `.nojekyll`, `css/`, `js/`, `assets/`, `README.md`) в корень ветки `main`.
2. **Включи GitHub Pages**:
   - Открой `Settings` → `Pages` в репозитории.
   - В разделе `Build and deployment` выбери `Deploy from a branch`, ветка `main`, папка `/ (root)` → `Save`.
   - Через 1–2 минуты сайт станет доступен по HTTPS-ссылке вида:
     `https://<твой-ник>.github.io/Love-timer/`
3. **Подключи к Telegram Mini App**:
   - Открой `@BotFather` в Telegram.
   - Используй `/setmenubutton` (кнопка меню бота) или `/newapp` для своего бота и укажи полученную HTTPS-ссылку GitHub Pages.
   - Готово! При открытии в Telegram автоматически заработают кнопка «Назад», тактильная отдача (HapticFeedback), цвета шапки и полноэкранный режим.
