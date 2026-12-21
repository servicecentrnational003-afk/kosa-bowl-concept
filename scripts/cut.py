# Cut ChatGPT PNGs into site assets: bowls trimmed to the bowl, ingredient quads split into 16 files (WebP with alpha).
import cv2, numpy as np, os
src = os.path.join(os.path.dirname(__file__), '..', 'img', 'src'); out = os.path.join(src, '..')
def trim(im, pad=0.02):
    a = im[:, :, 3]; ys, xs = np.where(a > 24)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    s = max(y1 - y0, x1 - x0); s = int(s * (1 + pad * 2)); cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
    c = np.zeros((s, s, 4), np.uint8)
    sy, sx = cy - s // 2, cx - s // 2
    ys0, xs0 = max(0, sy), max(0, sx); ys1, xs1 = min(im.shape[0], sy + s), min(im.shape[1], sx + s)
    c[ys0 - sy:ys1 - sy, xs0 - sx:xs1 - sx] = im[ys0:ys1, xs0:xs1]
    return c
def save(im, name, size):
    im = cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(out, name), im, [cv2.IMWRITE_WEBP_QUALITY, 86])
bowls = ['osh', 'kofta', 'baliq', 'nokhat', 'base-rice', 'base-bulgur', 'base-greens', 'empty']
for i, n in enumerate(bowls):
    save(trim(cv2.imread(f'{src}/kosa-{i:02d}.png', cv2.IMREAD_UNCHANGED), 0), f'{n}.webp', 1000)
quads = [['lamb', 'kofta', 'egg', 'carrot'], ['trout', 'chickpea', 'achichuk', 'cucumber'],
         ['radish', 'pumpkin', 'suzma', 'walnut'], ['pomegranate', 'onion', 'brynza', 'herbs']]
for q, names in enumerate(quads):
    im = cv2.imread(f'{src}/kosa-{8 + q:02d}.png', cv2.IMREAD_UNCHANGED); h, w = im.shape[:2]
    for k, n in enumerate(names):
        r, c = divmod(k, 2)
        save(trim(im[r * h // 2:(r + 1) * h // 2, c * w // 2:(c + 1) * w // 2], .04), f'ing/{n}.webp', 400)
print('ok')
