// Everything a visitor saves stays in this browser's localStorage. Nothing is sent anywhere.
window.CmdStore = (() => {
  const key = col => 'cmdvault:' + col, listeners = {};
  try { localStorage.setItem('cmdvault:test', '1'); localStorage.removeItem('cmdvault:test'); }
  catch { return null; }                      // blocked: the library still works, without saving
  const read = col => {
    try { const v = JSON.parse(localStorage.getItem(key(col)) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
    catch { return {}; }                      // damaged data is ignored, and app.js validates the rest
  };
  const snapshot = col => ({docs: Object.entries(read(col)).map(([id, d]) => ({id, data: () => d}))});
  const tell = col => (listeners[col] || []).forEach(fn => fn(snapshot(col)));
  const change = async (path, edit) => {
    const [col, id] = path.split('/'), all = read(col);
    edit(all, id);
    localStorage.setItem(key(col), JSON.stringify(all));
    tell(col);
  };
  // Keep two open tabs in step
  addEventListener('storage', e => { for (const col of Object.keys(listeners)) if (e.key === key(col)) tell(col); });
  return {
    db: {
      collection: col => ({onSnapshot: fn => { (listeners[col] ||= []).push(fn); fn(snapshot(col)); }}),
      doc: path => ({set: data => change(path, (all, id) => { all[id] = data; }), delete: () => change(path, (all, id) => { delete all[id]; })})
    },
    downloads: {
      save: async ({filename, data}) => {
        const url = URL.createObjectURL(new Blob([data], {type: 'text/plain;charset=utf-8'})), a = document.createElement('a');
        a.href = url; a.download = filename; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }
  };
})();
