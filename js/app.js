// BIH Photo Atlas 화면: 보는 방향·확대, 별자리·대상 표시, 쌍안경 시야 원
{
'use strict';
const $ = id => document.getElementById(id), R = Math.PI / 180, clamp = (a, x, b) => Math.max(a, Math.min(b, x));
const store = { get(k, d) { try { const v = localStorage.getItem('atlas:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('atlas:' + k, JSON.stringify(v)); } catch (e) {} } };
const TX = '"IBM Plex Sans KR","Noto Sans KR",sans-serif';
const KIND = { O: '산개성단', G: '구상성단', N: '성운', A: '은하', S: '쌍성' };
const BINO = [['7×50', 7.1], ['8×42', 8], ['10×50', 6.5], ['15×70', 4.4]];
const vec = (ra, de) => { const c = Math.cos(de * R); return [c * Math.cos(ra * R), c * Math.sin(ra * R), Math.sin(de * R)]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// 오늘 밤 9시쯤 남쪽에 오는 적경에서 시작한다 (해의 적경 + 9시간, 어림값)
const now = new Date(), ra9 = (((now - Date.UTC(now.getUTCFullYear(), 2, 20)) / 864e5 / 365.25 * 360 + 135) % 360 + 360) % 360;
const SEASON = ['봄', '여름', '가을', '겨울'], h9 = ra9 / 15;
let season = h9 >= 3 && h9 < 8.4 ? '겨울' : h9 >= 8.4 && h9 < 14.4 ? '봄' : h9 >= 14.4 && h9 < 20.6 ? '여름' : '가을';
const S = { ra: ra9, de: 15, fov: 60 };                    // fov: 화면 짧은 쪽에 담기는 각도
const O = store.get('opt', {}), opt = { con: true, names: true, marks: true, night: false, gain: 1, bino: -1, own: 7, ...O };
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

const CON = ATLAS_CON.map(c => ({ n: c[0], v: vec(c[1], c[2]), l: c[3].map(l => l.map(p => vec(p[0], p[1]))) }));
const STAR = ATLAS_STAR.map(s => ({ n: s[0], v: vec(s[1], s[2]), m: s[3] }));
const TARGET = ATLAS_TARGET.map((t, i) => ({ i, code: t[0], name: t[1], kind: t[2], ra: t[3], de: t[4], size: t[5], season: t[6], note: t[7], v: vec(t[3], t[4]) }));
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
	if (opt.marks || sel) for (const o of TARGET) {
		if (o !== sel && (!opt.marks || S.fov > 75)) continue;
		const q = proj(o.v); if (!inn(q, 20)) continue;
		const r = Math.max(11, o.size / 120 * ppd + 4); hits.push({ o, x: q[0], y: q[1], r });
		const on = o === sel; g.strokeStyle = on ? C.ring : C.mark; g.lineWidth = on ? 2.4 : 1.3; g.setLineDash(on ? [] : [4, 4]); g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.stroke(); g.setLineDash([]);
		if (on || S.fov < 50) { const k = Math.min(r, 90) * .72 + 4; text(o.code, q[0] + k, q[1] + k + 10, 14, on ? C.ring : C.mark, on ? 700 : 500, on); }
	}
	if (opt.names) { const lim = S.fov > 80 ? .6 : S.fov > 45 ? 1.4 : 3; for (const s of STAR) { if (s.m > lim) break; const q = proj(s.v); if (inn(q, 0)) text(s.n, q[0] + 9, q[1] + 5, 13, C.star, 500); } }
	if (opt.con) for (const c of CON) { const q = proj(c.v); if (inn(q, 0)) text(c.n, q[0] - c.n.length * 7.5, q[1], 15, C.con, 500); }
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
		if (closeSheets()) return;
		let best = null, bd = 1e9; for (const h of hits) { const n = Math.hypot(h.x - e.clientX, h.y - e.clientY); if (n < Math.max(24, h.r) && n < bd) { bd = n; best = h.o; } }
		if (best) choose(best, false);
	}
};
oc.addEventListener('pointerup', end); oc.addEventListener('pointercancel', end);
oc.addEventListener('wheel', e => { e.preventDefault(); anim = null; zoom(Math.exp(clamp(-120, e.deltaY, 120) * .0016)); }, { passive: false });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault());

// ── 추천 대상 ─────────────────────────────────────
const fitFov = () => { const b = binoDeg(); return b ? b * 1.12 : 0; };
function choose(o, go) {
	sel = o; $('card').hidden = !o;
	if (o) { $('cn').textContent = o.code + (o.name === KIND[o.kind] ? '' : ' ' + o.name); $('cs').textContent = KIND[o.kind]; $('ct').textContent = o.note; if (go) goTo(o.ra, o.de, fitFov() || Math.max(8, o.size / 60 * 1.8)); }
	redraw();
}
$('cx').onclick = () => choose(null);
function list() {
	$('seasons').replaceChildren(...SEASON.map(s => { const b = document.createElement('button'); b.textContent = s; b.setAttribute('aria-pressed', s === season); b.onclick = () => { season = s; list(); }; return b; }));
	$('items').replaceChildren(...TARGET.filter(o => o.season === season).map(o => {
		const b = document.createElement('button'), n = document.createElement('b'), k = document.createElement('span'), d = document.createElement('small');
		n.textContent = o.code + (o.name === KIND[o.kind] ? '' : ' ' + o.name); k.textContent = KIND[o.kind]; d.textContent = o.note; b.append(n, k, d); b.onclick = () => { closeSheets(); choose(o, true); }; return b;
	}));
}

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
for (const s of SH) $('b_' + s).onclick = () => { closeSheets(s); const e = $('s_' + s); e.hidden = !e.hidden; $('b_' + s).setAttribute('aria-expanded', !e.hidden); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });
const setCon = () => $('b_con').setAttribute('aria-pressed', opt.con);
$('b_con').onclick = () => { opt.con = !opt.con; setCon(); save(); redraw(); };
for (const k of ['night', 'names', 'marks']) { $(k).checked = opt[k]; $(k).onchange = e => { opt[k] = e.target.checked; look(); save(); redraw(); }; }
$('gain').value = opt.gain; $('gain').oninput = e => { opt.gain = +e.target.value; save(); redraw(); };
const look = () => document.documentElement.classList.toggle('night', opt.night);
look(); setCon(); list(); bino(); if (fitFov()) S.fov = fitFov();
new ResizeObserver(redraw).observe(oc); redraw();
if (document.fonts) document.fonts.ready.then(redraw);
window.atlas = { S, opt, sky, TARGET, choose, redraw, proj: (ra, de) => proj(vec(ra, de)) };  // 점검용
}
