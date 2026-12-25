// Một địa danh có bốn chỗ khác nhau, đừng dùng lẫn:
//   mô hình        world/landmarks/sites.js, hoặc khối nhà trong bản đồ
//   (x, z), radius tâm và tầm đóng dấu: hỏi "đã tới nơi chưa"
//   s              chỗ đứng khi đi nhanh trên bản đồ tới đó
//   g              mốc chỉ đường: cột sáng, mũi tên la bàn, chấm trên bản đồ nhỏ, người dân chỉ đường, ghim. Phải là chỗ chân bước tới được, ngoài trời.
// Địa danh nào tâm đã nằm ở chỗ thoáng thì không cần g: mặc định g chính là (x, z). Dữ liệu ghi ở tools/build_places.mjs, kiểm ở tools/moc_test.mjs.
export const banKinh = (p) => (p.kind === 'food' ? 7 : p.type === 'lake' || p.type === 'park' ? 26 : 16);
export const moc = (it) => (Array.isArray(it.g) && Number.isFinite(it.g[0] + it.g[1]) ? it.g : [it.x, it.z]);
