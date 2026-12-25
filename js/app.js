// BIH Photo Atlas 화면: 보는 방향·확대, 별자리·대상 표시, 쌍안경 시야 원
{
'use strict';
const $ = id => document.getElementById(id), R = Math.PI / 180, clamp = (a, x, b) => Math.max(a, Math.min(b, x));
const store = { get(k, d) { try { const v = localStorage.getItem('atlas:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('atlas:' + k, JSON.stringify(v)); } catch (e) {} } };
const TX = '"IBM Plex Sans KR","Noto Sans KR",sans-serif';
const KIND = { O: '산개성단', G: '구상성단', N: '성운', A: '은하', S: '쌍성', s: '별', C: '별자리' };
const BINO = [['7×50', 7.1], ['8×42', 8], ['10×50', 6.5], ['15×70', 4.4]];
const vec = (ra, de) => { const c = Math.cos(de * R); return [c * Math.cos(ra * R), c * Math.sin(ra * R), Math.sin(de * R)]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// 오늘 밤 9시쯤 남쪽에 오는 적경에서 시작한다 (해의 적경 + 9시간, 어림값)
const now = new Date(), ra9 = (((now - Date.UTC(now.getUTCFullYear(), 2, 20)) / 864e5 / 365.25 * 360 + 135) % 360 + 360) % 360;
const SEASON = ['봄', '여름', '가을', '겨울'], h9 = ra9 / 15;
let season = h9 >= 3 && h9 < 8.4 ? '겨울' : h9 >= 8.4 && h9 < 14.4 ? '봄' : h9 >= 14.4 && h9 < 20.6 ? '여름' : '가을';
const S = { ra: ra9, de: 15, fov: 60 };                    // fov: 화면 짧은 쪽에 담기는 각도
const O = store.get('opt', {}), opt = { con: true, names: true, marks: true, night: false, gain: 1, bino: -1, own: 7, tab: 'near', gr: 10, gm: 9, far: false, types: 'OGNAs', ...O };
const save = () => store.set('opt', opt);
let sel = null, W = 0, H = 0, right, up, fwd, limX, limY, ppd, dirty = false, anim = null;

const pc = $('photo'), oc = $('over'), g = oc.getContext('2d');
const redraw = () => { if (!dirty) { dirty = true; requestAnimationFrame(frame); } };
const sky = PhotoSky(pc, { url: 'tiles/', onchange: redraw });

// ── 좌표 (평사도법: p = 2x/(1+z)) ─────────────────
function setCam() {
	const { ra, de } = S; fwd = vec(ra, de); right = [Math.sin(ra * R), -Math.cos(ra * R), 0]; up = vec(ra, de + 90);
	const s = 2 * Math.tan(S.fov * R / 4), m = Math.min(W, H); limX = s * W / m; limY = s * H / m; ppd = W / 2 / limX * R;
}
function proj(v) { const z = dot(fwd, v), k = 2 / Math.max(1 + z, 1e-3); return [W / 2 * (1 + dot(right, v) * k / limX), H / 2 * (1 - dot(up, v) * k / limY), z]; }
const inn = (q, m) => q[2] > -.2 && q[0] > -m && q[0] < W + m && q[1] > -m && q[1] < H + m;

const CON = ATLAS_CON.map(c => ({ n: c[0], v: vec(c[3], c[4]), l: c[5].map(l => l.map(p => vec(p[0], p[1]))) }));
const STAR = ATLAS_STAR.map(s => ({ n: s[0], v: vec(s[1], s[2]), m: s[3] }));
const TARGET = ATLAS_TARGET.map((t, i) => ({ i, code: t[0], name: t[1], kind: t[2], ra: t[3], de: t[4], size: t[5], season: t[6], note: t[7], mag: t[8], en: t[9], v: vec(t[3], t[4]) }));
// 목록·검색에 쓰는 모든 천체
const ALL = [...TARGET,
	...ATLAS_DSO.map(t => ({ code: t[0], name: t[1], kind: t[2], ra: t[3], de: t[4], size: t[5], mag: t[6], en: t[7], note: '', v: vec(t[3], t[4]) })),
	...ATLAS_STARS.map(t => ({ code: t[0], name: '', kind: 's', ra: t[2], de: t[3], size: 0, mag: t[4], en: t[1], note: '', v: vec(t[2], t[3]) })),
	...ATLAS_CON.map(t => ({ code: t[0], name: '', kind: 'C', ra: t[3], de: t[4], size: 0, mag: null, en: t[2], abbr: t[1], note: '', v: vec(t[3], t[4]) }))];
const binoDeg = () => opt.bino < 0 ? 0 : opt.bino < BINO.length ? BINO[opt.bino][1] : opt.own;

// ── 그리기 ───────────────────────────────────────
let boxes = [];
function text(t, x, y, size, col, weight, force) {
	g.font = weight + ' ' + size + 'px ' + TX; const w = g.measureText(t).width, r = [x - 3, y - size, x + w + 3, y + size * .35];
	if (!force) for (const b of boxes) if (r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]) return;
	boxes.push(r); g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 3.5; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y);
}
function frame(t) {
	dirty = false;
	if (anim) step(t);
	W = oc.clientWidth; H = oc.clientHeight; if (!W || !H) return;
	const d = Math.min(2, devicePixelRatio || 1), cw = Math.round(W * d), ch = Math.round(H * d);
	for (const c of [pc, oc]) if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
	setCam();
	if (sky) sky.draw({ right, up, fwd, limX, limY, gain: opt.gain, night: opt.night });
	const C = opt.night ? { line: 'rgba(200,60,40,.55)', con: '#dc5842', star: '#cf4f3c', mark: '#e0523a', ring: '#e0523a' } : { line: 'rgba(140,205,170,.6)', con: '#a8dcc0', star: '#fff', mark: '#ffd76a', ring: '#ff6b4a' };
	g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round'; g.lineCap = 'round'; boxes = [];
	const cx = W / 2, cy = H / 2, bd = binoDeg(), br = bd ? 2 * Math.tan(bd * R / 4) / limX * W / 2 : 0;
	if (opt.con) {
		g.strokeStyle = C.line; g.lineWidth = 1.4; g.beginPath();
		for (const c of CON) for (const l of c.l) { let a = null; for (const v of l) { const q = proj(v); if (a && a[2] > -.2 && q[2] > -.2 && Math.max(a[0], q[0]) > 0 && Math.min(a[0], q[0]) < W && Math.max(a[1], q[1]) > 0 && Math.min(a[1], q[1]) < H) { g.moveTo(a[0], a[1]); g.lineTo(q[0], q[1]); } a = q; } }
		g.stroke();
	}
	// 시야 원 밖은 어둡게
	if (br) { g.fillStyle = 'rgba(0,0,0,.66)'; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(cx + br, cy); g.arc(cx, cy, br, 0, 2 * Math.PI, true); g.closePath(); g.fill(); g.strokeStyle = C.ring; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, br, 0, 7); g.stroke(); }
	hits = [];
	for (const o of sel && !TARGET.includes(sel) ? [...TARGET, sel] : TARGET) {
		if (o.kind === 'C' || o !== sel && (!opt.marks || S.fov > 75)) continue;
		const q = proj(o.v); if (!inn(q, 20)) continue;
		const r = Math.max(11, o.size / 120 * ppd + 4); hits.push({ o, x: q[0], y: q[1], r });
		const on = o === sel; g.strokeStyle = on ? C.ring : C.mark; g.lineWidth = on ? 2.4 : 1.3; g.setLineDash(on ? [] : [4, 4]); g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.stroke(); g.setLineDash([]);
		if (on || S.fov < 50) { const k = Math.min(r, 90) * .72 + 4; text(o.code, q[0] + k, q[1] + k + 10, on ? 16 : 14, on ? C.ring : C.mark, on ? 700 : 500, on); }
	}
	if (opt.names) { const lim = S.fov > 80 ? .6 : S.fov > 45 ? 1.4 : 3; for (const s of STAR) { if (s.m > lim) break; if (sel && sel.code === s.n) continue; const q = proj(s.v); if (inn(q, 0)) text(s.n, q[0] + 9, q[1] + 5, 14, C.star, 500); } }
	if (opt.con) for (const c of CON) { const q = proj(c.v); if (inn(q, 0)) text(c.n, q[0] - c.n.length * 8.5, q[1], 17, C.con, 500); }
	const h = S.ra / 15, hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
	$('where').textContent = `${hh}h ${String(mm).padStart(2, '0')}m  ${S.de < 0 ? '−' : '+'}${Math.abs(S.de).toFixed(1)}°  · 시야 ${(bd || S.fov).toFixed(bd || S.fov < 10 ? 1 : 0)}°`;
	const m = !sky ? '이 브라우저에서는 사진을 볼 수 없습니다. 최신 Chrome이나 Safari로 열어 주세요.' : sky.state === 'error' ? '사진을 받지 못했습니다. 인터넷 연결을 확인해 주세요. 다시 시도하는 중…' : sky.state === 'loading' ? '사진을 받는 중…' : sky.busy ? '선명한 사진을 받는 중…' : '';
	$('msg').textContent = m; $('msg').hidden = !m;
	if (anim) redraw();
}
let hits = [];

// ── 움직이기 ─────────────────────────────────────
const MIN = 3, MAX = 120;
function move(dx, dy) { S.de = clamp(-89, S.de + dy / ppd, 89); S.ra = ((S.ra + dx / ppd / Math.max(.06, Math.cos(S.de * R))) % 360 + 360) % 360; redraw(); }
function zoom(k) { S.fov = clamp(MIN, S.fov * k, MAX); redraw(); }
function goTo(ra, de, fov) {
	const a = { ...S }, dr = ((ra - a.ra + 540) % 360) - 180, far = Math.acos(clamp(-1, dot(vec(ra, de), vec(a.ra, a.de)), 1)) / R;
	anim = { a, ra: dr, de: de - a.de, z: Math.log(fov / a.fov), up: Math.max(0, Math.log(Math.min(MAX, far * 1.3) / Math.max(fov, a.fov))), t0: 0, len: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 500 + Math.min(900, far * 14) };
	redraw();
}
function step(t) {
	const m = anim; if (!m.t0) m.t0 = t; const x = clamp(0, (t - m.t0) / m.len, 1), e = x * x * (3 - 2 * x);
	S.ra = ((m.a.ra + m.ra * e) % 360 + 360) % 360; S.de = m.a.de + m.de * e; S.fov = m.a.fov * Math.exp(m.z * e + m.up * Math.sin(Math.PI * e)); if (x >= 1) anim = null;
}
const P = new Map(); let gap = 0, moved = 0;
oc.addEventListener('pointerdown', e => { oc.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); anim = null; if (P.size === 1) moved = 0; else moved = 99; gap = 0; });
oc.addEventListener('pointermove', e => {
	const p = P.get(e.pointerId); if (!p) return;
	const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.hypot(dx, dy);
	p[0] = e.clientX; p[1] = e.clientY;
	if (moved > 6) move(dx / P.size, dy / P.size);
	if (P.size === 2) { const [a, b] = [...P.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap && n) zoom(gap / n); gap = n; }
});
const end = e => {
	if (!P.delete(e.pointerId)) return; gap = 0;
	if (e.type === 'pointerup' && !P.size && moved <= 6) {
		if (!(wide.matches && !$('s_list').hidden) && closeSheets()) return;
		let best = null, bd = 1e9; for (const h of hits) { const n = Math.hypot(h.x - e.clientX, h.y - e.clientY); if (n < Math.max(24, h.r) && n < bd) { bd = n; best = h.o; } }
		if (best) choose(best, false);
	}
};
oc.addEventListener('pointerup', end); oc.addEventListener('pointercancel', end);
oc.addEventListener('wheel', e => { e.preventDefault(); anim = null; zoom(Math.exp(clamp(-120, e.deltaY, 120) * .0016)); }, { passive: false });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault());

// ── 천체 목록: 화면 가운데 주변, 쌍안경 추천, 검색 ──────
const fitFov = () => { const b = binoDeg(); return b ? b * 1.12 : 0; };
const wide = matchMedia('(min-width:900px)');
const title = o => o.name && o.name !== KIND[o.kind] ? o.code + ' ' + o.name : o.code;
const distOf = o => Math.acos(clamp(-1, dot(o.v, vec(S.ra, S.de)), 1)) / R;
const sizeText = n => n >= 60 ? (n / 60).toFixed(1) + '°' : n + '′';
function choose(o, go) {
	sel = o; $('card').hidden = !o;
	if (o) {
		$('cn').textContent = title(o); $('cs').textContent = [KIND[o.kind], o.en].filter(Boolean).join(' · ');
		$('ct').textContent = [o.note, [o.mag === null ? '' : o.mag.toFixed(1) + '등급', o.size ? '크기 ' + sizeText(o.size) : ''].filter(Boolean).join(' · ')].filter(Boolean).join(' — ');
		if (go) goTo(o.ra, o.de, o.kind === 'C' ? 45 : fitFov() || clamp(8, o.size / 60 * 1.8, 60));
	}
	markOn(); redraw();
}
$('cx').onclick = () => choose(null);

// 검색: 띄어쓰기·대소문자를 무시하고 한글, 영어, 번호를 함께 찾는다
const norm = t => t.toLowerCase().normalize('NFC').replace(/메시에|messier/g, 'm').replace(/[\s'’.·-]/g, '');
const ALIAS = Object.fromEntries('Sirius:시리우스 Canopus:카노푸스 Arcturus:아르크투루스,아크투르스 Vega:베가,직녀성,직녀별 Capella:카펠라 Rigel:리겔 Procyon:프로키온 Betelgeuse:베텔게우스 Altair:알타이르,견우성,견우별 Aldebaran:알데바란 Spica:스피카 Antares:안타레스 Pollux:폴룩스 Castor:카스토르 Deneb:데네브 Fomalhaut:포말하우트 Regulus:레굴루스 Polaris:폴라리스,북극성 Mizar:미자르 Alcor:알코르 Algol:알골 Mirach:미라크 Mirfak:미르파크 Bellatrix:벨라트릭스 Alnitak:알니타크 Alnilam:알닐람 Mintaka:민타카 Saiph:사이프 Dubhe:두베 Merak:메라크 Denebola:데네볼라 Hamal:하말 Mira:미라 Alphard:알파드 Schedar:쉐다르 Caph:카프 Alpheratz:알페라츠 Markab:마르카브 Scheat:쉬트 Enif:에니프 Almach:알마크 Sadr:사드르'.split(' ').map(x => x.split(':')));
for (const o of ALL) if (o.en === o.code) o.en = '';
for (const o of ALL) o.key = [...o.code.split('·').map((c, i, a) => /^\d/.test(c) ? a[0].replace(/\d+$/, '') + c : c), o.name, o.en, o.abbr || '', ...(ALIAS[o.code] || '').split(',')].map(norm).filter(Boolean);
const GRADE = 'CsS';
function search(w) {
	const out = [];
	for (const o of ALL) { let b = 9; for (const k of o.key) b = Math.min(b, k === w ? 0 : k.startsWith(w) ? 1 : k.includes(w) ? 2 : 9); if (b < 9) out.push([o, b]); }
	return out.sort((a, b) => a[1] - b[1] || GRADE.includes(b[0].kind) - GRADE.includes(a[0].kind) || (a[0].mag ?? 99) - (b[0].mag ?? 99)).map(x => x[0]);
}
let at = null, rows = [];
function list() {
	const w = norm($('qs').value), near = !w && opt.tab === 'near', rec = !w && !near; at = vec(S.ra, S.de);
	$('tabs').hidden = !!w; $('f_near').hidden = $('gs').hidden = !near; $('seasons').hidden = !rec;
	let l;
	if (w) l = search(w);
	else if (rec) l = TARGET.filter(o => o.season === season);
	else {
		l = ALL.filter(o => opt.types.includes(o.kind === 'S' ? 's' : o.kind) && (o.mag === null || o.mag <= opt.gm) && distOf(o) <= opt.gr);
		l.sort((a, b) => opt.far ? (a.mag ?? 99) - (b.mag ?? 99) : distOf(a) - distOf(b));
	}
	const h = S.ra / 15, hh = Math.floor(h);
	$('gc').textContent = near ? `${hh}h ${String(Math.floor((h - hh) * 60)).padStart(2, '0')}m ${S.de < 0 ? '−' : '+'}${Math.abs(S.de).toFixed(1)}° 주변 ${l.length}개` : w ? `${l.length}개 찾음` : `${season}철 저녁 ${l.length}개`;
	rows = l.slice(0, 200);
	$('items').replaceChildren(...rows.map(o => {
		const b = document.createElement('button'), d = document.createElement('div'), n = document.createElement('b'), k = document.createElement('span'), m = document.createElement('i'), r = document.createElement('i');
		n.textContent = title(o); k.textContent = [o.en, KIND[o.kind]].filter(Boolean).join(' · ') + (rec && o.note ? ' — ' + o.note : '');
		m.textContent = o.mag === null ? '' : o.mag.toFixed(1); r.textContent = distOf(o).toFixed(1) + '°'; d.append(n, k); b.append(d, m, r);
		b.onclick = () => { $('qs').blur(); if (!wide.matches) closeSheets(); choose(o, true); }; return b;
	}));
	if (!rows.length) { const p = document.createElement('p'); p.textContent = w ? '찾는 천체가 없습니다.' : '이 범위에는 없습니다. 반경이나 한계등급을 늘려 보세요.'; $('items').append(p); }
	markOn();
}
function markOn() { rows.forEach((o, i) => { const e = $('items').children[i]; if (e) e.classList.toggle('on', o === sel); }); }
const press = (box, k, on) => { for (const b of $(box).children) b.setAttribute('aria-pressed', on(b.dataset[k])); };
const TYPES = [['O', '산개'], ['G', '구상'], ['N', '성운'], ['A', '은하'], ['s', '별']];
const button = (t, k, v) => { const b = document.createElement('button'); b.textContent = t; b.dataset[k] = v; return b; };
$('chips').append(...TYPES.map(([k, t]) => button(t, 'k', k))); $('seasons').append(...SEASON.map(s => button(s, 's', s)));
function filters() {
	$('gr').value = opt.gr; $('grv').textContent = opt.gr + '°'; $('gm').value = opt.gm; $('gmv').textContent = opt.gm.toFixed(1); $('gs').textContent = opt.far ? '밝기순 ↕' : '거리순 ↕';
	press('tabs', 't', t => t === opt.tab); press('chips', 'k', k => opt.types.includes(k)); press('seasons', 's', s => s === season); save(); list();
	$('items').scrollTop = 0;
}
const pick = (box, f) => { $(box).onclick = e => { const b = e.target.closest('button'); if (b) { f(b.dataset); filters(); } }; };
pick('tabs', d => { opt.tab = d.t; }); pick('seasons', d => { season = d.s; }); pick('chips', d => { opt.types = opt.types.includes(d.k) ? opt.types.replace(d.k, '') : opt.types + d.k; });
$('gr').oninput = e => { opt.gr = +e.target.value; filters(); }; $('gm').oninput = e => { opt.gm = +e.target.value; filters(); };
$('gs').onclick = () => { opt.far = !opt.far; filters(); }; $('qs').oninput = () => { list(); $('items').scrollTop = 0; }; $('lx').onclick = () => closeSheets();
// 넓은 화면에서 목록을 켜 둔 채 지도를 움직이면 따라 바뀐다
setInterval(() => { if (!$('s_list').hidden && !anim && !$('qs').value && opt.tab === 'near' && at && dot(at, vec(S.ra, S.de)) < Math.cos(.5 * R)) list(); }, 600);

// ── 쌍안경 ───────────────────────────────────────
function setBino(i) { opt.bino = i; save(); bino(); if (i >= 0) goTo(S.ra, S.de, fitFov()); redraw(); }
function bino() {
	const rows = [['끄기', '', -1], ...BINO.map((b, i) => [b[0], `약 ${b[1]}°`, i]), ['직접 입력', '', BINO.length]];
	$('binos').replaceChildren(...rows.map(([n, s, i]) => { const b = document.createElement('button'), k = document.createElement('span'); b.textContent = n; k.textContent = s; b.append(k); b.setAttribute('aria-pressed', opt.bino === i); b.onclick = () => setBino(i); return b; }));
	$('own').hidden = opt.bino !== BINO.length; $('own_v').value = opt.own;
	$('b_bino').textContent = opt.bino < 0 ? '쌍안경' : opt.bino < BINO.length ? BINO[opt.bino][0] : opt.own + '°';
}
$('own_v').onchange = e => { opt.own = clamp(2, parseFloat(e.target.value) || 7, 15); setBino(BINO.length); };

// ── 아래 버튼과 설정 ───────────────────────────────
const SH = ['list', 'bino', 'set'];
function closeSheets(but) { let was = false; for (const s of SH) if (s !== but && !$('s_' + s).hidden) { $('s_' + s).hidden = true; $('b_' + s).setAttribute('aria-expanded', false); was = true; } return was; }
for (const s of SH) $('b_' + s).onclick = () => { closeSheets(s); const e = $('s_' + s); e.hidden = !e.hidden; if (s === 'list' && !e.hidden) list(); $('b_' + s).setAttribute('aria-expanded', !e.hidden); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });
const setCon = () => $('b_con').setAttribute('aria-pressed', opt.con);
$('b_con').onclick = () => { opt.con = !opt.con; setCon(); save(); redraw(); };
for (const k of ['night', 'names', 'marks']) { $(k).checked = opt[k]; $(k).onchange = e => { opt[k] = e.target.checked; look(); save(); redraw(); }; }
$('gain').value = opt.gain; $('gain').oninput = e => { opt.gain = +e.target.value; save(); redraw(); };
const look = () => document.documentElement.classList.toggle('night', opt.night);
look(); setCon(); filters(); bino(); if (fitFov()) S.fov = fitFov();
new ResizeObserver(redraw).observe(oc); redraw();
if (document.fonts) document.fonts.ready.then(redraw);
window.atlas = { S, opt, sky, TARGET, ALL, search: t => search(norm(t)), choose, redraw, proj: (ra, de) => proj(vec(ra, de)) };  // 점검용
}
