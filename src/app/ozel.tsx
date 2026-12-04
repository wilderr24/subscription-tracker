import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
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
import { kategoriCevir, useDil } from "../lib/dil";
import { KATEGORILER } from "../lib/katalog";
import { BIRIM_SEMBOL, ParaBirimi, useKur } from "../lib/kur";
import { OdemePeriyodu, para, useSubs } from "../lib/store";
import { RenkPaleti, useTema } from "../lib/tema";

export default function Ozel() {
  const { ekle } = useSubs();
  const { dil } = useDil();
  const { anaBirim, anaPara } = useKur();
  const { R, golge, koyuMu } = useTema();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  const params = useLocalSearchParams<{ ad?: string }>();
  const [gorsel, setGorsel] = useState<string | undefined>();
  const [ad, setAd] = useState("");
  const [plan, setPlan] = useState("");
  const [birim, setBirim] = useState<ParaBirimi>(anaBirim);
  const [periyot, setPeriyot] = useState<OdemePeriyodu>("aylik");
  const [fiyat, setFiyat] = useState("");
  const [gun, setGun] = useState("1");
  const [odemeAyi, setOdemeAyi] = useState(() => new Date().getMonth());
  const [suresiz, setSuresiz] = useState(true);
  const [kalanAy, setKalanAy] = useState("12");
  const [kategori, setKategori] = useState("Diğer");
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

  useEffect(() => {
    if (typeof params.ad === "string" && params.ad.trim()) {
      setAd(params.ad.trim());
    }
  }, [params.ad]);

  async function fotoSec() {
    const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!izin.granted) {
      Alert.alert(
        en ? "Permission required" : "İzin gerekli",
        en
          ? "Please allow photo library access to select an image."
          : "Fotoğraf seçmek için galeri izni vermelisin.",
      );
      return;
    }
    const sonuc = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!sonuc.canceled) setGorsel(sonuc.assets[0].uri);
  }

  function kaydet() {
    if (!ad.trim()) {
      Alert.alert(
        en ? "Name required" : "İsim gerekli",
        en ? "Please enter the subscription name." : "Lütfen aboneliğin adını gir.",
      );
      return;
    }
    const tutar = parseFloat(fiyat.replace(",", "."));
    if (!Number.isFinite(tutar) || tutar < 0) {
      Alert.alert(
        en ? "Invalid price" : "Geçersiz fiyat",
        en
          ? "Please enter a valid price."
          : `${periyot === "yillik" ? "Yıllık" : "Aylık"} fiyatı geçerli bir sayı olarak gir.`,
      );
      return;
    }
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

    ekle({
      ad: ad.trim(),
      plan: plan.trim() || "Özel",
      tutar,
      birim,
      ortakSayisi: dogrulanan.ortakSayisi,
      kartAdi: kartAdi.trim() || undefined,
      periyot,
      suresiz,
      kalanAy: dogrulanan.kalanAy,
      denemeBitisTarihi: dogrulanan.denemeBitisTarihi,
      renk: R.ana,
      kategori,
      odemeGunu: dogrulanan.gun,
      odemeAyi: periyot === "yillik" ? odemeAyi : undefined,
      gorsel,
    });
    router.replace("/");
  }

  const girilenTutar = parseFloat(fiyat.replace(",", "."));

  return (
    <SafeAreaView style={s.kap}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={s.ust}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={28} color={R.yazi} />
          </Pressable>
          <Text style={s.baslik}>
            {en ? "Custom subscription" : "Özel abonelik ekle"}
          </Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={s.alt}>
            {en
              ? "Add any service not listed in the catalog."
              : "Katalogda olmayan bir aboneliği kendi bilgilerinle ekle."}
          </Text>

          <View style={{ alignItems: "center", marginBottom: 20 }}>
            <Pressable onPress={fotoSec} style={s.foto}>
              {gorsel ? (
                <Image source={{ uri: gorsel }} style={s.fotoImg} />
              ) : (
                <View style={{ alignItems: "center" }}>
                  <Ionicons name="camera" size={32} color={R.ana} />
                  <Text style={{ color: R.ana, fontWeight: "600", marginTop: 4 }}>
                    {en ? "Choose photo" : "Fotoğraf seç"}
                  </Text>
                </View>
              )}
            </Pressable>
            {gorsel && (
              <Pressable onPress={() => setGorsel(undefined)} hitSlop={8} style={{ marginTop: 8 }}>
                <Text style={s.fotoKaldir}>
                  {en ? "Remove photo" : "Fotoğrafı kaldır"}
                </Text>
              </Pressable>
            )}
          </View>

          <TextInput
            style={s.input}
            placeholder={en ? "Subscription name (e.g. Gym)" : "Abonelik adı (örn. Spor Salonu)"}
            placeholderTextColor={R.soluk}
            value={ad}
            onChangeText={setAd}
          />
          <TextInput
            style={s.input}
            placeholder={
              en
                ? "Plan name (optional, e.g. Gold Membership)"
                : "Plan adı (isteğe bağlı, örn. Gold Üyelik)"
            }
            placeholderTextColor={R.soluk}
            value={plan}
            onChangeText={setPlan}
          />

          <ParaBirimiSecici deger={birim} onDegistir={setBirim} />

          <PeriyotSecici deger={periyot} onDegistir={setPeriyot} />

          <Text style={s.etiket}>
            {periyot === "yillik"
              ? en
                ? `Yearly total amount (${BIRIM_SEMBOL[birim]})`
                : `Yıllık toplam tutar (${BIRIM_SEMBOL[birim]})`
              : en
                ? `Monthly amount (${BIRIM_SEMBOL[birim]})`
                : `Aylık tutar (${BIRIM_SEMBOL[birim]})`}
          </Text>
          <TextInput
            style={s.input}
            placeholder={
              periyot === "yillik"
                ? en
                  ? `Yearly total price (e.g. 120.00 ${BIRIM_SEMBOL[birim]})`
                  : `Yıllık toplam fiyat (örn. 1200.00 ${BIRIM_SEMBOL[birim]})`
                : en
                  ? `Monthly price (e.g. 14.99 ${BIRIM_SEMBOL[birim]})`
                  : `Aylık fiyat (örn. 99.90 ${BIRIM_SEMBOL[birim]})`
            }
            placeholderTextColor={R.soluk}
            keyboardType="decimal-pad"
            value={fiyat}
            onChangeText={setFiyat}
          />

          {periyot === "yillik" && Number.isFinite(girilenTutar) && girilenTutar > 0 && (
            <View style={s.karsilikKutu}>
              <Ionicons name="calculator-outline" size={16} color={R.ana} />
              <Text style={s.karsilikYazi}>
                {en ? "Monthly equivalent: " : "Aylık karşılığı: "}
                <Text style={{ fontWeight: "800" }}>{para(girilenTutar / 12, birim)}</Text>
                {en ? " / mo" : " / ay"}
              </Text>
            </View>
          )}

          {birim !== anaBirim && Number.isFinite(girilenTutar) && girilenTutar > 0 && (
            <View style={[s.karsilikKutu, { marginTop: 8 }]}>
              <Ionicons name="swap-horizontal-outline" size={16} color={R.ana} />
              <Text style={s.karsilikYazi}>
                {en ? `In ${anaBirim}: ` : `${anaBirim} karşılığı: `}
                <Text style={{ fontWeight: "800" }}>
                  ≈ {anaPara(periyot === "yillik" ? girilenTutar / 12 : girilenTutar, birim)}
                </Text>
                {en ? " / mo" : " / ay"}
              </Text>
            </View>
          )}

          <OrtakPaylasimAlani
            ortakAcik={ortakAcik}
            onOrtakAcikDegistir={setOrtakAcik}
            kisiSayisi={ortakSayisi}
            onKisiSayisiDegistir={setOrtakSayisi}
            toplamTutar={Number.isFinite(girilenTutar) ? girilenTutar : 0}
            birim={birim}
            periyot={periyot}
          />

          <DenemeSuresiAlani
            acik={denemeAcik}
            onAcikDegistir={(yeni) => {
              setDenemeAcik(yeni);
              if (yeni) denemeGunGuncelle(denemeGun);
            }}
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

          <Text style={s.etiket}>{en ? "Category" : "Kategori"}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {KATEGORILER.map((k) => (
              <Pressable
                key={k}
                onPress={() => setKategori(k)}
                style={[s.chip, kategori === k && s.chipAktif]}
              >
                <Text style={{ color: kategori === k ? "#fff" : R.yazi, fontWeight: "600" }}>
                  {kategoriCevir(k, dil)}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={({ pressed }) => [s.buton, pressed && { opacity: 0.85 }]}
            onPress={kaydet}
          >
            <Text style={s.butonYazi}>
              {en ? "Save subscription" : "Aboneliği kaydet"}
            </Text>
          </Pressable>
        </ScrollView>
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
    alt: { color: R.soluk, marginBottom: 18 },
    foto: {
      width: 104,
      height: 104,
      borderRadius: 28,
      backgroundColor: R.anaAcik,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    fotoImg: { width: 104, height: 104 },
    fotoKaldir: { color: R.kirmizi, fontSize: 13, fontWeight: "700" },
    input: {
      backgroundColor: R.kart,
      color: R.yazi,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      ...kartSinir,
      ...golge,
    },
    etiket: { fontWeight: "700", fontSize: 16, color: R.yazi, marginTop: 18, marginBottom: 10 },
    karsilikKutu: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: R.anaAcik,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginTop: 2,
    },
    karsilikYazi: { color: R.ana, fontSize: 13 },
    chip: {
      backgroundColor: R.kart,
      borderRadius: 20,
      paddingHorizontal: 14,
      paddingVertical: 8,
      ...kartSinir,
      ...golge,
    },
    chipAktif: { backgroundColor: R.ana, borderColor: R.ana },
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
