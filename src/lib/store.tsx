import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

export type OdemePeriyodu = "aylik" | "yillik";

export type Abonelik = {
  id: string;
  ad: string;
  plan: string;
  tutar: number;
  periyot: OdemePeriyodu;
  suresiz: boolean;
  kalanAy: number;
  baslangicTarihi: number;
  silinmeTarihi?: number;
  renk: string;
  kategori: string;
  odemeGunu: number;
  odemeAyi?: number;
  gorsel?: string;
};

export type YeniAbonelik = {
  ad: string;
  plan: string;
  tutar: number;
  periyot: OdemePeriyodu;
  suresiz: boolean;
  kalanAy?: number;
  renk: string;
  kategori: string;
  odemeGunu: number;
  odemeAyi?: number;
  gorsel?: string;
};

export type AbonelikGuncelleme = YeniAbonelik;

export type Taksit = {
  id: string;
  ad: string;
  kartAdi: string;
  aylikTutar: number;
  toplamTaksit: number;
  baslangicTarihi: number;
  silinmeTarihi?: number;
  renk: string;
  kategori: string;
  odemeGunu: number;
};

export type YeniTaksit = {
  ad: string;
  kartAdi: string;
  aylikTutar: number;
  toplamTaksit: number;
  odenenTaksit?: number;
  renk: string;
  kategori: string;
  odemeGunu: number;
};

export type TaksitKategoriBilgisi = {
  ad: string;
  renk: string;
  acik: string;
  kenar: string;
  koyu: string;
  ikon:
    | "hardware-chip-outline"
    | "bag-handle-outline"
    | "home-outline"
    | "shirt-outline"
    | "school-outline"
    | "airplane-outline"
    | "medkit-outline"
    | "card-outline";
};

export const TAKSIT_KATEGORILERI: TaksitKategoriBilgisi[] = [
  {
    ad: "Elektronik",
    renk: "#0D9488",
    acik: "#E6F7F5",
    kenar: "#99E6DC",
    koyu: "#0F4C47",
    ikon: "hardware-chip-outline",
  },
  {
    ad: "Alışveriş",
    renk: "#2563EB",
    acik: "#EBF2FF",
    kenar: "#BFDBFE",
    koyu: "#1E3A8A",
    ikon: "bag-handle-outline",
  },
  {
    ad: "Ev & Yaşam",
    renk: "#D97706",
    acik: "#FEF3C7",
    kenar: "#FCD34D",
    koyu: "#78350F",
    ikon: "home-outline",
  },
  {
    ad: "Giyim",
    renk: "#DB2777",
    acik: "#FCE7F3",
    kenar: "#F9A8D4",
    koyu: "#831843",
    ikon: "shirt-outline",
  },
  {
    ad: "Eğitim",
    renk: "#7C3AED",
    acik: "#F0EBFE",
    kenar: "#C4B5FD",
    koyu: "#4C1D95",
    ikon: "school-outline",
  },
  {
    ad: "Seyahat",
    renk: "#0284C7",
    acik: "#E0F2FE",
    kenar: "#7DD3FC",
    koyu: "#0C4A6E",
    ikon: "airplane-outline",
  },
  {
    ad: "Sağlık",
    renk: "#059669",
    acik: "#D1FAE5",
    kenar: "#6EE7B7",
    koyu: "#064E3B",
    ikon: "medkit-outline",
  },
  {
    ad: "Diğer",
    renk: "#475569",
    acik: "#F1F5F9",
    kenar: "#CBD5E1",
    koyu: "#1E293B",
    ikon: "card-outline",
  },
];

export function taksitKategoriTemasi(kategoriAdi: string): TaksitKategoriBilgisi {
  return TAKSIT_KATEGORILERI.find((k) => k.ad === kategoriAdi) ?? TAKSIT_KATEGORILERI[0];
}

export const HAZIR_KARTLAR = [
  "World",
  "Bonus",
  "Maximum",
  "Axess",
  "Bankkart",
  "QNB",
  "Enpara",
  "Nakit / Senet",
];

export const AYLAR = [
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
] as const;

export const AYLAR_KISA = [
  "Oca",
  "Şub",
  "Mar",
  "Nis",
  "May",
  "Haz",
  "Tem",
  "Ağu",
  "Eyl",
  "Eki",
  "Kas",
  "Ara",
] as const;

type Baglam = {
  liste: Abonelik[];
  tumKayitlar: Abonelik[];
  aktifTaksitler: Taksit[];
  tumTaksitler: Taksit[];
  profilAdi: string;
  profilYuklendi: boolean;
  karsilamaTamam: boolean;
  ekle: (a: YeniAbonelik) => void;
  guncelle: (id: string, yama: AbonelikGuncelleme) => void;
  sil: (id: string) => void;
  kaliciSil: (id: string) => void;
  taksitEkle: (t: YeniTaksit) => void;
  taksitGuncelle: (id: string, yama: YeniTaksit) => void;
  taksitSil: (id: string) => void;
  taksitKaliciSil: (id: string) => void;
  profilAdiKaydet: (ad: string) => Promise<void>;
};

const Ctx = createContext<Baglam>({
  liste: [],
  tumKayitlar: [],
  aktifTaksitler: [],
  tumTaksitler: [],
  profilAdi: "",
  profilYuklendi: false,
  karsilamaTamam: false,
  ekle: () => {},
  guncelle: () => {},
  sil: () => {},
  kaliciSil: () => {},
  taksitEkle: () => {},
  taksitGuncelle: () => {},
  taksitSil: () => {},
  taksitKaliciSil: () => {},
  profilAdiKaydet: async () => {},
});

const ANAHTAR = "abonelikler-v1";
const TAKSIT_ANAHTAR = "taksitler-v1";
const PROFIL_ANAHTAR = "kullanici-profili-v1";
const KARSILAMA_ANAHTAR = "kullanici-karsilama-v1";

function normalizeAbonelik(ham: Partial<Abonelik>, varsayilanZaman: number): Abonelik {
  const baslangic = Number.isFinite(ham.baslangicTarihi)
    ? (ham.baslangicTarihi as number)
    : varsayilanZaman;
  const periyot: OdemePeriyodu = ham.periyot === "yillik" ? "yillik" : "aylik";
  const suresiz = typeof ham.suresiz === "boolean" ? ham.suresiz : false;
  const kalanAy =
    Number.isInteger(ham.kalanAy) && (ham.kalanAy as number) > 0
      ? (ham.kalanAy as number)
      : 12;
  const baslangicAyi = new Date(baslangic).getMonth();
  const odemeAyi =
    typeof ham.odemeAyi === "number" &&
    Number.isInteger(ham.odemeAyi) &&
    ham.odemeAyi >= 0 &&
    ham.odemeAyi <= 11
      ? ham.odemeAyi
      : baslangicAyi;
  const odemeGunu =
    Number.isInteger(ham.odemeGunu) &&
    (ham.odemeGunu as number) >= 1 &&
    (ham.odemeGunu as number) <= 31
      ? (ham.odemeGunu as number)
      : 1;

  return {
    id: String(ham.id ?? varsayilanZaman),
    ad: String(ham.ad ?? ""),
    plan: String(ham.plan ?? "Standart"),
    tutar: Number.isFinite(ham.tutar) ? (ham.tutar as number) : 0,
    periyot,
    suresiz,
    kalanAy,
    baslangicTarihi: baslangic,
    silinmeTarihi: Number.isFinite(ham.silinmeTarihi) ? ham.silinmeTarihi : undefined,
    renk: String(ham.renk ?? "#6C5CE7"),
    kategori: String(ham.kategori ?? "Diğer"),
    odemeGunu,
    odemeAyi,
    gorsel: typeof ham.gorsel === "string" && ham.gorsel.length > 0 ? ham.gorsel : undefined,
  };
}

function normalizeTaksit(ham: Partial<Taksit>, varsayilanZaman: number): Taksit {
  const baslangic = Number.isFinite(ham.baslangicTarihi)
    ? (ham.baslangicTarihi as number)
    : varsayilanZaman;
  const toplamTaksit =
    Number.isInteger(ham.toplamTaksit) && (ham.toplamTaksit as number) > 0
      ? (ham.toplamTaksit as number)
      : 3;
  const odemeGunu =
    Number.isInteger(ham.odemeGunu) &&
    (ham.odemeGunu as number) >= 1 &&
    (ham.odemeGunu as number) <= 31
      ? (ham.odemeGunu as number)
      : 1;

  return {
    id: String(ham.id ?? varsayilanZaman),
    ad: String(ham.ad ?? ""),
    kartAdi: String(ham.kartAdi ?? "Kredi Kartı"),
    aylikTutar: Number.isFinite(ham.aylikTutar) ? (ham.aylikTutar as number) : 0,
    toplamTaksit,
    baslangicTarihi: baslangic,
    silinmeTarihi: Number.isFinite(ham.silinmeTarihi) ? ham.silinmeTarihi : undefined,
    renk: String(ham.renk ?? "#0D9488"),
    kategori: String(ham.kategori ?? "Alışveriş"),
    odemeGunu,
  };
}

export function SubsProvider({ children }: { children: ReactNode }) {
  const [kayitlar, setKayitlar] = useState<Abonelik[]>([]);
  const [yuklendi, setYuklendi] = useState(false);
  const [taksitler, setTaksitler] = useState<Taksit[]>([]);
  const [taksitYuklendi, setTaksitYuklendi] = useState(false);
  const [profilAdi, setProfilAdi] = useState("");
  const [karsilamaTamam, setKarsilamaTamam] = useState(false);
  const [profilYuklendi, setProfilYuklendi] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR)
      .then((v) => {
        if (!v) return;
        const simdi = Date.now();
        const okunan = JSON.parse(v);
        if (!Array.isArray(okunan)) return;
        setKayitlar(okunan.map((abonelik) => normalizeAbonelik(abonelik, simdi)));
      })
      .catch(() => {})
      .finally(() => setYuklendi(true));
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(TAKSIT_ANAHTAR)
      .then((v) => {
        if (!v) return;
        const simdi = Date.now();
        const okunan = JSON.parse(v);
        if (!Array.isArray(okunan)) return;
        setTaksitler(okunan.map((t) => normalizeTaksit(t, simdi)));
      })
      .catch(() => {})
      .finally(() => setTaksitYuklendi(true));
  }, []);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(PROFIL_ANAHTAR),
      AsyncStorage.getItem(KARSILAMA_ANAHTAR),
    ])
      .then(([kayitliAd, karsilama]) => {
        const temiz = kayitliAd?.trim() ?? "";
        if (temiz) {
          setProfilAdi(temiz);
          setKarsilamaTamam(true);
        } else if (karsilama === "1") {
          setKarsilamaTamam(true);
        }
      })
      .catch((error) => console.error("Kullanıcı profili yüklenemedi:", error))
      .finally(() => setProfilYuklendi(true));
  }, []);

  useEffect(() => {
    if (yuklendi) {
      AsyncStorage.setItem(ANAHTAR, JSON.stringify(kayitlar)).catch(() => {});
    }
  }, [kayitlar, yuklendi]);

  useEffect(() => {
    if (taksitYuklendi) {
      AsyncStorage.setItem(TAKSIT_ANAHTAR, JSON.stringify(taksitler)).catch(() => {});
    }
  }, [taksitler, taksitYuklendi]);

  const profilAdiKaydet = async (ad: string) => {
    const temizAd = ad.trim();
    if (!temizAd) throw new Error("Kullanıcı adı boş olamaz.");
    await Promise.all([
      AsyncStorage.setItem(PROFIL_ANAHTAR, temizAd),
      AsyncStorage.setItem(KARSILAMA_ANAHTAR, "1"),
    ]);
    setProfilAdi(temizAd);
    setKarsilamaTamam(true);
  };

  const ekle = (a: YeniAbonelik) => {
    const simdi = Date.now();
    const buAy = new Date(simdi).getMonth();
    const yeni: Abonelik = {
      id: `${simdi}-${Math.random().toString(36).slice(2, 6)}`,
      ad: a.ad.trim(),
      plan: a.plan.trim() || "Standart",
      tutar: a.tutar,
      periyot: a.periyot,
      suresiz: a.suresiz,
      kalanAy: a.suresiz ? 12 : Math.max(1, a.kalanAy ?? 12),
      baslangicTarihi: simdi,
      renk: a.renk,
      kategori: a.kategori,
      odemeGunu: a.odemeGunu,
      odemeAyi: a.periyot === "yillik" ? (a.odemeAyi ?? buAy) : buAy,
      gorsel: a.gorsel,
    };
    setKayitlar((l) => [...l, yeni]);
  };

  const guncelle = (id: string, yama: AbonelikGuncelleme) => {
    const simdiTarih = new Date();
    const simdiAy = ayIndeksi(simdiTarih);
    setKayitlar((l) =>
      l.map((mevcut) => {
        if (mevcut.id !== id) return mevcut;
        const baslangicAy = ayIndeksi(new Date(abonelikBaslangici(mevcut)));
        const gecenAy = Math.max(0, simdiAy - baslangicAy);
        const toplamSure = yama.suresiz
          ? mevcut.kalanAy
          : gecenAy + Math.max(1, yama.kalanAy ?? 12);

        return {
          ...mevcut,
          ad: yama.ad.trim(),
          plan: yama.plan.trim() || "Standart",
          tutar: yama.tutar,
          periyot: yama.periyot,
          suresiz: yama.suresiz,
          kalanAy: toplamSure,
          renk: yama.renk,
          kategori: yama.kategori,
          odemeGunu: yama.odemeGunu,
          odemeAyi:
            yama.periyot === "yillik"
              ? (yama.odemeAyi ?? mevcut.odemeAyi ?? simdiTarih.getMonth())
              : mevcut.odemeAyi,
          gorsel: yama.gorsel,
        };
      }),
    );
  };

  const sil = (id: string) =>
    setKayitlar((l) =>
      l.map((abonelik) =>
        abonelik.id === id ? { ...abonelik, silinmeTarihi: Date.now() } : abonelik,
      ),
    );

  const kaliciSil = (id: string) =>
    setKayitlar((l) => l.filter((abonelik) => abonelik.id !== id));

  const taksitEkle = (t: YeniTaksit) => {
    const simdi = new Date();
    const odenen = Math.min(Math.max(0, t.odenenTaksit ?? 0), Math.max(0, t.toplamTaksit - 1));
    const baslangic = new Date(simdi.getFullYear(), simdi.getMonth() - odenen, 1).getTime();
    const yeni: Taksit = {
      id: `taksit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ad: t.ad.trim(),
      kartAdi: t.kartAdi.trim() || "Kredi Kartı",
      aylikTutar: t.aylikTutar,
      toplamTaksit: Math.max(1, t.toplamTaksit),
      baslangicTarihi: baslangic,
      renk: t.renk,
      kategori: t.kategori,
      odemeGunu: t.odemeGunu,
    };
    setTaksitler((l) => [...l, yeni]);
  };

  const taksitGuncelle = (id: string, yama: YeniTaksit) => {
    const simdi = new Date();
    const odenen = Math.min(
      Math.max(0, yama.odenenTaksit ?? 0),
      Math.max(0, yama.toplamTaksit - 1),
    );
    const baslangic = new Date(simdi.getFullYear(), simdi.getMonth() - odenen, 1).getTime();
    setTaksitler((l) =>
      l.map((mevcut) =>
        mevcut.id === id
          ? {
              ...mevcut,
              ad: yama.ad.trim(),
              kartAdi: yama.kartAdi.trim() || "Kredi Kartı",
              aylikTutar: yama.aylikTutar,
              toplamTaksit: Math.max(1, yama.toplamTaksit),
              baslangicTarihi: baslangic,
              renk: yama.renk,
              kategori: yama.kategori,
              odemeGunu: yama.odemeGunu,
            }
          : mevcut,
      ),
    );
  };

  const taksitSil = (id: string) =>
    setTaksitler((l) =>
      l.map((t) => (t.id === id ? { ...t, silinmeTarihi: Date.now() } : t)),
    );

  const taksitKaliciSil = (id: string) =>
    setTaksitler((l) => l.filter((t) => t.id !== id));

  const simdi = new Date();
  const liste = kayitlar.filter(
    (abonelik) => !abonelik.silinmeTarihi && abonelikBuAyda(abonelik, simdi),
  );
  const aktifTaksitler = taksitler.filter(
    (t) => !t.silinmeTarihi && taksitBuAyda(t, simdi),
  );

  return (
    <Ctx.Provider
      value={{
        liste,
        tumKayitlar: kayitlar,
        aktifTaksitler,
        tumTaksitler: taksitler,
        profilAdi,
        profilYuklendi,
        karsilamaTamam,
        ekle,
        guncelle,
        sil,
        kaliciSil,
        taksitEkle,
        taksitGuncelle,
        taksitSil,
        taksitKaliciSil,
        profilAdiKaydet,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useSubs = () => useContext(Ctx);

export function aylikTutar(abonelik: Pick<Abonelik, "tutar" | "periyot">) {
  return abonelik.periyot === "yillik" ? abonelik.tutar / 12 : abonelik.tutar;
}

export function sonrakiOdemeTarihi(
  abonelik: Pick<Abonelik, "odemeGunu" | "baslangicTarihi"> & {
    periyot?: OdemePeriyodu;
    odemeAyi?: number;
  },
  bugunRef: Date = new Date(),
) {
  const bugun = new Date(bugunRef);
  bugun.setHours(0, 0, 0, 0);
  const hedefOlustur = (yil: number, ay: number, gun: number) => {
    const sonGun = new Date(yil, ay + 1, 0).getDate();
    return new Date(yil, ay, Math.min(gun, sonGun));
  };

  if (abonelik.periyot === "yillik") {
    const ay =
      typeof abonelik.odemeAyi === "number" && abonelik.odemeAyi >= 0 && abonelik.odemeAyi <= 11
        ? abonelik.odemeAyi
        : new Date(abonelik.baslangicTarihi).getMonth();
    let hedef = hedefOlustur(bugun.getFullYear(), ay, abonelik.odemeGunu);
    if (hedef < bugun) {
      hedef = hedefOlustur(bugun.getFullYear() + 1, ay, abonelik.odemeGunu);
    }
    return hedef;
  }

  let hedef = hedefOlustur(bugun.getFullYear(), bugun.getMonth(), abonelik.odemeGunu);
  if (hedef < bugun) {
    hedef = hedefOlustur(bugun.getFullYear(), bugun.getMonth() + 1, abonelik.odemeGunu);
  }
  return hedef;
}

export function kalanGun(
  abonelikVeyaGun:
    | number
    | (Pick<Abonelik, "odemeGunu" | "baslangicTarihi"> & {
        periyot?: OdemePeriyodu;
        odemeAyi?: number;
      }),
) {
  const bugun = new Date();
  bugun.setHours(0, 0, 0, 0);
  const hedef =
    typeof abonelikVeyaGun === "number"
      ? sonrakiOdemeTarihi(
          { odemeGunu: abonelikVeyaGun, periyot: "aylik", baslangicTarihi: bugun.getTime() },
          bugun,
        )
      : sonrakiOdemeTarihi(abonelikVeyaGun, bugun);
  return Math.round((hedef.getTime() - bugun.getTime()) / 86400000);
}

export function kalanEtiket(n: number) {
  if (n === 0) return "Bugün";
  if (n === 1) return "Yarın";
  return `${n} gün sonra`;
}

export const para = (n: number) =>
  n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";

function ayIndeksi(tarih: Date) {
  return tarih.getFullYear() * 12 + tarih.getMonth();
}

function abonelikBaslangici(abonelik: Abonelik) {
  return Number.isFinite(abonelik.baslangicTarihi) ? abonelik.baslangicTarihi : Date.now();
}

function abonelikSuresi(abonelik: Abonelik) {
  return Number.isInteger(abonelik.kalanAy) && abonelik.kalanAy > 0 ? abonelik.kalanAy : 12;
}

export function kalanAySayisi(abonelik: Abonelik, referans: Date = new Date()): number | null {
  if (abonelik.suresiz) return null;
  const baslangicAy = ayIndeksi(new Date(abonelikBaslangici(abonelik)));
  const bitisAyHaric = baslangicAy + abonelikSuresi(abonelik);
  return Math.max(0, bitisAyHaric - ayIndeksi(referans));
}

export function sureEtiketi(abonelik: Abonelik, referans: Date = new Date()) {
  const kalan = kalanAySayisi(abonelik, referans);
  if (kalan === null) return "Süresiz";
  if (kalan <= 1) return "Son ay";
  return `${kalan} ay kaldı`;
}

export function abonelikBuAyda(abonelik: Abonelik, ay: Date) {
  const seciliAy = ayIndeksi(ay);
  const baslangicAy = ayIndeksi(new Date(abonelikBaslangici(abonelik)));
  if (seciliAy < baslangicAy) return false;

  if (!abonelik.suresiz) {
    const bitisAyHaric = baslangicAy + abonelikSuresi(abonelik);
    if (seciliAy >= bitisAyHaric) return false;
  }

  const silinmeTarihi = abonelik.silinmeTarihi;
  if (typeof silinmeTarihi === "number" && Number.isFinite(silinmeTarihi)) {
    const silinmeAyi = ayIndeksi(new Date(silinmeTarihi));
    if (seciliAy > silinmeAyi) return false;
  }
  return true;
}

export function taksitBuAyda(taksit: Taksit, ay: Date) {
  const seciliAy = ayIndeksi(ay);
  const baslangicAy = ayIndeksi(new Date(taksit.baslangicTarihi));
  const bitisAyHaric = baslangicAy + Math.max(1, taksit.toplamTaksit);
  if (seciliAy < baslangicAy || seciliAy >= bitisAyHaric) return false;

  const silinmeTarihi = taksit.silinmeTarihi;
  if (typeof silinmeTarihi === "number" && Number.isFinite(silinmeTarihi)) {
    const silinmeAyi = ayIndeksi(new Date(silinmeTarihi));
    if (seciliAy > silinmeAyi) return false;
  }
  return true;
}

export function taksitDurumu(taksit: Taksit, referans: Date = new Date()) {
  const toplam = Math.max(1, taksit.toplamTaksit);
  const baslangicAy = ayIndeksi(new Date(taksit.baslangicTarihi));
  const simdiAy = ayIndeksi(referans);
  const gecen = Math.max(0, Math.min(toplam, simdiAy - baslangicAy));
  const kacinci = Math.min(toplam, gecen + 1);
  const kalanAdet = Math.max(0, baslangicAy + toplam - simdiAy);
  const toplamTutar = taksit.aylikTutar * toplam;
  const kalanBorc = taksit.aylikTutar * kalanAdet;
  const odenenTutar = Math.max(0, toplamTutar - kalanBorc);
  const oran = toplam > 0 ? Math.min(1, kacinci / toplam) : 0;

  return {
    gecen,
    kacinci,
    toplam,
    kalanAdet,
    toplamTutar,
    kalanBorc,
    odenenTutar,
    oran,
  };
}

export function yillikTahmin(liste: Abonelik[]) {
  const buAy = ayIndeksi(new Date());
  return liste.reduce((toplam, abonelik) => {
    let aktifAy = 12;
    if (!abonelik.suresiz) {
      const baslangicAy = ayIndeksi(new Date(abonelikBaslangici(abonelik)));
      const bitisAyHaric = baslangicAy + abonelikSuresi(abonelik);
      aktifAy = Math.min(Math.max(bitisAyHaric - Math.max(baslangicAy, buAy), 0), 12);
    }
    if (abonelik.periyot === "yillik") {
      return toplam + (aktifAy === 12 ? abonelik.tutar : (abonelik.tutar / 12) * aktifAy);
    }
    return toplam + abonelik.tutar * aktifAy;
  }, 0);
}
