# Abonelik & Taksit Takip

Dijital aboneliklerini ve kredi kartı / alışveriş taksitlerini tek yerden takip et: ay sonunda cebinden toplam ne kadar çıkacağını gör, kalan taksit borcunu izle, yaklaşan ödemeleri kaçırma.

Expo (React Native) ile yazılmış, mobil öncelikli bir finans takip uygulamasıdır. Hesap açmak gerekmez, tüm veriler yalnızca telefonda tutulur.

## Özellikler

- **Tek seferlik karşılama:** Uygulamaya ilk girişte kullanıcının adını bir kez sorar, cihaza kaydeder ve bir daha sormaz (dilediğinde Ayarlar'dan güncellenebilir).
- **Zengin Ana Sayfa Panosu:** Aylık abonelik ve taksit yükünü birleştiren finans özeti kartı, hızlı işlem kısayolları, bu ayın ödeme akışı çubuğu, yaklaşan ödemeler şeridi ve türe göre filtrelenebilir ödeme listesi.
- **Taksit Takibi (`Taksitler`):** Kredi kartı veya elden taksitli harcamaları toplam tutardan ya da aylık taksit tutarından hesaplayarak ekleme, önceden ödenmiş taksit sayısını belirleme, kaçıncı taksitte olduğunu ve kalan toplam borcu ilerleme çubuğuyla izleme, karta göre filtreleme.
- **Abonelik Ekleme ve Düzenleme:** 30'dan fazla popüler servisin olduğu katalogdan ya da özel abonelik ekranından ekleme; aylık veya yıllık ödeme periyodu, süresiz ya da belirli süreli takip ve sonradan düzenleme desteği.
- **Aylık Gider Analizi:** Geçmiş ve gelecek aylar arasında gezinerek hem abonelik hem de taksitlerin toplamını ve kategori bazlı dağılımını görüntüleme.
- **Güncel Katalog:** Kategori filtreleri ve arama ile popüler servislerin Türkiye fiyatlarını inceleme ve internetten güncelleme.
- **Akıllı Hatırlatıcılar:** Hem abonelik hem de taksit ödemeleri için seçtiğin gün öncesinde sabah 09:00'da yerel bildirim.

## Proje yapısı

```
src/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx          # Ana Sayfa (birleşik finans panosu)
│   │   ├── taksitler.tsx      # Taksitlerim ve kalan borç takibi
│   │   ├── harcamalar.tsx     # Aylık giderler ve kategori analizi
│   │   ├── guncel.tsx         # Güncel abonelik kataloğu
│   │   └── ayarlar.tsx        # Profil, bildirim ve fiyat ayarları
│   ├── ekle.tsx               # Katalogdan abonelik ekleme modalı
│   ├── duzenle.tsx            # Abonelik düzenleme modalı
│   ├── ozel.tsx               # Özel abonelik ekleme modalı
│   ├── taksit-ekle.tsx        # Taksit ekleme ve düzenleme modalı
│   └── _layout.tsx            # Kök yönlendirici ve karşılama akışı
├── components/
│   ├── karsilama.tsx          # İlk giriş tek seferlik karşılama ekranı
│   ├── logo.tsx               # Marka ikonu / fotoğraf bileşeni
│   └── odeme-alanlari.tsx     # Periyot, ödeme tarihi ve süre seçicileri
└── lib/
    ├── bildirim.tsx           # Abonelik ve taksit bildirim planlayıcısı
    ├── fiyatlar.tsx           # Uzaktan fiyat güncelleme ve önbellek
    ├── katalog.ts             # Varsayılan servis kataloğu
    ├── store.tsx              # Abonelik, taksit ve profil veri yönetimi
    └── tema.ts                # Renk paleti ve gölge stilleri
```

## Yol haritası

- [x] Ödeme günü yaklaşınca yerel bildirim
- [x] Ay ay harcama geçmişi ve karşılaştırma
- [x] Fiyatların internetten güncellenmesi
- [x] Abonelik düzenleme, süresiz abonelik ve yıllık ödeme periyodu
- [x] Kredi kartı ve alışveriş taksit takibi
- [x] Tek seferlik karşılama ekranı ve yenilenmiş ana pano tasarımı
- [ ] Çoklu para birimi
- [ ] Çoklu dil desteği
- [ ] Koyu mod
- [ ] Yedekleme ve dışa aktarma

## Lisans

[MIT](LICENSE)
