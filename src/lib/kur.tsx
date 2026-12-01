import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type ParaBirimi = "TRY" | "USD" | "EUR" | "GBP";

export const PARA_BIRIMLERI: {
  kod: ParaBirimi;
  sembol: string;
  etiketTr: string;
  etiketEn: string;
}[] = [
  { kod: "TRY", sembol: "₺", etiketTr: "Türk Lirası", etiketEn: "Turkish Lira" },
  { kod: "EUR", sembol: "€", etiketTr: "Euro", etiketEn: "Euro" },
  { kod: "USD", sembol: "$", etiketTr: "ABD Doları", etiketEn: "US Dollar" },
  { kod: "GBP", sembol: "£", etiketTr: "İngiliz Sterlini", etiketEn: "British Pound" },
];

export const BIRIM_SEMBOL: Record<ParaBirimi, string> = {
  TRY: "₺",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

// 1 birim dövizin TL (TRY) karşılığı
export type KurTablosu = Record<ParaBirimi, number>;

export const VARSAYILAN_KURLAR: KurTablosu = {
  TRY: 1,
  USD: 50.74,
  EUR: 54.35,
  GBP: 64.25,
};

const ANA_BIRIM_ANAHTAR = "ana-para-birimi-v1";
const KURLAR_ANAHTAR = "doviz-kurlari-v1";
const ZAMAN_ASIMI_MS = 8000;

export function gecerliBirimMi(deger: unknown): deger is ParaBirimi {
  return deger === "TRY" || deger === "USD" || deger === "EUR" || deger === "GBP";
}

export function paraFormatla(n: number, birim: ParaBirimi = "TRY") {
  const guvenli = Number.isFinite(n) ? n : 0;
  const formatli = guvenli.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatli} ${BIRIM_SEMBOL[birim]}`;
}

export function tutarCevir(
  tutar: number,
  kaynak: ParaBirimi = "TRY",
  hedef: ParaBirimi = "TRY",
  kurlar: KurTablosu = VARSAYILAN_KURLAR,
) {
  if (!Number.isFinite(tutar)) return 0;
  if (kaynak === hedef) return tutar;
  const kaynakTl = tutar * (kurlar[kaynak] || 1);
  const hedefKuru = kurlar[hedef] || 1;
  return kaynakTl / hedefKuru;
}

type KayitliKurVerisi = {
  kurlar: KurTablosu;
  guncellemeZamani: number;
};

type KurBaglami = {
  anaBirim: ParaBirimi;
  kurlar: KurTablosu;
  kaynak: "internet" | "onbellek" | "varsayilan";
  yukleniyor: boolean;
  anaBirimDegistir: (yeni: ParaBirimi) => Promise<void>;
  kurlariYenile: () => Promise<void>;
  cevir: (tutar: number, kaynak?: ParaBirimi, hedef?: ParaBirimi) => number;
  anaPara: (tutar: number, kaynak?: ParaBirimi) => string;
};

const Ctx = createContext<KurBaglami>({
  anaBirim: "TRY",
  kurlar: VARSAYILAN_KURLAR,
  kaynak: "varsayilan",
  yukleniyor: false,
  anaBirimDegistir: async () => {},
  kurlariYenile: async () => {},
  cevir: (tutar) => tutar,
  anaPara: (tutar) => paraFormatla(tutar, "TRY"),
});

function kurlarGecerliMi(k: any): k is KurTablosu {
  return (
    k &&
    typeof k === "object" &&
    k.TRY === 1 &&
    typeof k.USD === "number" &&
    Number.isFinite(k.USD) &&
    k.USD > 5 &&
    typeof k.EUR === "number" &&
    Number.isFinite(k.EUR) &&
    k.EUR > 5 &&
    typeof k.GBP === "number" &&
    Number.isFinite(k.GBP) &&
    k.GBP > 5
  );
}

export function KurProvider({ children }: { children: ReactNode }) {
  const [anaBirim, setAnaBirim] = useState<ParaBirimi>("TRY");
  const [kurlar, setKurlar] = useState<KurTablosu>(VARSAYILAN_KURLAR);
  const [kaynak, setKaynak] = useState<KurBaglami["kaynak"]>("varsayilan");
  const [yukleniyor, setYukleniyor] = useState(true);

  const kurlariYenile = useCallback(async () => {
    setYukleniyor(true);
    const kontrol = new AbortController();
    const zamanlayici = setTimeout(() => kontrol.abort(), ZAMAN_ASIMI_MS);
    try {
      const yanit = await fetch("https://open.er-api.com/v6/latest/USD", {
        signal: kontrol.signal,
      });
      if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
      const veri = await yanit.json();
      const r = veri?.rates;
      if (!r || typeof r.TRY !== "number" || typeof r.EUR !== "number" || typeof r.GBP !== "number") {
        throw new Error("Geçersiz kur verisi");
      }
      const yeniKurlar: KurTablosu = {
        TRY: 1,
        USD: Number(r.TRY.toFixed(4)),
        EUR: Number((r.TRY / r.EUR).toFixed(4)),
        GBP: Number((r.TRY / r.GBP).toFixed(4)),
      };
      if (!kurlarGecerliMi(yeniKurlar)) throw new Error("Kur sınır dışı");
      setKurlar(yeniKurlar);
      setKaynak("internet");
      const paket: KayitliKurVerisi = {
        kurlar: yeniKurlar,
        guncellemeZamani: Date.now(),
      };
      AsyncStorage.setItem(KURLAR_ANAHTAR, JSON.stringify(paket)).catch(() => {});
    } catch {
      // Çevrimdışıysa kayıtlı veya varsayılan kurlar kullanılmaya devam eder
    } finally {
      clearTimeout(zamanlayici);
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    let iptal = false;
    Promise.all([
      AsyncStorage.getItem(ANA_BIRIM_ANAHTAR),
      AsyncStorage.getItem(KURLAR_ANAHTAR),
    ])
      .then(([kayitliBirim, kayitliKur]) => {
        if (iptal) return;
        if (gecerliBirimMi(kayitliBirim)) {
          setAnaBirim(kayitliBirim);
        }
        if (kayitliKur) {
          const cozulmus = JSON.parse(kayitliKur);
          if (kurlarGecerliMi(cozulmus?.kurlar)) {
            setKurlar(cozulmus.kurlar);
            setKaynak("onbellek");
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!iptal) kurlariYenile();
      });

    return () => {
      iptal = true;
    };
  }, [kurlariYenile]);

  const anaBirimDegistir = useCallback(async (yeni: ParaBirimi) => {
    setAnaBirim(yeni);
    await AsyncStorage.setItem(ANA_BIRIM_ANAHTAR, yeni).catch(() => {});
  }, []);

  const cevir = useCallback(
    (tutar: number, kaynakBirim: ParaBirimi = "TRY", hedefBirim?: ParaBirimi) =>
      tutarCevir(tutar, kaynakBirim, hedefBirim ?? anaBirim, kurlar),
    [anaBirim, kurlar],
  );

  const anaPara = useCallback(
    (tutar: number, kaynakBirim?: ParaBirimi) => {
      const hedef = anaBirim;
      const donusen = kaynakBirim ? tutarCevir(tutar, kaynakBirim, hedef, kurlar) : tutar;
      return paraFormatla(donusen, hedef);
    },
    [anaBirim, kurlar],
  );

  const deger = useMemo(
    () => ({
      anaBirim,
      kurlar,
      kaynak,
      yukleniyor,
      anaBirimDegistir,
      kurlariYenile,
      cevir,
      anaPara,
    }),
    [anaBirim, kurlar, kaynak, yukleniyor, anaBirimDegistir, kurlariYenile, cevir, anaPara],
  );

  return <Ctx.Provider value={deger}>{children}</Ctx.Provider>;
}

export const useKur = () => useContext(Ctx);
