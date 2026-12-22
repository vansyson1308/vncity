// Worker nấu tiếng: dựng toàn bộ kho âm (audio/recipes.js) ở luồng phụ rồi gửi về từng cái, để vòng lặp vẽ không phải đợi. Xong việc thì luồng chính tắt nó đi.
import { SOUNDS, ROOMS, render, impulse } from './recipes.js';
self.onmessage = ({ data }) => {
  const names = [...data.first, ...Object.keys(SOUNDS).filter((n) => !data.first.includes(n))];
  for (const n of Object.keys(ROOMS)) { const [l, r] = impulse(n, 22050, data.k); self.postMessage({ room: n, l, r }, [l.buffer, r.buffer]); }
  for (const n of names) { const s = render(n); self.postMessage({ name: n, ...s }, [s.data.buffer]); }
  self.postMessage({ done: true });
};
