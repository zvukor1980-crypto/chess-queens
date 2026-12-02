/* Royal Club roster and local media library. Video bytes stay on this device. */
(() => {
  'use strict';
  const levels = ['Новичок', 'Начинающий', 'Любитель', 'Опытный любитель', 'Продвинутый', 'Сильный игрок', 'Эксперт', 'Мастер', 'Очень сильный мастер', 'Максимальная сложность'];
  const roster = [
    ['aida', 'Аида', 'Терпение. Доска сама подскажет.', 'Хороший расчёт. Теперь мой ответ.', 'Король требует внимания.', 'Точная партия. Поздравляю.', 'Сегодня терпение выиграло.'],
    ['amara', 'Амара', 'Давайте сыграем смело!', 'Вот это темп!', 'Шах! Найдём красивый ответ?', 'Блестяще сыграно!', 'Я готова к реваншу.'],
    ['mina', 'Мина', 'Начнём с центра.', 'У этой идеи есть продолжение.', 'Шах меняет порядок ходов.', 'Хорошо рассчитано до конца.', 'Разберём ключевую позицию?'],
    ['astrid', 'Астрид', 'Защита начинается с первого хода.', 'Сильное решение под давлением.', 'Теперь важна каждая клетка.', 'Вы нашли даже этот путь.', 'Моя защита выдержала.'],
    ['lucia', 'Лусия', 'Посмотрим, кто первым откроет игру.', 'Красиво! Ход с характером.', 'Вот теперь партия ожила!', 'За такую победу стоит поднять бокал чая.', 'Следующая партия будет ещё интереснее.'],
    ['tara', 'Тара', 'Если позиция спокойна, создадим план.', 'Мне нравится эта структура.', 'Дыхание ровнее. Есть ходы.', 'Ваш план оказался точнее.', 'Мой план сработал. Продолжим?'],
    ['samira', 'Самира', 'Сегодня я настроена на долгую партию.', 'Вижу, вы умеете ждать.', 'Тишина закончилась. Шах.', 'Уступаю. Сыграно убедительно.', 'Эндшпиль оказался на моей стороне.'],
    ['erin', 'Эрин', 'Сыграем что-нибудь неожиданное?', 'Этот ход я запомню.', 'Вот так сюрприз!', 'Поймали меня. Отличная игра!', 'Ну что, ещё одну?'],
    ['keiko', 'Кэйко', 'Простые ходы часто самые трудные.', 'Тонкая идея.', 'Сначала безопасность короля.', 'Чистая победа. Спасибо за партию.', 'Спасибо за серьёзное сопротивление.'],
    ['beatriz', 'Беатрис', 'У каждой фигуры сегодня будет работа.', 'Так держать. Темп важен.', 'Король тоже в игре!', 'Ваши фигуры сыграли как команда.', 'Мы ещё встретимся за доской.']
  ].map(([id, name, greeting, move, check, lost, won], index) => ({ id, name, greeting, move, check, lost, won, index, level: String(index + 1) }));
  const featured = roster.slice(0, 6);
  const opponent = id => roster.find(p => p.id === id) || roster[0];
  const featuredOpponent = id => featured.find(p => p.id === id) || featured[0];
  const isWin = (game, result) => game.mode === 'ai' && result.reason !== 'resign' &&
    result.result === (game.human === 0 ? 'w' : 'b');

  function media(mode, action) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open('cq-local-media', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('videos');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('videos', mode);
        const result = action(tx.objectStore('videos'));
        tx.oncomplete = () => { db.close(); resolve(result()); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
  }
  const chunkSize = 4 * 1024 * 1024;
  const chunkKey = (key, index) => [key, index];
  const videos = {
    read(key) {
      return media('readonly', store => {
        const request = store.get(key);
        const parts = [];
        let value;
        request.onsuccess = () => {
          value = request.result;
          if (!value || value instanceof Blob) return;
          for (let index = 0; index < value.count; index++) {
            const part = store.get(chunkKey(key, index));
            part.onsuccess = () => { parts[index] = part.result; };
          }
        };
        return () => value && !(value instanceof Blob) && parts.length === value.count && parts.every(part => part instanceof ArrayBuffer)
          ? new Blob(parts, { type: value.type }) : value instanceof Blob ? value : undefined;
      });
    },
    async write(key, file) {
      // Storing File/Blob directly can fail in WebKit. Keep byte chunks in a single atomic transaction.
      const parts = [];
      for (let offset = 0; offset < file.size; offset += chunkSize) {
        parts.push(await file.slice(offset, offset + chunkSize).arrayBuffer());
      }
      return media('readwrite', store => {
        const previous = store.get(key);
        previous.onsuccess = () => {
          const oldCount = previous.result?.count || 0;
          for (let index = parts.length; index < oldCount; index++) store.delete(chunkKey(key, index));
          store.put({ count: parts.length, type: file.type || 'video/mp4' }, key);
          for (let index = 0; index < parts.length; index++) store.put(parts[index], chunkKey(key, index));
        };
        return () => undefined;
      });
    }
  };
  // Each opponent can override the shared owner-supplied reward in the future.
  const videoKey = id => ({})[id] || '8467_360p.mp4';
  window.RoyalClub = { levels, roster, featured, featuredOpponent, opponent, isWin, videos, videoKey };
})();
