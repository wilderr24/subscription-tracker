#!/usr/bin/env node
/**
 * Abonelik & Taksit Takip — Otomatik Fiyat Kontrol ve Güncelleme Scripti
 *
 * Katman 1: Döviz bazlı (USD) servislerin fiyatlarını güncel USD/TRY kuruyla hesaplar.
 * Katman 2: İsteğe bağlı GEMINI_API_KEY tanımlıysa resmi Türkiye fiyat sayfalarının metninden
 *           güncel TL plan fiyatlarını okur (bot/CAPTCHA korumalı sayfaları zorlamaz, güvenle atlar).
 * Katman 3: Sapma koruması (%50'den fazla düşüş / %120'den fazla ani artış ve kademe sırası kontrolü)
 *           uygulayarak mantıksız sayıların kataloğu bozmasını engeller ve PR raporu üretir.
 *
 * Kullanım:
 *   node ./scripts/fiyat-guncelle.mjs            # Günceller ve .fiyat-raporu.md yazar
 *   node ./scripts/fiyat-guncelle.mjs --dry-run  # Dosyalara yazmadan yalnızca kontrol eder
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KOK_DIZIN = path.resolve(__dirname, "..");
const FIYAT_JSON_YOLU = path.join(KOK_DIZIN, "data", "fiyatlar.json");
const KATALOG_TS_YOLU = path.join(KOK_DIZIN, "src", "lib", "katalog.ts");
const RAPOR_YOLU = path.join(KOK_DIZIN, ".fiyat-raporu.md");

const DRY_RUN = process.argv.includes("--dry-run");
const ZORLA = process.argv.includes("--force");
const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim() || "";

// ABD doları liste fiyatına endeksli servis ve planlar (USD aylık karşılığı)
const USD_TABAN_FIYATLAR = {
  tidal: {
    Aylık: 11.99,
  },
  "nintendo-online": {
    "Bireysel · aylık": 3.99,
    "Aile · aylık eşdeğer (yıllık ödeme)": 2.92,
  },
  "ea-play": {
    Aylık: 5.99,
  },
  canva: {
    Aylık: 15,
  },
  "adobe-cc": {
    "Bireysel · aylık": 69.99,
  },
  dropbox: {
    "Plus · aylık": 11.99,
  },
  duolingo: {
    "Bireysel · aylık": 12.99,
    "Aile · aylık eşdeğer (yıllık ödeme)": 9.99,
  },
  strava: {
    Aylık: 11.99,
  },
  claude: {
    "Pro · aylık": 20,
  },
  midjourney: {
    "Basic · aylık": 10,
    "Standard · aylık": 30,
    "Pro · aylık": 60,
  },
  "twitch-turbo": {
    Aylık: 11.99,
  },
  figma: {
    "Full seat · aylık": 20,
  },
};

// Kademeli (küçükten büyüğe) artması zorunlu olan servis plan grupları
const SIRALI_PLAN_GRUPLARI = {
  netflix: ["Temel", "Standart", "Premium"],
  spotify: ["Öğrenci", "Bireysel", "Duo", "Aile"],
  icloud: ["50 GB", "200 GB", "2 TB", "6 TB", "12 TB"],
  "google-one": ["Basic · 100 GB", "AI Plus · 2 TB", "AI Pro · 5 TB"],
  "microsoft-365": ["Bireysel", "Aile", "Premium"],
  "playstation-plus": ["Essential · aylık", "Extra · aylık", "Deluxe · aylık"],
  "xbox-game-pass": ["Essential · aylık", "Premium · aylık", "Ultimate · aylık"],
  midjourney: ["Basic · aylık", "Standard · aylık", "Pro · aylık"],
};

// Güvenlik sınırları
const MIN_GECERLI_FIYAT = 15;
const MAX_GECERLI_FIYAT = 50000;
const MIN_ORAN = 0.5; // Eski fiyatın %50'sinden düşükse reddet (kampanya/GB rakamı karışıklığını önler)
const MAX_ORAN = 2.2; // Eski fiyatın 2.2 katından yüksekse reddet (yıllık fiyat karışıklığını önler)
const MIN_KUR_DEGISIM_ORANI = 0.001; // Kur en az %0.1 değiştiğinde dövizli fiyatları güncelle

const AYLAR_TR = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

function bugunTarihMetni() {
  const simdi = new Date();
  return `${simdi.getDate()} ${AYLAR_TR[simdi.getMonth()]} ${simdi.getFullYear()}`;
}

function tlFormat(sayi) {
  return (
    sayi.toLocaleString("tr-TR", {
      minimumFractionDigits: Number.isInteger(sayi) ? 0 : 2,
      maximumFractionDigits: 2,
    }) + " ₺"
  );
}

function mevcutKuruCikar(notMetni) {
  const eslesme = notMetni.match(/1\s*USD\s*≈\s*([\d.,]+)\s*TL/i);
  if (!eslesme) return null;
  const kur = parseFloat(eslesme[1].replace(".", "").replace(",", "."));
  return Number.isFinite(kur) ? kur : null;
}

async function zamanAsimliFetch(url, secenekler = {}, sureMs = 10000) {
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), sureMs);
  try {
    return await fetch(url, {
      ...secenekler,
      signal: kontrol.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AbonelikTakipFiyatKontrol/1.0)",
        "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.7",
        ...(secenekler.headers || {}),
      },
    });
  } finally {
    clearTimeout(zamanlayici);
  }
}

async function guncelUsdTryGetir(eskiKur) {
  const kaynaklar = [
    async () => {
      const r = await zamanAsimliFetch("https://open.er-api.com/v6/latest/USD");
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      return j?.rates?.TRY;
    },
    async () => {
      const r = await zamanAsimliFetch(
        "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
      );
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      return j?.usd?.try;
    },
  ];

  for (const kaynak of kaynaklar) {
    try {
      const kur = Number(await kaynak());
      if (!Number.isFinite(kur) || kur < 20 || kur > 250) {
        continue;
      }
      if (eskiKur && (kur < eskiKur * 0.75 || kur > eskiKur * 1.35)) {
        console.warn(`⚠️ Şüpheli kur değeri reddedildi: ${kur} (Eski kur: ${eskiKur})`);
        continue;
      }
      return Number(kur.toFixed(2));
    } catch (hata) {
      console.warn("Kur kaynağına ulaşılamadı, yedek deneniyor:", hata.message);
    }
  }
  return null;
}

function htmlTemizle(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function korumaEngeliVarMi(html, status) {
  if (status === 403 || status === 429 || status === 503) return true;
  const kucuk = html.slice(0, 5000).toLowerCase();
  return (
    kucuk.includes("cf-challenge") ||
    kucuk.includes("cloudflare") && kucuk.includes("verify you are human") ||
    kucuk.includes("captcha") ||
    kucuk.includes("g-recaptcha")
  );
}

async function geminiIleSayfaFiyatCikar(servis, sayfaMetni) {
  if (!GEMINI_API_KEY) return null;
  const hedefPlanlar = servis.planlar
    .filter((p) => typeof p.fiyat === "number" && !p.tahmini)
    .map((p) => ({ ad: p.ad, mevcutFiyat: p.fiyat }));

  if (hedefPlanlar.length === 0) return null;

  const istem = [
    `Aşağıdaki metin "${servis.ad}" resmi Türkiye fiyat sayfasından alınmıştır.`,
    `Yalnızca metinde AÇIKÇA Türk Lirası (TL / ₺) aylık fiyatı yazan planları çıkar.`,
    `Eğer metinde fiyat görünmüyorsa, yıllık paketse veya emin değilsen o plan için null döndür. Asla tahmin yürütme.`,
    `Kontrol edilecek planlar: ${JSON.stringify(hedefPlanlar)}`,
    `Yanıt biçimi: { "planlar": [ { "ad": "Plan Adı", "fiyat": 199.99 } ] }`,
    `Sayfa metni:\n${sayfaMetni.slice(0, 14000)}`,
  ].join("\n\n");

  const yanit = await zamanAsimliFetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: istem }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    },
    15000,
  );

  if (!yanit.ok) return null;
  const veri = await yanit.json();
  const hamMetin = veri?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!hamMetin) return null;
  const cozulmus = JSON.parse(hamMetin);
  return Array.isArray(cozulmus?.planlar) ? cozulmus.planlar : null;
}

function fiyatMantikliMi(eskiFiyat, yeniFiyat) {
  if (typeof yeniFiyat !== "number" || !Number.isFinite(yeniFiyat)) {
    return { gecerli: false, neden: "Sayısal değil" };
  }
  if (yeniFiyat < MIN_GECERLI_FIYAT || yeniFiyat > MAX_GECERLI_FIYAT) {
    return { gecerli: false, neden: `Sınır dışı (${yeniFiyat})` };
  }
  if (typeof eskiFiyat === "number" && eskiFiyat > 0) {
    const oran = yeniFiyat / eskiFiyat;
    if (oran < MIN_ORAN) {
      return {
        gecerli: false,
        neden: `Aşırı düşüş (%${Math.round((1 - oran) * 100)} azalma: ${eskiFiyat} -> ${yeniFiyat})`,
      };
    }
    if (oran > MAX_ORAN) {
      return {
        gecerli: false,
        neden: `Aşırı artış (%${Math.round((oran - 1) * 100)} artış: ${eskiFiyat} -> ${yeniFiyat})`,
      };
    }
  }
  return { gecerli: true, neden: "" };
}

function siralamaTutarliMi(servisId, planlar) {
  const beklenenSira = SIRALI_PLAN_GRUPLARI[servisId];
  if (!beklenenSira) return true;
  let oncekiFiyat = -Infinity;
  for (const planAdi of beklenenSira) {
    const bulunan = planlar.find((p) => p.ad === planAdi);
    if (!bulunan || typeof bulunan.fiyat !== "number") continue;
    if (bulunan.fiyat <= oncekiFiyat) {
      return false;
    }
    oncekiFiyat = bulunan.fiyat;
  }
  return true;
}

function semaGecerliMi(veri) {
  if (!veri || typeof veri !== "object") return false;
  if (typeof veri.kontrolTarihi !== "string" || typeof veri.not !== "string") return false;
  if (!Array.isArray(veri.servisler) || veri.servisler.length === 0) return false;
  return veri.servisler.every(
    (s) =>
      s &&
      typeof s.id === "string" &&
      typeof s.ad === "string" &&
      typeof s.renk === "string" &&
      typeof s.kategori === "string" &&
      Array.isArray(s.planlar) &&
      s.planlar.length > 0 &&
      s.planlar.every(
        (p) =>
          p &&
          typeof p.ad === "string" &&
          (p.fiyat === undefined || (typeof p.fiyat === "number" && Number.isFinite(p.fiyat))),
      ),
  );
}

function katalogTsUret(mevcutKatalogTs, yeniVeri) {
  const baslangicIsaret = "export const FIYAT_KONTROL_TARIHI =";
  const basIdx = mevcutKatalogTs.indexOf(baslangicIsaret);
  if (basIdx === -1) return null;

  const ustKisim = mevcutKatalogTs.slice(0, basIdx);
  const yeniGovde = [
    `export const FIYAT_KONTROL_TARIHI = ${JSON.stringify(yeniVeri.kontrolTarihi)};`,
    `export const TAHMINI_FIYAT_NOTU =`,
    `  ${JSON.stringify(yeniVeri.not)};`,
    ``,
    `export const KATALOG: Servis[] = ${JSON.stringify(yeniVeri.servisler, null, 2)};`,
    ``,
  ].join("\n");

  return ustKisim + yeniGovde;
}

async function calistir() {
  const hamMetin = fs.readFileSync(FIYAT_JSON_YOLU, "utf8");
  const mevcutVeri = JSON.parse(hamMetin);
  const yeniVeri = structuredClone(mevcutVeri);

  const degisiklikler = [];
  const reddedilenler = [];

  // 1. KATMAN: USD/TRY Kur Kontrolü
  const eskiKur = mevcutKuruCikar(mevcutVeri.not);
  const guncelKur = DRY_RUN && process.env.OFFLINE_TEST === "1"
    ? eskiKur
    : await guncelUsdTryGetir(eskiKur);

  const kurDegisimOrani =
    eskiKur && guncelKur ? Math.abs(guncelKur - eskiKur) / eskiKur : 0;
  const kurGuncellenecek =
    guncelKur !== null && (ZORLA || !eskiKur || kurDegisimOrani >= MIN_KUR_DEGISIM_ORANI);

  if (kurGuncellenecek && guncelKur) {
    console.log(`💱 Güncel USD/TRY kuru: ${guncelKur} (Önceki: ${eskiKur ?? "bilinmiyor"})`);
    for (const servis of yeniVeri.servisler) {
      const usdHarita = USD_TABAN_FIYATLAR[servis.id];
      if (!usdHarita) continue;

      const yedekPlanlar = structuredClone(servis.planlar);
      for (const plan of servis.planlar) {
        const usdTutar = usdHarita[plan.ad];
        if (typeof usdTutar !== "number") continue;
        const hesaplanan = Math.round(usdTutar * guncelKur);
        if (hesaplanan === plan.fiyat) continue;

        const kontrol = fiyatMantikliMi(plan.fiyat, hesaplanan);
        if (!kontrol.gecerli) {
          reddedilenler.push({
            servis: servis.ad,
            plan: plan.ad,
            eski: plan.fiyat,
            aday: hesaplanan,
            neden: kontrol.neden,
          });
          continue;
        }

        degisiklikler.push({
          servis: servis.ad,
          plan: plan.ad,
          eski: plan.fiyat,
          yeni: hesaplanan,
          kaynak: `USD kuru (${usdTutar}$ × ${guncelKur.toLocaleString("tr-TR")})`,
        });
        plan.fiyat = hesaplanan;
        plan.tahmini = true;
      }

      if (!siralamaTutarliMi(servis.id, servis.planlar)) {
        servis.planlar = yedekPlanlar;
        reddedilenler.push({
          servis: servis.ad,
          plan: "Tüm planlar",
          eski: "-",
          aday: "-",
          neden: "Plan kademe sırası bozulduğu için geri alındı",
        });
      }
    }

    const kurMetni = guncelKur.toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    yeniVeri.not = `Tahmini fiyatlar kesin ödeme tutarı değildir. Dövizli servislerde ABD aylık liste fiyatı 1 USD ≈ ${kurMetni} TL kuruyla çevrilmiştir; vergi ve mağaza fiyatları farklı olabilir.`;
  } else {
    console.log(
      `ℹ️ Kur değişimi eşik altında veya çevrimdışı (Eski: ${eskiKur}, Güncel: ${guncelKur ?? "alınamadı"}).`,
    );
  }

  // 2. KATMAN: Resmi Türkiye Fiyat Sayfaları (GEMINI_API_KEY tanımlıysa)
  if (GEMINI_API_KEY) {
    console.log("🤖 GEMINI_API_KEY bulundu, resmi Türkiye fiyat sayfaları taranıyor...");
    for (const servis of yeniVeri.servisler) {
      if (USD_TABAN_FIYATLAR[servis.id] || !servis.kaynak) continue;
      try {
        const yanit = await zamanAsimliFetch(servis.kaynak, {}, 12000);
        const html = await yanit.text();
        if (!yanit.ok || korumaEngeliVarMi(html, yanit.status)) {
          console.log(`⏭️ ${servis.ad}: Bot/erişim koruması nedeniyle atlandı.`);
          continue;
        }
        const temizMetin = htmlTemizle(html);
        if (temizMetin.length < 120) continue;

        const okunanPlanlar = await geminiIleSayfaFiyatCikar(servis, temizMetin);
        if (!okunanPlanlar) continue;

        const yedekPlanlar = structuredClone(servis.planlar);
        const geciciDegisiklikler = [];

        for (const okunan of okunanPlanlar) {
          if (!okunan || typeof okunan.ad !== "string" || typeof okunan.fiyat !== "number") {
            continue;
          }
          const hedef = servis.planlar.find(
            (p) => p.ad.toLowerCase() === okunan.ad.toLowerCase(),
          );
          if (!hedef || typeof hedef.fiyat !== "number") continue;
          const yuvarlanmis = Number(okunan.fiyat.toFixed(2));
          if (Math.abs(yuvarlanmis - hedef.fiyat) < 0.05) continue;

          const kontrol = fiyatMantikliMi(hedef.fiyat, yuvarlanmis);
          if (!kontrol.gecerli) {
            reddedilenler.push({
              servis: servis.ad,
              plan: hedef.ad,
              eski: hedef.fiyat,
              aday: yuvarlanmis,
              neden: kontrol.neden,
            });
            continue;
          }

          geciciDegisiklikler.push({
            servis: servis.ad,
            plan: hedef.ad,
            eski: hedef.fiyat,
            yeni: yuvarlanmis,
            kaynak: "Resmi sayfa",
          });
          hedef.fiyat = yuvarlanmis;
        }

        if (!siralamaTutarliMi(servis.id, servis.planlar)) {
          servis.planlar = yedekPlanlar;
          reddedilenler.push({
            servis: servis.ad,
            plan: "Tüm planlar",
            eski: "-",
            aday: "-",
            neden: "Plan kademe sırası bozulduğu için geri alındı",
          });
        } else {
          degisiklikler.push(...geciciDegisiklikler);
        }
      } catch (hata) {
        console.warn(`⏭️ ${servis.ad} kontrol edilemedi:`, hata.message);
      }
    }
  }

  const kurNotuDegisti = yeniVeri.not !== mevcutVeri.not;
  if (degisiklikler.length === 0 && !kurNotuDegisti) {
    console.log("✅ Fiyatlarda anlamlı bir değişiklik tespit edilmedi.");
    if (reddedilenler.length > 0) {
      console.log(`🛡️ Sapma koruması ${reddedilenler.length} şüpheli değeri engelledi.`);
    }
    return;
  }

  yeniVeri.surum = (Number(mevcutVeri.surum) || 1) + 1;
  yeniVeri.kontrolTarihi = bugunTarihMetni();

  if (!semaGecerliMi(yeniVeri)) {
    throw new Error("Üretilen fiyat verisi şema doğrulamasından geçemedi! Yazma iptal edildi.");
  }

  const raporSatirlari = [
    `### 📊 Otomatik Fiyat Güncelleme Özeti (${yeniVeri.kontrolTarihi})`,
    ``,
    `Toplam **${degisiklikler.length}** plan fiyatında değişiklik tespit edildi. Lütfen aşağıdaki tabloyu kontrol edip doğruysa **Merge** edin:`,
    ``,
    `| Servis | Plan | Eski Fiyat | Yeni Fiyat | Fark | Kaynak |`,
    `| :--- | :--- | ---: | ---: | ---: | :--- |`,
    ...degisiklikler.map((d) => {
      const farkYuzde = (((d.yeni - d.eski) / d.eski) * 100).toFixed(1);
      const isaret = d.yeni > d.eski ? `+${farkYuzde}%` : `${farkYuzde}%`;
      return `| **${d.servis}** | ${d.plan} | ${tlFormat(d.eski)} | **${tlFormat(d.yeni)}** | \`${isaret}\` | ${d.kaynak} |`;
    }),
  ];

  if (reddedilenler.length > 0) {
    raporSatirlari.push(
      ``,
      `### 🛡️ Güvenlik Korumasının Engellediği Şüpheli Değerler`,
      `Aşağıdaki değerler aşırı sapma veya tutarsızlık nedeniyle **uygulanmadı** (eski fiyatlar korundu):`,
      ``,
      `| Servis | Plan | Mevcut | Okunan Aday | Red Nedeni |`,
      `| :--- | :--- | ---: | ---: | :--- |`,
      ...reddedilenler.map(
        (r) => `| ${r.servis} | ${r.plan} | ${r.eski} | ${r.aday} | ${r.neden} |`,
      ),
    );
  }

  const raporMetni = raporSatirlari.join("\n") + "\n";
  console.log("\n" + raporMetni);

  if (DRY_RUN) {
    console.log("🧪 --dry-run modu aktif: Dosyalara yazılmadı.");
    return;
  }

  fs.writeFileSync(FIYAT_JSON_YOLU, JSON.stringify(yeniVeri, null, 2) + "\n", "utf8");

  if (fs.existsSync(KATALOG_TS_YOLU)) {
    const mevcutTs = fs.readFileSync(KATALOG_TS_YOLU, "utf8");
    const yeniTs = katalogTsUret(mevcutTs, yeniVeri);
    if (yeniTs) {
      fs.writeFileSync(KATALOG_TS_YOLU, yeniTs, "utf8");
    }
  }

  fs.writeFileSync(RAPOR_YOLU, raporMetni, "utf8");
  console.log("💾 data/fiyatlar.json, src/lib/katalog.ts ve .fiyat-raporu.md güncellendi.");
}

calistir().catch((hata) => {
  console.error("❌ Fiyat güncelleme hatası:", hata);
  process.exit(1);
});
