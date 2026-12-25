# 공개 자료 → js/data.js (별자리 선·이름, 밝은 별 이름, 쌍안경 추천 대상). 사용법: python tools/make_data.py
# source/ 에 둘 파일
#  iau.json   Stellarium skycultures/modern_iau/index.json      (CC BY-SA 4.0)
#  hyg.csv    astronexus/HYG-Database hygdata_v41.csv           (CC BY-SA 4.0)
#  ngc.csv, ngcadd.csv  mattiaverga/OpenNGC NGC.csv, addendum.csv (CC BY-SA 4.0)
import csv, json, math, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S = os.path.join(R, 'source')
op = lambda f: open(os.path.join(S, f), encoding='utf8')
KO = dict(x.split(':') for x in '''And:안드로메다 Ant:공기펌프 Aps:극락조 Aql:독수리 Aqr:물병 Ara:제단 Ari:양 Aur:마차부 Boo:목동 CMa:큰개 CMi:작은개 CVn:사냥개 Cae:조각칼 Cam:기린 Cap:염소 Car:용골 Cas:카시오페이아 Cen:센타우루스 Cep:세페우스 Cet:고래 Cha:카멜레온 Cir:컴퍼스 Cnc:게 Col:비둘기 Com:머리털 CrA:남쪽왕관 CrB:북쪽왕관 Crt:컵 Cru:남십자 Crv:까마귀 Cyg:백조 Del:돌고래 Dor:황새치 Dra:용 Equ:조랑말 Eri:에리다누스 For:화로 Gem:쌍둥이 Gru:두루미 Her:헤르쿨레스 Hor:시계 Hya:바다뱀 Hyi:물뱀 Ind:인디언 LMi:작은사자 Lac:도마뱀 Leo:사자 Lep:토끼 Lib:천칭 Lup:이리 Lyn:살쾡이 Lyr:거문고 Men:테이블산 Mic:현미경 Mon:외뿔소 Mus:파리 Nor:직각자 Oct:팔분의 Oph:뱀주인 Ori:오리온 Pav:공작 Peg:페가수스 Per:페르세우스 Phe:불사조 Pic:화가 PsA:남쪽물고기 Psc:물고기 Pup:고물 Pyx:나침반 Ret:그물 Scl:조각가 Sco:전갈 Sct:방패 Ser:뱀 Sex:육분의 Sge:화살 Sgr:궁수 Tau:황소 Tel:망원경 TrA:남쪽삼각형 Tri:삼각형 Tuc:큰부리새 UMa:큰곰 UMi:작은곰 Vel:돛 Vir:처녀 Vol:날치 Vul:여우'''.split())
GREEK = dict(x.split(':') for x in 'Alp:α Bet:β Gam:γ Del:δ Eps:ε Zet:ζ Eta:η The:θ Iot:ι Kap:κ Lam:λ Mu:μ Nu:ν Xi:ξ Omi:ο Pi:π Rho:ρ Sig:σ Tau:τ Ups:υ Phi:φ Chi:χ Psi:ψ Ome:ω'.split())
hip = {}; stars = []; every = []
for r in csv.DictReader(op('hyg.csv')):
    if not r['mag'] or r['proper'] == 'Sol': continue
    p = [round(float(r['ra']) * 15, 3), round(float(r['dec']), 3)]
    if r['hip']: hip[int(r['hip'])] = p
    b = r['bayer'].split('-'); by = GREEK[b[0]] + ''.join('¹²³⁴⁵⁶⁷⁸⁹'[int(n) - 1] for n in b[1:]) + ' ' + r['con'] if b[0] in GREEK else ''
    if float(r['mag']) <= 6 and r['proper'] or float(r['mag']) <= 5 and by: every.append([r['proper'] or by, by if r['proper'] else '', *p, round(float(r['mag']), 1)])
    if r['proper'] and float(r['mag']) < 2.6: stars.append([r['proper'], *p, round(float(r['mag']), 1)])
hip.setdefault(55203, [169.546, 31.529])   # 큰곰자리 크시: HYG에 HIP 번호가 없다
stars.sort(key=lambda s: s[3])
con = []
for c in json.load(op('iau.json'))['constellations']:
    k = c['id'].split()[-1]; ls = [[hip[h] for h in l if isinstance(h, int)] for l in c['lines']]
    V = {tuple(p) for l in ls for p in l}; v = [0, 0, 0]
    for a, d in V:
        a, d = math.radians(a), math.radians(d); v[0] += math.cos(d) * math.cos(a); v[1] += math.cos(d) * math.sin(a); v[2] += math.sin(d)
    con.append([KO[k] + '자리', k, c['common_name']['english'], round(math.degrees(math.atan2(v[1], v[0])) % 360, 2), round(math.degrees(math.atan2(v[2], math.hypot(v[0], v[1]))), 2), ls])
assert len(con) == 88 and len({c[0] for c in con}) == 88
# 추천 대상: 자료 번호 | 표시 번호 | 이름 | 종류(O 산개성단, G 구상성단, N 성운, A 은하, S 별) | 설명
T = '''Mel022|M45|플레이아데스|O|맨눈에도 보이는 푸른 별 무리. 쌍안경으로 볼 때 가장 보기 좋다
C041|Hyades|히아데스|O|황소 얼굴의 V자 별 무리. 넓어서 시야를 가득 채운다
M044|M44|프레세페(벌집)|O|게자리 가운데의 별 무리
M031|M31|안드로메다은하|A|길쭉한 빛 덩어리. 어두운 곳일수록 길게 보인다
M033|M33|삼각형자리은하|A|크지만 어둡다. 하늘이 아주 맑아야 보인다
M042|M42|오리온성운|N|오리온의 칼에 있는 밝은 성운
C014|NGC 869·884|페르세우스 이중성단|O|성단 두 개가 한 시야에 나란히 들어온다
@51.08,49.86,300|Mel 20|페르세우스 알파 성단|O|미르파크 주변에 흩어진 밝은 별들
Mel111|Mel 111|머리털자리 성단|O|넓게 흩어져 쌍안경에 꼭 맞는다
Cl399|Cr 399|옷걸이|O|별 10개가 옷걸이 모양으로 늘어서 있다
M006|M6|나비성단|O|M7과 함께 전갈 꼬리 위에 있다
M007|M7|프톨레마이오스 성단|O|크고 밝지만 한국에서는 낮게 뜬다
M008|M8|석호성운|N|은하수 속의 밝은 성운. 바로 위에 M20이 있다
M024|M24|궁수자리 별구름|O|은하수의 밝은 조각. 별이 빽빽하다
M017|M17|오메가성운|N|작고 길쭉한 빛
M016|M16|독수리성운|N|성운 속에 작은 별 무리가 있다
M011|M11|야생오리성단|O|촘촘해서 뿌연 덩어리로 보인다
M022|M22|구상성단|G|한국에서 보기 좋은 밝은 구상성단
M004|M4|구상성단|G|안타레스 바로 옆이라 찾기 쉽다
M013|M13|헤르쿨레스 구상성단|G|별이 아니라 뿌연 공처럼 보인다
M005|M5|구상성단|G|작고 밝은 뿌연 공
M003|M3|구상성단|G|작고 밝은 뿌연 공
M015|M15|구상성단|G|페가수스의 코끝 별 근처
M002|M2|구상성단|G|물병자리의 작은 뿌연 공
M092|M92|구상성단|G|M13과 비교해 보면 재미있다
M035|M35|쌍둥이 발끝 성단|O|쌍둥이자리 발끝의 큰 성단
M036|M36|마차부 성단|O|M37, M38과 이어서 볼 수 있다
M037|M37|마차부 성단|O|마차부의 세 성단 중 별이 가장 많다
M038|M38|마차부 성단|O|M36 바로 옆
M041|M41|큰개자리 성단|O|시리우스에서 남쪽으로 4°. 한 시야에 함께 들어온다
M047|M47|고물자리 성단|O|밝은 별이 많은 성단. 옆에 흐린 M46이 있다
M048|M48|바다뱀자리 성단|O|흩어진 별 무리
M050|M50|외뿔소자리 성단|O|시리우스와 프로키온 사이
M067|M67|게자리의 늙은 성단|O|M44에서 남쪽으로 8°
M034|M34|페르세우스자리 성단|O|알골과 안드로메다 사이
M039|M39|백조자리 성단|O|밝은 별 몇 개가 성기게 모여 있다
NGC0752|NGC 752|안드로메다자리 성단|O|넓고 별이 많은 성단
NGC7789|NGC 7789|카시오페이아자리 성단|O|흐린 별이 촘촘해 뿌옇게 보인다
IC4665|IC 4665|뱀주인자리 성단|O|뱀주인 머리 쪽의 성긴 성단
NGC6633|NGC 6633|뱀주인자리 성단|O|IC 4756과 한 시야에 들어온다
NGC2244|NGC 2244|장미성운의 성단|O|성단은 잘 보이고 성운은 아주 어둡다
NGC7000|NGC 7000|북아메리카성운|N|데네브 옆. 아주 어두운 하늘에서만 보인다
M027|M27|아령성운|N|작지만 밝은 행성상성운
M081|M81·M82|보데은하와 시가은하|A|작은 빛 두 개. 어두운 하늘이 필요하다
M101|M101|바람개비은하|A|크지만 매우 어둡다
NGC0253|NGC 253|조각가자리 은하|A|남쪽 하늘의 길쭉한 은하
NGC5139|NGC 5139|오메가 센타우리|G|가장 밝은 구상성단. 한국 남쪽에서도 아주 낮다
@292.68,27.96,0|Albireo|알비레오|S|주황색과 푸른색 쌍성. 쌍안경을 고정해야 나뉜다
@281.08,39.67,0|ε Lyr|거문고자리 엡실론|S|베가 옆의 쌍성. 7배로도 둘로 보인다'''
D = {}
for f in ('ngc.csv', 'ngcadd.csv'):
    for r in csv.DictReader(op(f), delimiter=';'):
        D[r['Name']] = r
        if r['M'] and r['Type'] != 'Dup': D.setdefault('M%03d' % int(r['M']), r)
def sx(t, k): s = -1 if t[0] == '-' else 1; a, b, c = map(float, t.lstrip('+-').split(':')); return s * (a + b / 60 + c / 3600) * k
tg = []; used = set()
MAG = {'C014': 4.3, '@51.08,49.86,300': 1.2, 'C041': .5, 'Mel111': 1.8, '@292.68,27.96,0': 3.1, '@281.08,39.67,0': 3.9, 'M024': 4.6, 'NGC2244': 4.8, 'NGC4755': 4.2, 'M042': 4.0}   # OpenNGC에 등급이 없는 대상
def mag(r): v = r['V-Mag'] or r['B-Mag']; return round(float(v), 1) if v else None
def common(r): return r['Common names'].split(',')[0]
for l in T.split('\n'):
    key, code, name, kind, note = l.split('|')
    if key[0] == '@': ra, de, size = map(float, key[1:].split(','))
    else: r = D[key]; ra, de, size = sx(r['RA'], 15), sx(r['Dec'], 1), float(r['MajAx'] or 0)
    h = ra / 15; season = '겨울' if 3 <= h < 8.4 else '봄' if 8.4 <= h < 14.4 else '여름' if 14.4 <= h < 20.6 else '가을'
    m = MAG[key] if key in MAG else mag(r); en = '' if key[0] == '@' else common(r)
    if '·' not in code and key[0] != '@': used.add(r['Name'])
    tg.append([code, name, kind, round(ra, 3), round(de, 3), round(size), season, note, m, en])
    if m is None: print('등급 없음', code)
every = [s for s in every if not any(t[2] == 'S' and abs(t[3] - s[2]) < .1 and abs(t[4] - s[3]) < .1 for t in tg)]; every.sort(key=lambda s: s[4])
# 전체 목록: 11등급까지, 메시에 전부, 등급이 없으면 20분 이상 큰 성운·성단
NAME = dict(x.split(':') for x in '''M1:게성운 M20:삼엽성운 M32:안드로메다의 위성은하 M110:안드로메다의 위성은하 M43:드메랑성운 M51:소용돌이은하 M57:고리성운 M63:해바라기은하 M64:검은눈은하 M76:작은아령성운 M81:보데은하 M82:시가은하 M83:남쪽바람개비은하 M87:처녀자리 A M97:올빼미성운 M104:솜브레로은하 NGC 104:큰부리새자리 47 NGC 457:올빼미성단 NGC 1499:캘리포니아성운 NGC 2024:불꽃성운 NGC 2070:타란툴라성운 NGC 2237:장미성운 NGC 2264:크리스마스트리성단 NGC 2392:에스키모성운 NGC 3242:목성의 유령 NGC 3372:용골자리성운 NGC 4038:더듬이은하 NGC 4565:바늘은하 NGC 4631:고래은하 NGC 4755:보석상자성단 NGC 5128:센타우루스 A NGC 6543:고양이눈성운 NGC 6826:깜빡이성운 NGC 6888:초승달성운 NGC 6960:서쪽 베일성운 NGC 6992:동쪽 베일성운 NGC 7009:토성성운 NGC 7293:나선성운 NGC 7635:거품성운 NGC 7662:푸른눈덩이성운 IC 1805:하트성운 IC 1848:소울성운 ESO056-115:대마젤란은하 NGC 292:소마젤란은하'''.replace(' NGC ', '|NGC ').replace(' IC ', '|IC ').replace(' ESO', '|ESO').replace(' M', '|M').split('|'))
CLASS = {'OCl': 'O', '*Ass': 'O', 'Other': 'O', 'GCl': 'G', 'Neb': 'N', 'HII': 'N', 'PN': 'N', 'Cl+N': 'N', 'EmN': 'N', 'RfN': 'N', 'SNR': 'N', 'G': 'A', 'GPair': 'A', 'GTrpl': 'A', 'GGroup': 'A', '**': 'S'}
dso = []; seen = set()
for r in D.values():
    if r['Name'] in used or r['Name'] in seen or r['Type'] not in CLASS or not r['RA']: continue
    M = r['M'] and int(r['M']); m = MAG.get(r['Name'], mag(r)); size = float(r['MajAx'] or 0); seen.add(r['Name'])
    if r['Type'] in ('Other', '**') and not M: continue
    if not (M or (m is not None and m <= 11) or (m is None and size >= 20)): continue
    n = r['Name']; code = f'M{M}' if M else re.sub(r'^(NGC|IC)0*(\d+)', r'\1 \2', n)
    dso.append([code, NAME.pop(code, ''), CLASS[r['Type']], round(sx(r['RA'], 15), 3), round(sx(r['Dec'], 1), 3), round(size, 1) if size < 10 else round(size), m, common(r)])
dso = [o for o in dso if not any('·' not in t[0] and t[2] in 'ON' and o[2] in 'ON' and abs(t[3] - o[3]) < .02 and abs(t[4] - o[4]) < .02 for t in tg)]   # 같은 대상에 번호가 둘 붙은 것
print('짝이 없는 한글 이름:', NAME); dso.sort(key=lambda o: 99 if o[6] is None else o[6])
codes = [o[0] for o in dso]; assert len(codes) == len(set(codes)), [c for c in codes if codes.count(c) > 1]
have = {c for t in tg for c in t[0].split('·')} | set(codes); print('빠진 메시에:', [i for i in range(1, 111) if f'M{i}' not in have])
J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(R, 'js', 'data.js'), 'w', encoding='utf8', newline='\n').write(
    '// tools/make_data.py 가 만드는 파일. 직접 고치지 않는다. 자료: Stellarium, HYG Database, OpenNGC (CC BY-SA 4.0), 골라내고 고침\n'
    f'const ATLAS_CON={J(con)};\nconst ATLAS_STAR={J(stars)};\nconst ATLAS_TARGET={J(tg)};\nconst ATLAS_DSO={J(dso)};\nconst ATLAS_STARS={J(every)};\n')
print('별자리', len(con), '이름 표시 별', len(stars), '추천', len(tg), '성단·성운·은하', len(dso), '목록 별', len(every))
