// Keep only one HTTP request in flight. A button press during a poll schedules
// an immediate follow-up so a submission never waits for the idle interval.
export function pollRoom(request, receive, onError) {
  let running = false, again = false, timer, stopped = false;
  const pump = async () => {
    if (stopped) return;
    clearTimeout(timer);
    if (running) { again = true; return; }
    running = true;
    const data = request();
    let delay = 1300;
    try {
      if (data) {
        const abort = new AbortController();
        const limit = setTimeout(() => abort.abort(), 9000);
        try {
          const response = await fetch('/api/zero-room', { method:'POST', headers:{ 'Content-Type':'application/json' },
            cache:'no-store', body:JSON.stringify(data), signal:abort.signal });
          if (data.action === 'host' && [404,405].includes(response.status)) throw new Error('unconfigured');
          const reply = await response.json();
          if (!response.ok) throw new Error(reply.error || 'temporary');
          if (!stopped) receive(reply);
        } finally { clearTimeout(limit); }
      }
    } catch (err) {
      delay = 3000;
      if (!stopped) onError(err.message);
    } finally {
      running = false;
      if (!stopped) timer = setTimeout(pump, again ? 0 : delay);
      again = false;
    }
  };
  return { pump, stop() { stopped = true; clearTimeout(timer); } };
}
