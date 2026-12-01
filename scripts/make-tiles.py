"""Cut the official Leonida map into Leaflet tiles.

Source: Rockstar Games' free printable map (Leonida_Map_Poster_Printable.zip
from rockstargames.com/VI/media). Map artwork (c) Rockstar Games.

Usage: python3 scripts/make-tiles.py <printable.jpg> [out=public/maps/tiles]

Map units are 1467 x 2048 (the size used by places.json). Zoom z renders the
map at 1467*2^z x 2048*2^z and cuts 512px tiles named {z}/{y}-{x}.jpg.
"""
import io, os, sys
from PIL import Image, ImageCms

Image.MAX_IMAGE_PIXELS = 400_000_000
W, H, TILE, SEA = 1467, 2048, 512, (2, 169, 200)
# The printable has a white print border; this box is the map area,
# matched against the 1467 x 2048 reference image (residuals under 1px).
CROP = (202, 203, 5573, 7697)  # (left, top, right, bottom), fitted on 12 landmarks

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else 'public/maps/tiles'
im = Image.open(src)
icc = im.info.get('icc_profile')
if im.mode == 'CMYK' and icc:
    im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                   ImageCms.createProfile('sRGB'), outputMode='RGB')
im = im.convert('RGB').crop(CROP)

total = 0
for z in (0, 1, 2):
    w, h = W * 2 ** z, H * 2 ** z
    level = im.resize((w, h), Image.LANCZOS)
    os.makedirs(f'{out}/{z}', exist_ok=True)
    for ty in range((h + TILE - 1) // TILE):
        for tx in range((w + TILE - 1) // TILE):
            tile = Image.new('RGB', (TILE, TILE), SEA)
            tile.paste(level.crop((tx * TILE, ty * TILE, min(w, (tx + 1) * TILE), min(h, (ty + 1) * TILE))))
            tile.save(f'{out}/{z}/{ty}-{tx}.jpg', quality=80, optimize=True, progressive=True)
            total += 1
    print(f'zoom {z}: {w}x{h}')
print(f'{total} tiles')
