import { Ionicons } from "@expo/vector-icons";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { ReactNode, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AcilirOdemeTakvimi from "../../components/acilir-takvim";
import { YumusakRenkKatmani } from "../../components/tema-animasyon";
import {
  AYLAR_AD,
  AYLAR_KISA_AD,
  DilKodu,
  kartAdiCevir,
  kategoriCevir,
  useDil,
} from "../../lib/dil";
import { useKur } from "../../lib/kur";
import {
  abonelikBuAyda,
  aylikTutar,
  para,
  taksitBuAyda,
  useSubs,
} from "../../lib/store";
import { RenkPaleti, useTema } from "../../lib/tema";

const LIQUID_CAM_VAR =
  Platform.OS === "ios" && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

function CamPanel({
  children,
  style,
  koyuMu,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  koyuMu: boolean;
}) {
  const iosGolge: ViewStyle =
    Platform.OS === "ios"
      ? {
          shadowColor: koyuMu ? "#000000" : "#0284C7",
          shadowOpacity: koyuMu ? 0.35 : 0.12,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 8 },
        }
      : {};

  const camStil: ViewStyle = koyuMu
    ? {
        backgroundColor: "rgba(18, 27, 48, 0.78)",
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: "rgba(148, 210, 255, 0.22)",
        overflow: "hidden",
      }
    : {
        backgroundColor: "rgba(255, 255, 255, 0.74)",
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: "rgba(255, 255, 255, 0.94)",
        overflow: "hidden",
      };

  const parlamaStil: ViewStyle = {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 18,
    backgroundColor: koyuMu ? "rgba(255, 255, 255, 0.06)" : "rgba(255, 255, 255, 0.48)",
  };

  if (LIQUID_CAM_VAR) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={koyuMu ? "dark" : "light"}
        style={[camStil, iosGolge, style]}
      >
        <View pointerEvents="none" style={parlamaStil} />
        {children}
      </GlassView>
    );
  }
  return (
    <View style={[camStil, iosGolge, style]}>
      <View pointerEvents="none" style={parlamaStil} />
      {children}
    </View>
  );
}

function ayIndeksi(tarih: Date) {
  return tarih.getFullYear() * 12 + tarih.getMonth();
}

function mevsimTemasi(ay: number, dil: DilKodu, koyuMu: boolean) {
  const en = dil === "en";
  if (ay === 11 || ay <= 1) {
    return {
      ad: en ? "Winter Season" : "Kış Dönemi",
      ikon: "snow" as const,
      arka: "#0C4A6E",
      ikincil: koyuMu ? "#38BDF8" : "#0284C7",
      vurguMetin: koyuMu ? "#7DD3FC" : "#0C4A6E",
      parlama: "#38BDF8",
      acikDamla: koyuMu ? "rgba(56, 189, 248, 0.16)" : "#E0F2FE",
    };
  }
  if (ay <= 4) {
    return {
      ad: en ? "Spring Season" : "İlkbahar Dönemi",
      ikon: "leaf" as const,
      arka: "#065F46",
      ikincil: koyuMu ? "#2DD4BF" : "#0D9488",
      vurguMetin: koyuMu ? "#6EE7B7" : "#065F46",
      parlama: "#34D399",
      acikDamla: koyuMu ? "rgba(52, 211, 153, 0.16)" : "#D1FAE5",
    };
  }
  if (ay <= 7) {
    return {
      ad: en ? "Summer Season" : "Yaz Dönemi",
      ikon: "sunny" as const,
      arka: "#0369A1",
      ikincil: koyuMu ? "#38BDF8" : "#0EA5E9",
      vurguMetin: koyuMu ? "#7DD3FC" : "#0369A1",
      parlama: "#FBBF24",
      acikDamla: koyuMu ? "rgba(56, 189, 248, 0.16)" : "#E0F2FE",
    };
  }
  return {
    ad: en ? "Autumn Season" : "Sonbahar Dönemi",
    ikon: "leaf" as const,
    arka: "#7C2D12",
    ikincil: koyuMu ? "#F59E0B" : "#D97706",
    vurguMetin: koyuMu ? "#FCD34D" : "#7C2D12",
    parlama: "#FDBA74",
    acikDamla: koyuMu ? "rgba(251, 191, 36, 0.16)" : "#FEF3C7",
  };
}

export default function Harcamalar() {
  const { tumKayitlar, tumTaksitler } = useSubs();
  const { dil, yerelKod } = useDil();
  const { anaBirim, kurlar, cevir } = useKur();
  const { R, koyuMu } = useTema();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, koyuMu), [R, koyuMu]);

  const [seciliAy, setSeciliAy] = useState(() => {
    const simdi = new Date();
    return new Date(simdi.getFullYear(), simdi.getMonth(), 1);
  });

  const simdi = new Date();
  const buAy = new Date(simdi.getFullYear(), simdi.getMonth(), 1);
  const seciliYil = seciliAy.getFullYear();
  const seciliAyNo = seciliAy.getMonth();
  const seciliAyIndeksi = ayIndeksi(seciliAy);
  const buAyIndeksi = ayIndeksi(buAy);
  const gelecekAy = seciliAyIndeksi > buAyIndeksi;

  const yilSecenekleri = [
    simdi.getFullYear() - 1,
    simdi.getFullYear(),
    simdi.getFullYear() + 1,
    simdi.getFullYear() + 2,
  ];
  if (!yilSecenekleri.includes(seciliYil)) {
    yilSecenekleri.push(seciliYil);
    yilSecenekleri.sort((a, b) => a - b);
  }

  const aydakiAbonelikler = tumKayitlar.filter((abonelik) =>
    abonelikBuAyda(abonelik, seciliAy),
  );
  const aydakiTaksitler = tumTaksitler.filter((taksit) => taksitBuAyda(taksit, seciliAy));

  const yillikVar = aydakiAbonelikler.some((abonelik) => abonelik.periyot === "yillik");
  const abonelikToplam = aydakiAbonelikler.reduce(
    (t, a) => t + aylikTutar(a, seciliAy, anaBirim, kurlar),
    0,
  );
  const taksitToplam = aydakiTaksitler.reduce(
    (t, x) => t + cevir(x.aylikTutar, x.birim),
    0,
  );
  const toplam = abonelikToplam + taksitToplam;

  const kisaAylar = AYLAR_KISA_AD[dil];
  const tamAylar = AYLAR_AD[dil];

  const yilinAylari = kisaAylar.map((kisaAd, ayNo) => {
    const tarih = new Date(seciliYil, ayNo, 1);
    const ab = tumKayitlar
      .filter((a) => abonelikBuAyda(a, tarih))
      .reduce((t, a) => t + aylikTutar(a, tarih, anaBirim, kurlar), 0);
    const tk = tumTaksitler
      .filter((x) => taksitBuAyda(x, tarih))
      .reduce((t, x) => t + cevir(x.aylikTutar, x.birim), 0);
    return {
      ayNo,
      kisaAd,
      abonelik: ab,
      taksit: tk,
      toplam: ab + tk,
    };
  });

  const yilAbonelikToplami = yilinAylari.reduce((t, m) => t + m.abonelik, 0);
  const yilTaksitToplami = yilinAylari.reduce((t, m) => t + m.taksit, 0);
  const yilGenelToplam = yilAbonelikToplami + yilTaksitToplami;
  const yilAylikOrtalama = yilGenelToplam / 12;
  const enYuksekAyDegeri = Math.max(...yilinAylari.map((m) => m.toplam), 1);

  const gruplar: Record<string, { tutar: number; adet: number }> = {};
  aydakiAbonelikler.forEach((abonelik) => {
    const buAyDeger = aylikTutar(abonelik, seciliAy, anaBirim, kurlar);
    const mevcut = gruplar[abonelik.kategori] ?? { tutar: 0, adet: 0 };
    gruplar[abonelik.kategori] = {
      tutar: mevcut.tutar + buAyDeger,
      adet: mevcut.adet + 1,
    };
  });
  aydakiTaksitler.forEach((taksit) => {
    const mevcut = gruplar[taksit.kategori] ?? { tutar: 0, adet: 0 };
    gruplar[taksit.kategori] = {
      tutar: mevcut.tutar + cevir(taksit.aylikTutar, taksit.birim),
      adet: mevcut.adet + 1,
    };
  });

  const sirali = Object.entries(gruplar).sort((a, b) => b[1].tutar - a[1].tutar);

  const kartGruplari: Record<string, { tutar: number; adet: number }> = {};
  let kartTanimliSayisi = 0;
  aydakiAbonelikler.forEach((abonelik) => {
    const buAyDeger = aylikTutar(abonelik, seciliAy, anaBirim, kurlar);
    if (buAyDeger <= 0 && abonelik.donduruldu) return;
    const hamKart = abonelik.kartAdi?.trim();
    if (hamKart) kartTanimliSayisi++;
    const anahtar = hamKart || "Kart belirtilmedi";
    const mevcut = kartGruplari[anahtar] ?? { tutar: 0, adet: 0 };
    kartGruplari[anahtar] = {
      tutar: mevcut.tutar + buAyDeger,
      adet: mevcut.adet + 1,
    };
  });
  aydakiTaksitler.forEach((taksit) => {
    kartTanimliSayisi++;
    const anahtar = taksit.kartAdi?.trim() || "Kredi Kartı";
    const mevcut = kartGruplari[anahtar] ?? { tutar: 0, adet: 0 };
    kartGruplari[anahtar] = {
      tutar: mevcut.tutar + cevir(taksit.aylikTutar, taksit.birim),
      adet: mevcut.adet + 1,
    };
  });
  const siraliKartlar =
    kartTanimliSayisi > 0
      ? Object.entries(kartGruplari).sort((a, b) => b[1].tutar - a[1].tutar)
      : [];
  const ayAdi = seciliAy.toLocaleDateString(yerelKod, { month: "long", year: "numeric" });
  const tema = mevsimTemasi(seciliAyNo, dil, koyuMu);

  function ayDegistir(fark: number) {
    setSeciliAy((ay) => new Date(ay.getFullYear(), ay.getMonth() + fark, 1));
  }

  function yilSec(hedefYil: number) {
    setSeciliAy(new Date(hedefYil, seciliAyNo, 1));
  }

  return (
    <SafeAreaView style={s.kap} edges={["top"]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <YumusakRenkKatmani renk={tema.parlama} style={s.kureSagUst} />
        <View style={s.kureSolUst} />
        <View style={s.kureOrta} />
        <View style={s.kureAlt} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 44 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.baslikSatir}>
          <View>
            <Text style={[s.ustEtiket, { color: tema.ikincil }]}>
              {en ? "SPENDING ANALYTICS" : "HARCAMA ANALİZİ"}
            </Text>
            <Text style={s.baslik}>{en ? "Expenses" : "Giderler"}</Text>
          </View>
          {seciliAyIndeksi !== buAyIndeksi && (
            <Pressable onPress={() => setSeciliAy(buAy)} style={s.bugunKapsul}>
              <Ionicons name="sparkles" size={13} color={tema.vurguMetin} />
              <Text style={[s.bugunKapsulYazi, { color: tema.vurguMetin }]}>
                {en ? "Current month" : "Bu aya dön"}
              </Text>
            </Pressable>
          )}
        </View>

        <CamPanel koyuMu={koyuMu} style={s.yilKapsulBar}>
          {yilSecenekleri.map((yil) => {
            const aktif = yil === seciliYil;
            return (
              <Pressable key={yil} onPress={() => yilSec(yil)} style={{ flex: 1 }}>
                {aktif ? (
                  <YumusakRenkKatmani
                    renk={tema.ikincil}
                    kenarRenk="rgba(255,255,255,0.45)"
                    style={[s.yilButon, s.yilButonAktif]}
                  >
                    <View pointerEvents="none" style={s.butonUstParlama} />
                    <Text style={[s.yilButonYazi, s.yilButonYaziAktif]}>{yil}</Text>
                  </YumusakRenkKatmani>
                ) : (
                  <View style={s.yilButon}>
                    <Text style={s.yilButonYazi}>{yil}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </CamPanel>

        <CamPanel koyuMu={koyuMu} style={s.ayNavigasyon}>
          <Pressable
            onPress={() => ayDegistir(-1)}
            accessibilityRole="button"
            accessibilityLabel={en ? "Previous month" : "Önceki ay"}
            style={s.camOk}
          >
            <Ionicons name="chevron-back" size={20} color={tema.vurguMetin} />
          </Pressable>
          <View style={s.ayBilgisi}>
            <Text style={s.ayAdi}>{ayAdi}</Text>
            <View style={s.mevsimSatir}>
              <Ionicons name={tema.ikon} size={13} color={tema.ikincil} />
              <Text style={[s.mevsim, { color: tema.ikincil }]}>{tema.ad}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => ayDegistir(1)}
            accessibilityRole="button"
            accessibilityLabel={en ? "Next month" : "Sonraki ay"}
            style={s.camOk}
          >
            <Ionicons name="chevron-forward" size={20} color={tema.vurguMetin} />
          </Pressable>
        </CamPanel>

        <YumusakRenkKatmani
          renk={tema.arka}
          kenarRenk="rgba(255,255,255,0.38)"
          style={s.heroDis}
        >
          <View
            pointerEvents="none"
            style={[s.heroIsikKure, { backgroundColor: tema.parlama }]}
          />
          <View pointerEvents="none" style={s.heroIkincilKure} />
          <View pointerEvents="none" style={s.heroCamParlama} />

          <View style={s.ozetUst}>
            <View style={s.damlaIkonKutu}>
              <View pointerEvents="none" style={s.damlaNokta} />
              <Ionicons name={tema.ikon} size={20} color="#fff" />
            </View>
            <Text style={s.ozetBaslik}>
              {gelecekAy
                ? en
                  ? "Projected Monthly Outflow"
                  : "Tahmini Aylık Gider"
                : seciliAyIndeksi === buAyIndeksi
                  ? en
                    ? "This Month Total"
                    : "Bu Ay Toplam Gider"
                  : en
                    ? "Recorded Monthly Outflow"
                    : "Aylık Kayıtlı Gider"}
            </Text>
          </View>

          <Text style={s.tutar}>{para(toplam, anaBirim)}</Text>

          <View style={s.dagilimIkili}>
            <View style={s.heroCamKutu}>
              <View pointerEvents="none" style={s.icCamCizgi} />
              <Text style={s.dagilimEtiket}>
                {en
                  ? `Subscriptions (${aydakiAbonelikler.length})`
                  : `Abonelik (${aydakiAbonelikler.length})`}
              </Text>
              <Text style={s.dagilimTutar}>{para(abonelikToplam, anaBirim)}</Text>
            </View>
            <View style={s.heroCamKutu}>
              <View pointerEvents="none" style={s.icCamCizgi} />
              <Text style={s.dagilimEtiket}>
                {en
                  ? `Installments (${aydakiTaksitler.length})`
                  : `Taksit (${aydakiTaksitler.length})`}
              </Text>
              <Text style={s.dagilimTutar}>{para(taksitToplam, anaBirim)}</Text>
            </View>
          </View>

          <Text style={s.ozetNot}>
            {gelecekAy
              ? en
                ? "Future projection based on active subscriptions and installments."
                : "Aktif abonelik ve taksitlere göre gelecek ay projeksiyonu."
              : en
                ? "All active subscription and installment payments in the selected month."
                : "Seçili ayda aktif olan tüm abonelik ve taksit ödemeleri."}
            {yillikVar
              ? en
                ? " Yearly plans are included at ÷12."
                : " Yıllık abonelikler ÷12 payıyla dahildir."
              : ""}
          </Text>
        </YumusakRenkKatmani>

        <AcilirOdemeTakvimi
          seciliAy={seciliAy}
          abonelikler={aydakiAbonelikler}
          taksitler={aydakiTaksitler}
          ikincilRenk={tema.ikincil}
          vurguMetin={tema.vurguMetin}
        />

        <CamPanel koyuMu={koyuMu} style={s.yillikCamKart}>
          <View style={s.yillikBaslikSatir}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={[s.yillikDamla, { backgroundColor: tema.acikDamla }]}>
                <Ionicons name="sparkles" size={18} color={tema.ikincil} />
              </View>
              <View>
                <Text style={s.yillikUstEtiket}>
                  {en ? "YEARLY OVERVIEW" : "YILLARA GÖRE BAKIŞ"}
                </Text>
                <Text style={s.yillikKartBaslik}>
                  {en ? `${seciliYil} Summary` : `${seciliYil} Yılı Özeti`}
                </Text>
              </View>
            </View>

            <View style={s.yilMiniOklar}>
              <Pressable
                onPress={() => yilSec(seciliYil - 1)}
                hitSlop={8}
                style={s.miniYilOk}
              >
                <Ionicons name="chevron-back" size={16} color={tema.vurguMetin} />
              </Pressable>
              <Text style={[s.miniYilMetin, { color: tema.vurguMetin }]}>{seciliYil}</Text>
              <Pressable
                onPress={() => yilSec(seciliYil + 1)}
                hitSlop={8}
                style={s.miniYilOk}
              >
                <Ionicons name="chevron-forward" size={16} color={tema.vurguMetin} />
              </Pressable>
            </View>
          </View>

          <Text style={[s.yillikBuyukTutar, { color: tema.vurguMetin }]}>
            {para(yilGenelToplam, anaBirim)}
          </Text>

          <View style={s.yillikUcluSerit}>
            <View style={s.yillikMiniCam}>
              <Text style={s.yillikMiniEtiket}>{en ? "Monthly Avg." : "Aylık Ort."}</Text>
              <Text style={s.yillikMiniDeger}>{para(yilAylikOrtalama, anaBirim)}</Text>
            </View>
            <View style={s.yillikMiniCam}>
              <Text style={s.yillikMiniEtiket}>
                {en ? "Subscriptions" : "Abonelikler"}
              </Text>
              <Text style={s.yillikMiniDeger}>{para(yilAbonelikToplami, anaBirim)}</Text>
            </View>
            <View style={s.yillikMiniCam}>
              <Text style={s.yillikMiniEtiket}>
                {en ? "Installments" : "Taksitler"}
              </Text>
              <Text style={s.yillikMiniDeger}>{para(yilTaksitToplami, anaBirim)}</Text>
            </View>
          </View>

          <View style={s.grafikHavuz}>
            <View style={s.grafikSutunlar}>
              {yilinAylari.map((m) => {
                const secili = m.ayNo === seciliAyNo;
                const doluluk =
                  m.toplam > 0 ? Math.max(0.12, m.toplam / enYuksekAyDegeri) : 0;
                return (
                  <Pressable
                    key={m.kisaAd}
                    onPress={() => setSeciliAy(new Date(seciliYil, m.ayNo, 1))}
                    style={s.sutunKap}
                    hitSlop={4}
                  >
                    <View style={s.cubukYuvasi}>
                      {doluluk > 0 && (
                        <View
                          style={[
                            s.jelCubuk,
                            {
                              height: `${Math.round(doluluk * 100)}%`,
                              backgroundColor: secili
                                ? tema.ikincil
                                : koyuMu
                                  ? "rgba(56, 189, 248, 0.42)"
                                  : "#7DD3FC",
                            },
                          ]}
                        >
                          <View pointerEvents="none" style={s.jelCubukIsik} />
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        s.sutunAyYazi,
                        secili && { color: tema.vurguMetin, fontWeight: "800" },
                      ]}
                    >
                      {m.kisaAd}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={s.grafikAltBilgi}>
              <Text style={s.grafikAltSol}>
                {tamAylar[seciliAyNo]} {seciliYil}:{" "}
                <Text style={{ fontWeight: "800", color: tema.vurguMetin }}>
                  {para(toplam, anaBirim)}
                </Text>
              </Text>
              <Text style={s.grafikIpucu}>
                {en ? "Tap a month" : "Aya dokunarak seç"}
              </Text>
            </View>
          </View>
        </CamPanel>

        {siraliKartlar.length > 0 && (
          <>
            <Text style={s.bolum}>
              {en ? "By Card & Account" : "Kart & Hesap Özeti"}
            </Text>
            {siraliKartlar.map(([kartAd, veri]) => {
              const oran = toplam ? veri.tutar / toplam : 0;
              const yuzde = Math.round(oran * 100);
              return (
                <CamPanel koyuMu={koyuMu} key={`kart-${kartAd}`} style={s.kategoriCamKart}>
                  <View style={s.kategoriUstSatir}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Ionicons name="card-outline" size={18} color={tema.ikincil} />
                      <Text style={s.kat}>
                        {kartAdiCevir(kartAd, dil)}{" "}
                        <Text style={s.adetYazi}>({veri.adet})</Text>
                      </Text>
                    </View>
                    <Text style={s.kat}>{para(veri.tutar, anaBirim)}</Text>
                  </View>

                  <View style={s.jelYatayArka}>
                    <YumusakRenkKatmani
                      renk={tema.ikincil}
                      style={[s.jelYatayDolu, { width: `${Math.max(yuzde, 4)}%` }]}
                    >
                      <View pointerEvents="none" style={s.jelYatayUstIsik} />
                    </YumusakRenkKatmani>
                  </View>

                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={s.oranMetin}>
                      {en ? "Monthly card load" : "Bu ay bu karttan çekilecek pay"}
                    </Text>
                    <Text style={[s.oranDeger, { color: tema.vurguMetin }]}>%{yuzde}</Text>
                  </View>
                </CamPanel>
              );
            })}
          </>
        )}

        <Text style={s.bolum}>
          {en ? "Breakdown by Category" : "Kategoriye Göre Dağılım"}
        </Text>
        {sirali.length === 0 && (
          <CamPanel koyuMu={koyuMu} style={s.bos}>
            <Ionicons name="analytics-outline" size={32} color={tema.ikincil} />
            <Text style={s.bosYazi}>
              {en
                ? `No subscription or installment expenses recorded for ${tamAylar[seciliAyNo]} ${seciliYil}.`
                : `${tamAylar[seciliAyNo]} ${seciliYil} için kayıtlı abonelik veya taksit gideri yok.`}
            </Text>
            <Text style={[s.bosTutar, { color: tema.vurguMetin }]}>{para(0, anaBirim)}</Text>
          </CamPanel>
        )}

        {sirali.map(([kat, veri]) => {
          const oran = toplam ? veri.tutar / toplam : 0;
          const yuzde = Math.round(oran * 100);
          return (
            <CamPanel koyuMu={koyuMu} key={kat} style={s.kategoriCamKart}>
              <View style={s.kategoriUstSatir}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={[s.katDamla, { backgroundColor: tema.ikincil }]} />
                  <Text style={s.kat}>
                    {kategoriCevir(kat, dil)} <Text style={s.adetYazi}>({veri.adet})</Text>
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={s.kat}>{para(veri.tutar, anaBirim)}</Text>
                </View>
              </View>

              <View style={s.jelYatayArka}>
                <YumusakRenkKatmani
                  renk={tema.ikincil}
                  style={[s.jelYatayDolu, { width: `${Math.max(yuzde, 4)}%` }]}
                >
                  <View pointerEvents="none" style={s.jelYatayUstIsik} />
                </YumusakRenkKatmani>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={s.oranMetin}>
                  {en ? "Share of monthly total" : "Aylık gider içindeki payı"}
                </Text>
                <Text style={[s.oranDeger, { color: tema.vurguMetin }]}>%{yuzde}</Text>
              </View>
            </CamPanel>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function stilleriOlustur(R: RenkPaleti, koyuMu: boolean) {
  return StyleSheet.create({
    kap: { flex: 1, backgroundColor: R.giderBg },
    kureSagUst: {
      position: "absolute",
      width: 260,
      height: 260,
      borderRadius: 130,
      opacity: koyuMu ? 0.16 : 0.24,
      top: -60,
      right: -70,
    },
    kureSolUst: {
      position: "absolute",
      width: 210,
      height: 210,
      borderRadius: 105,
      backgroundColor: "#2DD4BF",
      opacity: koyuMu ? 0.12 : 0.16,
      top: 110,
      left: -80,
    },
    kureOrta: {
      position: "absolute",
      width: 240,
      height: 240,
      borderRadius: 120,
      backgroundColor: "#818CF8",
      opacity: koyuMu ? 0.12 : 0.14,
      top: 390,
      right: -90,
    },
    kureAlt: {
      position: "absolute",
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: "#38BDF8",
      opacity: koyuMu ? 0.12 : 0.16,
      bottom: 30,
      left: -60,
    },
    baslikSatir: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 14,
    },
    ustEtiket: { fontSize: 11, fontWeight: "800", letterSpacing: 1 },
    baslik: { fontSize: 28, fontWeight: "800", color: R.yazi, marginTop: 2 },
    bugunKapsul: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: koyuMu ? "rgba(24, 36, 62, 0.85)" : "rgba(255,255,255,0.82)",
      borderWidth: 1.5,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.24)" : "rgba(255,255,255,0.96)",
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 18,
    },
    bugunKapsulYazi: { fontSize: 12, fontWeight: "800" },
    yilKapsulBar: {
      flexDirection: "row",
      padding: 5,
      borderRadius: 20,
      gap: 6,
      marginBottom: 12,
    },
    yilButon: {
      paddingVertical: 9,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    yilButonAktif: {
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.45)",
    },
    butonUstParlama: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: "48%",
      backgroundColor: "rgba(255,255,255,0.22)",
    },
    yilButonYazi: { color: R.soluk, fontSize: 13, fontWeight: "800" },
    yilButonYaziAktif: { color: "#fff" },
    ayNavigasyon: {
      flexDirection: "row",
      alignItems: "center",
      padding: 8,
      borderRadius: 22,
      marginBottom: 16,
    },
    camOk: {
      width: 40,
      height: 40,
      borderRadius: 14,
      backgroundColor: koyuMu ? "rgba(30, 44, 74, 0.9)" : "rgba(255,255,255,0.86)",
      borderWidth: 1,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.2)" : "#fff",
      alignItems: "center",
      justifyContent: "center",
    },
    ayBilgisi: { flex: 1, alignItems: "center" },
    ayAdi: { color: R.yazi, fontSize: 17, fontWeight: "800", textTransform: "capitalize" },
    mevsimSatir: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
    mevsim: { fontSize: 12, fontWeight: "700" },
    heroDis: {
      borderRadius: 28,
      padding: 22,
      borderWidth: 1.5,
      borderColor: "rgba(255,255,255,0.38)",
    },
    heroIsikKure: {
      position: "absolute",
      width: 190,
      height: 190,
      borderRadius: 95,
      opacity: 0.28,
      top: -70,
      right: -40,
    },
    heroIkincilKure: {
      position: "absolute",
      width: 140,
      height: 140,
      borderRadius: 70,
      backgroundColor: "rgba(255,255,255,0.12)",
      bottom: -50,
      left: -30,
    },
    heroCamParlama: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 46,
      backgroundColor: "rgba(255,255,255,0.13)",
    },
    ozetUst: { flexDirection: "row", alignItems: "center", gap: 10 },
    damlaIkonKutu: {
      width: 36,
      height: 36,
      borderRadius: 13,
      backgroundColor: "rgba(255,255,255,0.22)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.45)",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    damlaNokta: {
      position: "absolute",
      top: 3,
      left: 5,
      width: 10,
      height: 5,
      borderRadius: 3,
      backgroundColor: "rgba(255,255,255,0.5)",
    },
    ozetBaslik: { color: "#fff", fontSize: 14, fontWeight: "800" },
    tutar: { color: "#fff", fontSize: 36, fontWeight: "800", marginVertical: 10 },
    dagilimIkili: { flexDirection: "row", gap: 10, marginBottom: 12 },
    heroCamKutu: {
      flex: 1,
      backgroundColor: "rgba(255,255,255,0.17)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.34)",
      borderRadius: 16,
      padding: 12,
      overflow: "hidden",
    },
    icCamCizgi: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 12,
      backgroundColor: "rgba(255,255,255,0.14)",
    },
    dagilimEtiket: { color: "rgba(255,255,255,0.88)", fontSize: 12, fontWeight: "600" },
    dagilimTutar: { color: "#fff", fontSize: 15, fontWeight: "800", marginTop: 3 },
    ozetNot: { color: "rgba(255,255,255,0.9)", fontSize: 12, lineHeight: 17 },
    yillikCamKart: {
      padding: 18,
      marginTop: 16,
      borderRadius: 26,
    },
    yillikBaslikSatir: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    yillikDamla: {
      width: 38,
      height: 38,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.25)" : "#fff",
      alignItems: "center",
      justifyContent: "center",
    },
    yillikUstEtiket: { color: R.soluk, fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
    yillikKartBaslik: { color: R.yazi, fontSize: 17, fontWeight: "800" },
    yilMiniOklar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: koyuMu ? "rgba(30, 44, 74, 0.85)" : "rgba(255,255,255,0.8)",
      borderWidth: 1,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.2)" : "#fff",
      borderRadius: 14,
      paddingHorizontal: 8,
      paddingVertical: 5,
    },
    miniYilOk: { padding: 2 },
    miniYilMetin: { fontSize: 13, fontWeight: "800" },
    yillikBuyukTutar: { fontSize: 28, fontWeight: "800", marginTop: 12, marginBottom: 10 },
    yillikUcluSerit: { flexDirection: "row", gap: 8, marginBottom: 14 },
    yillikMiniCam: {
      flex: 1,
      backgroundColor: koyuMu ? "rgba(28, 41, 68, 0.72)" : "rgba(255,255,255,0.68)",
      borderWidth: 1,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.16)" : "rgba(255,255,255,0.95)",
      borderRadius: 14,
      paddingVertical: 9,
      paddingHorizontal: 8,
    },
    yillikMiniEtiket: { color: R.soluk, fontSize: 11, fontWeight: "600" },
    yillikMiniDeger: { color: R.yazi, fontSize: 12, fontWeight: "800", marginTop: 3 },
    grafikHavuz: {
      backgroundColor: koyuMu ? "rgba(11, 18, 34, 0.62)" : "rgba(224, 242, 254, 0.52)",
      borderWidth: 1,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.16)" : "rgba(255, 255, 255, 0.92)",
      borderRadius: 18,
      paddingHorizontal: 10,
      paddingTop: 14,
      paddingBottom: 10,
    },
    grafikSutunlar: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      height: 112,
      gap: 4,
    },
    sutunKap: { flex: 1, alignItems: "center", height: "100%" },
    cubukYuvasi: {
      flex: 1,
      width: "76%",
      maxWidth: 18,
      backgroundColor: koyuMu ? "rgba(30, 44, 74, 0.55)" : "rgba(255,255,255,0.62)",
      borderRadius: 9,
      borderWidth: 1,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.14)" : "rgba(255,255,255,0.88)",
      justifyContent: "flex-end",
      overflow: "hidden",
    },
    jelCubuk: {
      width: "100%",
      borderRadius: 8,
      overflow: "hidden",
    },
    jelCubukIsik: {
      position: "absolute",
      top: 2,
      left: 2,
      right: 2,
      height: 6,
      borderRadius: 4,
      backgroundColor: "rgba(255,255,255,0.45)",
    },
    sutunAyYazi: { color: R.soluk, fontSize: 10, fontWeight: "600", marginTop: 6 },
    grafikAltBilgi: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 10,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: koyuMu ? "rgba(148, 210, 255, 0.14)" : "rgba(255,255,255,0.75)",
    },
    grafikAltSol: { color: R.soluk, fontSize: 12, fontWeight: "600" },
    grafikIpucu: { color: R.soluk, fontSize: 11, fontWeight: "600" },
    bolum: { fontSize: 18, fontWeight: "800", color: R.yazi, marginTop: 22, marginBottom: 12 },
    bos: { padding: 24, alignItems: "center", gap: 6 },
    bosYazi: { color: R.soluk, textAlign: "center", marginTop: 4, fontSize: 13 },
    bosTutar: { fontSize: 18, fontWeight: "800", marginTop: 4 },
    kategoriCamKart: { padding: 16, marginBottom: 12, borderRadius: 22 },
    kategoriUstSatir: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    katDamla: { width: 10, height: 10, borderRadius: 5 },
    kat: { fontWeight: "800", color: R.yazi, fontSize: 15 },
    adetYazi: { color: R.soluk, fontWeight: "600", fontSize: 12 },
    jelYatayArka: {
      height: 11,
      backgroundColor: koyuMu ? "rgba(15, 23, 42, 0.72)" : "rgba(226, 232, 240, 0.7)",
      borderRadius: 6,
      borderWidth: 1,
      borderColor: koyuMu ? "rgba(148, 210, 255, 0.14)" : "rgba(255,255,255,0.9)",
      marginVertical: 10,
      overflow: "hidden",
    },
    jelYatayDolu: {
      height: "100%",
      borderRadius: 6,
    },
    jelYatayUstIsik: {
      position: "absolute",
      top: 1,
      left: 2,
      right: 2,
      height: 4,
      borderRadius: 3,
      backgroundColor: "rgba(255,255,255,0.42)",
    },
    oranMetin: { color: R.soluk, fontSize: 12, fontWeight: "600" },
    oranDeger: { fontSize: 12, fontWeight: "800" },
  });
}
