// Nghe lời mở (hay một màn thoại bất kỳ) như người chơi: đợi hộp thoại thật sự bấm được, gửi đúng MỘT lần bấm hay chạm thật, đợi câu đổi rồi mới bấm tiếp.
// Không ngủ một khoảng cố định, không tăng số lần bấm, không gọi next(), không sửa đồng hồ, không bỏ ngưỡng 220 ms của game. Quá hạn thì ném lỗi kèm nguyên vết.
// "Bấm được" đọc từ chính trạng thái của game: đang mở, đã có lượt đợi (go), và câu đã hiện quá 220 ms; hoặc đang có nút chọn.
export const NGUONG = 220;
export const docThoai = (page) => page.evaluate(() => { const g = window.__game, t = g.story.talk, m = document.getElementById('talk-more'), c = document.getElementById('card'), r = c.getBoundingClientRect(), n = document.querySelector('#talk-cho button'); return { luc: Math.round(performance.now()), busy: !!g.story.busy, mo: t.open, doi: !!t.go, chon: !!t.picks && !!n && n.getBoundingClientRect().width > 4, tuoi: Math.round(performance.now() - t.at), cau: t.at, chu: (document.getElementById('talk-text').textContent || '').slice(0, 26), dan: m.classList.contains('hidden') ? '' : `${m.textContent}|${(+getComputedStyle(m).opacity).toFixed(2)}`, focus: document.hasFocus() ? document.activeElement.id || document.activeElement.tagName : 'mất', the: !c.classList.contains('hidden') && r.width > 2, dau: [...g.passport.visited] }; });
const ms = (n) => new Promise((r) => setTimeout(r, n));
// buoc(n): bước n khung game; khi game tự chạy theo khung hình thật thì truyền hàm rỗng.
export async function nghe(page, { touch = false, buoc, hanCau = 12000, hanPhien = 90000, toiDa = 60, loi = null } = {}) {
  const t0 = Date.now(), vet = [], hong = (m, s) => { const e = new Error(`${m}, sau ${((Date.now() - t0) / 1000).toFixed(1)} giây, ${vet.filter((v) => v.bam).length} lần bấm; trạng thái ${JSON.stringify(s)}`); e.vet = vet; throw e; };
  const doiDen = async (dk, ten) => { const t = Date.now(); let s = await docThoai(page), v = 0; while (!dk(s)) { if (Date.now() - t > hanCau || Date.now() - t0 > hanPhien) hong(`KẸT LỜI THOẠI: đợi "${ten}" quá hạn`, s); await buoc(1); await ms(8); s = await docThoai(page); v++; } return { s, doi: Date.now() - t, vong: v }; };
  let bam = 0, chon = 0; while (bam < toiDa) {
    const a = await doiDen((s) => !s.busy || s.chon || (s.mo && s.doi && s.tuoi >= NGUONG), 'bấm được hoặc hết thoại'); if (!a.s.busy) return { bam, chon, vet, giay: +((Date.now() - t0) / 1000).toFixed(1), cuoi: a.s };
    if (a.s.chon) { chon++; const b = page.locator('#talk-cho button').first(); await (touch ? b.tap() : b.click()); } else if (touch) await page.tap('#talk-text'); else await page.keyboard.press('e'); bam++;
    if (loi) await loi(bam); const cu = a.s.cau, b = await doiDen((s) => !s.busy || !s.mo || s.cau !== cu, 'câu đổi sau lần bấm'); vet.push({ bam, loai: a.s.chon ? 'chọn' : touch ? 'chạm' : 'E', doi_truoc: a.doi, doi_sau: b.doi, truoc: a.s, sau: b.s });
  } hong(`KẸT LỜI THOẠI: bấm ${toiDa} lần chưa hết`, await docThoai(page));
}
// Đợi thẻ dấu hiện: tách khỏi việc hết thoại, để biết hỏng ở khâu nào
export async function doiThe(page, buoc, han = 12000) { const t = Date.now(); for (;;) { const s = await docThoai(page); if (s.the) return { ...s, doi: Date.now() - t }; if (Date.now() - t > han) { const e = new Error(`HẾT THOẠI MÀ KHÔNG CÓ THẺ DẤU sau ${han / 1000} giây; ${JSON.stringify(s)}`); throw e; } await buoc(2); await ms(8); } }
