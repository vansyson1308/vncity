// Kho ảnh người chơi tự chụp: nằm trong IndexedDB của chính máy họ, không gửi đi đâu. Trình duyệt chặn IndexedDB thì giữ tạm trong bộ nhớ.
const mem = new Map(), urls = new Map(); let db = null;
const open = () => db || (db = new Promise((res) => { try { const q = indexedDB.open('hn-photos', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => res(q.result); q.onerror = q.onblocked = () => res(null); } catch { res(null); } }));
const run = async (mode, f) => { const d = await open(); if (!d) return null; return new Promise((res) => { try { const t = d.transaction('p', mode), r = f(t.objectStore('p')); t.oncomplete = () => res(r ? r.result : null); t.onerror = t.onabort = () => res(null); } catch { res(null); } }); };
const drop = (id) => { if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } };

export const photos = {
  async put(id, blob) { if (!blob) return; mem.set(id, blob); drop(id); await run('readwrite', (s) => s.put(blob, id)); },
  async get(id) { if (mem.has(id)) return mem.get(id); const b = await run('readonly', (s) => s.get(id)); if (b) mem.set(id, b); return b || null; },
  async url(id) { if (urls.has(id)) return urls.get(id); const b = await this.get(id); if (!b) return null; if (!urls.has(id)) urls.set(id, URL.createObjectURL(b)); return urls.get(id); },
  async clear(test) { for (const id of [...mem.keys()]) if (test(id)) { mem.delete(id); drop(id); } const keys = (await run('readonly', (s) => s.getAllKeys())) || []; await run('readwrite', (s) => { for (const k of keys) if (test(k)) s.delete(k); return null; }); },
};
// Cắt giữa khung hình theo tỉ lệ rộng/cao; box: cạnh ô vuông tính theo điểm ảnh của canvas (soi ảnh cũ thì cắt đúng ô đang soi)
export function crop(src, ratio, w, box = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w / ratio); const k = box ? 1 : Math.min(src.width / ratio, src.height), sw = box || k * ratio, sh = box ? box / ratio : k;
  c.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, c.width, c.height); return c;
}
export const toBlob = (c, q = 0.86) => new Promise((r) => c.toBlob(r, 'image/jpeg', q));
