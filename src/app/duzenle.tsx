import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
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
  DondurmaAlani,
  OdemeKartiSecici,
  OdemeTarihiAlanlari,
  odemeVeSureDogrula,
  OrtakPaylasimAlani,
  ParaBirimiSecici,
  PeriyotSecici,
  SureAlanlari,
} from "../components/odeme-alanlari";
import { kategoriCevir, planAdiCevir, useDil } from "../lib/dil";
import { useKatalog } from "../lib/fiyatlar";
import { KATEGORILER, Plan } from "../lib/katalog";
import { BIRIM_SEMBOL, ParaBirimi, useKur } from "../lib/kur";
import {
  Abonelik,
  denemeDurumu,
  fiyatDegisimBilgisi,
  kalanAySayisi,
  OdemePeriyodu,
  para,
  useSubs,
} from "../lib/store";
import { RenkPaleti, useTema } from "../lib/tema";

export default function Duzenle() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { tumKayitlar, guncelle, sil, kaliciSil } = useSubs();
  const { katalog } = useKatalog();
  const { dil } = useDil();
  const { anaBirim, anaPara, cevir } = useKur();
  const { R, golge, koyuMu } = useTema();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  const mevcut = tumKayitlar.find((a) => a.id === id);
  const [baslangicKayit, setBaslangicKayit] = useState<Abonelik | null>(mevcut ?? null);

  const [ad, setAd] = useState(mevcut?.ad ?? "");
  const [plan, setPlan] = useState(mevcut?.plan ?? "");
  const [birim, setBirim] = useState<ParaBirimi>(mevcut?.birim ?? "TRY");
  const [periyot, setPeriyot] = useState<OdemePeriyodu>(mevcut?.periyot ?? "aylik");
  const [fiyat, setFiyat] = useState(mevcut ? String(mevcut.tutar) : "");
  const [gun, setGun] = useState(mevcut ? String(mevcut.odemeGunu) : "1");
  const [odemeAyi, setOdemeAyi] = useState(
    mevcut ? (mevcut.odemeAyi ?? new Date(mevcut.baslangicTarihi).getMonth()) : new Date().getMonth(),
  );
  const [suresiz, setSuresiz] = useState(mevcut?.suresiz ?? false);
  const [kalanAy, setKalanAy] = useState(() => {
    if (!mevcut) return "12";
    const kalan = kalanAySayisi(mevcut);
    return String(Math.max(1, kalan ?? 12));
  });
  const [kategori, setKategori] = useState(mevcut?.kategori ?? "Diğer");
  const [renk, setRenk] = useState(mevcut?.renk ?? R.ana);
  const [gorsel, setGorsel] = useState<string | undefined>(mevcut?.gorsel);
  const [denemeAcik, setDenemeAcik] = useState(() =>
    mevcut ? denemeDurumu(mevcut).aktif : false,
  );
  const [denemeGun, setDenemeGun] = useState(() => {
    if (!mevcut) return "7";
    const d = denemeDurumu(mevcut);
    return d.aktif ? String(Math.max(1, d.kalanGun)) : "7";
  });
  const [ortakAcik, setOrtakAcik] = useState(() => (mevcut?.ortakSayisi ?? 1) >= 2);
  const [ortakSayisi, setOrtakSayisi] = useState(() =>
    String(Math.max(2, mevcut?.ortakSayisi ?? 2)),
  );
  const [kartAdi, setKartAdi] = useState(mevcut?.kartAdi ?? "");
  const [donduruldu, setDonduruldu] = useState(Boolean(mevcut?.donduruldu));

  useEffect(() => {
    if (!mevcut || baslangicKayit?.id === mevcut.id) return;
    setBaslangicKayit(mevcut);
    setAd(mevcut.ad);
    setPlan(mevcut.plan);
    setBirim(mevcut.birim ?? "TRY");
    setPeriyot(mevcut.periyot);
    setFiyat(String(mevcut.tutar));
    setGun(String(mevcut.odemeGunu));
    setOdemeAyi(mevcut.odemeAyi ?? new Date(mevcut.baslangicTarihi).getMonth());
    setSuresiz(mevcut.suresiz);
    setKalanAy(String(Math.max(1, kalanAySayisi(mevcut) ?? 12)));
    setKategori(mevcut.kategori);
    setRenk(mevcut.renk);
    setGorsel(mevcut.gorsel);
    const d = denemeDurumu(mevcut);
    setDenemeAcik(d.aktif);
    setDenemeGun(d.aktif ? String(Math.max(1, d.kalanGun)) : "7");
    setOrtakAcik((mevcut.ortakSayisi ?? 1) >= 2);
    setOrtakSayisi(String(Math.max(2, mevcut.ortakSayisi ?? 2)));
    setKartAdi(mevcut.kartAdi ?? "");
    setDonduruldu(Boolean(mevcut.donduruldu));
  }, [mevcut, baslangicKayit?.id]);

  const hedefKayit = mevcut ?? baslangicKayit;

  if (!hedefKayit) {
    return (
      <SafeAreaView style={s.kap}>
        <View style={s.ust}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={28} color={R.yazi} />
          </Pressable>
          <Text style={s.baslik}>
            {en ? "Edit subscription" : "Aboneliği düzenle"}
          </Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={s.bulunamadi}>
          <Text style={s.bulunamadiYazi}>
            {en ? "Subscription not found." : "Abonelik bulunamadı."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const eslesenServis = katalog.find(
    (k) => k.ad.toLowerCase() === ad.trim().toLowerCase(),
  );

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

  function hazirPlanSec(p: Plan) {
    setPlan(p.ad);
    if (eslesenServis) {
      setRenk(eslesenServis.renk);
      setKategori(eslesenServis.kategori);
    }
    if (p.fiyat !== undefined) {
      const bazAylik = birim === "TRY" ? p.fiyat : cevir(p.fiyat, "TRY", birim);
      const yeniTutar =
        periyot === "yillik"
          ? Number((bazAylik * 12).toFixed(2))
          : Number(bazAylik.toFixed(2));
      setFiyat(String(yeniTutar));
    }
  }

  function kaydet() {
    if (!hedefKayit) return;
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
          ? "Enter a valid number zero or greater."
          : `${periyot === "yillik" ? "Yıllık" : "Aylık"} fiyatı sıfır veya daha büyük bir sayı olarak gir.`,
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

    guncelle(hedefKayit.id, {
      ad: ad.trim(),
      plan: plan.trim() || (en ? "Standard" : "Standart"),
      tutar,
      birim,
      ortakSayisi: dogrulanan.ortakSayisi,
      kartAdi: kartAdi.trim() || undefined,
      donduruldu,
      periyot,
      suresiz,
      kalanAy: dogrulanan.kalanAy,
      denemeBitisTarihi: dogrulanan.denemeBitisTarihi,
      renk,
      kategori,
      odemeGunu: dogrulanan.gun,
      odemeAyi: periyot === "yillik" ? odemeAyi : undefined,
      gorsel,
    });
    router.back();
  }

  function kaldirOnay() {
    if (!hedefKayit) return;
    Alert.alert(
      en ? `Remove ${hedefKayit.ad}?` : `${hedefKayit.ad} kaldırılsın mı?`,
      en
        ? "Choose 'End' to preserve past expense history, or 'Delete all' if added by mistake."
        : "Sonlandır dersen geçmiş aylardaki gider kaydın korunur. Yanlış eklediysen Tamamen sil ile tüm geçmişten kaldırabilirsin.",
      [
        { text: en ? "Cancel" : "Vazgeç", style: "cancel" },
        {
          text: en ? "End" : "Sonlandır",
          onPress: () => {
            sil(hedefKayit.id);
            router.back();
          },
        },
        {
          text: en ? "Delete all" : "Tamamen sil",
          style: "destructive",
          onPress: () => {
            kaliciSil(hedefKayit.id);
            router.back();
          },
        },
      ],
    );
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
            {en ? "Edit subscription" : "Aboneliği düzenle"}
          </Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 44 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: "center", marginBottom: 18 }}>
            <Pressable onPress={fotoSec} style={s.logoKap}>
              <Logo ad={ad || "?"} renk={renk} gorsel={gorsel} boyut={80} />
              <View style={s.kameraRozet}>
                <Ionicons name="camera" size={14} color="#fff" />
              </View>
            </Pressable>
            {gorsel && (
              <Pressable onPress={() => setGorsel(undefined)} hitSlop={8} style={{ marginTop: 8 }}>
                <Text style={s.gorselSifirla}>
                  {en ? "Reset to default logo" : "Varsayılan logoya dön"}
                </Text>
              </Pressable>
            )}
          </View>

          <Text style={s.etiket}>
            {en ? "Subscription details" : "Abonelik bilgileri"}
          </Text>
          <TextInput
            style={s.input}
            placeholder={en ? "Subscription name" : "Abonelik adı"}
            placeholderTextColor={R.soluk}
            value={ad}
            onChangeText={setAd}
          />
          <TextInput
            style={s.input}
            placeholder={en ? "Plan name (e.g. Standard)" : "Plan adı (örn. Standart)"}
            placeholderTextColor={R.soluk}
            value={plan}
            onChangeText={setPlan}
          />

          {eslesenServis && (
            <View style={{ marginTop: 4 }}>
              <Text style={s.kucukEtiket}>
                {en ? `${eslesenServis.ad} preset plans` : `${eslesenServis.ad} hazır planları`}
              </Text>
              <View style={s.hazirPlanlar}>
                {eslesenServis.planlar.map((p) => {
                  const seciliMi = plan.trim().toLowerCase() === p.ad.toLowerCase();
                  return (
                    <Pressable
                      key={p.ad}
                      onPress={() => hazirPlanSec(p)}
                      style={[s.planChip, seciliMi && s.planChipAktif]}
                    >
                      <Text style={[s.planChipYazi, seciliMi && s.planChipYaziAktif]}>
                        {planAdiCevir(p.ad, dil)}
                        {p.fiyat !== undefined ? ` · ${para(p.fiyat)}` : ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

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
                  ? `Yearly total price (${BIRIM_SEMBOL[birim]})`
                  : `Yıllık toplam fiyat (${BIRIM_SEMBOL[birim]})`
                : en
                  ? `Monthly price (${BIRIM_SEMBOL[birim]})`
                  : `Aylık fiyat (${BIRIM_SEMBOL[birim]})`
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

          {(() => {
            const degisim = fiyatDegisimBilgisi(hedefKayit);
            if (!degisim) return null;
            return (
              <View
                style={[
                  s.karsilikKutu,
                  {
                    marginTop: 8,
                    backgroundColor: degisim.arttiMi ? R.turuncuAcik : R.yesilAcik,
                  },
                ]}
              >
                <Ionicons
                  name={degisim.arttiMi ? "trending-up" : "trending-down"}
                  size={16}
                  color={degisim.arttiMi ? R.turuncu : R.yesil}
                />
                <Text
                  style={[
                    s.karsilikYazi,
                    { color: degisim.arttiMi ? R.turuncu : R.yesil },
                  ]}
                >
                  {en
                    ? `Previous price: ${para(degisim.onceki, hedefKayit.birim)} (${degisim.arttiMi ? "+" : ""}${degisim.yuzde}%)`
                    : `Önceki fiyat: ${para(degisim.onceki, hedefKayit.birim)} (${degisim.arttiMi ? "+" : ""}%${degisim.yuzde} değişim)`}
                </Text>
              </View>
            );
          })()}

          <DondurmaAlani donduruldu={donduruldu} onDegistir={setDonduruldu} />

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
            onAcikDegistir={setDenemeAcik}
            kalanGun={denemeGun}
            onKalanGunDegistir={setDenemeGun}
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
            style={({ pressed }) => [s.kaydetButon, pressed && { opacity: 0.85 }]}
            onPress={kaydet}
          >
            <Text style={s.kaydetYazi}>
              {en ? "Save changes" : "Değişiklikleri kaydet"}
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.silButon, pressed && { opacity: 0.8 }]}
            onPress={kaldirOnay}
          >
            <Ionicons name="trash-outline" size={18} color={R.kirmizi} />
            <Text style={s.silYazi}>
              {en ? "Remove subscription" : "Aboneliği kaldır"}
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
    bulunamadi: { flex: 1, alignItems: "center", justifyContent: "center" },
    bulunamadiYazi: { color: R.soluk, fontSize: 16 },
    logoKap: { position: "relative" },
    kameraRozet: {
      position: "absolute",
      right: -4,
      bottom: -4,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: R.ana,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
      borderColor: R.bg,
    },
    gorselSifirla: { color: R.ana, fontSize: 13, fontWeight: "700" },
    etiket: { color: R.yazi, fontWeight: "700", fontSize: 16, marginTop: 18, marginBottom: 10 },
    kucukEtiket: { color: R.soluk, fontWeight: "600", fontSize: 13, marginBottom: 8 },
    input: {
      backgroundColor: R.kart,
      color: R.yazi,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      ...kartSinir,
      ...golge,
    },
    hazirPlanlar: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    planChip: {
      backgroundColor: R.kart,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderWidth: 1.5,
      borderColor: koyuMu ? R.cizgi : "transparent",
      ...golge,
    },
    planChipAktif: { backgroundColor: R.anaAcik, borderColor: R.ana },
    planChipYazi: { color: R.yazi, fontSize: 12, fontWeight: "600" },
    planChipYaziAktif: { color: R.ana, fontWeight: "700" },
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
    kaydetButon: {
      backgroundColor: R.ana,
      borderRadius: 16,
      padding: 16,
      alignItems: "center",
      marginTop: 26,
      ...golge,
    },
    kaydetYazi: { color: "#fff", fontWeight: "800", fontSize: 16 },
    silButon: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: R.kirmiziAcik,
      borderRadius: 16,
      padding: 15,
      marginTop: 12,
    },
    silYazi: { color: R.kirmizi, fontWeight: "800", fontSize: 15 },
  });
}
