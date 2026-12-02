(() => {
  let worker, active, ready, timeout;
  const legacy = { easy: 1, medium: 4, hard: 7, hint: 8 };
  function reset() {
    if (worker) worker.terminate();
    worker = null;
    const job = active;
    active = null;
    clearTimeout(timeout);
    if (job) job.resolve(null);
  }
  function run() {
    if (!active) return;
    const { position, rank } = active;
    worker.postMessage('setoption name Skill Level value ' + Math.round((rank - 1) * 20 / 9));
    worker.postMessage(position);
    worker.postMessage('go movetime ' + (75 + rank * rank * 12));
  }
  function search(position, level) {
    if (active) reset();
    const rank = Math.max(1, Math.min(10, legacy[level] || Number(level) || 4));
    return new Promise(resolve => {
      try {
        if (!worker) {
          worker = new Worker('stockfish/stockfish-19-lite-single.js');
          ready = false;
          worker.onerror = event => { event.preventDefault(); reset(); };
          worker.onmessage = ({ data }) => {
            for (const line of String(data).split('\n')) {
              if (line === 'uciok') worker.postMessage('isready');
              if (line === 'readyok') { ready = true; run(); }
              const match = /^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)/.exec(line);
              if (match && active) {
                const job = active;
                active = null;
                clearTimeout(timeout);
                job.resolve({ uci: match[1] });
              }
            }
          };
          worker.postMessage('uci');
        }
        active = { resolve, position, rank };
        timeout = setTimeout(reset, 7500);
        if (ready) run();
      } catch (_) { reset(); resolve(null); }
    });
  }
  window.RoyalEngine = { search, reset };
})();
