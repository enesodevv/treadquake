# Treadquake

Her pikseli fiziksel olan bir dünyada geçen, sonsuz ilerleyen piksel tank oyunu. Tarayıcıda çalışır, tek HTML dosyasıdır. Arayüz Türkçe ve İngilizcedir.

## Oynamak
`docs/index.html` dosyasını tarayıcıda aç. WebGL 2 gerekir.

- **Nişan:** parmağını geri çek, bırak.
- **Zıplama:** ekrana kısa dokun (klavyede boşluk).
- **Duraklatma:** sağ üstteki düğme (klavyede Esc).

## Dosyalar
| Dosya | Görevi |
|---|---|
| `src/engine.js` | Fizik, düşmanlar, bölge üretimi, gelişmeler |
| `src/render.js` | WebGL 2 çizimi ve sprite'lar |
| `src/ses.js` | Kodla üretilen müzik ve efektler |
| `src/ilerleme.js` | Görevler, rütbe, defter |
| `src/dil.js` | İngilizce çeviriler ve dil seçimi |
| `src/index.src.html` | Arayüz, giriş, kayıt |
| `build.py` | Hepsini `docs/index.html` içinde birleştirir |

## Derlemek
`src/` içinde değişiklik yaptıktan sonra:

    python3 build.py

## Test
Motor testleri yalnızca Node ister:

    node test/dayanik.js 1000 60 99    # uzun tur, hata arama (tohum, saniye, rütbe)
    node test/acemi.js acemi 100 60    # zorluk ölçümü (acemi ya da orta)

`duzelt`, `destek`, `ekran`, `maymun`, `ses` ve `uzun` testleri Playwright ister. Ekran görüntülerini `S` ortam değişkenindeki klasöre, yoksa geçici klasöre yazar.

## Yayın
Cloudflare Workers depoya bağlıdır: `main` dalına gönderilen her sürüm `wrangler.jsonc` ayarıyla `docs/` klasöründen yayınlanır.

## Güvenlik
- `build.py`, `docs/_headers` dosyasını üretir: yalnızca oyunun kendi betikleri çalışır, sayfa başka siteye gömülemez, dışarıya istek çıkmaz.
- Yazı tipi (Jersey 15, `src/font/LICENSE`) dosyanın içindedir.
- Kayıtlar oyuncunun cihazında durur ve okunurken doğrulanır. İleride çevrim içi sıralama eklenirse skorlar sunucuda doğrulanmalıdır.
- `test/guvenlik.js`: önce `npx wrangler dev --port 8799`, sonra `node test/guvenlik.js`.

## Mobil ve harita
- Düşman yalnızca ekranda göründüğünde ateş eder; ekran dışındaki tehdit kenarda okla, merminin düşeceği yer zeminde işaretle gösterilir (`test/mobil.js`).
- Bölgeler halka biçiminde komşudur: Orman, Çöl, Volkan, Buzul. Durakta dünya kesilmez, zemin ve gökyüzü kademeli değişir (`test/gecis.js`).
- `src/ek/`: ana ekrana ekleme için manifest ve simgeler.
