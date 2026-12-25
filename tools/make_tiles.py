# source/noirlab2430b.jpg (40000x20000) → tiles/base.webp, tiles/{0,1,2}/{x}_{y}.webp
# 사용법: python tools/make_tiles.py [원본.npy]   (Pillow, numpy 필요. npy가 없으면 원본에서 만든다)
# 단계 2 = 원본 40x20조각, 1 = 절반 20x10, 0 = 1/4 10x5. 한 조각은 1024px이고 가장자리 12px는 옆 조각과 겹친다(이음매 방지)
import os, sys, time
import numpy as np
from PIL import Image
from multiprocessing import Pool
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
Image.MAX_IMAGE_PIXELS = None
CORE, PAD, Q = 1000, 12, 80
A = None
def init(p):
    global A
    A = np.load(p, mmap_mode='r')
def tile(job):
    z, x, y = job
    out = os.path.join(ROOT, 'tiles', str(z), f'{x}_{y}.webp')
    if os.path.exists(out): return os.path.getsize(out)
    k = 1 << (2 - z); H, W = A.shape[:2]
    xs = np.arange((x * CORE - PAD) * k, ((x + 1) * CORE + PAD) * k) % W        # 좌우는 이어진다
    y0, y1 = (y * CORE - PAD) * k, ((y + 1) * CORE + PAD) * k
    rows = A[max(0, y0):min(H, y1)]
    a = rows[:, xs[0]:xs[-1] + 1] if xs[-1] > xs[0] else rows[:, xs]
    a = np.pad(a, ((max(0, -y0), max(0, y1 - H)), (0, 0), (0, 0)), mode='edge')
    im = Image.fromarray(np.ascontiguousarray(a))
    if k > 1: im = im.reduce(k)
    assert im.size == (1024, 1024), im.size
    im.save(out + '.tmp', 'webp', quality=Q, method=4); os.replace(out + '.tmp', out)
    return os.path.getsize(out)
if __name__ == '__main__':
    t = time.time(); src = os.path.join(ROOT, 'source', 'noirlab2430b.jpg')
    npy = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'source', 'full.npy')
    if not os.path.exists(npy): np.save(npy, np.asarray(Image.open(src).convert('RGB')))
    jobs = []
    for z in range(3):
        os.makedirs(os.path.join(ROOT, 'tiles', str(z)), exist_ok=True)
        n = 5 << z; jobs += [(z, x, y) for y in range(n) for x in range(2 * n)]
    with Pool(8, init, (npy,)) as p: s = p.map(tile, jobs, chunksize=4)
    im = Image.open(src); im.draft('RGB', (5000, 2500)); im = im.convert('RGB').resize((4096, 2048), Image.LANCZOS)
    im.save(os.path.join(ROOT, 'tiles', 'base.webp'), quality=82, method=6)
    print(len(s), '조각', round(sum(s) / 1e6), 'MB, 바탕', os.path.getsize(os.path.join(ROOT, 'tiles', 'base.webp')) // 1024, 'KB,', round(time.time() - t), '초')
