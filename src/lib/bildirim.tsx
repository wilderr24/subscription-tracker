import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import { DilKodu, kartAdiCevir, planAdiCevir, useDil } from "./dil";
import {
  abonelikBuAyda,
  kisiBasiFaturaTutari,
  para,
  taksitBuAyda,
  taksitDurumu,
  useSubs,
} from "./store";

export type BildirimAyarlari = {
  acik: boolean;
  gunOnce: number; // ödemeden kaç gün önce haber verilsin (0 = ödeme günü)
  saat: number; // 0..23
  dakika: number; // 0..59
};

type Baglam = {
  ayarlar: BildirimAyarlari;
  ayarlarYuklendi: boolean;
  ayarlariDegistir: (yeni: Partial<BildirimAyarlari>) => Promise<boolean>;
  testGonder: () => Promise<boolean>;
};

const ANAHTAR = "bildirim-ayarlari-v1";
const KANAL = "odeme-hatirlatma";
const VARSAYILAN_SAAT = 9;
const VARSAYILAN_DAKIKA = 0;
const KAC_AY_ILERI = 12; // yıllık abonelikler de kapsansın diye 12 ay ileriye kadar taranır
const EN_FAZLA = 50; // telefonlar ~64 planlı bildirim sınırı koyar

const VARSAYILAN_AYARLAR: BildirimAyarlari = {
  acik: false,
  gunOnce: 1,
  saat: VARSAYILAN_SAAT,
  dakika: VARSAYILAN_DAKIKA,
};

const Ctx = createContext<Baglam>({
  ayarlar: VARSAYILAN_AYARLAR,
  ayarlarYuklendi: false,
  ayarlariDegistir: async () => false,
  testGonder: async () => false,
});

export function saatFormatla(saat: number, dakika: number) {
  return `${String(saat).padStart(2, "0")}:${String(dakika).padStart(2, "0")}`;
}

function ayarlariTemizle(ham: Partial<BildirimAyarlari>): BildirimAyarlari {
  const saat =
    typeof ham.saat === "number" && Number.isInteger(ham.saat) && ham.saat >= 0 && ham.saat <= 23
      ? ham.saat
      : VARSAYILAN_SAAT;
  const dakika =
    typeof ham.dakika === "number" &&
    Number.isInteger(ham.dakika) &&
    ham.dakika >= 0 &&
    ham.dakika <= 59
      ? ham.dakika
      : VARSAYILAN_DAKIKA;
  const gunOnce =
    typeof ham.gunOnce === "number" && Number.isInteger(ham.gunOnce) && ham.gunOnce >= 0
      ? ham.gunOnce
      : 1;
  return {
    acik: Boolean(ham.acik),
    gunOnce,
    saat,
    dakika,
  };
}

// Uygulama açıkken de bildirim görünsün
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function kanalHazirla() {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(KANAL, {
      name: "Ödeme hatırlatmaları",
      importance: Notifications.AndroidImportance.HIGH,
    });
  } catch (hata) {
    console.warn("Bildirim kanalı oluşturulamadı:", hata);
  }
}

async function izinVarMi(iste: boolean) {
  await kanalHazirla();
  const mevcut = await Notifications.getPermissionsAsync();
  if (mevcut.granted) return true;
  if (!iste) return false;
  const sonuc = await Notifications.requestPermissionsAsync();
  return sonuc.granted;
}

function gunEtiketi(gunOnce: number, dil: DilKodu) {
  if (dil === "en") {
    if (gunOnce === 0) return "today";
    if (gunOnce === 1) return "tomorrow";
    return `in ${gunOnce} days`;
  }
  if (gunOnce === 0) return "bugün";
  if (gunOnce === 1) return "yarın";
  return `${gunOnce} gün sonra`;
}

export function BildirimProvider({ children }: { children: ReactNode }) {
  const { tumKayitlar, tumTaksitler } = useSubs();
  const { dil } = useDil();
  const [ayarlar, setAyarlar] = useState<BildirimAyarlari>(VARSAYILAN_AYARLAR);
  const [ayarlarYuklendi, setAyarlarYuklendi] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR)
      .then((v) => {
        if (!v) return;
        setAyarlar(ayarlariTemizle(JSON.parse(v)));
      })
      .catch(() => {})
      .finally(() => setAyarlarYuklendi(true));
  }, []);

  // Abonelikler, taksitler ya da ayarlar değişince tüm hatırlatıcıları baştan kurar
  useEffect(() => {
    if (!ayarlarYuklendi) return;
    let iptal = false;

    async function planla() {
      try {
        await Notifications.cancelAllScheduledNotificationsAsync();
        if (!ayarlar.acik) return;
        if (!(await izinVarMi(false))) return;

        const simdi = new Date();
        const adaylar: { tarih: Date; baslik: string; govde: string }[] = [];

        for (const abonelik of tumKayitlar) {
          if (abonelik.silinmeTarihi || abonelik.donduruldu) continue;
          const payTutar = kisiBasiFaturaTutari(abonelik);
          const ortakEk =
            (abonelik.ortakSayisi ?? 1) >= 2
              ? dil === "en"
                ? ` · 1/${abonelik.ortakSayisi} share`
                : ` · 1/${abonelik.ortakSayisi} payın`
              : "";

          // Ücretsiz deneme bitişi için özel iptal/çekim uyarıları (2 gün ve 1 gün önce + bitiş günü)
          if (abonelik.denemeBitisTarihi && Number.isFinite(abonelik.denemeBitisTarihi)) {
            const bitis = new Date(abonelik.denemeBitisTarihi);
            const uyariGunleri = Array.from(new Set([2, 1, 0, ayarlar.gunOnce]));
            for (const gOnce of uyariGunleri) {
              const uyariZamani = new Date(
                bitis.getFullYear(),
                bitis.getMonth(),
                bitis.getDate() - gOnce,
                ayarlar.saat,
                ayarlar.dakika,
                0,
              );
              if (uyariZamani.getTime() <= simdi.getTime()) continue;
              adaylar.push({
                tarih: uyariZamani,
                baslik:
                  dil === "en"
                    ? `⏳ ${abonelik.ad} free trial ends ${gunEtiketi(gOnce, dil)}`
                    : `⏳ ${abonelik.ad} denemesi ${gunEtiketi(gOnce, dil)} bitiyor`,
                govde:
                  dil === "en"
                    ? `Cancel before renewal if you don't want to be charged ${para(payTutar, abonelik.birim)}.`
                    : `Devam etmeyeceksen ${para(payTutar, abonelik.birim)} çekilmeden iptal etmeyi unutma.`,
              });
            }
          }

          const yillikOdemeAyi =
            abonelik.odemeAyi ?? new Date(abonelik.baslangicTarihi).getMonth();
          for (let k = 0; k <= KAC_AY_ILERI; k++) {
            const ayBasi = new Date(simdi.getFullYear(), simdi.getMonth() + k, 1);
            if (!abonelikBuAyda(abonelik, ayBasi)) continue;
            if (abonelik.periyot === "yillik" && ayBasi.getMonth() !== yillikOdemeAyi) continue;
            const aydakiGunSayisi = new Date(
              ayBasi.getFullYear(),
              ayBasi.getMonth() + 1,
              0,
            ).getDate();
            const odeme = new Date(
              ayBasi.getFullYear(),
              ayBasi.getMonth(),
              Math.min(abonelik.odemeGunu, aydakiGunSayisi),
            );
            // Ücretsiz deneme süresi bitmeden önceki normal aylık ödeme tarihlerini atla
            if (
              abonelik.denemeBitisTarihi &&
              odeme.getTime() <= abonelik.denemeBitisTarihi
            ) {
              continue;
            }
            const bildirimZamani = new Date(
              odeme.getFullYear(),
              odeme.getMonth(),
              odeme.getDate() - ayarlar.gunOnce,
              ayarlar.saat,
              ayarlar.dakika,
              0,
            );
            if (bildirimZamani.getTime() <= simdi.getTime()) continue;
            const periyotEtiketi =
              dil === "en"
                ? abonelik.periyot === "yillik"
                  ? "Yearly"
                  : "Monthly"
                : abonelik.periyot === "yillik"
                  ? "Yıllık"
                  : "Aylık";
            adaylar.push({
              tarih: bildirimZamani,
              baslik:
                dil === "en"
                  ? `${abonelik.ad} payment ${gunEtiketi(ayarlar.gunOnce, dil)}`
                  : `${abonelik.ad} ödemesi ${gunEtiketi(ayarlar.gunOnce, dil)}`,
              govde: `${para(payTutar, abonelik.birim)} (${periyotEtiketi})${ortakEk} · ${planAdiCevir(abonelik.plan, dil)}`,
            });
          }
        }

        for (const taksit of tumTaksitler) {
          if (taksit.silinmeTarihi) continue;
          for (let k = 0; k <= KAC_AY_ILERI; k++) {
            const ayBasi = new Date(simdi.getFullYear(), simdi.getMonth() + k, 1);
            if (!taksitBuAyda(taksit, ayBasi)) continue;
            const aydakiGunSayisi = new Date(
              ayBasi.getFullYear(),
              ayBasi.getMonth() + 1,
              0,
            ).getDate();
            const odeme = new Date(
              ayBasi.getFullYear(),
              ayBasi.getMonth(),
              Math.min(taksit.odemeGunu, aydakiGunSayisi),
            );
            const bildirimZamani = new Date(
              odeme.getFullYear(),
              odeme.getMonth(),
              odeme.getDate() - ayarlar.gunOnce,
              ayarlar.saat,
              ayarlar.dakika,
              0,
            );
            if (bildirimZamani.getTime() <= simdi.getTime()) continue;
            const durum = taksitDurumu(taksit, ayBasi);
            adaylar.push({
              tarih: bildirimZamani,
              baslik:
                dil === "en"
                  ? `${taksit.ad} installment ${gunEtiketi(ayarlar.gunOnce, dil)}`
                  : `${taksit.ad} taksiti ${gunEtiketi(ayarlar.gunOnce, dil)}`,
              govde:
                dil === "en"
                  ? `${para(taksit.aylikTutar, taksit.birim)} · ${durum.kacinci}/${durum.toplam} installment · ${kartAdiCevir(taksit.kartAdi, dil)}`
                  : `${para(taksit.aylikTutar, taksit.birim)} · ${durum.kacinci}/${durum.toplam}. taksit · ${taksit.kartAdi}`,
            });
          }
        }

        adaylar.sort((a, b) => a.tarih.getTime() - b.tarih.getTime());
        for (const aday of adaylar.slice(0, EN_FAZLA)) {
          if (iptal) return;
          await Notifications.scheduleNotificationAsync({
            content: { title: aday.baslik, body: aday.govde },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: aday.tarih,
              channelId: KANAL,
            },
          });
        }
      } catch (hata) {
        console.warn("Hatırlatıcılar kurulamadı:", hata);
      }
    }

    planla();
    return () => {
      iptal = true;
    };
  }, [tumKayitlar, tumTaksitler, ayarlar, ayarlarYuklendi, dil]);

  const ayarlariDegistir = async (yeni: Partial<BildirimAyarlari>) => {
    const birlesik = ayarlariTemizle({ ...ayarlar, ...yeni });
    if (birlesik.acik && !(await izinVarMi(true))) {
      return false;
    }
    setAyarlar(birlesik);
    await AsyncStorage.setItem(ANAHTAR, JSON.stringify(birlesik)).catch(() => {});
    return true;
  };

  const testGonder = async () => {
    if (!(await izinVarMi(true))) return false;
    const saatStr = saatFormatla(ayarlar.saat, ayarlar.dakika);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: dil === "en" ? "Test notification" : "Test bildirimi",
        body:
          dil === "en"
            ? `Reminders are active for ${saatStr} 🎉`
            : `Hatırlatıcılar ${saatStr} saati için aktif 🎉`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        channelId: KANAL,
      },
    });
    return true;
  };

  return (
    <Ctx.Provider value={{ ayarlar, ayarlarYuklendi, ayarlariDegistir, testGonder }}>
      {children}
    </Ctx.Provider>
  );
}

export const useBildirim = () => useContext(Ctx);
