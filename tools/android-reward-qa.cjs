const assert = require('node:assert/strict');

async function main() {
  const pages = await (await fetch('http://127.0.0.1:9222/json/list')).json();
  const page = pages.find(target => target.url.startsWith('https://appassets.androidplatform.net/'));
  assert.ok(page, 'The installed app is running the packaged game');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let id = 0;
  function evaluate(expression) {
    const call = ++id;
    return new Promise((resolve, reject) => {
      function receive(event) {
        const response = JSON.parse(event.data);
        if (response.id !== call) return;
        socket.removeEventListener('message', receive);
        const evaluation = response.result;
        if (response.error || evaluation?.exceptionDetails) reject(new Error(JSON.stringify(response)));
        else resolve(evaluation.result.value);
      }
      socket.addEventListener('message', receive);
      socket.send(JSON.stringify({
        id: call, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true }
      }));
    });
  }
  try {
    const position = {mode:'ai', color:'w', level:'1', timer:0, fen:'7k/5Q2/6K1/8/8/8/8/8 w - - 0 1'};
    const start = 'window.__cq.startGame(' + JSON.stringify(position) + ')';
    await evaluate(start);
    assert.equal(await evaluate("Boolean(document.querySelector('#clubFrame video'))"), false);
    await evaluate("window.__cq.finish({result:'d',reason:'stalemate'})");
    assert.equal(await evaluate("Boolean(document.querySelector('#clubFrame video'))"), false);
    await evaluate(start);
    await evaluate("window.__cq.tap('f7'); window.__cq.tap('g7')");
    const video = await evaluate('(' + (async function inspectPlayback() {
      for (let attempt = 0; attempt < 120; attempt++) {
        const player = document.querySelector('#clubFrame video');
        if (player && !player.paused && player.currentTime > 0.1) {
          return {
            width: player.videoWidth,
            time: player.currentTime,
            source: player.currentSrc,
            pickFile: !!document.querySelector('#clubFrame input')
          };
        }
        await new Promise(resolve => setTimeout(resolve, 250));
      }
      return null;
    }).toString() + ')()');
    assert.ok(video, 'Bundled MP4 auto-plays after a legal checkmate');
    assert.equal(video.width, 640);
    assert.equal(video.pickFile, false);
    assert.ok(video.source.startsWith('blob:https://appassets.androidplatform.net/'));
    console.log('PASS installed Android WebView: checkmate starts bundled reward', video);
  } finally {
    socket.close();
  }
}
main().catch(error => { console.error(error); process.exit(1); });
