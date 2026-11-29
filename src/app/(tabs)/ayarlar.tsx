import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { saatFormatla, useBildirim } from "../../lib/bildirim";
import { useKatalog } from "../../lib/fiyatlar";
import { useSubs } from "../../lib/store";
import { golge, R } from "../../lib/tema";

const GUN_SECENEKLERI = [
  { deger: 0, etiket: "Ödeme günü" },
  { deger: 1, etiket: "1 gün önce" },
  { deger: 2, etiket: "2 gün önce" },
  { deger: 3, etiket: "3 gün önce" },
  { deger: 7, etiket: "1 hafta önce" },
];

const HAZIR_SAATLER = [
  { saat: 9, dakika: 0, etiket: "09:00", alt: "Sabah" },
  { saat: 12, dakika: 0, etiket: "12:00", alt: "Öğle" },
  { saat: 18, dakika: 0, etiket: "18:00", alt: "Akşam" },
  { saat: 21, dakika: 0, etiket: "21:00", alt: "Gece" },
];

const HIZLI_DAKIKALAR = [0, 15, 30, 45];

const KAYNAK_YAZISI = {
  internet: "İnternetten alındı",
  onbellek: "Telefondaki son kayıt kullanılıyor",
  uygulama: "Uygulamayla gelen fiyatlar kullanılıyor",
} as const;

export default function Ayarlar() {
  const { ayarlar, ayarlariDegistir, testGonder } = useBildirim();
  const { kaynak, kontrolTarihi, yukleniyor, yenile } = useKatalog();
  const { profilAdi, profilAdiKaydet, liste, aktifTaksitler } = useSubs();

  const [isimModalAcik, setIsimModalAcik] = useState(false);
  const [yeniIsim, setYeniIsim] = useState("");

  const [saatModalAcik, setSaatModalAcik] = useState(false);
  const [taslakSaat, setTaslakSaat] = useState("09");
  const [taslakDakika, setTaslakDakika] = useState("00");

  async function acKapat(acik: boolean) {
    const basarili = await ayarlariDegistir({ acik });
    if (!basarili) {
      Alert.alert(
        "Bildirim izni gerekli",
        "Hatırlatıcılar için bildirim iznini telefonun Ayarlar bölümünden açman gerekiyor.",
      );
    }
  }

  async function test() {
    const basarili = await testGonder();
    if (basarili) {
      Alert.alert(
        "Test bildirimi yolda",
        "5 saniye içinde bildirim gelecek. Beklerken uygulamayı arka plana alabilirsin.",
      );
    } else {
      Alert.alert("Bildirim izni gerekli", "Telefonun Ayarlar bölümünden bildirim iznini aç.");
    }
  }

  async function isimKaydet() {
    const temiz = yeniIsim.trim();
    if (!temiz) {
      Alert.alert("İsim gerekli", "Lütfen geçerli bir kullanıcı adı yaz.");
      return;
    }
    try {
      await profilAdiKaydet(temiz);
      setIsimModalAcik(false);
    } catch {
      Alert.alert("Hata", "Kullanıcı adı güncellenemedi.");
    }
  }

  function ozelSaatModalAc() {
    setTaslakSaat(String(ayarlar.saat).padStart(2, "0"));
    setTaslakDakika(String(ayarlar.dakika).padStart(2, "0"));
    setSaatModalAcik(true);
  }

  function saatAdimla(fark: number) {
    const mevcut = parseInt(taslakSaat, 10);
    const taban = Number.isInteger(mevcut) ? mevcut : ayarlar.saat;
    const yeni = (taban + fark + 24) % 24;
    setTaslakSaat(String(yeni).padStart(2, "0"));
  }

  function dakikaAdimla(fark: number) {
    const mevcut = parseInt(taslakDakika, 10);
    const taban = Number.isInteger(mevcut) ? mevcut : ayarlar.dakika;
    const yeni = (taban + fark + 60) % 60;
    setTaslakDakika(String(yeni).padStart(2, "0"));
  }

  async function ozelSaatKaydet() {
    const sNum = parseInt(taslakSaat, 10);
    const dNum = parseInt(taslakDakika, 10);
    if (!Number.isInteger(sNum) || sNum < 0 || sNum > 23) {
      Alert.alert("Geçersiz saat", "Saati 00 ile 23 arasında gir.");
      return;
    }
    if (!Number.isInteger(dNum) || dNum < 0 || dNum > 59) {
      Alert.alert("Geçersiz dakika", "Dakikayı 00 ile 59 arasında gir.");
      return;
    }
    await ayarlariDegistir({ saat: sNum, dakika: dNum });
    setSaatModalAcik(false);
  }

  const aktifSaatMetni = saatFormatla(ayarlar.saat, ayarlar.dakika);

  return (
    <SafeAreaView style={s.kap} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.ustEtiket}>TERCİHLER</Text>
        <Text style={s.baslik}>Ayarlar</Text>

        <Text style={s.bolum}>Profil</Text>
        <View style={s.kart}>
          <View style={s.satir}>
            <View style={s.avatar}>
              <Text style={s.avatarHarf}>
                {(profilAdi.charAt(0) || "K").toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.ad}>{profilAdi || "Kullanıcı"}</Text>
              <Text style={s.soluk}>
                {liste.length} aktif abonelik · {aktifTaksitler.length} aktif taksit
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setYeniIsim(profilAdi);
                setIsimModalAcik(true);
              }}
              style={s.duzenleButon}
            >
              <Ionicons name="create-outline" size={18} color={R.ana} />
              <Text style={s.duzenleYazi}>Düzenle</Text>
            </Pressable>
          </View>
        </View>

        <Text style={s.bolum}>Hatırlatıcılar</Text>
        <View style={s.kart}>
          <View style={s.satir}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={s.ad}>Ödeme ve taksit bildirimleri</Text>
              <Text style={s.soluk}>
                {ayarlar.acik
                  ? `Seçili gün saat ${aktifSaatMetni} itibarıyla haber verir`
                  : "Yaklaşan abonelik ve taksit ödemelerini hatırlatır"}
              </Text>
            </View>
            <Switch
              value={ayarlar.acik}
              onValueChange={acKapat}
              trackColor={{ true: R.ana, false: "#D5D7E0" }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {ayarlar.acik && (
          <>
            <Text style={s.bolum}>Ne zaman haber verilsin?</Text>
            <View style={s.chipler}>
              {GUN_SECENEKLERI.map((g) => {
                const aktif = ayarlar.gunOnce === g.deger;
                return (
                  <Pressable
                    key={g.deger}
                    onPress={() => ayarlariDegistir({ gunOnce: g.deger })}
                    style={[s.chip, aktif && s.chipAktif]}
                  >
                    <Text style={{ color: aktif ? "#fff" : R.yazi, fontWeight: "700" }}>
                      {g.etiket}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={s.bolum}>Bildirim saati</Text>
            <View style={s.kart}>
              <View style={s.satir}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={s.saatIkonKutu}>
                    <Ionicons name="time-outline" size={22} color={R.ana} />
                  </View>
                  <View>
                    <Text style={s.soluk}>Seçili hatırlatma saati</Text>
                    <Text style={s.buyukSaat}>{aktifSaatMetni}</Text>
                  </View>
                </View>
                <Pressable onPress={ozelSaatModalAc} style={s.duzenleButon}>
                  <Ionicons name="options-outline" size={17} color={R.ana} />
                  <Text style={s.duzenleYazi}>Özel saat</Text>
                </Pressable>
              </View>

              <View style={s.hazirSaatSatir}>
                {HAZIR_SAATLER.map((hs) => {
                  const aktif = ayarlar.saat === hs.saat && ayarlar.dakika === hs.dakika;
                  return (
                    <Pressable
                      key={hs.etiket}
                      onPress={() => ayarlariDegistir({ saat: hs.saat, dakika: hs.dakika })}
                      style={[s.hazirSaatKutu, aktif && s.hazirSaatAktif]}
                    >
                      <Text style={[s.hazirSaatYazi, aktif && { color: "#fff" }]}>
                        {hs.etiket}
                      </Text>
                      <Text
                        style={[
                          s.hazirSaatAlt,
                          aktif && { color: "rgba(255,255,255,0.85)" },
                        ]}
                      >
                        {hs.alt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [s.ikincil, pressed && { opacity: 0.8 }]}
              onPress={test}
            >
              <Text style={s.ikincilYazi}>Test bildirimi gönder</Text>
            </Pressable>
          </>
        )}

        <Text style={s.bolum}>Fiyat Listesi</Text>
        <View style={s.kart}>
          <Text style={s.ad}>{KAYNAK_YAZISI[kaynak]}</Text>
          <Text style={s.soluk}>Son kontrol: {kontrolTarihi}</Text>
          <Pressable
            style={({ pressed }) => [
              s.ikincil,
              { marginTop: 12 },
              (pressed || yukleniyor) && { opacity: 0.6 },
            ]}
            onPress={yenile}
            disabled={yukleniyor}
          >
            <Text style={s.ikincilYazi}>
              {yukleniyor ? "Kontrol ediliyor..." : "Fiyatları şimdi güncelle"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* İsim Güncelleme Modalı */}
      <Modal
        visible={isimModalAcik}
        transparent
        animationType="fade"
        onRequestClose={() => setIsimModalAcik(false)}
      >
        <View style={s.modalArka}>
          <View style={s.modalKart}>
            <Text style={s.modalBaslik}>İsmini güncelle</Text>
            <Text style={s.modalAlt}>Ana sayfada görünecek adını değiştirebilirsin.</Text>
            <TextInput
              style={s.modalInput}
              value={yeniIsim}
              onChangeText={setYeniIsim}
              placeholder="Adın"
              placeholderTextColor={R.soluk}
              maxLength={30}
              autoCapitalize="words"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={isimKaydet}
            />
            <View style={s.modalButonlar}>
              <Pressable style={s.modalIptal} onPress={() => setIsimModalAcik(false)}>
                <Text style={s.modalIptalYazi}>Vazgeç</Text>
              </Pressable>
              <Pressable style={s.modalKaydet} onPress={isimKaydet}>
                <Text style={s.modalKaydetYazi}>Kaydet</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Özel Saat Seçici Modalı */}
      <Modal
        visible={saatModalAcik}
        transparent
        animationType="fade"
        onRequestClose={() => setSaatModalAcik(false)}
      >
        <View style={s.modalArka}>
          <View style={s.modalKart}>
            <Text style={s.modalBaslik}>Bildirim saatini seç</Text>
            <Text style={s.modalAlt}>
              İstediğin saat ve dakikayı oklarla veya yazarak belirleyebilirsin (24 saat).
            </Text>

            <View style={s.saatSeciciMerkez}>
              <View style={s.saatSutun}>
                <Pressable onPress={() => saatAdimla(1)} style={s.adimButon}>
                  <Ionicons name="chevron-up" size={22} color={R.ana} />
                </Pressable>
                <TextInput
                  style={s.saatRakamInput}
                  value={taslakSaat}
                  onChangeText={setTaslakSaat}
                  keyboardType="number-pad"
                  maxLength={2}
                  selectTextOnFocus
                />
                <Pressable onPress={() => saatAdimla(-1)} style={s.adimButon}>
                  <Ionicons name="chevron-down" size={22} color={R.ana} />
                </Pressable>
                <Text style={s.birimEtiket}>Saat</Text>
              </View>

              <Text style={s.ikiNokta}>:</Text>

              <View style={s.saatSutun}>
                <Pressable onPress={() => dakikaAdimla(5)} style={s.adimButon}>
                  <Ionicons name="chevron-up" size={22} color={R.ana} />
                </Pressable>
                <TextInput
                  style={s.saatRakamInput}
                  value={taslakDakika}
                  onChangeText={setTaslakDakika}
                  keyboardType="number-pad"
                  maxLength={2}
                  selectTextOnFocus
                />
                <Pressable onPress={() => dakikaAdimla(-5)} style={s.adimButon}>
                  <Ionicons name="chevron-down" size={22} color={R.ana} />
                </Pressable>
                <Text style={s.birimEtiket}>Dakika</Text>
              </View>
            </View>

            <View style={s.dakikaChipler}>
              {HIZLI_DAKIKALAR.map((dk) => {
                const dkMetin = String(dk).padStart(2, "0");
                const aktif = parseInt(taslakDakika, 10) === dk;
                return (
                  <Pressable
                    key={dk}
                    onPress={() => setTaslakDakika(dkMetin)}
                    style={[s.dkChip, aktif && s.dkChipAktif]}
                  >
                    <Text style={[s.dkChipYazi, aktif && { color: "#fff" }]}>:{dkMetin}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={s.modalButonlar}>
              <Pressable style={s.modalIptal} onPress={() => setSaatModalAcik(false)}>
                <Text style={s.modalIptalYazi}>Vazgeç</Text>
              </Pressable>
              <Pressable style={s.modalKaydet} onPress={ozelSaatKaydet}>
                <Text style={s.modalKaydetYazi}>Saati kaydet</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  kap: { flex: 1, backgroundColor: R.bg },
  ustEtiket: { color: R.ana, fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  baslik: { fontSize: 28, fontWeight: "800", color: R.yazi, marginTop: 2 },
  bolum: { fontSize: 17, fontWeight: "800", color: R.yazi, marginTop: 22, marginBottom: 10 },
  kart: { backgroundColor: R.kart, borderRadius: 20, padding: 16, ...golge },
  satir: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: R.anaAcik,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarHarf: { color: R.ana, fontSize: 18, fontWeight: "800" },
  duzenleButon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: R.anaAcik,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  duzenleYazi: { color: R.ana, fontWeight: "700", fontSize: 13 },
  ad: { fontWeight: "800", color: R.yazi, fontSize: 15 },
  soluk: { color: R.soluk, marginTop: 2, fontSize: 12 },
  chipler: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    backgroundColor: R.kart,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
    ...golge,
  },
  chipAktif: { backgroundColor: R.ana },
  saatIkonKutu: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: R.anaAcik,
    alignItems: "center",
    justifyContent: "center",
  },
  buyukSaat: { color: R.yazi, fontSize: 22, fontWeight: "800", marginTop: 1 },
  hazirSaatSatir: { flexDirection: "row", gap: 8, marginTop: 14 },
  hazirSaatKutu: {
    flex: 1,
    backgroundColor: R.bg,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
  },
  hazirSaatAktif: { backgroundColor: R.ana },
  hazirSaatYazi: { color: R.yazi, fontSize: 14, fontWeight: "800" },
  hazirSaatAlt: { color: R.soluk, fontSize: 11, marginTop: 2, fontWeight: "600" },
  ikincil: {
    backgroundColor: R.anaAcik,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    marginTop: 14,
  },
  ikincilYazi: { color: R.ana, fontWeight: "800" },
  modalArka: {
    flex: 1,
    backgroundColor: "rgba(21,23,38,0.4)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalKart: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: R.kart,
    borderRadius: 24,
    padding: 22,
    ...golge,
  },
  modalBaslik: { color: R.yazi, fontSize: 20, fontWeight: "800" },
  modalAlt: { color: R.soluk, marginTop: 4, marginBottom: 16, fontSize: 13 },
  modalInput: {
    backgroundColor: R.bg,
    borderRadius: 14,
    padding: 14,
    color: R.yazi,
    fontWeight: "600",
  },
  saatSeciciMerkez: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    marginVertical: 6,
  },
  saatSutun: { alignItems: "center", gap: 6 },
  adimButon: {
    width: 48,
    height: 36,
    borderRadius: 12,
    backgroundColor: R.anaAcik,
    alignItems: "center",
    justifyContent: "center",
  },
  saatRakamInput: {
    width: 76,
    height: 62,
    borderRadius: 16,
    backgroundColor: R.bg,
    color: R.yazi,
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
  },
  birimEtiket: { color: R.soluk, fontSize: 12, fontWeight: "600" },
  ikiNokta: { color: R.yazi, fontSize: 30, fontWeight: "800", marginBottom: 18 },
  dakikaChipler: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  dkChip: {
    flex: 1,
    backgroundColor: R.bg,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: "center",
  },
  dkChipAktif: { backgroundColor: R.ana },
  dkChipYazi: { color: R.yazi, fontSize: 13, fontWeight: "700" },
  modalButonlar: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 18 },
  modalIptal: { paddingVertical: 11, paddingHorizontal: 16 },
  modalIptalYazi: { color: R.soluk, fontWeight: "700" },
  modalKaydet: {
    backgroundColor: R.ana,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 18,
  },
  modalKaydetYazi: { color: "#fff", fontWeight: "800" },
});
