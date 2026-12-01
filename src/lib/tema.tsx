import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SystemUI from "expo-system-ui";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme, ViewStyle } from "react-native";

export type TemaTercihi = "acik" | "koyu" | "sistem";

export type RenkPaleti = {
  bg: string;
  kart: string;
  girdi: string;
  gece: string;
  geceAcik: string;
  taksitHero: string;
  ana: string;
  anaAcik: string;
  taksit: string;
  taksitAcik: string;
  turuncu: string;
  turuncuAcik: string;
  mavi: string;
  maviAcik: string;
  yazi: string;
  soluk: string;
  cizgi: string;
  kirmizi: string;
  kirmiziAcik: string;
  yesil: string;
  yesilAcik: string;
  modalArka: string;
  giderBg: string;
};

export const ACIK_RENKLER: RenkPaleti = {
  bg: "#F2F4FA",
  kart: "#FFFFFF",
  girdi: "#F2F4FA",
  gece: "#18163A",
  geceAcik: "#262356",
  taksitHero: "#0F3D3E",
  ana: "#6C5CE7",
  anaAcik: "#EEECFD",
  taksit: "#0D9488",
  taksitAcik: "#E6F7F5",
  turuncu: "#F59E0B",
  turuncuAcik: "#FEF3C7",
  mavi: "#3B82F6",
  maviAcik: "#E8F1FF",
  yazi: "#151726",
  soluk: "#7B809A",
  cizgi: "#E8ECF5",
  kirmizi: "#EF4444",
  kirmiziAcik: "#FEE2E2",
  yesil: "#10B981",
  yesilAcik: "#D1FAE5",
  modalArka: "rgba(21, 23, 38, 0.45)",
  giderBg: "#EAF3FC",
};

export const KOYU_RENKLER: RenkPaleti = {
  bg: "#0B0E18",
  kart: "#141929",
  girdi: "#1C2338",
  gece: "#1B1849",
  geceAcik: "#282466",
  taksitHero: "#0D3538",
  ana: "#8577FA",
  anaAcik: "rgba(133, 119, 250, 0.16)",
  taksit: "#2DD4BF",
  taksitAcik: "rgba(45, 212, 191, 0.15)",
  turuncu: "#FBBF24",
  turuncuAcik: "rgba(251, 191, 36, 0.15)",
  mavi: "#60A5FA",
  maviAcik: "rgba(96, 165, 250, 0.15)",
  yazi: "#F1F5F9",
  soluk: "#94A3B8",
  cizgi: "#222A42",
  kirmizi: "#F87171",
  kirmiziAcik: "rgba(248, 113, 113, 0.16)",
  yesil: "#34D399",
  yesilAcik: "rgba(52, 211, 153, 0.16)",
  modalArka: "rgba(4, 6, 14, 0.72)",
  giderBg: "#08101E",
};

const ACIK_GOLGE: ViewStyle = {
  shadowColor: "#151726",
  shadowOpacity: 0.06,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 5 },
  elevation: 3,
};

const KOYU_GOLGE: ViewStyle = {
  shadowColor: "#000000",
  shadowOpacity: 0.28,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 4,
};

const ACIK_BUYUK_GOLGE: ViewStyle = {
  shadowColor: "#18163A",
  shadowOpacity: 0.16,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 10 },
  elevation: 8,
};

const KOYU_BUYUK_GOLGE: ViewStyle = {
  shadowColor: "#000000",
  shadowOpacity: 0.45,
  shadowRadius: 22,
  shadowOffset: { width: 0, height: 10 },
  elevation: 9,
};

const TEMA_ANAHTAR = "uygulama-tema-v1";

type TemaBaglami = {
  tercih: TemaTercihi;
  koyuMu: boolean;
  R: RenkPaleti;
  golge: ViewStyle;
  buyukGolge: ViewStyle;
  tercihDegistir: (yeni: TemaTercihi) => Promise<void>;
};

const Ctx = createContext<TemaBaglami>({
  tercih: "acik",
  koyuMu: false,
  R: ACIK_RENKLER,
  golge: ACIK_GOLGE,
  buyukGolge: ACIK_BUYUK_GOLGE,
  tercihDegistir: async () => {},
});

export function TemaProvider({ children }: { children: ReactNode }) {
  const sistemSemasi = useColorScheme();
  const [tercih, setTercih] = useState<TemaTercihi>("acik");

  useEffect(() => {
    AsyncStorage.getItem(TEMA_ANAHTAR)
      .then((kayit) => {
        if (kayit === "acik" || kayit === "koyu" || kayit === "sistem") {
          setTercih(kayit);
        }
      })
      .catch(() => {});
  }, []);

  const koyuMu = tercih === "koyu" || (tercih === "sistem" && sistemSemasi === "dark");
  const R = koyuMu ? KOYU_RENKLER : ACIK_RENKLER;
  const golge = koyuMu ? KOYU_GOLGE : ACIK_GOLGE;
  const buyukGolge = koyuMu ? KOYU_BUYUK_GOLGE : ACIK_BUYUK_GOLGE;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(R.bg).catch(() => {});
  }, [R.bg]);

  const tercihDegistir = async (yeni: TemaTercihi) => {
    setTercih(yeni);
    await AsyncStorage.setItem(TEMA_ANAHTAR, yeni).catch(() => {});
  };

  const deger = useMemo(
    () => ({ tercih, koyuMu, R, golge, buyukGolge, tercihDegistir }),
    [tercih, koyuMu, R, golge, buyukGolge],
  );

  return <Ctx.Provider value={deger}>{children}</Ctx.Provider>;
}

export const useTema = () => useContext(Ctx);

// Geriye dönük sabit referans gereken yerler için varsayılanlar
export const R = ACIK_RENKLER;
export const golge = ACIK_GOLGE;
export const buyukGolge = ACIK_BUYUK_GOLGE;
