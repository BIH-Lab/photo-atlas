# 모든 조각을 바탕 사진·원본과 대조. 사용법: python tools/check_tiles.py 원본.npy
import os, sys, numpy as np
from PIL import Image
from multiprocessing import Pool
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tiles')
def one(j):
    z, x, y = j; k = 4 >> z; A = np.load(sys.argv[1], mmap_mode='r')
    a = Image.fromarray(np.array(A[y*1000*k:(y+1)*1000*k, x*1000*k:(x+1)*1000*k])).resize((50, 50), Image.BOX)
    b = Image.open(f'{T}/{z}/{x}_{y}.webp').convert('RGB').crop((12, 12, 1012, 1012)).resize((50, 50), Image.BOX)
    d = np.abs(np.asarray(a, int) - np.asarray(b, int)); return j, d.mean(), d.max(), np.asarray(a).mean()
if __name__ == '__main__':
    J = [(z, x, y) for z in range(3) for y in range(5 << z) for x in range(10 << z)]
    with Pool(8) as p: r = p.map(one, J, chunksize=8)
    r.sort(key=lambda t: -t[1]); print(len(r), '최대 평균차', [(a, round(b, 2), int(c), round(m, 1)) for a, b, c, m in r[:6]])
