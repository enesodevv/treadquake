"""src/ içindeki parçaları tek dosyalık oyuna birleştirir: docs/index.html"""
import pathlib
d = pathlib.Path(__file__).parent
oku = lambda n: (d / 'src' / n).read_text(encoding='utf-8')
s = oku('index.src.html')
for yer, dosya in [('/*ENGINE*/', 'engine.js'), ('/*DIL*/', 'dil.js'), ('/*ILER*/', 'ilerleme.js'), ('/*SES*/', 'ses.js'), ('/*RENDER*/', 'render.js')]:
    assert s.count(yer) == 1, yer
    s = s.replace(yer, oku(dosya))
(d / 'docs').mkdir(exist_ok=True)
(d / 'docs/index.html').write_text(s, encoding='utf-8')
print('docs/index.html hazır,', len(s.encode()) // 1024, 'KB')
