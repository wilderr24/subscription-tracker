import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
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
import { useDil } from "../lib/dil";
import { useSubs } from "../lib/store";
import { RenkPaleti, useTema } from "../lib/tema";

export default function KarsilamaEkrani() {
  const { profilAdiKaydet } = useSubs();
  const { dil, dilDegistir } = useDil();
  const { R, golge, buyukGolge, koyuMu, tercihDegistir } = useTema();
  const en = dil === "en";

  const [ad, setAd] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);

  const s = useMemo(() => stilleriOlustur(R, golge, buyukGolge, koyuMu), [R, golge, buyukGolge, koyuMu]);

  const ozellikler = [
    {
      ikon: "wallet-outline" as const,
      renk: R.ana,
      arka: R.anaAcik,
      baslik: en ? "Subscriptions & Installments Together" : "Abonelik ve Taksitler Tek Yerde",
      aciklama: en
        ? "See all your recurring payments and credit card installments at a glance."
        : "Aylık sabit giderlerini ve kart taksitlerini tek bakışta gör.",
    },
    {
      ikon: "notifications-outline" as const,
      renk: R.taksit,
      arka: R.taksitAcik,
      baslik: en ? "Smart Payment Reminders" : "Akıllı Ödeme Hatırlatıcıları",
      aciklama: en
        ? "Get notified before renewal dates and avoid surprise charges."
        : "Ödeme günü gelmeden bildirim al, sürpriz kesintileri önle.",
    },
    {
      ikon: "shield-checkmark-outline" as const,
      renk: R.mavi,
      arka: R.maviAcik,
      baslik: en ? "100% On-Device & Private" : "%100 Cihazında ve Gizli",
      aciklama: en
        ? "No account required — your data stays strictly on your phone."
        : "Üyelik gerekmez, tüm verilerin yalnızca kendi telefonunda tutulur.",
    },
  ];

  async function basla() {
    const temiz = ad.trim();
    if (!temiz) {
      Alert.alert(
        en ? "Enter your name" : "İsmini yaz",
        en
          ? "Please enter your name so we know how to greet you."
          : "Devam etmek için sana nasıl hitap edeceğimizi yazabilirsin.",
      );
      return;
    }
    try {
      setKaydediliyor(true);
      await profilAdiKaydet(temiz);
    } catch {
      Alert.alert(
        en ? "Error" : "Hata",
        en ? "Could not save your name." : "İsim kaydedilirken bir sorun oluştu.",
      );
      setKaydediliyor(false);
    }
  }

  return (
    <SafeAreaView style={s.kap}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={s.icerik}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={s.ustTercihBar}>
            <Pressable
              onPress={() => dilDegistir(en ? "tr" : "en")}
              style={s.tercihKapsul}
            >
              <Ionicons name="language-outline" size={16} color={R.ana} />
              <Text style={s.tercihYazi}>{en ? "TR · Türkçe" : "EN · English"}</Text>
            </Pressable>

            <Pressable
              onPress={() => tercihDegistir(koyuMu ? "acik" : "koyu")}
              style={s.tercihKapsul}
            >
              <Ionicons
                name={koyuMu ? "sunny-outline" : "moon-outline"}
                size={16}
                color={R.ana}
              />
              <Text style={s.tercihYazi}>
                {koyuMu
                  ? en
                    ? "Light"
                    : "Açık"
                  : en
                    ? "Dark"
                    : "Koyu"}
              </Text>
            </Pressable>
          </View>

          <View style={s.hero}>
            <View style={s.halkaBuyuk} />
            <View style={s.halkaKucuk} />
            <View style={s.ikonGrup}>
              <View style={s.anaRozet}>
                <Ionicons name="wallet" size={30} color="#fff" />
              </View>
              <View style={s.yanRozet}>
                <Ionicons name="card" size={18} color="#fff" />
              </View>
            </View>
            <Text style={s.heroEtiket}>{en ? "WELCOME" : "HOŞ GELDİN"}</Text>
            <Text style={s.heroBaslik}>
              {en
                ? "Stay effortlessly on top of your payments"
                : "Bütçeni yormadan ödemelerini yönet"}
            </Text>
            <Text style={s.heroAlt}>
              {en
                ? "Track your digital subscriptions and shopping installments in one place."
                : "Dijital aboneliklerini ve taksitli alışverişlerini zahmetsizce takip et."}
            </Text>
          </View>

          <View style={s.ozellikListesi}>
            {ozellikler.map((oz) => (
              <View key={oz.baslik} style={s.ozellikKart}>
                <View style={[s.ozellikIkon, { backgroundColor: oz.arka }]}>
                  <Ionicons name={oz.ikon} size={22} color={oz.renk} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.ozellikBaslik}>{oz.baslik}</Text>
                  <Text style={s.ozellikAciklama}>{oz.aciklama}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={s.formKart}>
            <Text style={s.soruBaslik}>
              {en ? "What should we call you?" : "Sana nasıl hitap edelim?"}
            </Text>
            <Text style={s.soruAlt}>
              {en
                ? "Asked only once — you can change it anytime in Settings."
                : "Bu bilgi yalnızca bir kez sorulur, dilediğinde Ayarlar'dan değiştirebilirsin."}
            </Text>
            <TextInput
              style={s.input}
              placeholder={en ? "Your name (e.g. Kerim)" : "Adın (örn. Kerim)"}
              placeholderTextColor={R.soluk}
              value={ad}
              onChangeText={setAd}
              maxLength={30}
              autoCapitalize="words"
              returnKeyType="done"
              onSubmitEditing={basla}
            />
            <Pressable
              onPress={basla}
              disabled={kaydediliyor}
              style={({ pressed }) => [
                s.buton,
                (pressed || kaydediliyor) && { opacity: 0.88, transform: [{ scale: 0.99 }] },
              ]}
            >
              <Text style={s.butonYazi}>{en ? "Get Started" : "Başlayalım"}</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function stilleriOlustur(
  R: RenkPaleti,
  golge: ViewStyle,
  buyukGolge: ViewStyle,
  koyuMu: boolean,
) {
  return StyleSheet.create({
    kap: { flex: 1, backgroundColor: R.bg },
    icerik: { padding: 20, paddingBottom: 36, flexGrow: 1, justifyContent: "center" },
    ustTercihBar: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 8,
      marginBottom: 12,
    },
    tercihKapsul: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: R.kart,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: R.cizgi,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 14,
      ...golge,
    },
    tercihYazi: { color: R.yazi, fontSize: 12, fontWeight: "700" },
    hero: {
      backgroundColor: R.gece,
      borderRadius: 28,
      padding: 26,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: "rgba(133, 119, 250, 0.28)",
      overflow: "hidden",
      ...buyukGolge,
    },
    halkaBuyuk: {
      position: "absolute",
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: "rgba(108, 92, 231, 0.28)",
      top: -70,
      right: -50,
    },
    halkaKucuk: {
      position: "absolute",
      width: 130,
      height: 130,
      borderRadius: 65,
      backgroundColor: "rgba(13, 148, 136, 0.25)",
      bottom: -45,
      left: -30,
    },
    ikonGrup: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
    anaRozet: {
      width: 58,
      height: 58,
      borderRadius: 20,
      backgroundColor: R.ana,
      alignItems: "center",
      justifyContent: "center",
    },
    yanRozet: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: R.taksit,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: -10,
      marginTop: 18,
      borderWidth: 2,
      borderColor: R.gece,
    },
    heroEtiket: {
      color: "#A5B4FC",
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 1.2,
    },
    heroBaslik: {
      color: "#fff",
      fontSize: 26,
      fontWeight: "800",
      marginTop: 6,
      lineHeight: 33,
    },
    heroAlt: {
      color: "#CBD5E1",
      fontSize: 14,
      marginTop: 8,
      lineHeight: 20,
    },
    ozellikListesi: { marginTop: 18, gap: 10 },
    ozellikKart: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: R.kart,
      borderRadius: 18,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: R.cizgi,
      padding: 14,
      gap: 12,
      ...golge,
    },
    ozellikIkon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    ozellikBaslik: { color: R.yazi, fontSize: 14, fontWeight: "700" },
    ozellikAciklama: { color: R.soluk, fontSize: 12, marginTop: 2 },
    formKart: {
      backgroundColor: R.kart,
      borderRadius: 24,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: R.cizgi,
      padding: 20,
      marginTop: 18,
      ...golge,
    },
    soruBaslik: { color: R.yazi, fontSize: 18, fontWeight: "800" },
    soruAlt: { color: R.soluk, fontSize: 12, marginTop: 4, marginBottom: 14 },
    input: {
      backgroundColor: R.girdi,
      color: R.yazi,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 16,
      fontWeight: "600",
    },
    buton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: R.ana,
      borderRadius: 16,
      paddingVertical: 16,
      marginTop: 14,
      ...golge,
    },
    butonYazi: { color: "#fff", fontSize: 16, fontWeight: "800" },
  });
}
