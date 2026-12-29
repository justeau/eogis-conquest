"""Prepares the original pictures of art/source/ for the game: removes a plain background, trims, resizes and
writes art/*.webp. Called by build.mjs; a picture is only prepared again when it or this file has changed.

The start of the file name tells what a picture is: fond-menu- (menus), fond- (grounds), decor- (scenery),
carte- (map), blason- (crests), icone- (icons), titre (logo). Any other name is a unit.
"""
import pathlib
import sys

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

source = pathlib.Path(sys.argv[1])
out = source.parent


def longest(im, size):
    """Shrinks a picture so that its longest side is at most `size`."""
    im.thumbnail((size, size), Image.LANCZOS)
    return im


def contrast(im, k):
    return ImageEnhance.Contrast(im).enhance(k)


def brightness(im, k):
    return ImageEnhance.Brightness(im).enhance(k)


def colour(im, k):
    return ImageEnhance.Color(im).enhance(k)


def with_alpha(rgb, alpha):
    return Image.merge('RGBA', (*rgb.split(), alpha))


def remove_tint(im, corners, pink, feet):
    """Removes a pink or green background.

    The share of that tint stays the same in a shadow, so shadows go away with the background.
    """
    w, h = im.size

    def share(r, g, b):
        top = max(r, b) if pink else g
        tint = min(r, b) - g if pink else g - max(r, b)
        return tint / top if top > 24 else 0

    ref = sorted(share(*p) for p in corners)[1]
    gone, kept = ref * .74, ref * .4  # above: background; below: subject; between: soft edge
    pixels, strict = [], []
    data = im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata()
    for r, g, b, _ in data:
        v = share(r, g, b)
        k = 1 if v <= kept else 0 if v >= gone else (gone - v) / (gone - kept)
        if v > .08:  # takes the reflection of the background off the subject
            if pink:
                r, b = min(r, g + 14), min(b, g + 14)
            else:
                g = min(g, max(r, b) + 6)
        pixels.append((r, g, b, int(255 * k)))
        strict.append(0 if v > ref * .36 or (v > .02 and r + g + b > 330) else 255)
    im.putdata(pixels)
    alpha = im.getchannel('A')
    alpha = ImageChops.darker(alpha, alpha.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3)))
    # Dust and tinted shadow around the feet: a stricter rule for the lowest part of the figure.
    box = alpha.point(lambda v: 255 if v > 60 else 0).getbbox()
    if box and feet:
        y = int(box[3] - (box[3] - box[1]) * .14)
        mask = Image.new('L', im.size)
        mask.putdata(strict)
        mask = ImageChops.darker(alpha, mask).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(9))
        alpha.paste(ImageChops.darker(alpha, mask).crop((0, y, w, h)), (0, y))
    im.putalpha(alpha)


def remove_plain(im):
    """Removes any other plain background, filling it from the four corners."""
    w, h = im.size
    rgb, key = im.convert('RGB'), (255, 0, 254)
    for corner in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        ImageDraw.floodfill(rgb, corner, key, thresh=48)
    r, g, b = ImageChops.difference(rgb, Image.new('RGB', im.size, key)).split()
    im.putalpha(ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v else 0))


def cut_out(im, feet):
    """The subject alone, trimmed. A picture that is already transparent keeps its own outline."""
    im = longest(im.convert('RGBA'), 800)
    w, h = im.size
    if im.getchannel('A').getextrema()[0] > 200:
        corners = [im.getpixel(p)[:3] for p in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3))]
        pink = min(min(r, b) - g for r, g, b in corners) > 40
        green = min(g - max(r, b) for r, g, b in corners) > 40
        if pink or green:
            remove_tint(im, corners, pink, feet)
        else:
            remove_plain(im)
    box = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return im.crop(box) if box else im


def dark_rim(im):
    """A thin dark outline, so that a small picture stands out on any ground."""
    full = Image.new('RGBA', (im.width + 8, im.height + 8))
    full.paste(im, (4, 4))
    rim = full.getchannel('A').filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8))
    base = Image.new('RGBA', full.size, (18, 14, 12, 0))
    base.putalpha(rim)
    return Image.alpha_composite(base, full)


def menu(im, name):
    size = 1216 if name.endswith('horizon') else 1100 if name.endswith('accueil') else 720
    return longest(im.convert('RGB'), size)


def ground(im):
    """Quiet ground, neither too dark nor too bright, so that the units stand out."""
    im = im.convert('RGB')
    im = longest(im.rotate(90, expand=True) if im.height > im.width else im, 1500)
    mean = im.convert('L').resize((1, 1), Image.BOX).getpixel((0, 0))
    im = contrast(im, .72)
    im = brightness(im, max(.86, min(1.45, 128 / mean)))
    return colour(im, .85)


def subject(im, name):
    """Units, scenery, crests and icons: lighter, crisper, with a dark rim, as they are shown small."""
    sizes = {'titre': 900, 'titre-barre': 560}
    size = sizes.get(name) or (120 if name.startswith('icone-') else 240 if name.startswith('blason-') else 352)
    im = longest(cut_out(im, not name.startswith(('decor-', 'carte-', 'blason-', 'icone-', 'titre'))), size)
    alpha = im.getchannel('A')
    light = 1 if name.startswith(('decor-', 'blason-', 'icone-', 'titre')) else 1.22
    im = with_alpha(contrast(brightness(im.convert('RGB'), light), 1.08), alpha)
    if name == 'decor-colline':
        im = with_alpha(brightness(colour(im.convert('RGB'), .6), .8), alpha)
    return im if name.startswith('decor-') else dark_rim(im)


def prepare(im, name):
    if name.startswith('fond-menu-'):
        return menu(im, name)
    if name.startswith('fond-'):
        return ground(im)
    return subject(im, name)


changed = pathlib.Path(__file__).stat().st_mtime
for file in sorted(source.iterdir()):
    if file.suffix.lower() not in ('.png', '.jpg', '.jpeg', '.webp'):
        continue
    name = file.stem.lower()
    target = out / (name + '.webp')
    try:
        if not target.exists() or target.stat().st_mtime < max(file.stat().st_mtime, changed):
            prepare(Image.open(file), name).save(target, quality=80, method=6)
    except Exception as error:
        print(f'{file.name}: {error}', file=sys.stderr)
