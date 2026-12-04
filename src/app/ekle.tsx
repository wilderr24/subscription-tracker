import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Logo from "../components/logo";
import {
  DenemeSuresiAlani,
  OdemeKartiSecici,
  OdemeTarihiAlanlari,
  odemeVeSureDogrula,
  OrtakPaylasimAlani,
  ParaBirimiSecici,
  PeriyotSecici,
  SureAlanlari,
} from "../components/odeme-alanlari";
import { fiyatNotuCevir, planAdiCevir, useDil } from "../lib/dil";
import { useKatalog } from "../lib/fiyatlar";
import { Plan, Servis } from "../lib/katalog";
import { BIRIM_SEMBOL, ParaBirimi, useKur } from "../lib/kur";
import { OdemePeriyodu, para, useSubs } from "../lib/store";
import { RenkPaleti, useTema } from "../lib/tema";

function yillikVarsayilan(plan?: Plan) {
  if (!plan || plan.fiyat === undefined) return "";
  return String(Number((plan.fiyat * 12).toFixed(2)));
}

export default function Ekle() {
  const { ekle } = useSubs();
  const { katalog, not: TAHMINI_FIYAT_NOTU } = useKatalog();
  const { dil } = useDil();
  const { anaBirim, anaPara, cevir } = useKur();
  const { R, golge, koyuMu } = useTema();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  const params = useLocalSearchParams<{ servis?: string; plan?: string }>();
  const [arama, setArama] = useState("");
  const [secili, setSecili] = useState<Servis | null>(null);
  const [planNo, setPlanNo] = useState<number | null>(0);
  const [ozelPlan, setOzelPlan] = useState(false);
  const [ozelAd, setOzelAd] = useState("");
  const [ozelFiyat, setOzelFiyat] = useState("");
  const [birim, setBirim] = useState<ParaBirimi>("TRY");
  const [dovizAylikFiyat, setDovizAylikFiyat] = useState("");
  const [periyot, setPeriyot] = useState<OdemePeriyodu>("aylik");
  const [yillikFiyat, setYillikFiyat] = useState("");
  const [gun, setGun] = useState("1");
  const [odemeAyi, setOdemeAyi] = useState(() => new Date().getMonth());
  const [suresiz, setSuresiz] = useState(true);
  const [kalanAy, setKalanAy] = useState("12");
  const [denemeAcik, setDenemeAcik] = useState(false);
  const [denemeGun, setDenemeGun] = useState("7");
  const [ortakAcik, setOrtakAcik] = useState(false);
  const [ortakSayisi, setOrtakSayisi] = useState("2");
  const [kartAdi, setKartAdi] = useState("");

  function denemeGunGuncelle(yeniGunStr: string) {
    setDenemeGun(yeniGunStr);
    const dSayi = parseInt(yeniGunStr.trim(), 10);
    if (Number.isInteger(dSayi) && dSayi >= 1 && dSayi <= 365) {
      const bitis = new Date();
      bitis.setDate(bitis.getDate() + dSayi);
      setGun(String(bitis.getDate()));
      setOdemeAyi(bitis.getMonth());
    }
  }

  function denemeDurumDegistir(yeni: boolean) {
    setDenemeAcik(yeni);
    if (yeni) {
      denemeGunGuncelle(denemeGun);
    }
  }

  const liste = katalog.filter((k) => k.ad.toLowerCase().includes(arama.toLowerCase()));

  useEffect(() => {
    if (!params.servis) return;
    const servis = katalog.find((item) => item.id === params.servis);
    if (!servis) return;
    const planParam = Number(params.plan);
    const seciliPlanNo =
      Number.isInteger(planParam) && planParam >= 0 && planParam < servis.planlar.length
        ? planParam
        : 0;
    const seciliPlan = servis.planlar[seciliPlanNo];
    setSecili(servis);
    setPlanNo(seciliPlanNo);
    setBirim("TRY");
    setDovizAylikFiyat("");
    setOzelPlan(seciliPlan.fiyat === undefined);
    setOzelAd(seciliPlan.fiyat === undefined ? planAdiCevir(seciliPlan.ad, dil) : "");
    setOzelFiyat("");
    setYillikFiyat(yillikVarsayilan(seciliPlan));
  }, [params.servis, params.plan, katalog, dil]);

  function birimDegistir(yeniBirim: ParaBirimi) {
    setBirim(yeniBirim);
    if (!ozelPlan && secili && planNo !== null) {
      const p = secili.planlar[planNo];
      if (p.fiyat !== undefined) {
        if (yeniBirim === "TRY") {
          setDovizAylikFiyat("");
          if (periyot === "yillik") setYillikFiyat(yillikVarsayilan(p));
        } else {
          const cevrilenAylik = Number(cevir(p.fiyat, "TRY", yeniBirim).toFixed(2));
          setDovizAylikFiyat(String(cevrilenAylik));
          if (periyot === "yillik") {
            setYillikFiyat(String(Number((cevrilenAylik * 12).toFixed(2))));
          }
        }
      }
    }
  }

  function periyotDegistir(yeni: OdemePeriyodu) {
    setPeriyot(yeni);
    if (yeni === "yillik" && secili && planNo !== null && !ozelPlan) {
      const p = secili.planlar[planNo];
      if (p.fiyat !== undefined) {
        const baz = birim === "TRY" ? p.fiyat : cevir(p.fiyat, "TRY", birim);
        setYillikFiyat(String(Number((baz * 12).toFixed(2))));
      }
    }
  }

  function kaydet() {
    if (!secili) return;
    const dogrulanan = odemeVeSureDogrula(
      gun,
      suresiz,
      kalanAy,
      dil,
      denemeAcik,
      denemeGun,
      ortakAcik,
      ortakSayisi,
    );
    if (!dogrulanan) return;

    let plan = "";
    let tutar = 0;

    if (ozelPlan) {
      tutar = parseFloat(ozelFiyat.replace(",", "."));
      plan = ozelAd.trim() || (en ? "Custom plan" : "Özel plan");
      if (!Number.isFinite(tutar) || tutar < 0) {
        Alert.alert(
          en ? "Invalid price" : "Geçersiz fiyat",
          en
            ? "Enter a valid number zero or greater."
            : `${periyot === "yillik" ? "Yıllık" : "Aylık"} fiyatı sıfır veya daha büyük bir sayı olarak gir.`,
        );
        return;
      }
    } else if (planNo !== null) {
      const seciliPlan = secili.planlar[planNo];
      plan = seciliPlan.ad;
      if (periyot === "yillik") {
        tutar = parseFloat(yillikFiyat.replace(",", "."));
        if (!Number.isFinite(tutar) || tutar < 0) {
          Alert.alert(
            en ? "Invalid price" : "Geçersiz fiyat",
            en
              ? "Enter a valid yearly total amount."
              : "Yıllık toplam tutarı geçerli bir sayı olarak gir.",
          );
          return;
        }
      } else if (birim !== "TRY") {
        tutar = parseFloat(dovizAylikFiyat.replace(",", "."));
        if (!Number.isFinite(tutar) || tutar < 0) {
          Alert.alert(
            en ? "Invalid price" : "Geçersiz fiyat",
            en ? "Enter a valid monthly amount." : "Aylık tutarı geçerli bir sayı olarak gir.",
          );
          return;
        }
      } else {
        if (seciliPlan.fiyat === undefined) {
          Alert.alert(
            en ? "Price required" : "Fiyat gerekli",
            en ? "Enter the monthly price for this plan." : "Bu planın aylık fiyatını gir.",
          );
          return;
        }
        tutar = seciliPlan.fiyat;
      }
    } else {
      Alert.alert(
        en ? "Plan required" : "Plan gerekli",
        en ? "Please choose a plan." : "Lütfen bir plan seç.",
      );
      return;
    }

    ekle({
      ad: secili.ad,
      plan,
      tutar,
      birim,
      ortakSayisi: dogrulanan.ortakSayisi,
      kartAdi: kartAdi.trim() || undefined,
      periyot,
      suresiz,
      kalanAy: dogrulanan.kalanAy,
      denemeBitisTarihi: dogrulanan.denemeBitisTarihi,
      renk: secili.renk,
      kategori: secili.kategori,
      odemeGunu: dogrulanan.gun,
      odemeAyi: periyot === "yillik" ? odemeAyi : undefined,
    });
    router.replace("/");
  }

  const girilenYillikSayi = parseFloat(
    (ozelPlan ? ozelFiyat : yillikFiyat).replace(",", "."),
  );
  const etkinAylikOnizleme = (() => {
    if (periyot === "yillik") {
      return Number.isFinite(girilenYillikSayi) && girilenYillikSayi > 0
        ? girilenYillikSayi / 12
        : 0;
    }
    if (ozelPlan) {
      const s2 = parseFloat(ozelFiyat.replace(",", "."));
      return Number.isFinite(s2) && s2 > 0 ? s2 : 0;
    }
    if (birim !== "TRY") {
      const s2 = parseFloat(dovizAylikFiyat.replace(",", "."));
      return Number.isFinite(s2) && s2 > 0 ? s2 : 0;
    }
    if (secili && planNo !== null && secili.planlar[planNo]?.fiyat !== undefined) {
      return secili.planlar[planNo].fiyat!;
    }
    return 0;
  })();

  return (
    <SafeAreaView style={s.kap}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={s.ust}>
          <Pressable onPress={() => (secili ? setSecili(null) : router.back())} hitSlop={12}>
            <Ionicons name={secili ? "chevron-back" : "close"} size={28} color={R.yazi} />
          </Pressable>
          <Text style={s.baslik}>
            {secili ? secili.ad : en ? "Add subscription" : "Abonelik ekle"}
          </Text>
          <View style={{ width: 28 }} />
        </View>

        {!secili ? (
          <View style={{ flex: 1, padding: 20 }}>
            <View style={s.arama}>
              <Ionicons name="search" size={18} color={R.soluk} />
              <TextInput
                style={{ flex: 1, marginLeft: 8, color: R.yazi }}
                placeholder={en ? "Search service" : "Uygulama ara"}
                placeholderTextColor={R.soluk}
                value={arama}
                onChangeText={setArama}
              />
              {arama.length > 0 && (
                <Pressable onPress={() => setArama("")} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={R.soluk} />
                </Pressable>
              )}
            </View>
            <FlatList
              data={liste}
              numColumns={3}
              keyExtractor={(k) => k.id}
              columnWrapperStyle={{ gap: 12 }}
              contentContainerStyle={{ gap: 12, paddingTop: 16, paddingBottom: 24 }}
              renderItem={({ item }) => (
                <Pressable
                  style={({ pressed }) => [s.hucre, pressed && { transform: [{ scale: 0.95 }] }]}
                  onPress={() => {
                    const ilkPlan = item.planlar[0];
                    setSecili(item);
                    setPlanNo(0);
                    setBirim("TRY");
                    setDovizAylikFiyat("");
                    setOzelPlan(ilkPlan.fiyat === undefined);
                    setOzelAd(ilkPlan.fiyat === undefined ? planAdiCevir(ilkPlan.ad, dil) : "");
                    setOzelFiyat("");
                    setYillikFiyat(yillikVarsayilan(ilkPlan));
                  }}
                >
                  <Logo ad={item.ad} renk={item.renk} boyut={56} />
                  <Text style={s.hucreAd} numberOfLines={1}>
                    {item.ad}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={
                <View style={s.bosArama}>
                  <Text style={s.bosAramaYazi}>
                    {en
                      ? `"${arama.trim()}" was not found in the catalog.`
                      : `"${arama.trim()}" katalogda bulunamadı.`}
                  </Text>
                  <Pressable
                    style={s.ozelGecisButon}
                    onPress={() =>
                      router.replace({ pathname: "/ozel", params: { ad: arama.trim() } })
                    }
                  >
                    <Ionicons name="add-circle-outline" size={18} color={R.ana} />
                    <Text style={s.ozelGecisYazi}>
                      {en
                        ? `Add "${arama.trim()}" manually`
                        : `"${arama.trim()}" olarak kendin ekle`}
                    </Text>
                  </Pressable>
                </View>
              }
              ListFooterComponent={
                liste.length > 0 ? (
                  <Pressable style={s.altOzelBaglanti} onPress={() => router.replace("/ozel")}>
                    <Text style={s.not}>
                      {en ? "Can't find your service? " : "Aradığın listede yok mu? "}
                      <Text style={s.notVurgu}>
                        {en ? "Add custom subscription →" : "Kendi aboneliğini ekle →"}
                      </Text>
                    </Text>
                  </Pressable>
                ) : undefined
              }
            />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={{ alignItems: "center", marginBottom: 12 }}>
              <Logo ad={secili.ad} renk={secili.renk} boyut={80} />
            </View>

            <Text style={s.etiket}>{en ? "Choose plan" : "Plan seç"}</Text>
            {secili.planlar.map((p, i) => {
              const aktif = planNo === i;
              return (
                <Pressable
                  key={p.ad}
                  onPress={() => {
                    setPlanNo(i);
                    setOzelPlan(p.fiyat === undefined);
                    setOzelAd(p.fiyat === undefined ? planAdiCevir(p.ad, dil) : "");
                    setOzelFiyat("");
                    if (p.fiyat !== undefined && birim !== "TRY") {
                      const cevrilen = Number(cevir(p.fiyat, "TRY", birim).toFixed(2));
                      setDovizAylikFiyat(String(cevrilen));
                      setYillikFiyat(String(Number((cevrilen * 12).toFixed(2))));
                    } else {
                      setDovizAylikFiyat("");
                      setYillikFiyat(yillikVarsayilan(p));
                    }
                  }}
                  style={[s.plan, aktif && s.planAktif]}
                >
                  <Text style={s.planAd}>{planAdiCevir(p.ad, dil)}</Text>
                  <View style={{ alignItems: "flex-end", flexShrink: 1, marginLeft: 8 }}>
                    <Text style={s.planFiyat}>
                      {p.fiyat === undefined
                        ? fiyatNotuCevir(p.fiyatNotu, dil)
                        : `${para(p.fiyat)} / ${en ? "mo" : "ay"}`}
                    </Text>
                    {p.tahmini && (
                      <Text style={s.tahmini}>{en ? "Est." : "Tahmini"}</Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => {
                setPlanNo(null);
                setOzelPlan(true);
                setOzelAd("");
                setOzelFiyat("");
              }}
              style={[s.plan, ozelPlan && planNo === null && s.planAktif]}
            >
              <Text style={s.planAd}>{en ? "+ Custom plan" : "+ Kendi planım"}</Text>
            </Pressable>

            {planNo !== null && secili.planlar[planNo].tahmini && (
              <Text style={s.tahminNotu}>{fiyatNotuCevir(TAHMINI_FIYAT_NOTU, dil)}</Text>
            )}

            <ParaBirimiSecici deger={birim} onDegistir={birimDegistir} />

            <PeriyotSecici deger={periyot} onDegistir={periyotDegistir} />

            {ozelPlan && planNo !== null && secili.planlar[planNo].fiyat === undefined && (
              <Text style={s.bilgiNotu}>
                {en
                  ? `Price may vary by account or store. Enter your ${periyot === "yillik" ? "yearly total" : "monthly"} amount.`
                  : `Türkiye fiyatı hesap veya ödeme kanalına göre değişebilir. Ödediğin ${periyot === "yillik" ? "yıllık toplam" : "aylık"} tutarı gir.`}
              </Text>
            )}

            {ozelPlan ? (
              <View style={{ marginTop: 12 }}>
                <TextInput
                  style={s.input}
                  placeholder={en ? "Plan name (e.g. Student)" : "Plan adı (örn. Öğrenci)"}
                  placeholderTextColor={R.soluk}
                  value={ozelAd}
                  onChangeText={setOzelAd}
                />
                <TextInput
                  style={s.input}
                  placeholder={
                    periyot === "yillik"
                      ? en
                        ? `Yearly total price (${BIRIM_SEMBOL[birim]})`
                        : `Yıllık toplam fiyat (${BIRIM_SEMBOL[birim]})`
                      : en
                        ? `Monthly price (${BIRIM_SEMBOL[birim]})`
                        : `Aylık fiyat (${BIRIM_SEMBOL[birim]})`
                  }
                  placeholderTextColor={R.soluk}
                  keyboardType="decimal-pad"
                  value={ozelFiyat}
                  onChangeText={setOzelFiyat}
                />
              </View>
            ) : periyot === "yillik" ? (
              <View style={{ marginTop: 12 }}>
                <Text style={s.kucukEtiket}>
                  {en
                    ? `Yearly total amount (${BIRIM_SEMBOL[birim]})`
                    : `Yıllık toplam ödeme tutarı (${BIRIM_SEMBOL[birim]})`}
                </Text>
                <TextInput
                  style={s.input}
                  placeholder={
                    en
                      ? `Yearly total price (${BIRIM_SEMBOL[birim]})`
                      : `Yıllık toplam fiyat (${BIRIM_SEMBOL[birim]})`
                  }
                  placeholderTextColor={R.soluk}
                  keyboardType="decimal-pad"
                  value={yillikFiyat}
                  onChangeText={setYillikFiyat}
                />
                <Text style={s.ipucu}>
                  {en
                    ? "12-month list equivalent pre-filled; edit if you pay a discounted annual rate."
                    : "12 aylık liste tutarı otomatik yazıldı; indirimli yıllık paket kullanıyorsan kendi tutarını girebilirsin."}
                </Text>
              </View>
            ) : birim !== "TRY" ? (
              <View style={{ marginTop: 12 }}>
                <Text style={s.kucukEtiket}>
                  {en
                    ? `Monthly amount (${BIRIM_SEMBOL[birim]})`
                    : `Aylık ödeme tutarı (${BIRIM_SEMBOL[birim]})`}
                </Text>
                <TextInput
                  style={s.input}
                  placeholder={
                    en
                      ? `Monthly price (e.g. 9.99 ${BIRIM_SEMBOL[birim]})`
                      : `Aylık fiyat (örn. 9.99 ${BIRIM_SEMBOL[birim]})`
                  }
                  placeholderTextColor={R.soluk}
                  keyboardType="decimal-pad"
                  value={dovizAylikFiyat}
                  onChangeText={setDovizAylikFiyat}
                />
                <Text style={s.ipucu}>
                  {en
                    ? "Converted from catalog TRY price; edit to match your exact foreign bill."
                    : "Katalog TL fiyatından çevrildi; yurt dışı faturan farklıysa doğrudan değiştirebilirsin."}
                </Text>
              </View>
            ) : null}

            {periyot === "yillik" && Number.isFinite(girilenYillikSayi) && girilenYillikSayi > 0 && (
              <View style={s.karsilikKutu}>
                <Ionicons name="calculator-outline" size={16} color={R.ana} />
                <Text style={s.karsilikYazi}>
                  {en ? "Monthly equivalent: " : "Aylık karşılığı: "}
                  <Text style={{ fontWeight: "800" }}>{para(girilenYillikSayi / 12, birim)}</Text>
                  {en ? " / mo" : " / ay"}
                </Text>
              </View>
            )}

            {birim !== anaBirim && etkinAylikOnizleme > 0 && (
              <View style={s.karsilikKutu}>
                <Ionicons name="swap-horizontal-outline" size={16} color={R.ana} />
                <Text style={s.karsilikYazi}>
                  {en ? `In ${anaBirim}: ` : `${anaBirim} karşılığı: `}
                  <Text style={{ fontWeight: "800" }}>≈ {anaPara(etkinAylikOnizleme, birim)}</Text>
                  {en ? " / mo" : " / ay"}
                </Text>
              </View>
            )}

            <OrtakPaylasimAlani
              ortakAcik={ortakAcik}
              onOrtakAcikDegistir={setOrtakAcik}
              kisiSayisi={ortakSayisi}
              onKisiSayisiDegistir={setOrtakSayisi}
              toplamTutar={
                periyot === "yillik" ? etkinAylikOnizleme * 12 : etkinAylikOnizleme
              }
              birim={birim}
              periyot={periyot}
            />

            <DenemeSuresiAlani
              acik={denemeAcik}
              onAcikDegistir={denemeDurumDegistir}
              kalanGun={denemeGun}
              onKalanGunDegistir={denemeGunGuncelle}
            />

            <OdemeKartiSecici deger={kartAdi} onDegistir={setKartAdi} />

            <OdemeTarihiAlanlari
              periyot={periyot}
              gun={gun}
              onGunDegistir={setGun}
              odemeAyi={odemeAyi}
              onOdemeAyiDegistir={setOdemeAyi}
            />

            <SureAlanlari
              suresiz={suresiz}
              onSuresizDegistir={setSuresiz}
              kalanAy={kalanAy}
              onKalanAyDegistir={setKalanAy}
            />

            <Pressable
              style={({ pressed }) => [s.buton, pressed && { opacity: 0.85 }]}
              onPress={kaydet}
            >
              <Text style={s.butonYazi}>
                {en ? "Add subscription" : "Aboneliği ekle"}
              </Text>
            </Pressable>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function stilleriOlustur(R: RenkPaleti, golge: ViewStyle, koyuMu: boolean) {
  const kartSinir = koyuMu ? { borderWidth: 1, borderColor: R.cizgi } : {};
  return StyleSheet.create({
    kap: { flex: 1, backgroundColor: R.bg },
    ust: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingTop: 8,
    },
    baslik: { fontSize: 20, fontWeight: "800", color: R.yazi },
    arama: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: R.kart,
      borderRadius: 14,
      paddingHorizontal: 14,
      height: 48,
      ...kartSinir,
      ...golge,
    },
    hucre: {
      flex: 1,
      backgroundColor: R.kart,
      borderRadius: 20,
      paddingVertical: 16,
      alignItems: "center",
      ...kartSinir,
      ...golge,
    },
    hucreAd: { marginTop: 8, fontWeight: "600", color: R.yazi, fontSize: 12, paddingHorizontal: 4 },
    bosArama: { alignItems: "center", paddingVertical: 28 },
    bosAramaYazi: { color: R.soluk, fontSize: 14, marginBottom: 12 },
    ozelGecisButon: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: R.anaAcik,
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 14,
    },
    ozelGecisYazi: { color: R.ana, fontWeight: "700", fontSize: 13 },
    altOzelBaglanti: { paddingVertical: 10 },
    not: { color: R.soluk, textAlign: "center", marginTop: 8, fontSize: 13 },
    notVurgu: { color: R.ana, fontWeight: "700" },
    etiket: { color: R.yazi, fontWeight: "700", fontSize: 16, marginTop: 18, marginBottom: 10 },
    kucukEtiket: { color: R.yazi, fontWeight: "700", fontSize: 14, marginBottom: 8 },
    plan: {
      flexDirection: "row",
      justifyContent: "space-between",
      backgroundColor: R.kart,
      borderRadius: 16,
      padding: 16,
      marginBottom: 10,
      borderWidth: 2,
      borderColor: koyuMu ? R.cizgi : "transparent",
      ...golge,
    },
    planAktif: { borderColor: R.ana, backgroundColor: R.anaAcik },
    planAd: { fontWeight: "700", color: R.yazi, flexShrink: 1 },
    planFiyat: { color: R.soluk, fontWeight: "600" },
    tahmini: { color: R.soluk, fontSize: 11, marginTop: 2 },
    tahminNotu: { color: R.soluk, fontSize: 12, marginBottom: 4 },
    bilgiNotu: { color: R.soluk, fontSize: 13, marginTop: 10 },
    ipucu: { color: R.soluk, fontSize: 12, marginTop: 4 },
    karsilikKutu: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: R.anaAcik,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginTop: 10,
    },
    karsilikYazi: { color: R.ana, fontSize: 13 },
    input: {
      backgroundColor: R.kart,
      color: R.yazi,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      ...kartSinir,
      ...golge,
    },
    buton: {
      backgroundColor: R.ana,
      borderRadius: 16,
      padding: 16,
      alignItems: "center",
      marginTop: 24,
      ...golge,
    },
    butonYazi: { color: "#fff", fontWeight: "800", fontSize: 16 },
  });
}
