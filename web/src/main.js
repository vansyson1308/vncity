// Hà Nội Dạo Phố: điểm vào. Nạp bản đồ, dựng renderer và thế giới, chạy vòng lặp game, nối lối chơi với giao diện.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { pickQuality } from './config.js';
import { Renderer } from './engine/renderer.js';
import { Sky, skyU } from './engine/sky.js';
import { Input } from './engine/input.js';
import { FollowCamera } from './engine/camera.js';
import { decodeWorld } from './world/data.js';
import { Nav } from './world/nav.js';
import { buildMaterials, propGeometry } from './world/materials.js';
import { Chunks, LightPools } from './world/chunks.js';
import { buildLandmarks } from './world/landmarks/index.js';
import { siteDecks, siteFloors } from './world/landmarks/sites.js';
import { CHO, MAT_BANG, datCho, trongSanh, choTrong, choRa, choHuong, raCua, raKhoi } from './world/cho.js';
import { bongHo } from './world/landmarks/guong.js';
import { signAtlas } from './world/atlas.js';
import { Player } from './actors/player.js';
import { Traffic } from './actors/traffic.js';
import { Crowd } from './actors/crowd.js';
import { Passport } from './game/passport.js';
import { Fares } from './game/fares.js';
import { G as G3 } from './core/geo.js';
import { stool } from './world/gen/life.js';
import { GREET } from './story/script.js';
import { Train } from './actors/train.js';
import { Moments, MOMENTS } from './game/moments.js';
import { Hud, $ } from './ui/hud.js';
import { Minimap } from './ui/minimap.js';
import { Shell } from './ui/shell.js';
import { T, lang, setLang as setLangRaw, money, pick, both } from './ui/i18n.js';
import { Audio } from './audio/audio.js';
import { Fields } from './engine/fields.js';
import { Weather } from './engine/weather.js';
import { Season, SEASONS } from './engine/season.js';
import { Hours } from './world/hours.js';
import { Story } from './story/story.js';
import { openEnvelope } from './ui/envelope.js';
import { Postcards, momentCard, storyCard } from './ui/postcard.js';
import { Blobs } from './engine/blobs.js';
import { Governor } from './engine/governor.js';
import { Sim } from './sim/sim.js';
import { install } from './sim/index.js';
import '@fontsource/be-vietnam-pro/vietnamese-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-800.css';
import { ghiDo, noiDo } from './game/noilai.js';
import '@fontsource/be-vietnam-pro/latin-400.css';
import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/latin-800.css';

const params = new URLSearchParams(location.search);
const quality = pickQuality(params);
const canvas = $('game');
const progress = (f, text) => { $('bar').style.width = `${Math.round(f * 100)}%`; if (text) $('loadtext').textContent = text; };
setLangRaw(params.get('lang') || (() => { try { return localStorage.getItem('hn-lang'); } catch { return null; } })() || ((navigator.language || 'vi').startsWith('vi') ? 'vi' : 'en'));
$('lang').textContent = lang() === 'vi' ? 'English' : 'Tiếng Việt';

async function boot() {
  progress(0.05, T('loading'));
  const R = new Renderer(canvas, quality, params);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.3, 2400);
  R.setup(scene, camera);
  const sky = new Sky(scene, camera, quality);
  sky.speed = 1 / 360; // một giờ game dài sáu phút thật: từ chiều vàng tới lúc phố lên đèn mất chừng tám phút
  const fixedTime = params.has('h'); if (fixedTime) sky.setHours(+params.get('h'));
  const input = new Input(canvas), audio = new Audio(), hud = new Hud(input);
  input.onFirstGesture = () => audio.start();

  const base = (p) => new URL(p, document.baseURI).href;
  const json = (u) => fetch(base(u)).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); });
  const gltfLoader = new GLTFLoader(); gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  const [W, places, humanGltf, humanFar, humanLod] = await Promise.all([json('world/hanoi.json'), json('world/places.json'), gltfLoader.loadAsync(base('models/human.glb')), gltfLoader.loadAsync(base('models/human_far.glb')), gltfLoader.loadAsync(base('models/human_lod.glb'))]);
  progress(0.3, T('building'));
  const world = decodeWorld(W, { withBuildings: false });
  const nav = new Nav(world);
  const atlas = await signAtlas(R.r, quality.aniso);
  const mats = buildMaterials(R.r, quality, atlas);
  const chunks = new Chunks(scene, world, mats, nav, quality);
  const pools = new LightPools(scene);
  const fields = new Fields(R.r, scene, quality); fields.group = chunks.group;
  let lampList = [], hours = null, stallLamps = new Float32Array(0), choLamps = new Float32Array(0); const setLamps = () => { const l = hours ? [...lampList, hours.lamps, stallLamps, choLamps] : lampList; pools.set(l); fields.setLamps(l); }; chunks.onLamps = (l) => { lampList = l; setLamps(); fields.dirty = true; };
  const minimap = new Minimap($('minimap'), world, nav);
  chunks.onMap = (bmp, ppm) => minimap.setBitmap(bmp, ppm);
  const ready = await chunks.init(base('world/hanoi.json'), null, quality.name === 'low' ? 0.5 : 0.75);
  const sites = ready.sites, site = (id) => sites.find((s) => s.id === id);
  progress(0.45);

  // cầu Thê Húc: mặt cầu vòm đi bộ được
  for (const d of siteDecks(sites)) nav.addDeck(d); for (const f of siteFloors(sites)) nav.addFloor(f);
  { const b = bongHo(sites), U = mats.water.uniforms; U.uCau.value.fromArray(b.cau); U.uGuong.value = b.cau[3] && params.get('guong') !== '0' ? 1 : 0; if (U.uBongA) for (const [k, v] of [['uBongA', b.a], ['uBongB', b.b], ['uBongC', b.c]]) U[k].value.forEach((q, i) => q.fromArray(v[i])); } // bóng công trình trên mặt hồ; ?guong=0 để tắt riêng mà so
  datCho(site('cho_dong_xuan')); if (CHO.co) skyU.uCho.value.set(CHO.x, CHO.z, CHO.c, CHO.s);
  const landmarks = await buildLandmarks(scene, sites, mats, nav, world, (id) => params.get('hong') === id);
  for (const l of landmarks) if (l.site.id === 'cho_dong_xuan') { l.mesh.userData.occ = 0; fields.them.push(l.mesh); } // mái chợ che mưa, che nắng thật: đứng trong sảnh thì khô và râm

  const player = new Player(scene, nav, humanGltf, mats, humanLod, quality.name === 'low');
  const cam = new FollowCamera(camera, nav);
  const traffic = new Traffic(scene, world, nav, mats, humanFar, quality); cam.xe = traffic.agents;
  const crowd = new Crowd(scene, world, nav, humanLod, quality, mats, humanGltf, humanFar); crowd.chunks = chunks; player.sitDrop = crowd.bake.drops.sit;
  const train = new Train(scene, world, mats, quality.shadow > 0); traffic.train = crowd.train = train;
  const passport = new Passport(scene, nav, places);
  const fares = new Fares(scene, nav, passport, crowd);
  const blobs = new Blobs(scene);
  let wxMode = 'natural'; try { wxMode = localStorage.getItem('hn-weather') || 'natural'; } catch { /* */ }
  // mùa: mặc định giữa tháng Mười (hoa sữa); ?mua=3 hoặc ?mua=xuan để ghim
  const season = new Season(scene, sky, quality), muaP = params.get('mua'); if (passport.flags.dow !== undefined && !fixedTime) season.dow = passport.flags.dow; season.day = passport.flags.day || 0; if (muaP) season.set(SEASONS[muaP] ?? +muaP - 0.5); if (params.has('thu')) season.dow = +params.get('thu');
  let seaMode = 'auto'; try { seaMode = localStorage.getItem('hn-season') || 'auto'; } catch { /* */ }
  const weather = new Weather(scene, sky, quality, { mode: fixedTime ? 'natural' : wxMode, scene: params.get('wx') || (fixedTime ? 'clear' : null), calm: matchMedia('(prefers-reduced-motion: reduce)').matches }); crowd.weather = weather;
  weather.onThunder = (delay, near) => audio.thunder(delay, near);
  hours = new Hours(scene, world, nav, mats, quality, { season, traffic, crowd, statue: site('ly_thai_to'), roi: site('nha_hat_mua_roi') }); hours.onLamps = setLamps; hours.snap = true;
  hours.coMat = () => { const p = player.pos, b = player.bikePos, L = [[p.x, p.z, player.mode === 'bike' ? 1.2 : 0.6]]; if (player.mode !== 'bike') L.push([b.x, b.z, 1.1]); for (const a of [...crowd.vip, ...crowd.extra, crowd.guest]) if (a) L.push([a.x, a.z, 0.4]); if (fares.cust) L.push([fares.cust.x, fares.cust.z, 1.2]); if (fares.dest) L.push([fares.dest.x, fares.dest.z, 1.2]); return L; }; // những thứ không được dựng sạp, dựng rào đè lên
  const governor = new Governor(R, sky, quality, traffic, crowd, chunks);
  // vị trí các điểm đóng dấu đã được neo vào mô hình và vào chỗ tới được ngay trong places.json (tools/build_places.mjs)
  passport.refresh();
  // khu vực trang nghiêm: không chạy xe
  const solemn = passport.items.filter((i) => i.solemn).map((i) => ({ x: i.x, z: i.z, r: i.id === 'quang_truong_ba_dinh' ? 150 : 100 }));
  const isSolemnAt = (x, z) => solemn.some((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < s.r * s.r);
  player.noRide = (x, z) => isSolemnAt(x, z) || hours.walkOnly(x, z) || trongSanh(x, z, 0.6); // trong sảnh chợ: dắt xe, không lên xe, không dựng xe
  player.raKhoi = raKhoi;
  player.ngoaiCua = (x, z) => { if (!trongSanh(x, z, 0.6)) return null; const u = choTrong(x, z)[0], c = MAT_BANG.cua.reduce((p, q) => (Math.abs(q[0] - u) < Math.abs(p[0] - u) ? q : p))[0]; return [...choRa(c, -2.6), choHuong(Math.PI / 2)]; }; // mở lại bản lưu, hay đi nhanh mà rơi vào trong sảnh: xe để ngoài cửa gần nhất
  const camXe = (x, z) => T(isSolemnAt(x, z) ? 'g_solemn' : trongSanh(x, z, 1) ? 'g_cho' : 'g_walkst');

  // phần sống của thành phố: dân phố, sự kiện, trí nhớ (src/sim). shot, fresh: không đọc cũng không ghi bản lưu cũ
  let store = null; try { store = window.localStorage; } catch { store = { getItem: () => null, setItem() {}, removeItem() {} }; }
  const sim = new Sim({ scene, camera, world, nav, mats, quality, sky, season, weather, hours, chunks, fields, player, cam, input, traffic, crowd, train, passport, fares, hud, audio, sites, params, R }, { storage: store, fresh: params.has('fresh') }); traffic.sim = sim;

  // ----- điểm xuất phát: bờ hồ, trước cổng đền Ngọc Sơn, nhìn về cầu Thê Húc lúc chiều vàng -----
  let sx = 124, sz = -211, syaw = -1.67, resumed = false;
  const gate = site('ngoc_son_gate'); // bắt đầu trước cổng đền Ngọc Sơn
  let start = true; if (gate) { sx = gate.x + Math.sin(gate.yaw) * 7; sz = gate.z + Math.cos(gate.yaw) * 7; syaw = gate.yaw + Math.PI; }
  const saved = passport.flags.pos;
  if (saved && (passport.visited.size > 0 || (passport.flags.story && passport.flags.story.seen.mo)) && !params.has('fresh')) { [sx, sz, syaw] = saved; resumed = true; if (!fixedTime && passport.flags.hours) sky.setHours(passport.flags.hours); if (!fixedTime && !params.has('wx') && Array.isArray(passport.flags.troi)) weather.nap(passport.flags.troi); } else if (!fixedTime) sky.setHours(6.66); // buổi đầu: sáng sớm thứ Sáu giữa tháng Mười
  if (params.has('at') || params.has('street') || params.has('site')) start = false;
  if (params.get('at')) { [sx, sz] = params.get('at').split(',').map(Number); resumed = false; }
  if (params.get('street')) {
    const name = params.get('street'), rs = world.roads.filter((r) => world.names[r.name] === name).sort((a, b) => b.len - a.len);
    if (rs.length) { const r = rs[Math.min(rs.length - 1, +(params.get('n') || 0))], p = r.p, i = Math.floor((p.length / 2 - 1) * +(params.get('along') || 0.5)) * 2, j = Math.min(i + 2, p.length - 2); sx = p[i]; sz = p[i + 1]; syaw = Math.atan2(p[j] - p[Math.max(0, j - 2)], p[j + 1] - p[Math.max(1, j - 1)]) + (params.has('rev') ? Math.PI : 0); }
  }
  if (params.get('site') && site(params.get('site'))) { // đứng trước mặt một công trình, nhìn vào nó (để chụp ảnh kiểm tra)
    const s = site(params.get('site')), d = +(params.get('back') || 45); sx = s.x + Math.sin(s.yaw) * d; sz = s.z + Math.cos(s.yaw) * d; syaw = s.yaw + Math.PI; resumed = false; }
  if (params.has('yaw')) syaw = +params.get('yaw');
  chunks.update(sx, sz, true);
  await new Promise((res) => { const t = setInterval(() => { chunks.update(sx, sz); const [miss, tot] = chunks.missingNear(sx, sz, 150); progress(0.45 + 0.55 * (1 - miss / tot)); if (miss === 0) { clearInterval(t); res(); } }, 50); });
  const onDeck = (x, z) => !!nav.elevatedAt(x, z, Infinity) && nav.eY > 0.7; // điểm nằm trên mặt cầu: không đẩy theo tường nhà dưới đất
  if (!onDeck(sx, sz)) { const p = { x: sx, z: sz }; nav.collide(p, 0.4); sx = p.x; sz = p.z; }
  player.teleport(sx, sz, syaw);
  if (params.has('bike')) player.toggleBike();
  cam.snap(player); cam.pitch = +(params.get('pitch') || 0.16);
  if (params.has('camyaw')) cam.yaw = +params.get('camyaw');
  if (params.has('zoom')) cam.zoom = +params.get('zoom');

  camera.position.set(player.pos.x - Math.sin(player.yaw) * 5, 3, player.pos.z - Math.cos(player.yaw) * 5); camera.lookAt(player.pos.x, 1.5, player.pos.z); camera.updateMatrixWorld();
  crowd.dress(season.cold); hours.update(1, sx, sz); sim.tick(0); crowd.hours = sky.hours; traffic.prewarm(player, camera, sky.hours);

  // ----- trạng thái và sự kiện lối chơi -----
  const moments = new Moments(passport), stoolG = new G3(); stool(stoolG, 0, 0, true); const stoolMesh = new THREE.Mesh(propGeometry(stoolG.pack()), mats.propSolid); stoolMesh.visible = false; stoolMesh.castShadow = true; scene.add(stoolMesh);
  const pref = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === '1'; } catch { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* */ } };
  const setView = (first) => { cam.first = first; cam._first = true; cam.pyaw = player.yaw; if (first) cam.pitch = Math.min(cam.pitch, 0.12); keep('hn-first', first); };
  const setPure = (on) => { G.pure = on; $('hud').classList.toggle('pure', on); passport.uni.uShow.value = on ? 0 : 1; keep('hn-pure', on); if (on) hud.toast(T('pure_on'), 4, '', '🍃', true); };
  cam.calm = pref('hn-calm', matchMedia('(prefers-reduced-motion: reduce)').matches); cam.first = params.has('first') || (!params.has('shot') && pref('hn-first', false));
  const G = { started: false, photo: false, t: 0, saveT: 0, slowT: -99, wasNight: sky.night > 0.5, crossT: 0, fps: 60 };
  const waitBar = () => { // ngồi quán nào cũng đợi được: sang buổi khác, đợi mưa, đợi tạnh, đợi cuối tuần
    const on = !!G.tea && !story.busy && !hud.modal && G.started, key = on ? `${lang()}${!!G.tea.ba}${story.done}${season.dow}${Math.floor(sky.hours * 2)}${weather.v.rain > 0.2}` : ''; if (key === G.waitKey) return; G.waitKey = key; const box = $('wait'); box.classList.toggle('hidden', !on); $('hud').classList.toggle('sit', on); if (!on) return; box.replaceChildren(); if (document.pointerLockElement) document.exitPointerLock();
    const go = async (f, text) => { if (story.busy) return; story.busy = 'ngoi'; await story.talk.fade(text); f(); if (G.tea) G.tea.t = 6; await story.talk.unfade(); story.busy = null; G.waitKey = null; }, add = (text, f) => { const b = document.createElement('button'); b.textContent = text; b.addEventListener('click', () => go(f, `${T('w_until')} ${text}`)); box.append(b); }, sp = document.createElement('span'); sp.textContent = T('w_until'); box.append(sp);
    const t = season.times(), h = sky.hours; for (const [k, v] of [['w_am', t[0] + 0.35], ['w_noon', 11.8], ['w_pm', t[2] - 0.5], ['w_eve', t[3]], ['w_late', season.dow >= 5 && h < 23.3 ? 23.3 : 22.3]]) if (Math.abs(h - v) > 0.7) add(T(k), () => { natural(); jumpTo(v); });
    if (weather.v.rain < 0.2) add(T('w_rain'), () => { natural(); weather.pinned = false; weather.jump('pour'); weather.left = 260; }); else add(T('w_sun'), () => { natural(); weather.pinned = false; weather.jump('after'); weather.left = 260; }); if (season.dow < 4) add(T('w_we'), () => { natural(); while (season.dow < 5) season.nextDay(); jumpTo(19.4); });
    if (G.tea.ba && story.done) for (const s of ['xuan', 'ha', 'thu', 'dong']) add(T('sea_' + s).toLowerCase(), () => { story.claim(SEASONS[s]); jumpTo(8); });
  };
  const flag = (k) => { if (passport.flags[k]) return false; passport.flags[k] = 1; passport.save(); return true; };
  const counts = () => hud.setCounts(passport.visited.size, passport.items.length, passport.money);
  counts();
  passport.onStamp = (it) => {
    audio.stamp(); if (it.kind !== 'food') setTimeout(() => audio.coin(), 350);
    hud.showCard(it, passport.nearestUnvisited(player.pos.x, player.pos.z, it), player.pos); counts();
    const n = passport.visited.size;
    if (n === 1 && flag('g_bike')) { if (!shell.dan.ban) hud.toast(T(input.touch ? 'g_bikeT' : 'g_bike'), 8); } // người mới thì lời này đợi tới lượt (ui/dan.js)
    else if (n === 3 && flag('g_stamp3')) hud.toast(T('g_stamp3'), 6);
    if (passport.complete) setTimeout(() => { hud.open('done'); audio.bell(); }, 2500);
  };
  passport.onPage = (pg) => { setTimeout(() => { hud.toast(T('g_page', { p: T('page_' + pg), m: money(50000) }), 6); audio.coin(); counts(); }, 1800); };
  fares.onEvent = (ev, f, res) => {
    const sc = f.cust ? f.cust.sc : res && res.sc; if (sc && ev !== 'offer') { if (ev === 'pickup') audio.click(); else { audio.coin(); counts(); } if (sc.pho) sim.by.tales.onFare(ev, sc); else story.onFare(ev, sc); return; }
    if (ev === 'offer') { if (!shell.dan.ban && flag('g_fare')) hud.toast(T('g_fare'), 7); }
    else if (ev === 'pickup') { audio.click(); hud.toast(`${T('fare_to')} ${f.dest.place.name[lang()] || f.dest.place.name.vi}!`, 4, f.name(lang()), f.cust.face); }
    else if (ev === 'drop') { audio.coin(); counts(); hud.toast(`${'★'.repeat(res.stars)}${'☆'.repeat(5 - res.stars)} ${res.comment} ${money(res.base)}${res.tip ? ' + ' + money(res.tip) : ''}`, 6, '', '💵'); }
  };
  player.onCrash = (v) => { hud.bubble(pick('crash')); audio.thud(Math.min(0.6, 0.2 + v * 0.04)); cam.shake = Math.min(0.5, v * 0.05); fares.bump(Math.min(0.5, 0.12 + v * 0.03)); }; // v: vận tốc đâm vuông góc vào tường (m/s)
  player.onCurb = () => { audio.thud(0.12); fares.bump(0.025); };
  player.onStep = (v) => audio.footstep(v > 3.6);

  // ----- hộp thoại -----
  const openMap = () => shell.map.open(); // ui/bigmap.js
  let warpTo = null;
  const warp = (x, z, yaw) => { warpTo = [x, z, yaw]; chunks.update(x, z, true); };
  const shareText = () => T('shareText', { n: passport.visited.size, t: passport.items.length });
  const share = async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: document.title, text: shareText(), url }); else { await navigator.clipboard.writeText(`${shareText()} ${url}`); hud.toast(T('copied'), 3, '', '🔗'); } } catch { /* người dùng huỷ */ } };
  $('k-share').addEventListener('click', share); $('d-share').addEventListener('click', share);
  $('k-reset').addEventListener('click', () => { const st = passport.flags.story; passport.reset(); if (st) { passport.flags.story = st; passport.save(); } moments.clear(); sim.reset(); counts(); hud.openBook(passport); });
  document.querySelectorAll('#s-quality button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.q === quality.name) return; // bấm lại mức đang dùng: không làm gì, không tải lại
    if (!window.confirm(T('q_confirm', { q: T('q_' + b.dataset.q) }))) return;
    try { localStorage.setItem('hn-quality', b.dataset.q); } catch { /* */ } savePos(); const u = new URL(location.href); u.searchParams.delete('q'); location.href = u;
  }));
  document.querySelectorAll('#s-sound button').forEach((b) => b.addEventListener('click', () => { audio.start(); audio.setEnabled(b.dataset.v === '1'); settings(); }));
  document.querySelectorAll('#s-music button').forEach((b) => b.addEventListener('click', () => { audio.start(); audio.setMusic(b.dataset.v === '1'); settings(); }));
  document.querySelectorAll('#s-lang button').forEach((b) => b.addEventListener('click', () => { setLang(b.dataset.l); settings(); }));
  $('k-album').addEventListener('click', () => hud.openAlbum(moments, MOMENTS, async (m) => cards.show(await momentCard(m, moments), 'album')));
  document.querySelectorAll('#s-view button').forEach((b) => b.addEventListener('click', () => { setView(b.dataset.v === '1'); settings(); }));
  document.querySelectorAll('#s-motion button').forEach((b) => b.addEventListener('click', () => { cam.calm = b.dataset.v === '0'; keep('hn-calm', cam.calm); settings(); }));
  document.querySelectorAll('#s-hud button').forEach((b) => b.addEventListener('click', () => { setPure(b.dataset.v === '1'); settings(); }));
  document.querySelectorAll('#s-weather button').forEach((b) => b.addEventListener('click', () => { wxMode = b.dataset.w; try { localStorage.setItem('hn-weather', wxMode); } catch { /* */ } weather.setMode(wxMode); realTime(); setSeason(); settings(); }));
  document.querySelectorAll('#s-season button').forEach((b) => b.addEventListener('click', () => { seaMode = b.dataset.s; try { localStorage.setItem('hn-season', seaMode); } catch { /* */ } setSeason(); settings(); }));
  // "Hà Nội lúc này": đồng hồ game chạy đúng giờ Hà Nội (UTC+7)
  const realTime = () => { const real = wxMode === 'real' && !fixedTime; sky.speed = real ? 1 / 3600 : 1 / 360; if (real) { const d = new Date(); d.setTime(d.getTime() + 7 * 3600e3); sky.setHours(d.getUTCHours() + d.getUTCMinutes() / 60); season.setDate(d); weather.month = season.month; } };
  // mùa: theo truyện (mặc định), ghim một mùa trong Cài đặt, hoặc theo lịch thật khi chọn “Hà Nội lúc này”
  const setSeason = () => { if (!muaP && !(wxMode === 'real' && !fixedTime)) season.set(SEASONS[seaMode] ?? story.month); weather.month = season.month; crowd.dress(season.cold); hours.t = 0; };
  // các tay nắm mà truyện cần: tua giờ, gọi trời quang, chụp khung hình, bỏ ghim mùa, đưa người chơi tới một chỗ
  const keepS = (k, v) => { try { localStorage.setItem(k, v); } catch { /* */ } };
  const natural = () => { if (wxMode === 'natural') return false; wxMode = 'natural'; keepS('hn-weather', wxMode); weather.mode = 'natural'; sky.speed = 1 / 360; return true; };
  const jumpTo = (h) => { if (fixedTime) sky.setHours(h); else season.advanceTo(h); hours.t = 0; hours.snap = true; crowd.quick = true; crowd.folkT = 0; G.wasNight = sky.night > 0.5; savePos(); };
  const look = () => moments.look({ camera, nav, world, crowd, traffic, train, weather, sky, sites, player, lit: skyU.uLit.value, roof: fields.shelter(player.pos.x, player.pos.z) });
  const story = new Story({ G, scene, mats, world, nav, player, cam, camera, input, crowd, traffic, train, weather, season, sky, hours, fares, passport, hud, audio, jumpTo, look, setSeason: () => setSeason(), photoMode: (on) => photoMode(on),
    calm: (only) => { natural(); weather.pinned = false; if (!only) { weather.jump('clear'); weather.left = 400; weather.wet = weather.puddle = 0; } }, unpin: () => { const a = natural(), b = seaMode !== 'auto' && !muaP; if (b) { seaMode = 'auto'; keepS('hn-season', 'auto'); } return a || b; },
    snap: () => { R.render(16, sky.exposure * (G.eye || 1), sky.night); return canvas; }, sitAt: (x, z, yaw, tea) => { player.sit(x, z, yaw, stoolMesh); G.tea = { t: 13, x, z, ...tea }; audio.click(); hud.hideCard(); }, setLamps: (l) => { stallLamps = l; setLamps(); fields.dirty = true; },
    stool: (x, y, z) => { const m = new THREE.Mesh(stoolMesh.geometry, stoolMesh.material); m.position.set(x, y, z); scene.add(m); return m; }, onPrints: () => { $('b-env').classList.remove('new'); void $('b-env').offsetWidth; $('b-env').classList.add('new'); },
    goto: async (x, z, yaw) => { warp(x, z, yaw); for (let i = 0; i < 300 && warpTo; i++) await new Promise((r) => setTimeout(r, 50)); }, onEnd: () => { hud.toast(T('st_end'), 6, '', '✉️', true); hud.toast(T('st_epi'), 8, T('st_stall'), '🍵'); } });
  const cards = new Postcards(hud), envelope = () => openEnvelope(story, hud, { raise: (k) => story.raise(k), card: async (k) => cards.show(await storyCard(k), 'envelope') });
  $('b-env').addEventListener('click', () => { if (!story.busy) envelope(); });
  $('env-again').addEventListener('click', () => { if (!story.busy && window.confirm(T('st_againQ'))) { hud.close(); story.restart(); } });
  hours.onChange = (k, v) => { if (!G.started || story.busy) return; const near = k === 'ho' ? Math.hypot(player.pos.x + 40, player.pos.z - 60) < 520 : k === 'hoa_tet' ? season.cold > 0.4 : Math.hypot(player.pos.x + 60, player.pos.z + 620) < 520, key = (v ? 'on_' : 'off_') + k; if (near && T(key) !== key) hud.toast(T(key), 6); };
  realTime(); setSeason();
  weather.onSource = (src) => hud.toast(T(src === 'open-meteo' ? 'wx_live' : 'wx_off'), 5, '', '🌦️');
  weather.onState = (s) => { if (!G.started) return; if (s === 'gather') hud.bubble(T('wx_gather')); else if (s === 'pour' && flag('g_rain')) hud.toast(T('g_rain'), 7, '', '🌧️'); else if (s === 'after') hud.bubble(T('wx_after')); };
  // số khung hình hiển thị là số đo lúc đang chơi (trước khi mở bảng: khi bảng mở, cảnh 3D tạm dừng vẽ)
  const settings = () => hud.openSettings(quality.name, audio, wxMode, G.fpsPlay ? T('perf', { f: Math.round(G.fpsPlay), d: Math.round((R.dpr / (window.devicePixelRatio || 1)) * 100) }) : T('perf_wait'), { first: cam.first, calm: cam.calm, pure: G.pure, season: seaMode });
  // đổi ngôn ngữ: mọi chữ đang hiện trên màn hình đổi theo ngay
  const setLang = (l) => { const from = lang(); setLangRaw(l); if (from !== lang()) { hud.relang(from); sugT = 0; } };
  const savePos = () => { passport.flags.pos = [+player.pos.x.toFixed(1), +player.pos.z.toFixed(1), +player.yaw.toFixed(2)]; passport.flags.hours = +sky.hours.toFixed(2); passport.flags.dow = season.dow; passport.flags.day = season.day; if (!fixedTime) ghiDo({ passport, weather, fares, player }); if (!passport.save()) sim.khongLuu = true; sim.store(); };
  addEventListener('pagehide', savePos);
  const TNAME = ['time_morning', 'time_noon', 'time_golden', 'time_night'];
  const nextTime = () => { if (wxMode === 'real') sky.speed = 1 / 360; const TIMES = season.times(), i = TIMES.findIndex((h) => h > sky.hours + 0.3), k = i < 0 ? 0 : i; season.advanceTo(TIMES[k]); hud.toast(T(TNAME[k]), 2.5, '', k === 3 ? '🌙' : k === 2 ? '🌇' : k === 0 ? '🌅' : '☀️', true); G.wasNight = sky.night > 0.5; };
  const capture = () => {
    if (story.soi) { R.render(16, sky.exposure * (G.eye || 1), sky.night); story.shoot(canvas); return; }
    R.render(16, sky.exposure * (G.eye || 1), sky.night);
    canvas.toBlob((blob) => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `ha-noi-dao-pho-${Date.now()}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png');
    const hit = moments.shoot({ camera, nav, world, crowd, traffic, train, weather, sky, sites, player, lit: skyU.uLit.value, roof: fields.shelter(player.pos.x, player.pos.z) }, canvas), k = lang() === 'en' ? 1 : 0;
    { const f = new THREE.Vector3(); camera.getWorldDirection(f); let to = null, m = 0.93; for (const a of crowd.all) { if (!a.b || a.gone) continue; const dx = a.x - camera.position.x, dz = a.z - camera.position.z, d = Math.hypot(dx, dz), l = Math.hypot(f.x, f.z) || 1; if (d > 0.6 && d < 14) { const c = (dx * f.x + dz * f.z) / (d * l) - d * 0.004; if (c > m) { m = c; to = a; } } } sim.bus.emit('chup', { x: to ? to.x : player.pos.x, z: to ? to.z : player.pos.z, who: 'minh', to: to ? to.pid : undefined, mag: 0.4 }); } // ai đứng giữa khung thì biết là mình vừa bị chụp
    hud.flash(); audio.shutter(); if (hit) { hud.toast(`${hit.name[k]}. ${hit.note[k]}`, 8, `${T('moment')} ${moments.count}/${MOMENTS.length}`, hit.icon, true); setTimeout(() => audio.bell(), 260); }
  };

  const photoMode = (on) => { G.photo = cam.photo = on; cam.lens = 1; $('hud').classList.toggle('photo', on); passport.uni.uShow.value = on || G.pure ? 0 : 1; };
  // quán trà đá: ngồi xuống cạnh bà bán nước, uống cốc trà, nghe chuyện; trong lúc ngồi thì buổi chiều trôi nhanh hơn một chút
  const teaSpot = () => { if (player.mode !== 'walk' || player.speed > 1.6) return null; for (const f of crowd.folk) if (f.role === 1 && Math.hypot(f.x - player.pos.x, f.z - player.pos.z) < 2.6) return f; return null; };
  const drinkTea = (f) => {
    const c = Math.cos(f.yaw0), s = Math.sin(f.yaw0); let best = null;
    for (const [x, z, a] of [[-0.42, 1.34, 0.35], [0.38, 1.37, -0.35], [0.98, 1.04, -1.0], [-0.95, 0.72, 1.0]]) { const wx = f.x + x * c + z * s, wz = f.z - x * s + z * c; if (!crowd.folk.some((o) => o !== f && Math.hypot(o.x - wx, o.z - wz) < 0.45)) { best = [wx, wz, f.yaw0 + a]; break; } }
    if (!best) best = [f.x + 1.5 * c + 0.9 * s, f.z - 1.5 * s + 0.9 * c, f.yaw0];
    const paid = passport.money >= 5000; if (paid) { passport.money -= 5000; passport.save(); counts(); } else hud.toast(GREET.free[lang() === 'en' ? 1 : 0], 5, T('tea_who'), '👵', true); player.sit(...best, stoolMesh); cam.yaw = best[2] + Math.PI + 0.5; G.tea = { t: 9, x: best[0], z: best[1] }; if (paid) story.greet(`${Math.round(f.x)},${Math.round(f.z)}`); audio.click(); hud.hideCard(); };
  player.onStand = () => { G.tea = null; };
  train.onHorn = (d) => { const p = pan(train.nx, train.nz); audio.trainHorn(d, p); sim.bus.emit('tau', { x: train.nx, z: train.nz }); if (d < 90 && !story.busy && flag('g_train')) hud.toast(T('g_train'), 6); };
  const pan = (x, z) => { const dx = x - player.pos.x, dz = z - player.pos.z; return Math.max(-0.9, Math.min(0.9, (dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw)) / (6 + Math.hypot(dx, dz) * 0.8))); };

  Object.assign(sim.g, { story, moments, G, stoolMesh, warp, jumpTo, pan, counts, natural, photoMode, isSolemnAt, denCho: (l) => { choLamps = l; setLamps(); fields.dirty = true; } }); install(sim); crowd.prewarm(player, camera); // sau khi cắm đủ các hệ, để hệ nào chọn người (nhịp phố, chuyện phố) cũng có phần từ đầu
  const eat = () => { if (!passport.pending) return; if (passport.pending.id === sim.by.quay.mon?.id) { sim.by.quay.mua(); return; } if (!passport.eat(passport.pending)) hud.toast(T('g_poor'), 5); else counts(); };
  const shell = (sim.g.shell = new Shell({ ...sim.g, sim, minimap, teaSpot, drinkTea, eat, settings })); story.g.shell = shell; shell.loi.raCua = raCua;

  // ----- màn hình bắt đầu -----
  $('loading').classList.add('hidden');
  const begin = () => { G.started = true; $('start').classList.add('hidden'); hud.show(); input.enabled = true; audio.start(); canvas.focus(); if (!params.has('shot') && pref('hn-pure', false)) setPure(true); if (params.has('shot') || story.done) return; if (G.dangCho) { setTimeout(() => { if (story.busy) return; const f = fares; if (G.dangCho === 'cho' && f.state === 'ride') hud.toast(T('fare_on', { p: f.dest.place.name[lang()] || f.dest.place.name.vi }), 7, f.name(lang()), f.cust.face, true); else if (G.dangCho === 'mat') hud.toast(T('fare_gone'), 6, '', '🛵'); }, 1500); return; } if (story.active) { setTimeout(() => { if (story.busy) return; const n = story.open().length; if (story.next() || story.wantRide) hud.toast(T('st_goStall'), 7, '', '🍵'); else if (n) { hud.toast(T('st_more', { n }), 7, '', '✉️'); $('b-env').classList.add('new'); } }, 1800); return; } if (start && !resumed) { weather.jump('clear'); weather.left = 500; G.moDau = true; setTimeout(() => { G.moDau = false; story.play('mo'); }, 900); } else setTimeout(() => hud.toast(T('st_empty'), 9, '', '✉️'), 2500); };
  if (resumed && !fixedTime && (G.dangCho = noiDo({ passport, fares, player, nav }))) cam.snap(player);
  if (params.has('shot')) begin(); else { $('start').classList.remove('hidden'); if (resumed) $('play').textContent = T('resume'); }
  $('play').addEventListener('click', begin);
  $('lang').addEventListener('click', () => { setLang(lang() === 'vi' ? 'en' : 'vi'); $('lang').textContent = lang() === 'vi' ? 'English' : 'Tiếng Việt'; if (resumed) $('play').textContent = T('resume'); });

  // ----- vòng lặp -----
  const dbg = params.has('debug') ? Object.assign(document.body.appendChild(document.createElement('div')), { style: 'position:fixed;left:8px;bottom:'+(params.get('debug') === 'life' ? 46 : 8)+'px;color:#fff;font:12px monospace;text-shadow:0 1px 2px #000;z-index:50;white-space:pre' }) : null;
  const auto = params.get('auto');
  let last = performance.now(), frames = 0, acc = 0, jsAcc = 0, sugT = 0, sugKieu = '', sugs = [];
  function loop(now) {
    requestAnimationFrame(loop);
    const dtMs = Math.max(0, now - last), dt = Math.min(dtMs / 1000, 0.05); last = now; G.t += dt; // giờ của khung đầu có thể trước mốc last (vừa tải nặng xong): không cho thời gian chạy lùi
    const t0 = performance.now();
    input.poll();
    if (auto && G.started) { input.move.y = auto.includes('w') ? 1 : 0; input.move.x = auto.includes('d') ? 0.35 : auto.includes('a') ? -0.35 : 0; input.run = auto.includes('r'); }
    // phím chung
    const act = story.busy; // đang diễn: E, Enter, Space là câu tiếp theo, các phím khác nghỉ
    if (act) { if (story.talk.open && (input.take('interact') || input.take('horn'))) story.talk.next(); if (!story.free) { input.move.x = input.move.y = 0; input.look.x = input.look.y = 0; } }
    else if (input.take('back')) { if (story.soi) story.lower(); else if (G.photo) photoMode(false); else if (G.pure && !hud.modal) setPure(false); else if (!hud.close()) { if (document.pointerLockElement) document.exitPointerLock(); else shell.back(); } }
    if (act) { /* đang diễn */ } else if (G.started && !hud.modal) {
      shell.keys();
      if (input.take('map')) openMap();
      if (input.take('job')) { const o = story.open(); if (story.soi) story.lower(); else if (o.length && story.S.cur && o.some((f) => f.k === story.S.cur)) story.raise(story.S.cur); else if (o.length === 1) story.raise(o[0].k); else envelope(); }
      if (input.take('book')) hud.openBook(passport);
      if (input.take('settings')) settings();
      if (input.take('time')) nextTime();
      if (input.take('lang')) setLang(lang() === 'vi' ? 'en' : 'vi');
      if (input.take('photo')) { if (!G.photo) { photoMode(true); hud.bubble('📷'); } else capture(); }
      if (input.take('camera') && !story.soi) setView(!cam.first);
      if (input.take('pure')) setPure(!G.pure);
      if (G.photo && input.take('interact')) capture();
      if (input.take('mount') && !story.soi) { const r = player.toggleBike(); if (r === 'fast') hud.toast(T('g_fast'), 3); else if (r === 'chat') hud.toast(T('g_chat'), 4); else if (r === 'forbidden') hud.toast(camXe(player.pos.x, player.pos.z), 4); else audio.click(); }
      if (input.take('horn') && player.mode === 'bike' && !player.inNoRide) { audio.horn(0, 0.3); traffic.scare(player.pos.x, player.pos.z, Math.sin(player.yaw), Math.cos(player.yaw)); sim.bus.emit('coi', { x: player.pos.x, z: player.pos.z, who: 'minh' }); }
      if (input.take('interact') && (hud.dangDoc || !shell.act())) hud.toggleCard(); // truyện, cuốc xe, món ăn, phần sống, quán trà: chung một chỗ chọn ở ui/deeds.js
    } else if (hud.modal) { if ((input.take('map') && hud.modal === 'map') || (input.take('book') && hud.modal === 'book') || (input.take('job') && hud.modal === 'envelope')) hud.close(); }

    const frozen = !G.started || !!hud.modal;
    if (frozen) { input.move.x = input.move.y = 0; }
    if (warpTo && chunks.missingNear(warpTo[0], warpTo[1], 100)[0] === 0) { const p = { x: warpTo[0], z: warpTo[1] }; if (!onDeck(p.x, p.z)) nav.collide(p, 0.4); player.teleport(p.x, p.z, warpTo[2] ?? player.yaw); cam.snap(player); warpTo = null; }
    const wasX = player.pos.x, wasZ = player.pos.z; sim.tick(frozen ? 0 : dt);
    player.update(dt, input, cam.yaw);
    traffic.update(dt, player, camera, sky.hours); for (const h of traffic.honks) shell.hear('coi_xe', h[0], h[1]); // tiếng còi thì sim/sound.js phát
    train.update(frozen ? 0 : dt, player); crowd.hours = sky.hours; crowd.update(dt, player, camera);
    if (!frozen) sim.update(dt);
    if (G.tea && !story.busy && !frozen && !G.photo) { G.tea.t -= dt; if (wxMode !== 'real' && !fixedTime) sky.hours = (sky.hours + dt * sky.speed * 5) % 24; if (G.tea.t <= 0) { const c = { h: sky.hours, rain: weather.v.rain, wind: weather.v.wind, nom: season.nom, cold: season.cold, month: season.month }; G.tea.t = 13; if (G.tea.ba) story.gossip(c, moments.spare).then((r) => { if (r) hud.toast(r[1], 9, r[0], r[2], true); }); else { const K = sim.by.shop.nguoiKe(); hud.toast(moments.talk(c, lang(), K), 9, K.ten, K.mat, true); } } }
    waitBar();
    if (traffic.touch) { fares.bump(0.1 * traffic.touch); traffic.touch = 0; }
    traffic.honks.length = 0;
    if (G.started && !G.photo && !story.busy && !G.moDau) { /* moDau: sắp vào lời mở truyện; đóng dấu lúc này thì thẻ bị lời thoại đè mất */ passport.update(player.pos.x, player.pos.z); if (!story.ride) fares.update(dt, player); if (fares.state === 'ride' && fares.cust.sc) (fares.cust.sc.pho ? sim.by.tales : story).fareTick(fares.left, fares.total, fares.cust.sc); }
    cam.update(dt, player, frozen ? null : input);
    // camera áp sát đầu (bị dồn vào góc tường) thì ẩn nhân vật để không nhìn xuyên vào trong người
    { const held = cam.hold && cam.hold.k > 0.3 && !story.soi, near = cam.close < 0.8 && !cam.first && !held; player.headless = cam.first && !held; player.root.visible = !near; player.helmet.visible = player.mode === 'bike' && !near && !cam.first;
      skyU.uCut.value.set(player.pos.x, player.y + 1.25, player.pos.z, near || cam.first || G.photo ? 0 : 0.62); }
    story.update(dt);
    // đang đi nhanh tới nơi khác thì dựng các ô quanh điểm đến trước
    if (warpTo) chunks.update(warpTo[0], warpTo[1]); else chunks.update(player.pos.x, player.pos.z);
    hours.update(dt, player.pos.x, player.pos.z); weather.update(frozen ? 0 : dt, frozen);
    player.wet = weather.wet > 0.35; traffic.rain = crowd.rain = weather.v.rain; traffic.coat = crowd.coat = weather.coat; crowd.fields = fields;
    sky.update(fixedTime || frozen ? 0 : dt, player.root.position); season.update(dt); /* giờ vừa qua nửa đêm thì ngày sang trang ngay trong khung này, không để hệ nào thấy giờ mới mà ngày cũ */ if (fixedTime || frozen) skyU.uTime.value += dt;
    mats.water.uniforms.uHemi.value.copy(sky.hemi.color).multiplyScalar(sky.hemi.intensity * 0.5);
    blobs.update(player, traffic, crowd, camera.position, chunks);
    pools.update(skyU.uLit.value, R.r.domElement.height * 0.9); weather.splash.material.uniforms.uPx.value = R.r.domElement.height * 0.9;
    // mắt quen dần: từ quảng trường nắng rẽ vào ngõ râm thì vài giây sau mới nhìn rõ, và ngược lại
    if ((G.encT = (G.encT || 0) - dt) <= 0) { G.encT = 0.5; G.enc = fields.enclosure(player.pos.x, player.pos.z); G.roof = fields.shelter(player.pos.x, player.pos.z);
      let s = 0; for (let k = 0; k < 8; k++) { const r = 2 + k * 2.2, a = cam.yaw + Math.PI + (k & 1 ? 0.35 : -0.35); s += fields.sunAt(player.pos.x + Math.sin(a) * r, player.pos.z + Math.cos(a) * r, sky.lightDir); } G.ram = 1 - s / 8; } // phần đất trước mặt đang nằm trong bóng râm
    const mo = Math.min(1.55, 1 + ((G.enc || 0) * 0.3 + (G.ram || 0) * 0.32) * (1 - sky.night)) + sky.night * 0.75 * Math.max(0, 1 - (fields.sang || 0) * 0.9); // mắt mở to dần trong bóng râm; đêm ra khỏi vùng đèn cũng thế, đứng dưới đèn thì thôi
    G.eye = (G.eye ?? 1) + ((mo - weather.flash * 0.1) - (G.eye ?? 1)) * (1 - Math.exp(-dt * 0.9));
    if (chunks.occDirty) { chunks.occDirty = false; fields.dirty = true; }
    if (!window.__norender) fields.update(dt, player.pos.x, player.pos.z, sky.hours, traffic.agents, player);

    // ----- giao diện -----
    if (G.started) {
      sugT -= dt; const kieuDi = player.mode + traffic.epoch; // lên xuống xe, phố vừa rào hay mở: la bàn đổi ngay khung này, không đợi nhịp 0,4 giây
      if (sugT <= 0 || kieuDi !== sugKieu) { sugKieu = kieuDi;
        sugT = 0.4; sugs = passport.suggestions(player.pos.x, player.pos.z).map((s) => ({ x: s.x, z: s.z, d: s.d, icon: s.it.icon, name: s.it.name, kind: s.it.kind }));
        if (fares.state === 'ride') sugs = sugs.filter((q) => q.name !== fares.dest.place.name); // điểm trả khách trùng địa danh gợi ý: chỉ giữ một ô
        if (fares.state === 'ride') sugs = [{ x: fares.dest.x, z: fares.dest.z, d: fares.left || 0, icon: '🏁', name: fares.dest.place.name, kind: 'fare', color: '#3ae07a', big: true }, ...sugs.slice(0, 2)];
        else if (fares.state === 'offer') sugs = [...sugs.slice(0, 2), { x: fares.cust.x, z: fares.cust.z, d: Math.hypot(fares.cust.x - player.pos.x, fares.cust.z - player.pos.z), icon: '🙋', name: both('fare_wait'), kind: 'fare', color: '#ffd23a', big: true }];
        sugs = story.ride ? story.ridePin() : [...story.pins(), ...sim.by.tales.pins(), ...sim.by.talk.pins(sugs)].slice(0, 3); // chở bà thì cất hết gợi ý khác, nghe bà thôi
        sugs = shell.pins(sugs); $('b-env').classList.toggle('hidden', !story.active); { const n = story.open().length; $('env-n').textContent = n || ''; }
        if (season.hoasua > 0.3 && sky.night > 0.4 && player.mode === 'walk' && /Quán Thánh|Nguyễn Du|Quang Trung|Thụy Khuê/.test($('street').textContent) && flag('g_scent')) hud.toast(T('scent'), 5, '', '🌼');
        const rd = nav.nearestRoad(player.pos.x, player.pos.z, 14); hud.setStreet(rd && rd.r.name >= 0 ? world.names[rd.r.name] : '');
        hud.setClock(sky.hours, season.dow); hud.fare(fares, fares.cust ? fares.name(lang()) : ''); counts();
        // lời nhắc theo tình huống
        const night = sky.night > 0.5; if (night && !G.wasNight && flag('g_night')) hud.toast(T('g_night'), 6); G.wasNight = night;
        if (player.inNoRide && G.t - G.slowT > 20) { G.slowT = G.t; hud.toast(camXe(player.pos.x, player.pos.z), 5); }
        if (player.mode === 'walk' && nav.onRoad(player.pos.x, player.pos.z) && traffic.countNear(player.pos.x, player.pos.z, 14) >= 3 && flag('g_cross')) hud.toast(T('g_cross'), 7);
        if (passport.visited.size >= 2 && passport.money >= 45000 && ![...passport.visited].some((id) => passport.byId.get(id).kind === 'food') && flag('g_food')) hud.toast(T('g_food'), 6);
        const b = world.bounds; if ((player.pos.x < b.x0 + 12 || player.pos.x > b.x1 - 12 || player.pos.z < b.z0 + 12 || player.pos.z > b.z1 - 12) && G.t - (G.edgeT || -99) > 12) { G.edgeT = G.t; hud.toast(T('g_edge'), 4); }
        G.saveT += 0.4; if (G.saveT > 10) { G.saveT = 0; savePos(); if (sim.khongLuu && !G.baoLuu && !sim.readonly) { G.baoLuu = true; hud.toast(T('nosave'), 9, '', '💾', true); } }
      }
      for (const s of sugs) s.d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z);
      hud.setCompass(sugs, player.pos.x, player.pos.z, cam.yaw);
      hud.setSpeed(player.mode === 'bike' ? Math.abs(player.speed) * 3.6 : null);
      shell.frame(dt, sugs);
      if (!G.photo && !G.pure) minimap.draw(player, cam.yaw, sugs, player.mode === 'bike');
      hud.di = Math.abs(player.speed || 0) > 1; hud.update(dt);
      const moved = Math.hypot(player.pos.x - wasX, player.pos.z - wasZ) / Math.max(dt, 1e-3);
      audio.update(dt, { riding: player.mode === 'bike', speed: player.speed, throttle: input.move.y, full: !!input.run, brake: player.mode === 'bike' ? player.braking || 0 : 0, hours: sky.hours, agentsNear: traffic.countNear(player.pos.x, player.pos.z, 30), night: sky.night, green: G.green || 0, calm: (G.green || 0) > 0.4 && moved < 4, rain: weather.v.rain, wind: weather.v.wind, wet: weather.wet, roof: G.roof || 0, enc: G.enc || 0, train: train.active ? { d: train.near, pan: pan(train.nx, train.nz) } : null });
      if ((G.earT = (G.earT || 0) - dt) <= 0) { // phụ đề cần biết gánh hàng rong nào đang ở gần (ui/shell.js)
        G.earT = 0.4; let bd = 45, bv = null; for (const q of crowd.people) if (q.vendor) { const d = Math.hypot(q.x - player.pos.x, q.z - player.pos.z); if (d < bd) { bd = d; bv = q; } } G.vendor = bv ? { d: bd, pan: pan(bv.x, bv.z) } : null; }
      if (!G.greenT || G.t - G.greenT > 1.5) { G.greenT = G.t; G.green = nav.isWater(player.pos.x + 25, player.pos.z) || nav.isWater(player.pos.x - 25, player.pos.z) || nav.isWater(player.pos.x, player.pos.z + 25) || nav.isWater(player.pos.x, player.pos.z - 25) ? 0.8 : 0.2; }
    }
    input.endFrame();
    jsAcc += performance.now() - t0;
    // bảng đang mở: cảnh 3D đứng yên phía sau, vẽ thêm vài khung cho xong rồi thôi (đỡ tốn máy, quạt không rú)
    G.modalFrames = hud.modal ? (G.modalFrames || 0) + 1 : 0;
    for (const l of landmarks) if (l.tick) l.tick(sky.hours); // kim đồng hồ Bưu điện theo giờ trong game, chỉ chép lại đỉnh khi sang phút mới
    if (!window.__norender && G.modalFrames < 4) R.render(dtMs, sky.exposure * G.eye, sky.night); // __norender: bài nghiệm thu tự động tắt vẽ để chạy nhanh trên máy không có GPU
    frames++; acc += dtMs;
    if (acc > 500) {
      const i = R.r.info.render; G.fps = (1000 * frames) / acc; if (G.started && !hud.modal && !document.hidden) G.fpsPlay = G.fps;
      window.__info = { fps: +G.fps.toFixed(1), js: +(jsAcc / frames).toFixed(2), calls: i.calls, tris: i.triangles, chunks: chunks.loaded.size, pending: chunks.pending.size, geo: R.r.info.memory.geometries, tex: R.r.info.memory.textures, pos: [+player.pos.x.toFixed(1), +player.pos.z.toFixed(1)], speed: +player.speed.toFixed(1), agents: traffic.agents.length, people: crowd.people.length, dpr: +R.dpr.toFixed(2), stamps: passport.visited.size, landmarks: landmarks.length, level: governor.level };
      if (!hud.modal) governor.tick(G.fps);
      // công trình ở quá xa (khuất trong sương) thì khỏi vẽ
      for (const l of landmarks) l.mesh.visible = (l.site.x - player.pos.x) ** 2 + (l.site.z - player.pos.z) ** 2 < (quality.view + 260) ** 2;
      if (dbg) dbg.textContent = Object.entries(window.__info).map(([k, v]) => `${k} ${v}`).join('  ');
      frames = 0; acc = 0; jsAcc = 0;
      if (!chunks.pending.size && !chunks.want.length) document.title = lang() === 'vi' ? 'Hà Nội Dạo Phố' : 'Hanoi Stroll', window.__ready = true;
    }
  }
  window.__game = { sim, shell, story, train, waitBar, season, hours, moments, fields, weather, audio, G, setLang, chunks, sky, nav, world, cam, R, scene, camera, player, input, traffic, crowd, passport, fares, hud, landmarks, sites, warp, get warping() { return !!warpTo; }, ready: true };
  if (params.get('qc') === 'r9') import('./qc/do_may.js').then((m) => { G.qc = new m.DoMay(window.__game); }); // đo máy thật, tắt thì không tải gì thêm (docs/living-world/vong-9/CHOI-THU.md)
  requestAnimationFrame(loop);
}

boot().catch((e) => { console.error(e); $('loadtext').textContent = `${T('error')} ${e.message}`; $('bar').style.background = '#b3121f'; });
