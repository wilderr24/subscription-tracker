import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, Platform } from "react-native";
import { useDil } from "./dil";

const KILIT_ANAHTAR = "uygulama-kilidi-v1";
const ARKA_PLAN_SURESI_MS = 20000;

type KilitDegistirSonucu = {
  basarili: boolean;
  sebep?: "donanim_yok" | "iptal";
};

type KilitBaglami = {
  kilitAcik: boolean;
  kilitli: boolean;
  yuklendi: boolean;
  destekleniyor: boolean;
  dogrulaniyor: boolean;
  kilidiAc: () => Promise<boolean>;
  kilitTercihiDegistir: (yeni: boolean) => Promise<KilitDegistirSonucu>;
};

const Ctx = createContext<KilitBaglami>({
  kilitAcik: false,
  kilitli: false,
  yuklendi: false,
  destekleniyor: false,
  dogrulaniyor: false,
  kilidiAc: async () => true,
  kilitTercihiDegistir: async () => ({ basarili: false }),
});

export function KilitProvider({ children }: { children: ReactNode }) {
  const { dil } = useDil();
  const en = dil === "en";

  const [kilitAcik, setKilitAcik] = useState(false);
  const [kilitli, setKilitli] = useState(false);
  const [yuklendi, setYuklendi] = useState(false);
  const [destekleniyor, setDestekleniyor] = useState(false);
  const [dogrulaniyor, setDogrulaniyor] = useState(false);

  const dogrulaniyorRef = useRef(false);
  const arkaPlanZamaniRef = useRef<number | null>(null);

  const donanimKontrol = useCallback(async () => {
    if (Platform.OS === "web") return false;
    try {
      const [donanimVar, kayitVar] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
      ]);
      return donanimVar && kayitVar;
    } catch {
      return false;
    }
  }, []);

  const kilidiAc = useCallback(async () => {
    if (dogrulaniyorRef.current) return false;
    dogrulaniyorRef.current = true;
    setDogrulaniyor(true);
    try {
      const uygun = await donanimKontrol();
      if (!uygun) {
        setKilitli(false);
        return true;
      }
      const sonuc = await LocalAuthentication.authenticateAsync({
        promptMessage: en
          ? "Unlock Subscription & Installment Tracker"
          : "Abonelik & Taksit kilidini aç",
        cancelLabel: en ? "Cancel" : "Vazgeç",
        disableDeviceFallback: false,
      });
      if (sonuc.success) {
        setKilitli(false);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      dogrulaniyorRef.current = false;
      setDogrulaniyor(false);
    }
  }, [donanimKontrol, en]);

  useEffect(() => {
    let iptal = false;
    Promise.all([AsyncStorage.getItem(KILIT_ANAHTAR), donanimKontrol()])
      .then(([kayit, uygun]) => {
        if (iptal) return;
        setDestekleniyor(uygun);
        if (kayit === "1" && uygun) {
          setKilitAcik(true);
          setKilitli(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!iptal) setYuklendi(true);
      });

    return () => {
      iptal = true;
    };
  }, [donanimKontrol]);

  useEffect(() => {
    if (!kilitAcik) return;
    const abonelik = AppState.addEventListener("change", (durum) => {
      if (durum === "background") {
        if (!dogrulaniyorRef.current) {
          arkaPlanZamaniRef.current = Date.now();
        }
      } else if (durum === "active") {
        const gecmis = arkaPlanZamaniRef.current;
        arkaPlanZamaniRef.current = null;
        if (gecmis && Date.now() - gecmis >= ARKA_PLAN_SURESI_MS) {
          setKilitli(true);
        }
      }
    });
    return () => abonelik.remove();
  }, [kilitAcik]);

  const kilitTercihiDegistir = useCallback(
    async (yeni: boolean): Promise<KilitDegistirSonucu> => {
      const uygun = await donanimKontrol();
      setDestekleniyor(uygun);

      if (yeni && !uygun) {
        return { basarili: false, sebep: "donanim_yok" };
      }

      if (uygun) {
        dogrulaniyorRef.current = true;
        setDogrulaniyor(true);
        try {
          const dogrulama = await LocalAuthentication.authenticateAsync({
            promptMessage: yeni
              ? en
                ? "Verify identity to enable App Lock"
                : "Uygulama kilidini açmak için doğrula"
              : en
                ? "Verify identity to disable App Lock"
                : "Uygulama kilidini kapatmak için doğrula",
            cancelLabel: en ? "Cancel" : "Vazgeç",
            disableDeviceFallback: false,
          });
          if (!dogrulama.success) {
            return { basarili: false, sebep: "iptal" };
          }
        } finally {
          dogrulaniyorRef.current = false;
          setDogrulaniyor(false);
        }
      }

      setKilitAcik(yeni);
      setKilitli(false);
      await AsyncStorage.setItem(KILIT_ANAHTAR, yeni ? "1" : "0").catch(() => {});
      return { basarili: true };
    },
    [donanimKontrol, en],
  );

  const deger = useMemo(
    () => ({
      kilitAcik,
      kilitli,
      yuklendi,
      destekleniyor,
      dogrulaniyor,
      kilidiAc,
      kilitTercihiDegistir,
    }),
    [kilitAcik, kilitli, yuklendi, destekleniyor, dogrulaniyor, kilidiAc, kilitTercihiDegistir],
  );

  return <Ctx.Provider value={deger}>{children}</Ctx.Provider>;
}

export const useKilit = () => useContext(Ctx);
