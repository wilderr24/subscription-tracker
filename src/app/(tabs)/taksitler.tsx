import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { kartAdiCevir, kategoriCevir, useDil } from "../../lib/dil";
import { useKur } from "../../lib/kur";
import {
  kalanEtiket,
  kalanGun,
  para,
  taksitDurumu,
  taksitKategoriTemasi,
  useSubs,
} from "../../lib/store";
import { RenkPaleti, useTema } from "../../lib/tema";

export default function Taksitler() {
  const { aktifTaksitler, taksitSil, taksitKaliciSil } = useSubs();
  const { dil } = useDil();
  const { anaBirim, cevir, anaPara } = useKur();
  const { R, golge, buyukGolge, koyuMu } = useTema();
  const en = dil === "en";

  const s = useMemo(
    () => stilleriOlustur(R, golge, buyukGolge, koyuMu),
    [R, golge, buyukGolge, koyuMu],
  );

  const [seciliKart, setSeciliKart] = useState<string>("Tümü");

  const kartlar = [
    "Tümü",
    ...Array.from(new Set(aktifTaksitler.map((t) => t.kartAdi.trim()).filter(Boolean))),
  ];

  const filtreli =
    seciliKart === "Tümü"
      ? aktifTaksitler
      : aktifTaksitler.filter((t) => t.kartAdi.trim() === seciliKart);

  const sirali = [...filtreli].sort((a, b) => kalanGun(a) - kalanGun(b));

  const buAyToplam = aktifTaksitler.reduce(
    (t, x) => t + cevir(x.aylikTutar, x.birim),
    0,
  );
  const toplamKalanBorc = aktifTaksitler.reduce(
    (t, x) => t + cevir(taksitDurumu(x).kalanBorc, x.birim),
    0,
  );
  const genelToplamBorc = aktifTaksitler.reduce(
    (t, x) => t + cevir(taksitDurumu(x).toplamTutar, x.birim),
    0,
  );
  const odenenToplam = Math.max(0, genelToplamBorc - toplamKalanBorc);
  const genelOran = genelToplamBorc > 0 ? odenenToplam / genelToplamBorc : 0;

  function hizliKaldir(id: string, ad: string) {
    Alert.alert(
      en ? `Remove ${ad}?` : `${ad} taksiti kaldırılsın mı?`,
      en
        ? "Choose 'End' if paid off early to keep past history, or 'Delete all' if added by mistake."
        : "Erken kapattıysan Sonlandır'ı seçerek geçmiş ayların kaydını koruyabilirsin. Yanlış eklediysen Tamamen sil'i seç.",
      [
        { text: en ? "Cancel" : "Vazgeç", style: "cancel" },
        { text: en ? "End" : "Sonlandır", onPress: () => taksitSil(id) },
        { text: en ? "Delete all" : "Tamamen sil", style: "destructive", onPress: () => taksitKaliciSil(id) },
      ],
    );
  }

  return (
    <SafeAreaView style={s.kap} edges={["top"]}>
      <FlatList
        data={sirali}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 110 }}
        ListHeaderComponent={
          <View>
            <View style={s.ustSatir}>
              <View>
                <Text style={s.ustEtiket}>
                  {en ? "CARDS & SHOPPING" : "KREDİ KARTI & ALIŞVERİŞ"}
                </Text>
                <Text style={s.baslik}>
                  {en ? "Installments" : "Taksitlerim"}
                </Text>
              </View>
              <Pressable
                style={s.ustEkleButon}
                onPress={() => router.push("/taksit-ekle")}
              >
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={s.ustEkleYazi}>
                  {en ? "Add Plan" : "Taksit Ekle"}
                </Text>
              </Pressable>
            </View>

            <View style={s.heroKart}>
              <View style={s.halkaSag} />
              <Text style={s.heroEtiket}>
                {en ? "TOTAL REMAINING INSTALLMENT DEBT" : "TOPLAM KALAN TAKSİT BORCU"}
              </Text>
              <Text style={s.heroTutar}>{para(toplamKalanBorc, anaBirim)}</Text>

              <View style={s.heroKutular}>
                <View style={s.heroKutu}>
                  <Text style={s.heroKutuBaslik}>
                    {en ? "Due This Month" : "Bu Ay Ödenecek"}
                  </Text>
                  <Text style={s.heroKutuDeger}>{para(buAyToplam, anaBirim)}</Text>
                </View>
                <View style={s.heroKutu}>
                  <Text style={s.heroKutuBaslik}>
                    {en ? "Paid So Far" : "Şimdiye Dek Ödenen"}
                  </Text>
                  <Text style={s.heroKutuDeger}>{para(odenenToplam, anaBirim)}</Text>
                </View>
              </View>

              {aktifTaksitler.length > 0 && (
                <View style={{ marginTop: 14 }}>
                  <View style={s.heroCubukArka}>
                    <View
                      style={[
                        s.heroCubukDolu,
                        { width: `${Math.min(100, Math.round(genelOran * 100))}%` },
                      ]}
                    />
                  </View>
                  <View style={s.heroAltSatir}>
                    <Text style={s.heroAltYazi}>
                      {en
                        ? `${Math.round(genelOran * 100)}% of total debt paid off`
                        : `Borcun %${Math.round(genelOran * 100)} kadarı tamamlandı`}
                    </Text>
                    <Text style={s.heroAltYazi}>
                      {en
                        ? `${aktifTaksitler.length} active`
                        : `${aktifTaksitler.length} aktif taksit`}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {kartlar.length > 2 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.filtreSatir}
              >
                {kartlar.map((k) => {
                  const aktif = seciliKart === k;
                  return (
                    <Pressable
                      key={k}
                      onPress={() => setSeciliKart(k)}
                      style={[s.filtreChip, aktif && s.filtreChipAktif]}
                    >
                      <Text style={[s.filtreYazi, aktif && s.filtreYaziAktif]}>
                        {kartAdiCevir(k, dil)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <View style={s.bolumSatir}>
              <Text style={s.bolum}>
                {en ? "Active Installments" : "Aktif Taksitler"}
              </Text>
              {sirali.length > 0 && (
                <Text style={s.ipucu}>
                  {en ? "Tap to edit" : "Düzenlemek için dokun"}
                </Text>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={s.bosKart}>
            <View style={s.bosIkon}>
              <Ionicons name="card-outline" size={34} color={R.taksit} />
            </View>
            <Text style={s.bosBaslik}>
              {en ? "No installments yet" : "Henüz ekli taksit yok"}
            </Text>
            <Text style={s.bosAlt}>
              {en
                ? "Add phone, laptop, fashion or shopping installments to track remaining months and balance."
                : "Telefon, bilgisayar, giyim veya alışveriş taksitlerini ekleyerek kalan ay ve borç tutarını kolayca takip et."}
            </Text>
            <Pressable
              style={s.bosButon}
              onPress={() => router.push("/taksit-ekle")}
            >
              <Ionicons name="add-circle-outline" size={20} color="#fff" />
              <Text style={s.bosButonYazi}>
                {en ? "Add first installment" : "İlk taksitini ekle"}
              </Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          const durum = taksitDurumu(item);
          const n = kalanGun(item);
          const yakin = n <= 3;
          const katBilgi = taksitKategoriTemasi(item.kategori, koyuMu);
          const vurguRenk = katBilgi.renk;

          return (
            <Pressable
              onPress={() => router.push({ pathname: "/taksit-ekle", params: { id: item.id } })}
              onLongPress={() => hizliKaldir(item.id, item.ad)}
              style={({ pressed }) => [s.kart, pressed && { transform: [{ scale: 0.98 }] }]}
            >
              <View style={s.kartUst}>
                <View style={[s.katIkon, { backgroundColor: vurguRenk }]}>
                  <Ionicons name={katBilgi.ikon} size={22} color="#fff" />
                </View>
                <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
                  <Text style={s.kartAd} numberOfLines={1}>
                    {item.ad}
                  </Text>
                  <View style={s.etiketSatir}>
                    <View style={[s.kartRozet, { backgroundColor: katBilgi.acik }]}>
                      <Ionicons name="card-outline" size={12} color={vurguRenk} />
                      <Text style={[s.kartRozetYazi, { color: vurguRenk }]}>
                        {kartAdiCevir(item.kartAdi, dil)}
                      </Text>
                    </View>
                    <Text style={s.katYazi}>{kategoriCevir(item.kategori, dil)}</Text>
                  </View>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={s.aylikTutar}>
                    {para(item.aylikTutar, item.birim)}
                    <Text style={s.ayEk}>{en ? " /mo" : " /ay"}</Text>
                  </Text>
                  {item.birim !== anaBirim && (
                    <Text style={s.katYazi}>
                      ≈ {anaPara(item.aylikTutar, item.birim)}
                    </Text>
                  )}
                  <View
                    style={[
                      s.gunRozet,
                      { backgroundColor: yakin ? R.kirmiziAcik : katBilgi.acik },
                    ]}
                  >
                    <Text
                      style={[
                        s.gunRozetYazi,
                        { color: yakin ? R.kirmizi : vurguRenk },
                      ]}
                    >
                      {kalanEtiket(n, dil)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={s.ilerlemeBolum}>
                <View style={s.cubukArka}>
                  <View
                    style={[
                      s.cubukDolu,
                      {
                        width: `${Math.round(durum.oran * 100)}%`,
                        backgroundColor: vurguRenk,
                      },
                    ]}
                  />
                </View>
                <View style={s.ilerlemeAlt}>
                  <Text style={s.taksitSayac}>
                    {en
                      ? `${durum.kacinci} / ${durum.toplam} (${durum.kalanAdet} mo left)`
                      : `${durum.kacinci} / ${durum.toplam}. taksit (${durum.kalanAdet} ay kaldı)`}
                  </Text>
                  <Text style={s.kalanBorcYazi}>
                    {en
                      ? `Rem: ${para(durum.kalanBorc, item.birim)}`
                      : `Kalan: ${para(durum.kalanBorc, item.birim)}`}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      <Pressable
        style={({ pressed }) => [s.fab, pressed && { transform: [{ scale: 0.92 }] }]}
        onPress={() => router.push("/taksit-ekle")}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </Pressable>
    </SafeAreaView>
  );
}

function stilleriOlustur(
  R: RenkPaleti,
  golge: ViewStyle,
  buyukGolge: ViewStyle,
  koyuMu: boolean,
) {
  const kartSinir = koyuMu ? { borderWidth: 1, borderColor: R.cizgi } : {};
  return StyleSheet.create({
    kap: { flex: 1, backgroundColor: R.bg },
    ustSatir: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    ustEtiket: { color: R.taksit, fontSize: 11, fontWeight: "800", letterSpacing: 1 },
    baslik: { color: R.yazi, fontSize: 28, fontWeight: "800", marginTop: 2 },
    ustEkleButon: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: R.taksit,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 14,
      ...golge,
    },
    ustEkleYazi: { color: "#fff", fontWeight: "700", fontSize: 13 },
    heroKart: {
      backgroundColor: R.taksitHero,
      borderRadius: 26,
      padding: 22,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: "rgba(45, 212, 191, 0.28)",
      overflow: "hidden",
      ...buyukGolge,
    },
    halkaSag: {
      position: "absolute",
      width: 170,
      height: 170,
      borderRadius: 85,
      backgroundColor: "rgba(20, 184, 166, 0.22)",
      top: -60,
      right: -40,
    },
    heroEtiket: { color: "#99F6E4", fontSize: 11, fontWeight: "800", letterSpacing: 1 },
    heroTutar: { color: "#fff", fontSize: 34, fontWeight: "800", marginTop: 6, marginBottom: 14 },
    heroKutular: { flexDirection: "row", gap: 10 },
    heroKutu: {
      flex: 1,
      backgroundColor: "rgba(255,255,255,0.1)",
      borderRadius: 16,
      padding: 12,
    },
    heroKutuBaslik: { color: "#CCFBF1", fontSize: 12 },
    heroKutuDeger: { color: "#fff", fontSize: 16, fontWeight: "800", marginTop: 4 },
    heroCubukArka: {
      height: 8,
      backgroundColor: "rgba(255,255,255,0.18)",
      borderRadius: 4,
      overflow: "hidden",
    },
    heroCubukDolu: { height: 8, backgroundColor: "#2DD4BF", borderRadius: 4 },
    heroAltSatir: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
    heroAltYazi: { color: "#CCFBF1", fontSize: 12, fontWeight: "600" },
    filtreSatir: { gap: 8, paddingTop: 16 },
    filtreChip: {
      backgroundColor: R.kart,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      ...kartSinir,
      ...golge,
    },
    filtreChipAktif: { backgroundColor: R.taksit, borderColor: R.taksit },
    filtreYazi: { color: R.yazi, fontWeight: "700", fontSize: 13 },
    filtreYaziAktif: { color: "#fff" },
    bolumSatir: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "baseline",
      marginTop: 22,
      marginBottom: 12,
    },
    bolum: { color: R.yazi, fontSize: 18, fontWeight: "800" },
    ipucu: { color: R.soluk, fontSize: 12 },
    kart: {
      backgroundColor: R.kart,
      borderRadius: 22,
      padding: 16,
      marginBottom: 12,
      ...kartSinir,
      ...golge,
    },
    kartUst: { flexDirection: "row", alignItems: "center" },
    katIkon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    kartAd: { color: R.yazi, fontSize: 16, fontWeight: "800" },
    etiketSatir: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
    kartRozet: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
    },
    kartRozetYazi: { fontSize: 11, fontWeight: "700" },
    katYazi: { color: R.soluk, fontSize: 12 },
    aylikTutar: { color: R.yazi, fontSize: 16, fontWeight: "800" },
    ayEk: { color: R.soluk, fontSize: 12, fontWeight: "600" },
    gunRozet: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginTop: 5 },
    gunRozetYazi: { fontSize: 11, fontWeight: "700" },
    ilerlemeBolum: {
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: R.cizgi,
    },
    cubukArka: {
      height: 8,
      backgroundColor: R.girdi,
      borderRadius: 4,
      overflow: "hidden",
    },
    cubukDolu: { height: 8, borderRadius: 4 },
    ilerlemeAlt: { flexDirection: "row", justifyContent: "space-between", marginTop: 7 },
    taksitSayac: { color: R.soluk, fontSize: 12, fontWeight: "700" },
    kalanBorcYazi: { color: R.yazi, fontSize: 12, fontWeight: "800" },
    bosKart: {
      backgroundColor: R.kart,
      borderRadius: 24,
      padding: 26,
      alignItems: "center",
      ...kartSinir,
      ...golge,
    },
    bosIkon: {
      width: 68,
      height: 68,
      borderRadius: 22,
      backgroundColor: R.taksitAcik,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 14,
    },
    bosBaslik: { color: R.yazi, fontSize: 18, fontWeight: "800" },
    bosAlt: {
      color: R.soluk,
      fontSize: 13,
      textAlign: "center",
      marginTop: 6,
      lineHeight: 19,
    },
    bosButon: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: R.taksit,
      paddingHorizontal: 18,
      paddingVertical: 13,
      borderRadius: 14,
      marginTop: 18,
    },
    bosButonYazi: { color: "#fff", fontWeight: "800", fontSize: 14 },
    fab: {
      position: "absolute",
      right: 22,
      bottom: 24,
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: R.taksit,
      alignItems: "center",
      justifyContent: "center",
      ...buyukGolge,
    },
  });
}
