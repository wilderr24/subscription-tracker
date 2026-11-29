import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Logo from "../components/logo";
import {
  OdemeTarihiAlanlari,
  odemeVeSureDogrula,
  PeriyotSecici,
  SureAlanlari,
} from "../components/odeme-alanlari";
import { useKatalog } from "../lib/fiyatlar";
import { Plan, Servis } from "../lib/katalog";
import { OdemePeriyodu, para, useSubs } from "../lib/store";
import { R, golge } from "../lib/tema";

function yillikVarsayilan(plan?: Plan) {
  if (!plan || plan.fiyat === undefined) return "";
  return String(Number((plan.fiyat * 12).toFixed(2)));
}

export default function Ekle() {
  const { ekle } = useSubs();
  const { katalog, not: TAHMINI_FIYAT_NOTU } = useKatalog();
  const params = useLocalSearchParams<{ servis?: string; plan?: string }>();
  const [arama, setArama] = useState("");
  const [secili, setSecili] = useState<Servis | null>(null);
  const [planNo, setPlanNo] = useState<number | null>(0);
  const [ozelPlan, setOzelPlan] = useState(false);
  const [ozelAd, setOzelAd] = useState("");
  const [ozelFiyat, setOzelFiyat] = useState("");
  const [periyot, setPeriyot] = useState<OdemePeriyodu>("aylik");
  const [yillikFiyat, setYillikFiyat] = useState("");
  const [gun, setGun] = useState("1");
  const [odemeAyi, setOdemeAyi] = useState(() => new Date().getMonth());
  const [suresiz, setSuresiz] = useState(true);
  const [kalanAy, setKalanAy] = useState("12");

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
    setOzelPlan(seciliPlan.fiyat === undefined);
    setOzelAd(seciliPlan.fiyat === undefined ? seciliPlan.ad : "");
    setOzelFiyat("");
    setYillikFiyat(yillikVarsayilan(seciliPlan));
  }, [params.servis, params.plan, katalog]);

  function periyotDegistir(yeni: OdemePeriyodu) {
    setPeriyot(yeni);
    if (yeni === "yillik" && secili && planNo !== null && !ozelPlan) {
      setYillikFiyat(yillikVarsayilan(secili.planlar[planNo]));
    }
  }

  function kaydet() {
    if (!secili) return;
    const dogrulanan = odemeVeSureDogrula(gun, suresiz, kalanAy);
    if (!dogrulanan) return;

    let plan = "";
    let tutar = 0;

    if (ozelPlan) {
      tutar = parseFloat(ozelFiyat.replace(",", "."));
      plan = ozelAd.trim() || "Özel plan";
      if (!Number.isFinite(tutar) || tutar < 0) {
        Alert.alert(
          "Geçersiz fiyat",
          `${periyot === "yillik" ? "Yıllık" : "Aylık"} fiyatı sıfır veya daha büyük bir sayı olarak gir.`,
        );
        return;
      }
    } else if (planNo !== null) {
      const seciliPlan = secili.planlar[planNo];
      plan = seciliPlan.ad;
      if (periyot === "yillik") {
        tutar = parseFloat(yillikFiyat.replace(",", "."));
        if (!Number.isFinite(tutar) || tutar < 0) {
          Alert.alert("Geçersiz fiyat", "Yıllık toplam tutarı geçerli bir sayı olarak gir.");
          return;
        }
      } else {
        if (seciliPlan.fiyat === undefined) {
          Alert.alert("Fiyat gerekli", "Bu planın aylık fiyatını gir.");
          return;
        }
        tutar = seciliPlan.fiyat;
      }
    } else {
      Alert.alert("Plan gerekli", "Lütfen bir plan seç.");
      return;
    }

    ekle({
      ad: secili.ad,
      plan,
      tutar,
      periyot,
      suresiz,
      kalanAy: dogrulanan.kalanAy,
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
          <Text style={s.baslik}>{secili ? secili.ad : "Abonelik ekle"}</Text>
          <View style={{ width: 28 }} />
        </View>

        {!secili ? (
          <View style={{ flex: 1, padding: 20 }}>
            <View style={s.arama}>
              <Ionicons name="search" size={18} color={R.soluk} />
              <TextInput
                style={{ flex: 1, marginLeft: 8, color: R.yazi }}
                placeholder="Uygulama ara"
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
                    setOzelPlan(ilkPlan.fiyat === undefined);
                    setOzelAd(ilkPlan.fiyat === undefined ? ilkPlan.ad : "");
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
                  <Text style={s.bosAramaYazi}>{`"${arama.trim()}" katalogda bulunamadı.`}</Text>
                  <Pressable
                    style={s.ozelGecisButon}
                    onPress={() =>
                      router.replace({ pathname: "/ozel", params: { ad: arama.trim() } })
                    }
                  >
                    <Ionicons name="add-circle-outline" size={18} color={R.ana} />
                    <Text style={s.ozelGecisYazi}>{`"${arama.trim()}" olarak kendin ekle`}</Text>
                  </Pressable>
                </View>
              }
              ListFooterComponent={
                liste.length > 0 ? (
                  <Pressable style={s.altOzelBaglanti} onPress={() => router.replace("/ozel")}>
                    <Text style={s.not}>
                      Aradığın listede yok mu? <Text style={s.notVurgu}>Kendi aboneliğini ekle →</Text>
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

            <Text style={s.etiket}>Plan seç</Text>
            {secili.planlar.map((p, i) => {
              const aktif = planNo === i;
              return (
                <Pressable
                  key={p.ad}
                  onPress={() => {
                    setPlanNo(i);
                    setOzelPlan(p.fiyat === undefined);
                    setOzelAd(p.fiyat === undefined ? p.ad : "");
                    setOzelFiyat("");
                    setYillikFiyat(yillikVarsayilan(p));
                  }}
                  style={[s.plan, aktif && s.planAktif]}
                >
                  <Text style={s.planAd}>{p.ad}</Text>
                  <View style={{ alignItems: "flex-end", flexShrink: 1, marginLeft: 8 }}>
                    <Text style={s.planFiyat}>
                      {p.fiyat === undefined ? p.fiyatNotu : `${para(p.fiyat)} / ay`}
                    </Text>
                    {p.tahmini && <Text style={s.tahmini}>Tahmini</Text>}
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
              <Text style={s.planAd}>+ Kendi planım</Text>
            </Pressable>

            {planNo !== null && secili.planlar[planNo].tahmini && (
              <Text style={s.tahminNotu}>{TAHMINI_FIYAT_NOTU}</Text>
            )}

            <PeriyotSecici deger={periyot} onDegistir={periyotDegistir} />

            {ozelPlan && planNo !== null && secili.planlar[planNo].fiyat === undefined && (
              <Text style={s.bilgiNotu}>
                Türkiye fiyatı hesap veya ödeme kanalına göre değişebilir. Ödediğin{" "}
                {periyot === "yillik" ? "yıllık toplam" : "aylık"} tutarı gir.
              </Text>
            )}

            {ozelPlan ? (
              <View style={{ marginTop: 12 }}>
                <TextInput
                  style={s.input}
                  placeholder="Plan adı (örn. Öğrenci)"
                  placeholderTextColor={R.soluk}
                  value={ozelAd}
                  onChangeText={setOzelAd}
                />
                <TextInput
                  style={s.input}
                  placeholder={
                    periyot === "yillik"
                      ? "Yıllık toplam fiyat (örn. 999.90)"
                      : "Aylık fiyat (örn. 49.90)"
                  }
                  placeholderTextColor={R.soluk}
                  keyboardType="decimal-pad"
                  value={ozelFiyat}
                  onChangeText={setOzelFiyat}
                />
              </View>
            ) : periyot === "yillik" ? (
              <View style={{ marginTop: 12 }}>
                <Text style={s.kucukEtiket}>Yıllık toplam ödeme tutarı (₺)</Text>
                <TextInput
                  style={s.input}
                  placeholder="Yıllık toplam fiyat (örn. 1199.90)"
                  placeholderTextColor={R.soluk}
                  keyboardType="decimal-pad"
                  value={yillikFiyat}
                  onChangeText={setYillikFiyat}
                />
                <Text style={s.ipucu}>
                  12 aylık liste tutarı otomatik yazıldı; indirimli yıllık paket kullanıyorsan kendi tutarını girebilirsin.
                </Text>
              </View>
            ) : null}

            {periyot === "yillik" && Number.isFinite(girilenYillikSayi) && girilenYillikSayi > 0 && (
              <View style={s.karsilikKutu}>
                <Ionicons name="calculator-outline" size={16} color={R.ana} />
                <Text style={s.karsilikYazi}>
                  Aylık karşılığı: <Text style={{ fontWeight: "800" }}>{para(girilenYillikSayi / 12)}</Text> / ay
                </Text>
              </View>
            )}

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
              <Text style={s.butonYazi}>Aboneliği ekle</Text>
            </Pressable>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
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
    ...golge,
  },
  hucre: {
    flex: 1,
    backgroundColor: R.kart,
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: "center",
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
    borderColor: "transparent",
    ...golge,
  },
  planAktif: { borderColor: R.ana, backgroundColor: R.anaAcik },
  planAd: { fontWeight: "700", color: R.yazi },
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
