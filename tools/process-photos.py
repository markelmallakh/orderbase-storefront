"""Turn raw generated photos into web assets.
products/<id>.jpg  900px on white  (cards, Basic)
cutouts/<id>.webp  transparent cut-out of the product only (Apple Vision subject lifting, tools/lift-subject.swift)
banners/, brand/   resized JPGs
"""
import os, sys
from collections import deque
from PIL import Image, ImageFilter, ImageChops
ROOT = os.path.join(os.path.dirname(__file__), "..", "shared")
RAW = os.path.join(ROOT, "photos", "raw")
OUT = os.path.join(ROOT, "img")
for d in ("products", "cutouts", "banners", "brand"): os.makedirs(os.path.join(OUT, d), exist_ok=True)

def cutout(im, light=150, sat=22, step=5, hull=False):
    """Edge-aware background removal for studio shots on white.
    The fill spreads from the border through light, neutral pixels whose brightness changes
    smoothly (backdrop + soft shadow) and stops at real contours (frosting, glass, crumbs)."""
    import numpy as np
    from collections import deque
    im = im.convert("RGB"); a = np.asarray(im).astype(np.int16)
    h, w, _ = a.shape
    lum = (a[..., 0] * 30 + a[..., 1] * 59 + a[..., 2] * 11) // 100
    ok = (a.min(2) >= light) & ((a.max(2) - a.min(2)) <= sat)
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if ok[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if ok[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft(); l0 = lum[y, x]
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and ok[ny, nx] and abs(int(lum[ny, nx]) - int(l0)) <= step:
                bg[ny, nx] = True; q.append((ny, nx))
    if hull:  # convex objects (cakes, jars, boxes): anything inside the outline is product
        from PIL import ImageDraw
        core = ~bg
        ys, xs = np.nonzero(core[::2, ::2]); pts = sorted(set(zip((xs * 2).tolist(), (ys * 2).tolist())))
        def cross(o, a_, b_): return (a_[0] - o[0]) * (b_[1] - o[1]) - (a_[1] - o[1]) * (b_[0] - o[0])
        lo, hi = [], []
        for pt in pts:
            while len(lo) >= 2 and cross(lo[-2], lo[-1], pt) <= 0: lo.pop()
            lo.append(pt)
        for pt in reversed(pts):
            while len(hi) >= 2 and cross(hi[-2], hi[-1], pt) <= 0: hi.pop()
            hi.append(pt)
        poly = lo[:-1] + hi[:-1]
        mk = Image.new("L", (w, h), 0); ImageDraw.Draw(mk).polygon(poly, fill=255)
        inside = np.asarray(mk) > 0
        # only pure-white pixels inside are leaks; the darker shadow inside the outline stays shadow
        paper0 = int(np.percentile(lum[bg], 90)) if bg.any() else 255
        bg = bg & ~(inside & (lum >= paper0 - 10))
    # backdrop brightness ~ the lightest value; shadow alpha grows with darkness under it
    paper = int(np.percentile(lum[bg], 90)) if bg.any() else 255
    shade = np.clip((paper - lum) * 255.0 / max(1, paper - light), 0, 255) * 0.85
    alpha = np.where(bg, shade, 255).astype(np.uint8)
    am = Image.fromarray(alpha, "L").filter(ImageFilter.GaussianBlur(0.7))
    rgb = np.where(bg[..., None], np.array([46, 24, 34], np.int16), a).astype(np.uint8)
    out = Image.fromarray(rgb, "RGB").convert("RGBA"); out.putalpha(am)
    return out

LIFT_BIN = os.path.join(os.environ.get("TMPDIR", "/tmp"), "torta-lift-subject")
def lifted(path):
    """Product only, on transparent: Vision subject lifting, then white edge fringe removed."""
    import subprocess, tempfile
    import numpy as np
    if not os.path.exists(LIFT_BIN):
        subprocess.run(["swiftc", "-O", os.path.join(os.path.dirname(__file__), "lift-subject.swift"), "-o", LIFT_BIN], check=True)
    out = tempfile.mktemp(suffix=".png")
    subprocess.run([LIFT_BIN, path, out], check=True, capture_output=True)
    im = np.asarray(Image.open(out).convert("RGBA")).astype(np.float32); os.remove(out)
    rgb, a = im[..., :3], im[..., 3:] / 255.0
    # edge pixels are a blend with the white backdrop: un-blend them so no light rim shows on colour
    edge = (a > 0.02) & (a < 0.98)
    fixed = np.clip((rgb - (1 - a) * 255.0) / np.maximum(a, 0.02), 0, 255)
    rgb = np.where(edge, fixed, rgb)
    a = np.where(a < 0.06, 0, a)  # drop stray specks
    return Image.fromarray(np.concatenate([rgb, a * 255.0], 2).astype(np.uint8), "RGBA")

# per-image tuning (old colour-based cutout, kept for reference); white-on-white items keep small leaks, so they are not flagged as clean cut-outs
HULL = {k: {"sat": 8, "step": 3} for k in "d07".split()}
# cut-outs judged clean on colour (used by Premium for floating / layered moments)
CLEAN = "b01 b02 b04 b05 b06 b07 c01 c03 c04 c05 c06 c08 d01 d02 d03 d04 d05 d06 d07 d08 d09 d10 d11 g02 g03 j01 j05 j06".split()
only = sys.argv[1:]
for f in sorted(os.listdir(RAW)):
    if not f.endswith(".png"): continue
    k = f[:-4]
    if only and k not in only: continue
    im = Image.open(os.path.join(RAW, f)).convert("RGB")
    if k[0] in "cjbdg" and k[1:].isdigit():
        im.resize((900, 900), Image.LANCZOS).save(os.path.join(OUT, "products", k + ".jpg"), quality=84, optimize=True, progressive=True)
        lifted(os.path.join(RAW, f)).resize((720, 720), Image.LANCZOS).save(os.path.join(OUT, "cutouts", k + ".webp"), "WEBP", quality=86, method=5)
    else:
        d = "brand" if k.startswith("brand") else "banners"
        im.thumbnail((1800, 1800), Image.LANCZOS)
        im.save(os.path.join(OUT, d, k + ".jpg"), quality=82, optimize=True, progressive=True)
    print(k, end=" ", flush=True)
print()
