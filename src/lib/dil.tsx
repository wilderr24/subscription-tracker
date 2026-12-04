import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";

export type DilKodu = "tr" | "en";

const DIL_ANAHTAR = "uygulama-dili-v1";

export const AYLAR_AD: Record<DilKodu, readonly string[]> = {
  tr: [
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
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

export const AYLAR_KISA_AD: Record<DilKodu, readonly string[]> = {
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

const KATEGORI_HARITASI: Record<string, string> = {
  Eğlence: "Entertainment",
  Müzik: "Music",
  Oyun: "Gaming",
  Spor: "Sports",
  Alışveriş: "Shopping",
  Bulut: "Cloud",
  "Yapay Zeka": "AI",
  Üretkenlik: "Productivity",
  İletişim: "Communication",
  Eğitim: "Education",
  Fitness: "Fitness",
  Elektronik: "Electronics",
  "Ev & Yaşam": "Home & Living",
  Giyim: "Fashion",
  Seyahat: "Travel",
  Sağlık: "Health",
  Diğer: "Other",
  Tümü: "All",
};

const KART_HARITASI: Record<string, string> = {
  "Kredi Kartı": "Credit Card",
  "Nakit / Senet": "Cash / Bill",
  "Kart belirtilmedi": "Unspecified Card",
  Belirtilmedi: "None",
  Diğer: "Other",
  Tümü: "All",
};

export function kategoriCevir(kategori: string, dil: DilKodu): string {
  if (dil === "tr") return kategori;
  return KATEGORI_HARITASI[kategori] ?? kategori;
}

export function kartAdiCevir(kartAdi: string, dil: DilKodu): string {
  if (dil === "tr") return kartAdi;
  return KART_HARITASI[kartAdi] ?? kartAdi;
}

export function planAdiCevir(planAdi: string, dil: DilKodu): string {
  if (dil === "tr") return planAdi;
  const tamEslesme: Record<string, string> = {
    Temel: "Basic",
    Standart: "Standard",
    Bireysel: "Individual",
    Öğrenci: "Student",
    Aile: "Family",
    Aylık: "Monthly",
    Özel: "Custom",
    "Özel plan": "Custom plan",
    "Disney+ Reklamlı": "Disney+ With Ads",
    "Disney+ Reklamsız": "Disney+ Ad-Free",
    "Standart aylık fiyat": "Standard monthly",
    "Kampanya · ilk 3 ay": "Promo · first 3 mo",
    "Reklamlı · aylık": "With Ads · monthly",
    "Reklamsız · aylık": "Ad-Free · monthly",
    "Spor · reklamlı aylık": "Sports · With Ads",
    "Spor · reklamsız aylık": "Sports · Ad-Free",
    "Eğlence · aylık": "Entertainment · monthly",
    "Spor · sezonluk aylık eşdeğer": "Sports · seasonal mo. eq.",
    "Spor · aylık ödemeli": "Sports · monthly",
    "Premium · aylık": "Premium · monthly",
    "Duo · aylık": "Duo · monthly",
    "Family · aylık": "Family · monthly",
    "Essential · aylık": "Essential · monthly",
    "Extra · aylık": "Extra · monthly",
    "Deluxe · aylık": "Deluxe · monthly",
    "Ultimate · aylık": "Ultimate · monthly",
    "Bireysel · aylık": "Individual · monthly",
    "Aile · aylık eşdeğer (yıllık ödeme)": "Family · mo. eq. (billed yearly)",
    "Plus · aylık": "Plus · monthly",
    "Pro · aylık": "Pro · monthly",
    "Basic · aylık": "Basic · monthly",
    "Standard · aylık": "Standard · monthly",
    "Full seat · aylık": "Full seat · monthly",
    "İlk 6 fatura dönemi": "First 6 billing cycles",
    "Sonraki fatura dönemleri": "Subsequent billing cycles",
  };
  return tamEslesme[planAdi] ?? planAdi;
}

export function fiyatNotuCevir(not: string, dil: DilKodu): string {
  if (dil === "tr") return not;
  const harita: Record<string, string> = {
    "Kayıt ekranında görüntülenir": "Shown during sign-up",
    "Paket ve kampanyaya göre değişir": "Varies by package & promo",
    "Apple hesabında görüntülenir": "Shown in Apple account",
    "Turkcell paketi ve kampanyasına göre değişir": "Varies by carrier plan",
  };
  if (harita[not]) return harita[not];
  const kurEslesme = not.match(/1\s*USD\s*≈\s*([\d.,]+)\s*TL/i);
  if (kurEslesme) {
    return `Estimated prices are approximate. USD-based subscriptions are converted using 1 USD ≈ ${kurEslesme[1].replace(",", ".")} TRY; taxes and store prices may vary.`;
  }
  return not;
}

export function kontrolTarihiCevir(tarihMetni: string, dil: DilKodu): string {
  if (dil === "tr") return tarihMetni;
  let sonuc = tarihMetni;
  AYLAR_AD.tr.forEach((trAy, idx) => {
    sonuc = sonuc.replace(trAy, AYLAR_AD.en[idx]);
  });
  return sonuc;
}

type DilBaglami = {
  dil: DilKodu;
  dilDegistir: (yeni: DilKodu) => Promise<void>;
  yerelKod: string;
};

const Ctx = createContext<DilBaglami>({
  dil: "tr",
  dilDegistir: async () => {},
  yerelKod: "tr-TR",
});

export function DilProvider({ children }: { children: ReactNode }) {
  const [dil, setDil] = useState<DilKodu>("tr");

  useEffect(() => {
    AsyncStorage.getItem(DIL_ANAHTAR)
      .then((kayit) => {
        if (kayit === "tr" || kayit === "en") {
          setDil(kayit);
        }
      })
      .catch(() => {});
  }, []);

  const dilDegistir = async (yeni: DilKodu) => {
    setDil(yeni);
    await AsyncStorage.setItem(DIL_ANAHTAR, yeni).catch(() => {});
  };

  const yerelKod = dil === "en" ? "en-US" : "tr-TR";

  const deger = useMemo(() => ({ dil, dilDegistir, yerelKod }), [dil, yerelKod]);

  return <Ctx.Provider value={deger}>{children}</Ctx.Provider>;
}

export const useDil = () => useContext(Ctx);
