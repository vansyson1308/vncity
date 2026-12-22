import { defineConfig } from 'vite';
// base './' để chạy được ở GitHub Pages (vansyson1308.github.io/vncity/) lẫn máy cá nhân.
// Tách three.js và phần sống ra gói riêng: tải song song, và khi game cập nhật thì người chơi cũ không phải tải lại thư viện.
export default defineConfig({ base: './', build: { outDir: 'dist', chunkSizeWarningLimit: 1500, assetsInlineLimit: 0, rollupOptions: { output: { manualChunks: (id) => (/node_modules/.test(id) ? 'thu-vien' : undefined) } } } });
