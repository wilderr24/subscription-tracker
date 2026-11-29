import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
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
import { KATEGORILER, Plan } from "../lib/katalog";
import {
  Abonelik,
  kalanAySayisi,
  OdemePeriyodu,
  para,
  useSubs,
} from "../lib/store";
import { R, golge } from "../lib/tema";

export default function Duzenle() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { tumKayitlar, guncelle, sil, kaliciSil } = useSubs();
  const { katalog } = useKatalog();

  const mevcut = tumKayitlar.find((a) => a.id === id);
  const [baslangicKayit, setBaslangicKayit] = useState<Abonelik | null>(mevcut ?? null);

  const [ad, setAd] = useState(mevcut?.ad ?? "");
  const [plan, setPlan] = useState(mevcut?.plan ?? "");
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

  useEffect(() => {
    if (!mevcut || baslangicKayit?.id === mevcut.id) return;
    setBaslangicKayit(mevcut);
    setAd(mevcut.ad);
    setPlan(mevcut.plan);
    setPeriyot(mevcut.periyot);
    setFiyat(String(mevcut.tutar));
    setGun(String(mevcut.odemeGunu));
    setOdemeAyi(mevcut.odemeAyi ?? new Date(mevcut.baslangicTarihi).getMonth());
    setSuresiz(mevcut.suresiz);
    setKalanAy(String(Math.max(1, kalanAySayisi(mevcut) ?? 12)));
    setKategori(mevcut.kategori);
    setRenk(mevcut.renk);
    setGorsel(mevcut.gorsel);
  }, [mevcut, baslangicKayit?.id]);

  const hedefKayit = mevcut ?? baslangicKayit;

  if (!hedefKayit) {
    return (
      <SafeAreaView style={s.kap}>
        <View style={s.ust}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={28} color={R.yazi} />
          </Pressable>
          <Text style={s.baslik}>Aboneliği düzenle</Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={s.bulunamadi}>
          <Text style={s.bulunamadiYazi}>Abonelik bulunamadı.</Text>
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
      Alert.alert("İzin gerekli", "Fotoğraf seçmek için galeri izni vermelisin.");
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
      const yeniTutar =
        periyot === "yillik" ? Number((p.fiyat * 12).toFixed(2)) : p.fiyat;
      setFiyat(String(yeniTutar));
    }
  }

  function kaydet() {
    if (!hedefKayit) return;
    if (!ad.trim()) {
      Alert.alert("İsim gerekli", "Lütfen aboneliğin adını gir.");
      return;
    }
    const tutar = parseFloat(fiyat.replace(",", "."));
    if (!Number.isFinite(tutar) || tutar < 0) {
      Alert.alert(
        "Geçersiz fiyat",
        `${periyot === "yillik" ? "Yıllık" : "Aylık"} fiyatı sıfır veya daha büyük bir sayı olarak gir.`,
      );
      return;
    }
    const dogrulanan = odemeVeSureDogrula(gun, suresiz, kalanAy);
    if (!dogrulanan) return;

    guncelle(hedefKayit.id, {
      ad: ad.trim(),
      plan: plan.trim() || "Standart",
      tutar,
      periyot,
      suresiz,
      kalanAy: dogrulanan.kalanAy,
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
      `${hedefKayit.ad} kaldırılsın mı?`,
      "Sonlandır dersen geçmiş aylardaki gider kaydın korunur. Yanlış eklediysen Tamamen sil ile tüm geçmişten kaldırabilirsin.",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Sonlandır",
          onPress: () => {
            sil(hedefKayit.id);
            router.back();
          },
        },
        {
          text: "Tamamen sil",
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
          <Text style={s.baslik}>Aboneliği düzenle</Text>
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
                <Text style={s.gorselSifirla}>Varsayılan logoya dön</Text>
              </Pressable>
            )}
          </View>

          <Text style={s.etiket}>Abonelik bilgileri</Text>
          <TextInput
            style={s.input}
            placeholder="Abonelik adı"
            placeholderTextColor={R.soluk}
            value={ad}
            onChangeText={setAd}
          />
          <TextInput
            style={s.input}
            placeholder="Plan adı (örn. Standart)"
            placeholderTextColor={R.soluk}
            value={plan}
            onChangeText={setPlan}
          />

          {eslesenServis && (
            <View style={{ marginTop: 4 }}>
              <Text style={s.kucukEtiket}>{eslesenServis.ad} hazır planları</Text>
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
                        {p.ad}
                        {p.fiyat !== undefined ? ` · ${para(p.fiyat)}` : ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          <PeriyotSecici deger={periyot} onDegistir={setPeriyot} />

          <Text style={s.etiket}>
            {periyot === "yillik" ? "Yıllık toplam tutar (₺)" : "Aylık tutar (₺)"}
          </Text>
          <TextInput
            style={s.input}
            placeholder={
              periyot === "yillik"
                ? "Yıllık toplam fiyat (örn. 1199.90)"
                : "Aylık fiyat (örn. 199.90)"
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
                Aylık karşılığı: <Text style={{ fontWeight: "800" }}>{para(girilenTutar / 12)}</Text> / ay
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

          <Text style={s.etiket}>Kategori</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {KATEGORILER.map((k) => (
              <Pressable
                key={k}
                onPress={() => setKategori(k)}
                style={[s.chip, kategori === k && s.chipAktif]}
              >
                <Text style={{ color: kategori === k ? "#fff" : R.yazi, fontWeight: "600" }}>
                  {k}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={({ pressed }) => [s.kaydetButon, pressed && { opacity: 0.85 }]}
            onPress={kaydet}
          >
            <Text style={s.kaydetYazi}>Değişiklikleri kaydet</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.silButon, pressed && { opacity: 0.8 }]}
            onPress={kaldirOnay}
          >
            <Ionicons name="trash-outline" size={18} color={R.kirmizi} />
            <Text style={s.silYazi}>Aboneliği kaldır</Text>
          </Pressable>
        </ScrollView>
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
    ...golge,
  },
  hazirPlanlar: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  planChip: {
    backgroundColor: R.kart,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: "transparent",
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
    ...golge,
  },
  chipAktif: { backgroundColor: R.ana },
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
    backgroundColor: "#FFE9EC",
    borderRadius: 16,
    padding: 15,
    marginTop: 12,
  },
  silYazi: { color: R.kirmizi, fontWeight: "800", fontSize: 15 },
});
