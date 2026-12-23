import base64, io, os, re, glob
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
page = os.path.join(here, '..', 'index.html')
items = []
for f in sorted(glob.glob(os.path.join(here, 'out', '*.png'))):
    k = os.path.basename(f)[:-4]
    im = Image.open(f)
    b = io.BytesIO()
    if k.startswith('bg_'):
        im.convert('RGB').save(b, 'WEBP', quality=80, method=6)
    else:
        im.convert('RGBA').save(b, 'WEBP', quality=84, alpha_quality=95, method=6)
    items.append('%s:"data:image/webp;base64,%s"' % (k, base64.b64encode(b.getvalue()).decode()))
s = open(page, encoding='utf-8', newline='').read()
s, n = re.subn(r'const ART=\{[^\n]*?\};', lambda m: 'const ART={' + ','.join(items) + '};', s, count=1)
assert n == 1
open(page, 'w', encoding='utf-8', newline='').write(s)
print('embedded', len(items), round(len(s.encode()) / 1024), 'KB')
