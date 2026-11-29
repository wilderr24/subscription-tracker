import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Logo from "../../components/logo";
import { useKatalog } from "../../lib/fiyatlar";
import { para } from "../../lib/store";
import { golge, R } from "../../lib/tema";

function kaynagiAc(url?: string) {
  if (!url) return;
  Linking.openURL(url).catch((error) => {
    console.error("Abonelik sayfası açılamadı:", error);
    Alert.alert("Sayfa açılamadı", "Resmi abonelik sayfasına şu anda ulaşılamıyor.");
  });
}

export default function Guncel() {
  const { katalog, kontrolTarihi, not, kaynak, yukleniyor } = useKatalog();
  const [arama, setArama] = useState("");
  const [seciliKat, setSeciliKat] = useState("Tümü");

  const kategoriler = [
    "Tümü",
    ...Array.from(new Set(katalog.map((k) => k.kategori))),
  ];

  const filtreli = katalog.filter((k) => {
    const katUygun = seciliKat === "Tümü" || k.kategori === seciliKat;
    const aramaUygun = k.ad.toLowerCase().includes(arama.trim().toLowerCase());
    return katUygun && aramaUygun;
  });

  return (
    <SafeAreaView style={s.kap} edges={["top"]}>
      <FlatList
        data={filtreli}
        keyExtractor={(k) => k.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <Text style={s.ustEtiket}>KATALOG & FİYATLAR</Text>
            <Text style={s.baslik}>Güncel Abonelikler</Text>
            <Text style={s.alt}>
              Son kontrol: {kontrolTarihi} ·{" "}
              {yukleniyor
                ? "Güncelleniyor..."
                : kaynak === "internet"
                  ? "İnternetten güncel"
                  : "Kayıtlı liste"}
            </Text>

            <View style={s.aramaKap}>
              <Ionicons name="search" size={18} color={R.soluk} />
              <TextInput
                style={s.aramaInput}
                placeholder="Servis ara (örn. Netflix, ChatGPT)"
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

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.katSerit}
            >
              {kategoriler.map((kat) => {
                const aktif = seciliKat === kat;
                return (
                  <Pressable
                    key={kat}
                    onPress={() => setSeciliKat(kat)}
                    style={[s.katChip, aktif && s.katChipAktif]}
                  >
                    <Text style={[s.katChipYazi, aktif && s.katChipYaziAktif]}>{kat}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={s.notMetin}>{not}</Text>
          </View>
        }
        renderItem={({ item: k }) => (
          <View style={s.kart}>
            <View style={s.kartBaslik}>
              <Logo ad={k.ad} renk={k.renk} boyut={44} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.ad}>{k.ad}</Text>
                <Text style={s.kat}>{k.kategori}</Text>
              </View>
              {k.kaynak && (
                <Pressable
                  onPress={() => kaynagiAc(k.kaynak)}
                  accessibilityRole="link"
                  style={s.disBaglanti}
                >
                  <Text style={s.kaynak}>Site ↗</Text>
                </Pressable>
              )}
            </View>
            {k.planlar.map((p, index) => (
              <View key={p.ad} style={s.satir}>
                <Text style={s.planAd}>{p.ad}</Text>
                <View style={{ alignItems: "flex-end", flexShrink: 1 }}>
                  <Text style={[s.fiyat, p.fiyat === undefined && { color: R.soluk }]}>
                    {p.fiyat === undefined ? p.fiyatNotu : para(p.fiyat)}
                  </Text>
                  {p.tahmini && <Text style={s.tahmini}>Tahmini</Text>}
                </View>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/ekle",
                      params: { servis: k.id, plan: String(index) },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${k.ad} ${p.ad} aboneliğini ekle`}
                  hitSlop={8}
                  style={s.ekle}
                >
                  <Ionicons name="add-circle" size={26} color={R.ana} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  kap: { flex: 1, backgroundColor: R.bg },
  ustEtiket: { color: R.ana, fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  baslik: { fontSize: 28, fontWeight: "800", color: R.yazi, marginTop: 2 },
  alt: { color: R.soluk, fontSize: 13, marginTop: 4, marginBottom: 14 },
  aramaKap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: R.kart,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
    ...golge,
  },
  aramaInput: { flex: 1, marginLeft: 8, color: R.yazi },
  katSerit: { gap: 8, paddingVertical: 14 },
  katChip: {
    backgroundColor: R.kart,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    ...golge,
  },
  katChipAktif: { backgroundColor: R.ana },
  katChipYazi: { color: R.yazi, fontSize: 13, fontWeight: "700" },
  katChipYaziAktif: { color: "#fff" },
  notMetin: { color: R.soluk, fontSize: 12, marginBottom: 14, lineHeight: 17 },
  kart: {
    backgroundColor: R.kart,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    ...golge,
  },
  kartBaslik: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  ad: { fontSize: 17, fontWeight: "800", color: R.yazi },
  kat: { color: R.soluk, fontSize: 12, marginTop: 1 },
  disBaglanti: {
    backgroundColor: R.anaAcik,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  kaynak: { color: R.ana, fontSize: 12, fontWeight: "700" },
  satir: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: R.cizgi,
  },
  planAd: { color: R.yazi, flex: 1, paddingRight: 8, fontWeight: "600" },
  fiyat: { fontWeight: "800", color: R.ana },
  tahmini: { color: R.soluk, fontSize: 11, marginTop: 2 },
  ekle: { marginLeft: 12, padding: 2 },
});
