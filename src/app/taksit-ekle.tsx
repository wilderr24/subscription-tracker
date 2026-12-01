import { Ionicons } from "@expo/vector-icons";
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
import { ParaBirimiSecici } from "../components/odeme-alanlari";
import { YumusakRenkKatmani } from "../components/tema-animasyon";
import { kartAdiCevir, kategoriCevir, useDil } from "../lib/dil";
import { BIRIM_SEMBOL, ParaBirimi, useKur } from "../lib/kur";
import {
  HAZIR_KARTLAR,
  para,
  Taksit,
  TAKSIT_KATEGORILERI,
  taksitDurumu,
  taksitKategoriTemasi,
  useSubs,
} from "../lib/store";
import { RenkPaleti, useTema } from "../lib/tema";

const HIZLI_TAKSITLER = ["2", "3", "6", "9", "12"];
const HIZLI_ODENEN = ["0", "1", "2", "3", "4"];

export default function TaksitEkle() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { tumTaksitler, taksitEkle, taksitGuncelle, taksitSil, taksitKaliciSil } = useSubs();
  const { dil } = useDil();
  const { anaBirim, anaPara } = useKur();
  const { R, golge, koyuMu } = useTema();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  const mevcut = id ? tumTaksitler.find((t) => t.id === id) : undefined;
  const [baslangicKayit, setBaslangicKayit] = useState<Taksit | null>(mevcut ?? null);
  const duzenlemeModu = Boolean(id);

  const [ad, setAd] = useState(mevcut?.ad ?? "");
  const [kartAdi, setKartAdi] = useState(mevcut?.kartAdi ?? "World");
  const [birim, setBirim] = useState<ParaBirimi>(mevcut?.birim ?? anaBirim);
  const [hesapModu, setHesapModu] = useState<"toplam" | "aylik">(
    mevcut ? "aylik" : "toplam",
  );
  const [tutarGirdisi, setTutarGirdisi] = useState(
    mevcut ? String(mevcut.aylikTutar) : "",
  );
  const [toplamTaksit, setToplamTaksit] = useState(
    mevcut ? String(mevcut.toplamTaksit) : "6",
  );
  const [odenenTaksit, setOdenenTaksit] = useState(() => {
    if (!mevcut) return "0";
    return String(taksitDurumu(mevcut).gecen);
  });
  const [gun, setGun] = useState(mevcut ? String(mevcut.odemeGunu) : "15");
  const [kategori, setKategori] = useState(mevcut?.kategori ?? "Elektronik");

  useEffect(() => {
    if (!mevcut || baslangicKayit?.id === mevcut.id) return;
    setBaslangicKayit(mevcut);
    setAd(mevcut.ad);
    setKartAdi(mevcut.kartAdi);
    setBirim(mevcut.birim ?? "TRY");
    setHesapModu("aylik");
    setTutarGirdisi(String(mevcut.aylikTutar));
    setToplamTaksit(String(mevcut.toplamTaksit));
    setOdenenTaksit(String(taksitDurumu(mevcut).gecen));
    setGun(String(mevcut.odemeGunu));
    setKategori(mevcut.kategori);
  }, [mevcut, baslangicKayit?.id]);

  const hedefKayit = mevcut ?? baslangicKayit;
  const tema = taksitKategoriTemasi(kategori, koyuMu);

  const taksitSayisi = parseInt(toplamTaksit, 10);
  const odenenSayisi = parseInt(odenenTaksit || "0", 10);
  const girilenSayi = parseFloat(tutarGirdisi.replace(",", "."));

  const gecerliTaksit = Number.isInteger(taksitSayisi) && taksitSayisi >= 1 ? taksitSayisi : 1;
  const hesaplananAylik =
    Number.isFinite(girilenSayi) && girilenSayi >= 0
      ? hesapModu === "toplam"
        ? girilenSayi / gecerliTaksit
        : girilenSayi
      : 0;
  const hesaplananToplam = hesaplananAylik * gecerliTaksit;
  const gecerliOdenen =
    Number.isInteger(odenenSayisi) && odenenSayisi >= 0
      ? Math.min(odenenSayisi, Math.max(0, gecerliTaksit - 1))
      : 0;
  const kalanAdet = Math.max(1, gecerliTaksit - gecerliOdenen);

  function modDegistir(yeniMod: "toplam" | "aylik") {
    if (yeniMod === hesapModu) return;
    if (Number.isFinite(girilenSayi) && girilenSayi > 0) {
      const donusen =
        yeniMod === "toplam"
          ? Number((girilenSayi * gecerliTaksit).toFixed(2))
          : Number((girilenSayi / gecerliTaksit).toFixed(2));
      setTutarGirdisi(String(donusen));
    }
    setHesapModu(yeniMod);
  }

  function kaydet() {
    if (!ad.trim()) {
      Alert.alert(
        en ? "Title required" : "Başlık gerekli",
        en
          ? "Please enter the item or installment name."
          : "Lütfen aldığın ürünün veya taksitin adını gir.",
      );
      return;
    }
    if (!Number.isFinite(girilenSayi) || girilenSayi <= 0) {
      Alert.alert(
        en ? "Invalid amount" : "Geçersiz tutar",
        en
          ? "Please enter an amount greater than zero."
          : "Lütfen sıfırdan büyük geçerli bir tutar gir.",
      );
      return;
    }
    if (!Number.isInteger(taksitSayisi) || taksitSayisi < 1 || taksitSayisi > 120) {
      Alert.alert(
        en ? "Invalid installment count" : "Geçersiz taksit sayısı",
        en
          ? "Enter total installments between 1 and 120."
          : "Toplam taksit sayısını 1 ile 120 arasında gir.",
      );
      return;
    }
    if (!Number.isInteger(odenenSayisi) || odenenSayisi < 0 || odenenSayisi >= taksitSayisi) {
      Alert.alert(
        en ? "Invalid paid count" : "Geçersiz ödenen taksit",
        en
          ? `Already paid installments must be between 0 and ${taksitSayisi - 1}.`
          : `Önceden ödenmiş taksit sayısı 0 ile ${taksitSayisi - 1} arasında olmalıdır.`,
      );
      return;
    }
    const odemeGunu = parseInt(gun, 10);
    if (!Number.isInteger(odemeGunu) || odemeGunu < 1 || odemeGunu > 31) {
      Alert.alert(
        en ? "Invalid day" : "Geçersiz gün",
        en ? "Enter a due day between 1 and 31." : "Son ödeme gününü 1 ile 31 arasında gir.",
      );
      return;
    }

    const veri = {
      ad: ad.trim(),
      kartAdi: kartAdi.trim() || "Kredi Kartı",
      aylikTutar: Number(hesaplananAylik.toFixed(2)),
      birim,
      toplamTaksit: taksitSayisi,
      odenenTaksit: odenenSayisi,
      renk: tema.renk,
      kategori,
      odemeGunu,
    };

    if (duzenlemeModu && hedefKayit) {
      taksitGuncelle(hedefKayit.id, veri);
      router.back();
    } else {
      taksitEkle(veri);
      router.back();
    }
  }

  function kaldirOnay() {
    if (!hedefKayit) return;
    Alert.alert(
      en ? `Remove ${hedefKayit.ad}?` : `${hedefKayit.ad} taksiti kaldırılsın mı?`,
      en
        ? "Choose 'End' if paid off early to keep past history, or 'Delete all' if added by mistake."
        : "Erken kapattıysan Sonlandır'ı seçerek geçmiş ayların kaydını koruyabilirsin. Yanlış eklediysen Tamamen sil'i seç.",
      [
        { text: en ? "Cancel" : "Vazgeç", style: "cancel" },
        {
          text: en ? "End" : "Sonlandır",
          onPress: () => {
            taksitSil(hedefKayit.id);
            router.back();
          },
        },
        {
          text: en ? "Delete all" : "Tamamen sil",
          style: "destructive",
          onPress: () => {
            taksitKaliciSil(hedefKayit.id);
            router.back();
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={s.kap}>
      <View pointerEvents="none" style={s.ustIsikSarici}>
        <YumusakRenkKatmani renk={tema.acik} style={StyleSheet.absoluteFill} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={s.ust}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={28} color={R.yazi} />
          </Pressable>
          <Text style={s.baslik}>
            {duzenlemeModu
              ? en
                ? "Edit installment"
                : "Taksiti düzenle"
              : en
                ? "Add installment"
                : "Yeni taksit ekle"}
          </Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 44 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={s.ustIkonKap}>
            <YumusakRenkKatmani
              renk={tema.acik}
              kenarRenk={tema.kenar}
              style={s.ustIkonHalka}
            >
              <View style={s.ustIkonGolge}>
                <YumusakRenkKatmani renk={tema.renk} style={s.ustIkon}>
                  <Ionicons name={tema.ikon} size={32} color="#fff" />
                </YumusakRenkKatmani>
              </View>
            </YumusakRenkKatmani>

            <YumusakRenkKatmani
              renk={tema.acik}
              kenarRenk={tema.kenar}
              style={s.aktifKatRozet}
            >
              <View style={[s.aktifKatNokta, { backgroundColor: tema.renk }]} />
              <Text style={[s.aktifKatYazi, { color: tema.koyu }]}>
                {kategoriCevir(tema.ad, dil)}
              </Text>
            </YumusakRenkKatmani>
          </View>

          <Text style={s.etiket}>
            {en ? "What is this installment for?" : "Ne için taksit ödüyorsun?"}
          </Text>
          <TextInput
            style={[s.input, { borderColor: tema.kenar, borderWidth: 1 }]}
            placeholder={
              en
                ? "Item or expense name (e.g. iPhone 16, Laptop)"
                : "Ürün veya harcama adı (örn. iPhone 16, Mont)"
            }
            placeholderTextColor={R.soluk}
            value={ad}
            onChangeText={setAd}
          />

          <Text style={s.etiket}>
            {en ? "Card or provider" : "Hangi kart veya kurum?"}
          </Text>
          <View style={s.chipler}>
            {HAZIR_KARTLAR.map((k) => {
              const aktif = kartAdi.trim().toLowerCase() === k.toLowerCase();
              const gosterim = kartAdiCevir(k, dil);
              return (
                <Pressable key={k} onPress={() => setKartAdi(k)}>
                  {aktif ? (
                    <YumusakRenkKatmani renk={tema.renk} style={s.chip}>
                      <Text style={[s.chipYazi, s.chipYaziAktif]}>{gosterim}</Text>
                    </YumusakRenkKatmani>
                  ) : (
                    <View style={[s.chip, s.chipPasif]}>
                      <Text style={s.chipYazi}>{gosterim}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          <TextInput
            style={[s.input, { marginTop: 10 }]}
            placeholder={
              en ? "Card or bank name (e.g. Bonus)" : "Kart veya banka adı (örn. Bonus)"
            }
            placeholderTextColor={R.soluk}
            value={kartAdi}
            onChangeText={setKartAdi}
          />

          <Text style={s.etiket}>
            {en ? "Number of installments" : "Kaç taksit?"}
          </Text>
          <View style={s.hizliSatir}>
            {HIZLI_TAKSITLER.map((deger) => {
              const aktif = toplamTaksit.trim() === deger;
              return (
                <Pressable
                  key={deger}
                  onPress={() => setToplamTaksit(deger)}
                  style={{ flex: 1 }}
                >
                  {aktif ? (
                    <YumusakRenkKatmani renk={tema.renk} style={s.sayiChip}>
                      <Text style={[s.chipYazi, s.chipYaziAktif]}>{deger}x</Text>
                    </YumusakRenkKatmani>
                  ) : (
                    <View style={[s.sayiChip, s.chipPasif]}>
                      <Text style={s.chipYazi}>{deger}x</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          <TextInput
            style={s.input}
            placeholder={
              en ? "Total installments (e.g. 6)" : "Toplam taksit sayısı (örn. 6)"
            }
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={toplamTaksit}
            onChangeText={setToplamTaksit}
            maxLength={3}
          />

          <ParaBirimiSecici deger={birim} onDegistir={setBirim} vurguRenk={tema.renk} />

          <Text style={s.etiket}>
            {en
              ? `Amount calculation (${BIRIM_SEMBOL[birim]})`
              : `Tutar bilgisi (${BIRIM_SEMBOL[birim]})`}
          </Text>
          <View style={s.segmentKap}>
            <Pressable onPress={() => modDegistir("toplam")} style={{ flex: 1 }}>
              {hesapModu === "toplam" ? (
                <YumusakRenkKatmani renk={tema.renk} style={s.segmentButon}>
                  <Text style={[s.segmentYazi, s.chipYaziAktif]}>
                    {en ? "From total" : "Toplam tutardan"}
                  </Text>
                </YumusakRenkKatmani>
              ) : (
                <View style={s.segmentButon}>
                  <Text style={s.segmentYazi}>{en ? "From total" : "Toplam tutardan"}</Text>
                </View>
              )}
            </Pressable>
            <Pressable onPress={() => modDegistir("aylik")} style={{ flex: 1 }}>
              {hesapModu === "aylik" ? (
                <YumusakRenkKatmani renk={tema.renk} style={s.segmentButon}>
                  <Text style={[s.segmentYazi, s.chipYaziAktif]}>
                    {en ? "From monthly" : "Aylık taksitten"}
                  </Text>
                </YumusakRenkKatmani>
              ) : (
                <View style={s.segmentButon}>
                  <Text style={s.segmentYazi}>
                    {en ? "From monthly" : "Aylık taksitten"}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>

          <TextInput
            style={[s.input, { marginTop: 10 }]}
            placeholder={
              hesapModu === "toplam"
                ? en
                  ? `Total purchase amount (${BIRIM_SEMBOL[birim]})`
                  : `Toplam alışveriş tutarı (${BIRIM_SEMBOL[birim]})`
                : en
                  ? `Monthly installment amount (${BIRIM_SEMBOL[birim]})`
                  : `Aylık taksit tutarı (${BIRIM_SEMBOL[birim]})`
            }
            placeholderTextColor={R.soluk}
            keyboardType="decimal-pad"
            value={tutarGirdisi}
            onChangeText={setTutarGirdisi}
          />

          {hesaplananAylik > 0 && (
            <YumusakRenkKatmani
              renk={tema.acik}
              kenarRenk={tema.kenar}
              style={s.onizlemeKutu}
            >
              <View style={s.onizlemeSatir}>
                <Text style={[s.onizlemeEtiket, { color: tema.koyu }]}>
                  {en ? "Monthly installment" : "Aylık taksit"}
                </Text>
                <Text style={[s.onizlemeDeger, { color: tema.koyu }]}>
                  {para(hesaplananAylik, birim)} / {en ? "mo" : "ay"}
                </Text>
              </View>
              <View style={s.onizlemeSatir}>
                <Text style={[s.onizlemeEtiket, { color: tema.koyu }]}>
                  {en
                    ? `Total (${gecerliTaksit} installments)`
                    : `Toplam tutar (${gecerliTaksit} taksit)`}
                </Text>
                <Text style={[s.onizlemeDeger, { color: tema.koyu }]}>
                  {para(hesaplananToplam, birim)}
                </Text>
              </View>
              <View style={[s.onizlemeAltSatir, { borderTopColor: tema.kenar }]}>
                <Text style={[s.onizlemeEtiket, { color: tema.koyu }]}>
                  {en
                    ? `Remaining from this month (${kalanAdet} mo)`
                    : `Bu aydan itibaren kalan (${kalanAdet} ay)`}
                </Text>
                <Text style={[s.onizlemeDeger, { color: tema.renk }]}>
                  {para(hesaplananAylik * kalanAdet, birim)}
                </Text>
              </View>
              {birim !== anaBirim && (
                <View style={s.onizlemeSatir}>
                  <Text style={[s.onizlemeEtiket, { color: tema.koyu }]}>
                    {en ? `In ${anaBirim}` : `${anaBirim} karşılığı`}
                  </Text>
                  <Text style={[s.onizlemeDeger, { color: tema.koyu }]}>
                    ≈ {anaPara(hesaplananAylik, birim)} / {en ? "mo" : "ay"}
                  </Text>
                </View>
              )}
            </YumusakRenkKatmani>
          )}

          <Text style={s.etiket}>
            {en ? "Already paid installments" : "Önceden kaç taksit ödendi?"}
          </Text>
          <Text style={s.ipucu}>
            {en
              ? "Leave at 0 if brand new, or pick past paid months for an ongoing plan."
              : "Yeni aldıysan 0 bırak; devam eden bir taksitse geçmiş ay sayısını seç."}
          </Text>
          <View style={s.hizliSatir}>
            {HIZLI_ODENEN.map((deger) => {
              const aktif = odenenTaksit.trim() === deger;
              const yazi =
                deger === "0"
                  ? en
                    ? "New (0)"
                    : "Yeni (0)"
                  : en
                    ? `${deger} mo`
                    : `${deger} ay`;
              return (
                <Pressable
                  key={deger}
                  onPress={() => setOdenenTaksit(deger)}
                  style={{ flex: 1 }}
                >
                  {aktif ? (
                    <YumusakRenkKatmani renk={tema.renk} style={s.sayiChip}>
                      <Text style={[s.chipYazi, s.chipYaziAktif]}>{yazi}</Text>
                    </YumusakRenkKatmani>
                  ) : (
                    <View style={[s.sayiChip, s.chipPasif]}>
                      <Text style={s.chipYazi}>{yazi}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          <TextInput
            style={s.input}
            placeholder={
              en ? "Already paid installments (0)" : "Önceden ödenen taksit sayısı (0)"
            }
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={odenenTaksit}
            onChangeText={setOdenenTaksit}
            maxLength={3}
          />

          <Text style={s.etiket}>
            {en ? "Monthly due day (Statement / Due date)" : "Her ayın kaçında ödeniyor? (Hesap/Son ödeme)"}
          </Text>
          <TextInput
            style={s.input}
            placeholder={en ? "Due day (1-31)" : "Ödeme günü (1-31)"}
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={gun}
            onChangeText={setGun}
            maxLength={2}
          />

          <Text style={s.etiket}>{en ? "Category" : "Kategori"}</Text>
          <View style={s.chipler}>
            {TAKSIT_KATEGORILERI.map((k) => {
              const aktif = kategori === k.ad;
              return (
                <Pressable
                  key={k.ad}
                  onPress={() => setKategori(k.ad)}
                  style={[
                    s.katChip,
                    aktif ? { backgroundColor: k.renk } : s.chipPasif,
                  ]}
                >
                  <Ionicons name={k.ikon} size={15} color={aktif ? "#fff" : k.renk} />
                  <Text style={[s.chipYazi, aktif && s.chipYaziAktif]}>
                    {kategoriCevir(k.ad, dil)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={kaydet}
            style={({ pressed }) => [s.kaydetSarici, pressed && { opacity: 0.88 }]}
          >
            <YumusakRenkKatmani renk={tema.renk} style={s.kaydetButon}>
              <Text style={s.kaydetYazi}>
                {duzenlemeModu
                  ? en
                    ? "Save changes"
                    : "Değişiklikleri kaydet"
                  : en
                    ? "Save installment"
                    : "Taksiti kaydet"}
              </Text>
            </YumusakRenkKatmani>
          </Pressable>

          {duzenlemeModu && (
            <Pressable
              style={({ pressed }) => [s.silButon, pressed && { opacity: 0.8 }]}
              onPress={kaldirOnay}
            >
              <Ionicons name="trash-outline" size={18} color={R.kirmizi} />
              <Text style={s.silYazi}>
                {en ? "Remove installment" : "Taksiti kaldır"}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function stilleriOlustur(R: RenkPaleti, golge: ViewStyle, koyuMu: boolean) {
  const kartSinir = koyuMu ? { borderWidth: 1, borderColor: R.cizgi } : {};
  return StyleSheet.create({
    kap: { flex: 1, backgroundColor: R.bg },
    ustIsikSarici: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 220,
      opacity: koyuMu ? 0.55 : 0.7,
    },
    ust: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingTop: 8,
    },
    baslik: { fontSize: 20, fontWeight: "800", color: R.yazi },
    ustIkonKap: { alignItems: "center", marginBottom: 6 },
    ustIkonHalka: {
      width: 88,
      height: 88,
      borderRadius: 30,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
    },
    ustIkonGolge: {
      borderRadius: 23,
      ...golge,
    },
    ustIkon: {
      width: 68,
      height: 68,
      borderRadius: 23,
      alignItems: "center",
      justifyContent: "center",
    },
    aktifKatRozet: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 14,
      borderWidth: 1,
      marginTop: 10,
    },
    aktifKatNokta: { width: 7, height: 7, borderRadius: 4 },
    aktifKatYazi: { fontSize: 12, fontWeight: "800" },
    etiket: { color: R.yazi, fontWeight: "700", fontSize: 16, marginTop: 18, marginBottom: 10 },
    ipucu: { color: R.soluk, fontSize: 12, marginTop: -6, marginBottom: 10 },
    input: {
      backgroundColor: R.kart,
      color: R.yazi,
      borderRadius: 14,
      padding: 14,
      marginBottom: 6,
      ...kartSinir,
      ...golge,
    },
    chipler: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: {
      borderRadius: 16,
      paddingHorizontal: 13,
      paddingVertical: 9,
    },
    chipPasif: {
      backgroundColor: R.kart,
      ...kartSinir,
      ...golge,
    },
    katChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      borderRadius: 18,
      paddingHorizontal: 13,
      paddingVertical: 9,
    },
    hizliSatir: { flexDirection: "row", gap: 8, marginBottom: 10 },
    sayiChip: {
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: "center",
    },
    chipYazi: { color: R.yazi, fontWeight: "700", fontSize: 13 },
    chipYaziAktif: { color: "#fff" },
    segmentKap: {
      flexDirection: "row",
      backgroundColor: R.kart,
      borderRadius: 16,
      padding: 5,
      gap: 6,
      ...kartSinir,
      ...golge,
    },
    segmentButon: {
      alignItems: "center",
      paddingVertical: 11,
      borderRadius: 12,
    },
    segmentYazi: { color: R.yazi, fontWeight: "700", fontSize: 14 },
    onizlemeKutu: {
      borderRadius: 16,
      borderWidth: 1,
      padding: 14,
      marginTop: 8,
      gap: 4,
    },
    onizlemeSatir: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    onizlemeAltSatir: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderTopWidth: 1,
      paddingTop: 7,
      marginTop: 4,
    },
    onizlemeEtiket: { fontSize: 13, fontWeight: "600" },
    onizlemeDeger: { fontSize: 14, fontWeight: "800" },
    kaydetSarici: {
      marginTop: 26,
      borderRadius: 16,
      ...golge,
    },
    kaydetButon: {
      borderRadius: 16,
      padding: 16,
      alignItems: "center",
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
