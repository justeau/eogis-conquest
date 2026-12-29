"""Prepares the original pictures of art/source/ for the game: removes a plain background, trims, resizes, writes art/*.webp. Called by build.mjs."""
import sys, pathlib
from PIL import Image, ImageDraw, ImageChops, ImageEnhance, ImageFilter
root = pathlib.Path(sys.argv[1]); out = root.parent
def cut(im, feet=True):
    im = im.convert('RGBA'); im.thumbnail((800, 800), Image.LANCZOS); w, h = im.size
    if im.getchannel('A').getextrema()[0] > 200:
        r, g, b, _ = im.split(); c = [im.getpixel(p)[:3] for p in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3))]
        pink = min(min(p[0], p[2]) - p[1] for p in c) > 40; green = min(p[1] - max(p[0], p[2]) for p in c) > 40
        if pink or green:
            # Pink or green background: the share of that tint stays the same in a shadow, so shadows go away with the background.
            def share(r0, g0, b0):
                top = max(r0, b0) if pink else g0; return ((min(r0, b0) - g0) if pink else (g0 - max(r0, b0))) / top if top > 24 else 0
            ref = sorted(share(*p) for p in c)[1]; hi, lo = ref * .74, ref * .4; px = []; low = []
            for r0, g0, b0, _ in (im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata()):
                v = share(r0, g0, b0); k = 1 if v <= lo else 0 if v >= hi else (hi - v) / (hi - lo)
                if v > .08:
                    if pink: r0, b0 = min(r0, g0 + 14), min(b0, g0 + 14)
                    else: g0 = min(g0, max(r0, b0) + 6)
                px.append((r0, g0, b0, int(255 * k))); low.append(0 if v > ref * .36 or (v > .02 and r0 + g0 + b0 > 330) else 255)
            im.putdata(px); a = im.getchannel('A'); a = ImageChops.darker(a, a.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3)))
            # Dust and tinted shadow around the feet: a stricter rule for the lowest part of the figure.
            box = a.point(lambda v: 255 if v > 60 else 0).getbbox()
            if box and feet:
                y = int(box[3] - (box[3] - box[1]) * .14); part = Image.new('L', im.size); part.putdata(low); part = ImageChops.darker(a, part).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(9)); a.paste(ImageChops.darker(a, part).crop((0, y, w, h)), (0, y))
            im.putalpha(a)
        else:
            rgb = im.convert('RGB'); key = (255, 0, 254)
            for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)): ImageDraw.floodfill(rgb, p, key, thresh=48)
            d = ImageChops.difference(rgb, Image.new('RGB', im.size, key)).split(); im.putalpha(ImageChops.lighter(ImageChops.lighter(d[0], d[1]), d[2]).point(lambda v: 255 if v else 0))
    box = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); return im.crop(box) if box else im
for f in sorted(root.iterdir()):
    if f.suffix.lower() not in ('.png', '.jpg', '.jpeg', '.webp'): continue
    k = f.stem.lower(); o = out / (k + '.webp')
    try:
        if not o.exists() or o.stat().st_mtime < max(f.stat().st_mtime, pathlib.Path(__file__).stat().st_mtime):
            im = Image.open(f)
            if k.startswith('fond-menu-'):
                im = im.convert('RGB'); side = 1216 if k.endswith('horizon') else 1100 if k.endswith('accueil') else 720; im.thumbnail((side, side), Image.LANCZOS)
            elif k.startswith('fond-'):
                im = im.convert('RGB'); im = im.rotate(90, expand=True) if im.height > im.width else im; im.thumbnail((1500, 1500), Image.LANCZOS)
                # Quiet ground, neither too dark nor too bright, so that the units stand out.
                mean = im.convert('L').resize((1, 1), Image.BOX).getpixel((0, 0)); im = ImageEnhance.Contrast(im).enhance(.72); im = ImageEnhance.Brightness(im).enhance(max(.86, min(1.45, 128 / mean))); im = ImageEnhance.Color(im).enhance(.85)
            else:
                # Lighter, crisper, with a dark rim: the pictures are shown small, on any ground.
                im = cut(im, not k.startswith(("decor-", "carte-", "blason-", "icone-", "titre"))); im.thumbnail((900, 900) if k == 'titre' else (560, 560) if k == 'titre-barre' else (120, 120) if k.startswith('icone-') else (240, 240) if k.startswith('blason-') else (352, 352), Image.LANCZOS); a = im.getchannel('A'); rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(im.convert('RGB')).enhance(1 if k.startswith(('decor-', 'blason-', 'icone-', 'titre')) else 1.22)).enhance(1.08); im = Image.merge('RGBA', (*rgb.split(), a))
                if k == 'decor-colline': im = Image.merge('RGBA', (*ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(.6)).enhance(.8).split(), a))
                if not k.startswith('decor-'):
                    full = Image.new('RGBA', (im.width + 8, im.height + 8)); full.paste(im, (4, 4)); rim = full.getchannel('A').filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8)); base = Image.new('RGBA', full.size, (18, 14, 12, 0)); base.putalpha(rim); im = Image.alpha_composite(base, full)
            im.save(o, quality=80, method=6)
    except Exception as e: print(f'{f.name}: {e}', file=sys.stderr)

