import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { DilKodu } from "./dil";
import {
  gecerliBirimMi,
  KurTablosu,
  ParaBirimi,
  paraFormatla,
  tutarCevir,
  VARSAYILAN_KURLAR,
} from "./kur";

export type OdemePeriyodu = "aylik" | "yillik";

export type Abonelik = {
  id: string;
  ad: string;
  plan: string;
  tutar: number;
  birim: ParaBirimi;
  ortakSayisi?: number;
  kartAdi?: string;
  donduruldu?: boolean;
  oncekiTutar?: number;
  zamTarihi?: number;
  periyot: OdemePeriyodu;
  suresiz: boolean;
  kalanAy: number;
  baslangicTarihi: number;
  denemeBitisTarihi?: number;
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
  birim?: ParaBirimi;
  ortakSayisi?: number;
  kartAdi?: string;
  donduruldu?: boolean;
  periyot: OdemePeriyodu;
  suresiz: boolean;
  kalanAy?: number;
  denemeBitisTarihi?: number;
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
  birim: ParaBirimi;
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
  birim?: ParaBirimi;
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
  koyuModAcik: string;
  koyuModKenar: string;
  koyuModYazi: string;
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
    koyuModAcik: "#0E2E2D",
    koyuModKenar: "#1D5E59",
    koyuModYazi: "#99F6E4",
    ikon: "hardware-chip-outline",
  },
  {
    ad: "Alışveriş",
    renk: "#2563EB",
    acik: "#EBF2FF",
    kenar: "#BFDBFE",
    koyu: "#1E3A8A",
    koyuModAcik: "#122447",
    koyuModKenar: "#254C94",
    koyuModYazi: "#BFDBFE",
    ikon: "bag-handle-outline",
  },
  {
    ad: "Ev & Yaşam",
    renk: "#D97706",
    acik: "#FEF3C7",
    kenar: "#FCD34D",
    koyu: "#78350F",
    koyuModAcik: "#33210B",
    koyuModKenar: "#784A12",
    koyuModYazi: "#FDE68A",
    ikon: "home-outline",
  },
  {
    ad: "Giyim",
    renk: "#DB2777",
    acik: "#FCE7F3",
    kenar: "#F9A8D4",
    koyu: "#831843",
    koyuModAcik: "#361329",
    koyuModKenar: "#7B2453",
    koyuModYazi: "#FBCFE8",
    ikon: "shirt-outline",
  },
  {
    ad: "Eğitim",
    renk: "#7C3AED",
    acik: "#F0EBFE",
    kenar: "#C4B5FD",
    koyu: "#4C1D95",
    koyuModAcik: "#25164A",
    koyuModKenar: "#52329C",
    koyuModYazi: "#DDD6FE",
    ikon: "school-outline",
  },
  {
    ad: "Seyahat",
    renk: "#0284C7",
    acik: "#E0F2FE",
    kenar: "#7DD3FC",
    koyu: "#0C4A6E",
    koyuModAcik: "#0D2840",
    koyuModKenar: "#1B5685",
    koyuModYazi: "#BAE6FD",
    ikon: "airplane-outline",
  },
  {
    ad: "Sağlık",
    renk: "#059669",
    acik: "#D1FAE5",
    kenar: "#6EE7B7",
    koyu: "#064E3B",
    koyuModAcik: "#0C2D23",
    koyuModKenar: "#17634B",
    koyuModYazi: "#A7F3D0",
    ikon: "medkit-outline",
  },
  {
    ad: "Diğer",
    renk: "#475569",
    acik: "#F1F5F9",
    kenar: "#CBD5E1",
    koyu: "#1E293B",
    koyuModAcik: "#1E2538",
    koyuModKenar: "#384463",
    koyuModYazi: "#CBD5E1",
    ikon: "card-outline",
  },
];

export function taksitKategoriTemasi(
  kategoriAdi: string,
  koyuMu: boolean = false,
): TaksitKategoriBilgisi {
  const baz = TAKSIT_KATEGORILERI.find((k) => k.ad === kategoriAdi) ?? TAKSIT_KATEGORILERI[0];
  if (!koyuMu) return baz;
  return {
    ...baz,
    acik: baz.koyuModAcik,
    kenar: baz.koyuModKenar,
    koyu: baz.koyuModYazi,
  };
}

export const HAZIR_KARTLAR = [
  "World",
  "Bonus",
  "Maximum",
  "Axess",
  "Bankkart",
  "QNB",
  "Enpara",
  "Papara",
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

export type YedekYuklemeGirdisi = {
  abonelikler?: Partial<Abonelik>[];
  taksitler?: Partial<Taksit>[];
  profilAdi?: string;
  butceLimiti?: number | null;
};

type Baglam = {
  liste: Abonelik[];
  tumKayitlar: Abonelik[];
  aktifTaksitler: Taksit[];
  tumTaksitler: Taksit[];
  profilAdi: string;
  profilYuklendi: boolean;
  karsilamaTamam: boolean;
  butceLimiti: number | null;
  ekle: (a: YeniAbonelik) => void;
  guncelle: (id: string, yama: AbonelikGuncelleme) => void;
  dondurDegistir: (id: string) => void;
  sil: (id: string) => void;
  kaliciSil: (id: string) => void;
  taksitEkle: (t: YeniTaksit) => void;
  taksitGuncelle: (id: string, yama: YeniTaksit) => void;
  taksitSil: (id: string) => void;
  taksitKaliciSil: (id: string) => void;
  profilAdiKaydet: (ad: string) => Promise<void>;
  butceLimitiKaydet: (limit: number | null) => Promise<void>;
  yedektenYukle: (veri: YedekYuklemeGirdisi) => Promise<{
    abonelikSayisi: number;
    taksitSayisi: number;
  }>;
};

const Ctx = createContext<Baglam>({
  liste: [],
  tumKayitlar: [],
  aktifTaksitler: [],
  tumTaksitler: [],
  profilAdi: "",
  profilYuklendi: false,
  karsilamaTamam: false,
  butceLimiti: null,
  ekle: () => {},
  guncelle: () => {},
  dondurDegistir: () => {},
  sil: () => {},
  kaliciSil: () => {},
  taksitEkle: () => {},
  taksitGuncelle: () => {},
  taksitSil: () => {},
  taksitKaliciSil: () => {},
  profilAdiKaydet: async () => {},
  butceLimitiKaydet: async () => {},
  yedektenYukle: async () => ({ abonelikSayisi: 0, taksitSayisi: 0 }),
});

const ANAHTAR = "abonelikler-v1";
const TAKSIT_ANAHTAR = "taksitler-v1";
const PROFIL_ANAHTAR = "kullanici-profili-v1";
const KARSILAMA_ANAHTAR = "kullanici-karsilama-v1";
const BUTCE_ANAHTAR = "aylik-butce-limiti-v1";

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

  const ortakSayisi =
    typeof ham.ortakSayisi === "number" &&
    Number.isInteger(ham.ortakSayisi) &&
    ham.ortakSayisi >= 2 &&
    ham.ortakSayisi <= 20
      ? ham.ortakSayisi
      : 1;
  const temizKart =
    typeof ham.kartAdi === "string" && ham.kartAdi.trim().length > 0
      ? ham.kartAdi.trim()
      : undefined;

  return {
    id: String(ham.id ?? varsayilanZaman),
    ad: String(ham.ad ?? ""),
    plan: String(ham.plan ?? "Standart"),
    tutar: Number.isFinite(ham.tutar) ? (ham.tutar as number) : 0,
    birim: gecerliBirimMi(ham.birim) ? ham.birim : "TRY",
    ortakSayisi,
    kartAdi: temizKart,
    donduruldu: Boolean(ham.donduruldu),
    oncekiTutar:
      typeof ham.oncekiTutar === "number" && Number.isFinite(ham.oncekiTutar)
        ? ham.oncekiTutar
        : undefined,
    zamTarihi:
      typeof ham.zamTarihi === "number" && Number.isFinite(ham.zamTarihi)
        ? ham.zamTarihi
        : undefined,
    periyot,
    suresiz,
    kalanAy,
    baslangicTarihi: baslangic,
    denemeBitisTarihi: Number.isFinite(ham.denemeBitisTarihi)
      ? ham.denemeBitisTarihi
      : undefined,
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
    birim: gecerliBirimMi(ham.birim) ? ham.birim : "TRY",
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
  const [butceLimiti, setButceLimiti] = useState<number | null>(null);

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
      AsyncStorage.getItem(BUTCE_ANAHTAR),
    ])
      .then(([kayitliAd, karsilama, kayitliButce]) => {
        const temiz = kayitliAd?.trim() ?? "";
        if (temiz) {
          setProfilAdi(temiz);
          setKarsilamaTamam(true);
        } else if (karsilama === "1") {
          setKarsilamaTamam(true);
        }
        if (kayitliButce) {
          const sayi = Number(kayitliButce);
          if (Number.isFinite(sayi) && sayi > 0) {
            setButceLimiti(sayi);
          }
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

  const butceLimitiKaydet = async (limit: number | null) => {
    if (limit === null || !Number.isFinite(limit) || limit <= 0) {
      setButceLimiti(null);
      await AsyncStorage.removeItem(BUTCE_ANAHTAR).catch(() => {});
      return;
    }
    const yuvarlanmis = Math.round(limit * 100) / 100;
    setButceLimiti(yuvarlanmis);
    await AsyncStorage.setItem(BUTCE_ANAHTAR, String(yuvarlanmis)).catch(() => {});
  };

  const ekle = (a: YeniAbonelik) => {
    const simdi = Date.now();
    const buAy = new Date(simdi).getMonth();
    const ortak =
      typeof a.ortakSayisi === "number" && a.ortakSayisi >= 2 ? Math.min(20, Math.round(a.ortakSayisi)) : 1;
    const temizKart = a.kartAdi?.trim() ? a.kartAdi.trim() : undefined;
    const yeni: Abonelik = {
      id: `${simdi}-${Math.random().toString(36).slice(2, 6)}`,
      ad: a.ad.trim(),
      plan: a.plan.trim() || "Standart",
      tutar: a.tutar,
      birim: a.birim ?? "TRY",
      ortakSayisi: ortak,
      kartAdi: temizKart,
      donduruldu: Boolean(a.donduruldu),
      periyot: a.periyot,
      suresiz: a.suresiz,
      kalanAy: a.suresiz ? 12 : Math.max(1, a.kalanAy ?? 12),
      baslangicTarihi: simdi,
      denemeBitisTarihi: a.denemeBitisTarihi,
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
        const yeniBirim = yama.birim ?? mevcut.birim ?? "TRY";
        const ayniBirimVePeriyot =
          yeniBirim === mevcut.birim && yama.periyot === mevcut.periyot;
        const fiyatDegisti =
          ayniBirimVePeriyot &&
          mevcut.tutar > 0 &&
          yama.tutar > 0 &&
          Math.abs(yama.tutar - mevcut.tutar) >= 0.01;

        const ortak =
          typeof yama.ortakSayisi === "number" && yama.ortakSayisi >= 2
            ? Math.min(20, Math.round(yama.ortakSayisi))
            : 1;
        const temizKart = yama.kartAdi?.trim() ? yama.kartAdi.trim() : undefined;

        return {
          ...mevcut,
          ad: yama.ad.trim(),
          plan: yama.plan.trim() || "Standart",
          tutar: yama.tutar,
          birim: yeniBirim,
          ortakSayisi: ortak,
          kartAdi: temizKart,
          donduruldu:
            typeof yama.donduruldu === "boolean" ? yama.donduruldu : mevcut.donduruldu,
          oncekiTutar: fiyatDegisti
            ? mevcut.tutar
            : ayniBirimVePeriyot
              ? mevcut.oncekiTutar
              : undefined,
          zamTarihi: fiyatDegisti
            ? Date.now()
            : ayniBirimVePeriyot
              ? mevcut.zamTarihi
              : undefined,
          periyot: yama.periyot,
          suresiz: yama.suresiz,
          kalanAy: toplamSure,
          denemeBitisTarihi: yama.denemeBitisTarihi,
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

  const dondurDegistir = (id: string) => {
    setKayitlar((l) =>
      l.map((ab) => (ab.id === id ? { ...ab, donduruldu: !ab.donduruldu } : ab)),
    );
  };

  const yedektenYukle = async (veri: YedekYuklemeGirdisi) => {
    const simdiZaman = Date.now();
    const yeniAbonelikler = Array.isArray(veri.abonelikler)
      ? veri.abonelikler.map((a, idx) => normalizeAbonelik(a, simdiZaman + idx))
      : [];
    const yeniTaksitler = Array.isArray(veri.taksitler)
      ? veri.taksitler.map((t, idx) => normalizeTaksit(t, simdiZaman + idx))
      : [];

    setKayitlar(yeniAbonelikler);
    setTaksitler(yeniTaksitler);
    await Promise.all([
      AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeniAbonelikler)),
      AsyncStorage.setItem(TAKSIT_ANAHTAR, JSON.stringify(yeniTaksitler)),
    ]);

    if (typeof veri.profilAdi === "string" && veri.profilAdi.trim()) {
      const temiz = veri.profilAdi.trim();
      setProfilAdi(temiz);
      setKarsilamaTamam(true);
      await Promise.all([
        AsyncStorage.setItem(PROFIL_ANAHTAR, temiz),
        AsyncStorage.setItem(KARSILAMA_ANAHTAR, "1"),
      ]);
    }
    if (veri.butceLimiti !== undefined) {
      await butceLimitiKaydet(veri.butceLimiti);
    }

    return {
      abonelikSayisi: yeniAbonelikler.length,
      taksitSayisi: yeniTaksitler.length,
    };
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
      birim: t.birim ?? "TRY",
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
              birim: yama.birim ?? mevcut.birim ?? "TRY",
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
        butceLimiti,
        ekle,
        guncelle,
        dondurDegistir,
        sil,
        kaliciSil,
        taksitEkle,
        taksitGuncelle,
        taksitSil,
        taksitKaliciSil,
        profilAdiKaydet,
        butceLimitiKaydet,
        yedektenYukle,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useSubs = () => useContext(Ctx);

export function denemeDurumu(
  abonelik: Pick<Abonelik, "denemeBitisTarihi">,
  referans: Date = new Date(),
) {
  if (!abonelik.denemeBitisTarihi || !Number.isFinite(abonelik.denemeBitisTarihi)) {
    return { aktif: false, kalanGun: 0, bitisTarihi: null as Date | null };
  }
  const bugun = new Date(referans);
  bugun.setHours(0, 0, 0, 0);
  const bitis = new Date(abonelik.denemeBitisTarihi);
  bitis.setHours(0, 0, 0, 0);
  const farkGun = Math.round((bitis.getTime() - bugun.getTime()) / 86400000);
  if (farkGun < 0) {
    return { aktif: false, kalanGun: 0, bitisTarihi: bitis };
  }
  return { aktif: true, kalanGun: farkGun, bitisTarihi: bitis };
}

export function kisiBasiFaturaTutari(
  abonelik: Pick<Abonelik, "tutar"> & { ortakSayisi?: number },
) {
  const kisi =
    typeof abonelik.ortakSayisi === "number" && abonelik.ortakSayisi >= 2
      ? abonelik.ortakSayisi
      : 1;
  return abonelik.tutar / kisi;
}

export function fiyatDegisimBilgisi(
  abonelik: Pick<Abonelik, "tutar"> & { oncekiTutar?: number },
) {
  const onceki = abonelik.oncekiTutar;
  if (
    typeof onceki !== "number" ||
    !Number.isFinite(onceki) ||
    onceki <= 0 ||
    Math.abs(abonelik.tutar - onceki) < 0.01
  ) {
    return null;
  }
  const fark = abonelik.tutar - onceki;
  const yuzde = Math.round((fark / onceki) * 100);
  if (yuzde === 0) return null;
  return {
    onceki,
    fark,
    yuzde,
    arttiMi: fark > 0,
  };
}

export function aylikTutar(
  abonelik: Pick<Abonelik, "tutar" | "periyot" | "denemeBitisTarihi"> & {
    birim?: ParaBirimi;
    ortakSayisi?: number;
    donduruldu?: boolean;
  },
  hedefAy?: Date,
  hedefBirim?: ParaBirimi,
  kurlar: KurTablosu = VARSAYILAN_KURLAR,
) {
  const kontrolAyi = hedefAy ?? new Date();
  if (abonelik.donduruldu && ayIndeksi(kontrolAyi) >= ayIndeksi(new Date())) {
    return 0;
  }
  if (abonelik.denemeBitisTarihi && Number.isFinite(abonelik.denemeBitisTarihi)) {
    const bitis = new Date(abonelik.denemeBitisTarihi);
    // Seçili ayın tamamı ücretsiz deneme bitiş ayından önceyse o ay ödeme çekilmez (0)
    if (ayIndeksi(kontrolAyi) < ayIndeksi(bitis)) {
      return 0;
    }
  }
  const payTutar = kisiBasiFaturaTutari(abonelik);
  const hamAylik = abonelik.periyot === "yillik" ? payTutar / 12 : payTutar;
  const kaynakBirim = abonelik.birim ?? "TRY";
  if (!hedefBirim || kaynakBirim === hedefBirim) return hamAylik;
  return tutarCevir(hamAylik, kaynakBirim, hedefBirim, kurlar);
}

export function sonrakiOdemeTarihi(
  abonelik: Pick<Abonelik, "odemeGunu" | "baslangicTarihi"> & {
    periyot?: OdemePeriyodu;
    odemeAyi?: number;
    denemeBitisTarihi?: number;
  },
  bugunRef: Date = new Date(),
) {
  const bugun = new Date(bugunRef);
  bugun.setHours(0, 0, 0, 0);

  if (abonelik.denemeBitisTarihi && Number.isFinite(abonelik.denemeBitisTarihi)) {
    const denemeBitis = new Date(abonelik.denemeBitisTarihi);
    denemeBitis.setHours(0, 0, 0, 0);
    if (denemeBitis >= bugun) {
      return denemeBitis;
    }
  }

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
        denemeBitisTarihi?: number;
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

export function kalanEtiket(n: number, dil: DilKodu = "tr") {
  if (dil === "en") {
    if (n === 0) return "Today";
    if (n === 1) return "Tomorrow";
    return `In ${n} days`;
  }
  if (n === 0) return "Bugün";
  if (n === 1) return "Yarın";
  return `${n} gün sonra`;
}

export const para = (n: number, birim: ParaBirimi = "TRY") => paraFormatla(n, birim);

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

export function sureEtiketi(
  abonelik: Abonelik,
  referans: Date = new Date(),
  dil: DilKodu = "tr",
) {
  const kalan = kalanAySayisi(abonelik, referans);
  if (dil === "en") {
    if (kalan === null) return "Unlimited";
    if (kalan <= 1) return "Final mo";
    return `${kalan} mo left`;
  }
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

export function yillikTahmin(
  liste: Abonelik[],
  hedefBirim: ParaBirimi = "TRY",
  kurlar: KurTablosu = VARSAYILAN_KURLAR,
) {
  const buAy = ayIndeksi(new Date());
  return liste.reduce((toplam, abonelik) => {
    if (abonelik.donduruldu) return toplam;
    let aktifAy = 12;
    if (!abonelik.suresiz) {
      const baslangicAy = ayIndeksi(new Date(abonelikBaslangici(abonelik)));
      const bitisAyHaric = baslangicAy + abonelikSuresi(abonelik);
      aktifAy = Math.min(Math.max(bitisAyHaric - Math.max(baslangicAy, buAy), 0), 12);
    }
    const payTutar = kisiBasiFaturaTutari(abonelik);
    const hamYillik =
      abonelik.periyot === "yillik"
        ? aktifAy === 12
          ? payTutar
          : (payTutar / 12) * aktifAy
        : payTutar * aktifAy;
    const cevrilmis = tutarCevir(
      hamYillik,
      abonelik.birim ?? "TRY",
      hedefBirim,
      kurlar,
    );
    return toplam + cevrilmis;
  }, 0);
}
