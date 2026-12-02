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
  const opponent = id => roster.find(p => p.id === id) || roster[0];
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
        const request = action(tx.objectStore('videos'));
        tx.oncomplete = () => { db.close(); resolve(request.result); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
  }
  const videos = {
    read: key => media('readonly', store => store.get(key)),
    write: (key, file) => media('readwrite', store => store.put(file, key))
  };
  // Each opponent can override the shared owner-supplied reward in the future.
  const videoKey = id => ({})[id] || '8467_360p.mp4';
  window.RoyalClub = { levels, roster, opponent, isWin, videos, videoKey };
})();
