"""src/ içindeki parçaları tek dosyalık oyuna birleştirir: docs/index.html"""
import base64, hashlib, pathlib, re
d = pathlib.Path(__file__).parent
oku = lambda n: (d / 'src' / n).read_text(encoding='utf-8')
s = oku('index.src.html')
for yer, dosya in [('/*ENGINE*/', 'engine.js'), ('/*DIL*/', 'dil.js'), ('/*ILER*/', 'ilerleme.js'), ('/*SES*/', 'ses.js'), ('/*RENDER*/', 'render.js')]:
    assert s.count(yer) == 1, yer
    s = s.replace(yer, oku(dosya))
ARALIK = {'latin-ext': 'U+100-2AF,U+1E00-1EFF', 'latin': 'U+0-FF,U+131,U+152-153,U+2C6,U+2DA,U+2DC,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC,U+2122'}
font = ''.join('@font-face{font-family:"Jersey 15";font-display:swap;src:url(data:font/woff2;base64,%s) format("woff2");unicode-range:%s}\n' % (base64.b64encode((d / f'src/font/{n}.woff2').read_bytes()).decode(), a) for n, a in ARALIK.items())
assert s.count('/*FONT*/') == 1
s = s.replace('/*FONT*/', font)
# Güvenlik başlıkları: yalnızca bu dosyadaki betikler çalışır, dışarıya hiçbir istek çıkmaz
ozet = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(b.encode()).digest()).decode() + "'" for b in re.findall(r'<script[^>]*>(.*?)</script>', s, re.S))
baslik = f"""/*
  Content-Security-Policy: default-src 'none'; script-src {ozet}; style-src 'unsafe-inline'; font-src data:; img-src 'self' data:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=(), midi=()
"""
(d / 'docs').mkdir(exist_ok=True)
for f in (d / 'src/ek').iterdir(): (d / 'docs' / f.name).write_bytes(f.read_bytes())
(d / 'docs/index.html').write_text(s, encoding='utf-8')
(d / 'docs/_headers').write_text(baslik, encoding='utf-8')
print('docs/index.html hazır,', len(s.encode()) // 1024, 'KB')
