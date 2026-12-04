import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { AYLAR_AD, kartAdiCevir, planAdiCevir, useDil } from "../lib/dil";
import { ParaBirimi, useKur } from "../lib/kur";
import {
  Abonelik,
  kisiBasiFaturaTutari,
  para,
  Taksit,
  taksitDurumu,
  taksitKategoriTemasi,
} from "../lib/store";
import { RenkPaleti, useTema } from "../lib/tema";
import Logo from "./logo";

const HAFTA_GUNLERI_TR = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const HAFTA_GUNLERI_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type GunOdemesi =
  | {
      id: string;
      tur: "abonelik";
      denemeBitis: boolean;
      ad: string;
      alt: string;
      tutar: number;
      birim: ParaBirimi;
      renk: string;
      gorsel?: string;
    }
  | {
      id: string;
      tur: "taksit";
      ad: string;
      alt: string;
      tutar: number;
      birim: ParaBirimi;
      renk: string;
      ikon: ReturnType<typeof taksitKategoriTemasi>["ikon"];
    };

export default function AcilirOdemeTakvimi({
  seciliAy,
  abonelikler,
  taksitler,
  ikincilRenk,
  vurguMetin,
}: {
  seciliAy: Date;
  abonelikler: Abonelik[];
  taksitler: Taksit[];
  ikincilRenk: string;
  vurguMetin: string;
}) {
  const { R, koyuMu } = useTema();
  const { dil } = useDil();
  const { anaBirim, cevir } = useKur();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, koyuMu), [R, koyuMu]);

  const [acik, setAcik] = useState(false);
  const animOran = useSharedValue(0);
  const yukseklikSV = useSharedValue(0);

  const yil = seciliAy.getFullYear();
  const ayNo = seciliAy.getMonth();
  const aydakiGunSayisi = new Date(yil, ayNo + 1, 0).getDate();

  // Pazartesi = 0 .. Pazar = 6 ofseti
  const ilkGunHaftaIndeksi = (new Date(yil, ayNo, 1).getDay() + 6) % 7;

  const gunHaritasi = useMemo(() => {
    const harita: Record<number, GunOdemesi[]> = {};
    const ekle = (gun: number, kayit: GunOdemesi) => {
      if (!harita[gun]) harita[gun] = [];
      harita[gun].push(kayit);
    };

    abonelikler.forEach((ab) => {
      if (ab.donduruldu) return;
      const payTutar = kisiBasiFaturaTutari(ab);
      const ortakNot =
        (ab.ortakSayisi ?? 1) >= 2
          ? en
            ? ` · 1/${ab.ortakSayisi} share`
            : ` · 1/${ab.ortakSayisi} pay`
          : "";
      // Deneme bitişi bu aydaysa o günü işaretle
      if (ab.denemeBitisTarihi && Number.isFinite(ab.denemeBitisTarihi)) {
        const bitis = new Date(ab.denemeBitisTarihi);
        if (bitis.getFullYear() === yil && bitis.getMonth() === ayNo) {
          ekle(bitis.getDate(), {
            id: `ab-deneme-${ab.id}`,
            tur: "abonelik",
            denemeBitis: true,
            ad: ab.ad,
            alt:
              (en ? "Free trial ends · First charge" : "Deneme bitişi · İlk çekim") +
              ortakNot,
            tutar: payTutar,
            birim: ab.birim,
            renk: "#F59E0B",
            gorsel: ab.gorsel,
          });
          return;
        }
        // Deneme bitişi gelecek bir aydaysa bu ay çekim yok
        const buAySonu = new Date(yil, ayNo, aydakiGunSayisi, 23, 59, 59);
        if (bitis > buAySonu) {
          return;
        }
      }

      if (ab.periyot === "yillik") {
        const yillikAy = ab.odemeAyi ?? new Date(ab.baslangicTarihi).getMonth();
        if (yillikAy !== ayNo) return;
      }

      const gun = Math.min(ab.odemeGunu, aydakiGunSayisi);
      ekle(gun, {
        id: `ab-${ab.id}`,
        tur: "abonelik",
        denemeBitis: false,
        ad: ab.ad,
        alt: planAdiCevir(ab.plan, dil) + ortakNot,
        tutar: payTutar,
        birim: ab.birim,
        renk: ab.renk,
        gorsel: ab.gorsel,
      });
    });

    taksitler.forEach((tk) => {
      const gun = Math.min(tk.odemeGunu, aydakiGunSayisi);
      const d = taksitDurumu(tk, seciliAy);
      const katTema = taksitKategoriTemasi(tk.kategori, koyuMu);
      ekle(gun, {
        id: `tk-${tk.id}`,
        tur: "taksit",
        ad: tk.ad,
        alt: en
          ? `${kartAdiCevir(tk.kartAdi, dil)} · ${d.kacinci}/${d.toplam}`
          : `${tk.kartAdi} · ${d.kacinci}/${d.toplam}. taksit`,
        tutar: tk.aylikTutar,
        birim: tk.birim,
        renk: katTema.renk,
        ikon: katTema.ikon,
      });
    });

    return harita;
  }, [abonelikler, taksitler, yil, ayNo, aydakiGunSayisi, seciliAy, dil, en, koyuMu]);

  const doluGunler = useMemo(
    () =>
      Object.keys(gunHaritasi)
        .map(Number)
        .sort((a, b) => a - b),
    [gunHaritasi],
  );

  const [seciliGun, setSeciliGun] = useState<number>(() => {
    const simdi = new Date();
    if (simdi.getFullYear() === yil && simdi.getMonth() === ayNo) {
      return simdi.getDate();
    }
    return 1;
  });

  useEffect(() => {
    const simdi = new Date();
    const buAyMi = simdi.getFullYear() === yil && simdi.getMonth() === ayNo;
    if (buAyMi) {
      const siradakiDolu = doluGunler.find((g) => g >= simdi.getDate());
      setSeciliGun(siradakiDolu ?? simdi.getDate());
    } else {
      setSeciliGun(doluGunler[0] ?? 1);
    }
  }, [yil, ayNo, doluGunler]);

  function acKapat() {
    const yeni = !acik;
    setAcik(yeni);
    animOran.value = withTiming(yeni ? 1 : 0, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
  }

  function icerikOlc(e: LayoutChangeEvent) {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && Math.abs(h - yukseklikSV.value) > 1) {
      if (yukseklikSV.value === 0 || !acik) {
        yukseklikSV.value = h;
      } else {
        yukseklikSV.value = withTiming(h, {
          duration: 180,
          easing: Easing.out(Easing.cubic),
        });
      }
    }
  }

  const acilirStil = useAnimatedStyle(() => ({
    height: animOran.value * yukseklikSV.value,
    opacity: animOran.value,
  }));

  const hucreler: (number | null)[] = [];
  for (let i = 0; i < ilkGunHaftaIndeksi; i++) hucreler.push(null);
  for (let g = 1; g <= aydakiGunSayisi; g++) hucreler.push(g);
  while (hucreler.length % 7 !== 0) hucreler.push(null);

  const haftalar: (number | null)[][] = [];
  for (let i = 0; i < hucreler.length; i += 7) {
    haftalar.push(hucreler.slice(i, i + 7));
  }

  const simdi = new Date();
  const bugunNo =
    simdi.getFullYear() === yil && simdi.getMonth() === ayNo ? simdi.getDate() : -1;

  const seciliGunOdemeleri = gunHaritasi[seciliGun] ?? [];
  const seciliGunToplami = seciliGunOdemeleri.reduce(
    (t, o) => t + cevir(o.tutar, o.birim),
    0,
  );
  const haftaBasliklari = en ? HAFTA_GUNLERI_EN : HAFTA_GUNLERI_TR;

  return (
    <View style={s.disKap}>
      {/* Düz kalın çizgi çekmece barı */}
      <Pressable
        onPress={acKapat}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={en ? "Toggle payment calendar" : "Ödeme takvimini aç veya kapat"}
        style={({ pressed }) => [s.tutamacAlan, pressed && { opacity: 0.8 }]}
      >
        <View style={[s.kalinCizgi, { backgroundColor: ikincilRenk }]}>
          <View pointerEvents="none" style={s.cizgiParlama} />
        </View>
        <View style={s.tutamacAltSatir}>
          <Ionicons name="calendar-outline" size={13} color={vurguMetin} />
          <Text style={[s.tutamacYazi, { color: vurguMetin }]}>
            {acik
              ? en
                ? "Hide Payment Calendar"
                : "Ödeme Takvimini Gizle"
              : en
                ? `Payment Calendar (${doluGunler.length} active days)`
                : `Ödeme Takvimi (${doluGunler.length} ödeme günü)`}
          </Text>
          <Ionicons
            name={acik ? "chevron-up" : "chevron-down"}
            size={14}
            color={vurguMetin}
          />
        </View>
      </Pressable>

      {/* Çizginin altından aşağı doğru kayarak açılan cam takvim */}
      <Animated.View
        pointerEvents={acik ? "auto" : "none"}
        style={[{ overflow: "hidden" }, acilirStil]}
      >
        <View
          onLayout={icerikOlc}
          style={[s.takvimCamKart, { position: "absolute", left: 0, right: 0, top: 0 }]}
        >
          <View style={s.haftaSatir}>
            {haftaBasliklari.map((gunAd) => (
              <Text key={gunAd} style={s.haftaYazi}>
                {gunAd}
              </Text>
            ))}
          </View>

          {haftalar.map((hafta, hIdx) => (
            <View key={`h-${hIdx}`} style={s.gunSatir}>
              {hafta.map((gunNo, gIdx) => {
                if (gunNo === null) {
                  return <View key={`bos-${hIdx}-${gIdx}`} style={s.gunHucre} />;
                }
                const odemeler = gunHaritasi[gunNo] ?? [];
                const secili = gunNo === seciliGun;
                const bugunMu = gunNo === bugunNo;

                return (
                  <Pressable
                    key={`gun-${gunNo}`}
                    onPress={() => setSeciliGun(gunNo)}
                    style={[
                      s.gunHucre,
                      odemeler.length > 0 && s.doluHucre,
                      bugunMu && !secili && [s.bugunHucre, { borderColor: ikincilRenk }],
                      secili && { backgroundColor: ikincilRenk },
                    ]}
                  >
                    <Text
                      style={[
                        s.gunSayi,
                        odemeler.length > 0 && { fontWeight: "800" },
                        secili && { color: "#fff", fontWeight: "800" },
                      ]}
                    >
                      {gunNo}
                    </Text>
                    <View style={s.noktaSatir}>
                      {odemeler.slice(0, 3).map((od) => (
                        <View
                          key={od.id}
                          style={[
                            s.odemeNokta,
                            { backgroundColor: secili ? "#fff" : od.renk },
                          ]}
                        />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}

          {/* Seçili Günün Ödeme Detayı */}
          <View style={s.detayBolum}>
            <View style={s.detayBaslikSatir}>
              <Text style={s.detayTarih}>
                {seciliGun} {AYLAR_AD[dil][ayNo]}
              </Text>
              {seciliGunOdemeleri.length > 0 && (
                <Text style={[s.detayToplam, { color: vurguMetin }]}>
                  {para(seciliGunToplami, anaBirim)}
                </Text>
              )}
            </View>

            {seciliGunOdemeleri.length === 0 ? (
              <Text style={s.bosGunYazi}>
                {en ? "No scheduled payments on this day." : "Bu gün için planlı ödeme yok."}
              </Text>
            ) : (
              seciliGunOdemeleri.map((od) => (
                <View key={od.id} style={s.odemeSatir}>
                  {od.tur === "abonelik" ? (
                    <Logo ad={od.ad} renk={od.renk} gorsel={od.gorsel} boyut={34} />
                  ) : (
                    <View style={[s.taksitMiniIkon, { backgroundColor: od.renk }]}>
                      <Ionicons name={od.ikon} size={17} color="#fff" />
                    </View>
                  )}
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={s.odemeAd} numberOfLines={1}>
                      {od.ad}
                    </Text>
                    <Text
                      style={[
                        s.odemeAlt,
                        od.tur === "abonelik" && od.denemeBitis && { color: "#F59E0B", fontWeight: "700" },
                      ]}
                      numberOfLines={1}
                    >
                      {od.alt}
                    </Text>
                  </View>
                  <Text style={s.odemeTutar}>{para(od.tutar, od.birim)}</Text>
                </View>
              ))
            )}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

function stilleriOlustur(R: RenkPaleti, koyuMu: boolean) {
  return StyleSheet.create({
    disKap: { marginTop: 12 },
    tutamacAlan: {
      alignItems: "center",
      paddingVertical: 8,
    },
    kalinCizgi: {
      width: 72,
      height: 7,
      borderRadius: 4,
      overflow: "hidden",
    },
    cizgiParlama: {
      position: "absolute",
      top: 1,
      left: 4,
      right: 4,
      height: 2.5,
      borderRadius: 2,
      backgroundColor: "rgba(255,255,255,0.5)",
    },
    tutamacAltSatir: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      marginTop: 6,
    },
    tutamacYazi: { fontSize: 12, fontWeight: "800" },
    takvimCamKart: {
      marginTop: 6,
      backgroundColor: koyuMu ? "rgba(18, 27, 48, 0.82)" : "rgba(255, 255, 255, 0.78)",
      borderRadius: 24,
      borderWidth: 1.5,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.22)" : "rgba(255, 255, 255, 0.94)",
      padding: 14,
    },
    haftaSatir: {
      flexDirection: "row",
      marginBottom: 6,
    },
    haftaYazi: {
      flex: 1,
      textAlign: "center",
      color: R.soluk,
      fontSize: 11,
      fontWeight: "700",
    },
    gunSatir: {
      flexDirection: "row",
      gap: 4,
      marginBottom: 4,
    },
    gunHucre: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    doluHucre: {
      backgroundColor: koyuMu ? "rgba(56, 189, 248, 0.1)" : "rgba(224, 242, 254, 0.75)",
    },
    bugunHucre: {
      borderWidth: 1.5,
    },
    gunSayi: {
      color: R.yazi,
      fontSize: 13,
      fontWeight: "600",
    },
    noktaSatir: {
      flexDirection: "row",
      gap: 3,
      height: 5,
      marginTop: 2,
      alignItems: "center",
    },
    odemeNokta: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
    },
    detayBolum: {
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: koyuMu ? "rgba(148, 210, 255, 0.14)" : "rgba(226, 232, 240, 0.9)",
    },
    detayBaslikSatir: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    detayTarih: { color: R.yazi, fontSize: 14, fontWeight: "800" },
    detayToplam: { fontSize: 14, fontWeight: "800" },
    bosGunYazi: { color: R.soluk, fontSize: 12, paddingVertical: 4 },
    odemeSatir: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 7,
    },
    taksitMiniIkon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
    },
    odemeAd: { color: R.yazi, fontSize: 13, fontWeight: "700" },
    odemeAlt: { color: R.soluk, fontSize: 11, marginTop: 1 },
    odemeTutar: { color: R.yazi, fontSize: 13, fontWeight: "800" },
  });
}
