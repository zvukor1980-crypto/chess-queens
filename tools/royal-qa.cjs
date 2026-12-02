const assert = require('node:assert/strict');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required']
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = process.env.BASE || 'http://127.0.0.1:6720/';
    await page.goto(url, { waitUntil: 'networkidle0' });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const shot = name => page.screenshot({ path: path.join(__dirname, '../shots/royal-' + name + '.png') });
    await shot('menu');
    await page.click('#btnClub');
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-opponent] img')).every(image => image.naturalWidth));
    assert.equal((await page.$$('[data-opponent]')).length, 6);
    await shot('opponents');
    await page.click('[data-opponent="aida"]');
    await page.waitForFunction(() => document.querySelector('.club-featured-portrait img')?.naturalWidth);
    await shot('featured-opponent');
    await page.click('#clubChoose');

    const fen = '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1';
    const start = () => page.evaluate(fen => __cq.startGame({ mode: 'ai', color: 'w', level: '1', timer: 0, fen }), fen);
    await start();
    await page.waitForFunction(() => document.querySelector('#clubOpponent img')?.naturalWidth);
    assert.equal(await page.$('#clubFrame video'), null);
    for (const [width, height] of [[320,640], [360,780], [390,844], [412,915], [1280,900]]) {
      await page.setViewport({ width, height, isMobile: width < 500, hasTouch: width < 500, deviceScaleFactor: 2 });
      await start();
      assert.equal(await page.evaluate(() => {
        const rect = name => document.querySelector(name).getBoundingClientRect();
        const portrait = rect('#clubOpponent'), frame = rect('#clubFrame'), board = rect('#board');
        return portrait.right <= frame.left && frame.bottom <= board.top &&
          Math.abs(frame.width / frame.height - 16 / 9) < .02 && board.right <= innerWidth && board.bottom <= innerHeight;
      }), true, 'layout at ' + width);
    }
    await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await start();
    await shot('locked');
    await page.click('#btnChat');
    await page.type('#clubMessage input', 'Привет!');
    await page.click('#clubMessage button[type="submit"], #clubMessage .gold');
    assert.match(await page.$eval('.club-chat', el => el.textContent), /Привет!/);
    await page.click('#clubBack');

    for (const result of [{ result: 'd', reason: 'stalemate' }, { result: 'b', reason: 'mate' }, { result: 'b', reason: 'resign' }]) {
      await page.evaluate(result => __cq.finish(result), result);
      await page.waitForSelector('#resView');
      await page.click('#resView');
      assert.equal(await page.$('#clubFrame button'), null);
      await start();
    }
    await page.evaluate(() => { __cq.tap('f7'); __cq.tap('g7'); });
    await page.waitForSelector('#resView');
    assert.equal(await page.evaluate(() => __cq.G.over.reason), 'mate');
    await shot('victory');
    await page.click('#resView');
    await shot('unlocked');
    const bundled = await page.evaluate(() => !!document.querySelector('meta[name="royal-bundled-reward"]'));
    if (bundled) {
      await page.waitForFunction(() => {
        const video = document.querySelector('#clubFrame video');
        return video && !video.paused && video.currentTime > 0;
      });
      assert.equal(await page.$('#clubFrame input'), null);
    } else await page.click('#clubFrame button');
    if (!bundled && process.env.REWARD_FIXTURE) {
      const input = await page.waitForSelector('#clubFrame input[type=file]');
      await input.uploadFile(path.resolve(process.env.REWARD_FIXTURE));
      await page.waitForFunction(() => document.querySelector('#clubFrame video')?.readyState >= 1);
      const videoInfo = await page.$eval('#clubFrame video', async video => {
        video.muted = true;
        await video.play();
        video.currentTime = Math.min(video.duration - 1, 3);
        await new Promise(resolve => video.addEventListener('seeked', resolve, { once: true }));
        video.pause();
        return { duration: video.duration, width: video.videoWidth, height: video.videoHeight, time: video.currentTime };
      });
      assert.ok(videoInfo.width > 0 && videoInfo.time >= 2);
      await page.click('.club-fullscreen');
      await page.waitForFunction(() => !!document.fullscreenElement);
      await page.evaluate(() => document.exitFullscreen());
      if (process.env.REWARD_PUBLIC_FIXTURE === '1') await shot('video');
      await page.setOfflineMode(true);
      await page.reload({waitUntil:'networkidle0'});
      await page.click('#btnRewards');
      await page.click('[data-reward="aida"]');
      await page.click('.club-gallery-frame button');
      await page.waitForFunction(() => document.querySelector('.club-gallery-frame video')?.currentTime >= 2);
      await page.click('#clubBack');
      await page.click('#clubBack');
      await page.click('#btnClubHistory');
      await page.click('[data-game="0"]');
      assert.equal((await page.$$('#clubReplay div')).length, 64);
      await page.click('#clubBack');
      await page.click('#clubBack');
      console.log('PASS local import, playback, seek, fullscreen, offline reload, restored position, gallery and replay', videoInfo);
    }
    for (let rank = 1; rank <= 10; rank++) {
      const move = await page.evaluate(level => RoyalEngine.search('position startpos', level), String(rank));
      assert.match(move?.uci || '', /^[a-h][1-8][a-h][1-8]$/);
      assert.ok(await page.evaluate(uci => !!new Chess().findUci(uci), move.uci));
    }
    if (process.env.REWARD_FIXTURE) await page.setOfflineMode(false);
    await page.evaluate(() => __cq.startGame({mode:'pvp', color:'w', level:'1', timer:0}));
    await page.evaluate(() => { __cq.tap('e2'); __cq.tap('e4'); });
    await page.reload({waitUntil:'networkidle0'});
    await page.click('#btnContinue');
    assert.equal(await page.evaluate(() => __cq.at('e4')), 'Pw');
    assert.deepEqual(errors, []);
    console.log('PASS ten Stockfish levels, five layouts, wardrobe, chat, result gating, autosave and reload');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
