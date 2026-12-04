import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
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
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { saatFormatla, useBildirim } from "../../lib/bildirim";
import { DilKodu, kontrolTarihiCevir, useDil } from "../../lib/dil";
import { useKatalog } from "../../lib/fiyatlar";
import { useKilit } from "../../lib/kilit";
import {
  BIRIM_SEMBOL,
  PARA_BIRIMLERI,
  ParaBirimi,
  tutarCevir,
  useKur,
} from "../../lib/kur";
import { aylikTutar, para, useSubs } from "../../lib/store";
import { RenkPaleti, TemaTercihi, useTema } from "../../lib/tema";
import {
  csvRaporPaylas,
  jsonYedekPaylas,
  jsonYedekSecVeOku,
} from "../../lib/yedek";

const HIZLI_DAKIKALAR = [0, 15, 30, 45];

export default function Ayarlar() {
  const { ayarlar, ayarlariDegistir, testGonder } = useBildirim();
  const { kaynak, kontrolTarihi, yukleniyor, yenile } = useKatalog();
  const { kilitAcik, kilitTercihiDegistir } = useKilit();
  const {
    anaBirim,
    kurlar,
    kaynak: kurKaynak,
    yukleniyor: kurYukleniyor,
    anaBirimDegistir,
    kurlariYenile,
    cevir,
  } = useKur();
  const {
    profilAdi,
    profilAdiKaydet,
    liste,
    tumKayitlar,
    aktifTaksitler,
    tumTaksitler,
    butceLimiti,
    butceLimitiKaydet,
    yedektenYukle,
  } = useSubs();
  const { dil, dilDegistir } = useDil();
  const { tercih, koyuMu, R, golge, tercihDegistir } = useTema();
  const en = dil === "en";

  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  const [isimModalAcik, setIsimModalAcik] = useState(false);
  const [yeniIsim, setYeniIsim] = useState("");

  const [saatModalAcik, setSaatModalAcik] = useState(false);
  const [taslakSaat, setTaslakSaat] = useState("09");
  const [taslakDakika, setTaslakDakika] = useState("00");

  const [limitModalAcik, setLimitModalAcik] = useState(false);
  const [taslakLimit, setTaslakLimit] = useState("");
  const [yedekIslemde, setYedekIslemde] = useState(false);

  const hazirLimitler =
    anaBirim === "TRY" ? [1500, 3000, 5000, 10000, 20000] : [50, 100, 250, 500, 1000];
  const varsayilanLimit = anaBirim === "TRY" ? 5000 : 150;

  const suAnkiAylikYuk =
    liste.reduce((t, a) => t + aylikTutar(a, undefined, anaBirim, kurlar), 0) +
    aktifTaksitler.reduce((t, x) => t + cevir(x.aylikTutar, x.birim), 0);

  async function anaParaBirimiSec(yeni: ParaBirimi) {
    if (yeni === anaBirim) return;
    const eski = anaBirim;
    await anaBirimDegistir(yeni);
    if (butceLimiti !== null && butceLimiti > 0) {
      const cevrilen = Math.max(1, Math.round(tutarCevir(butceLimiti, eski, yeni, kurlar)));
      await butceLimitiKaydet(cevrilen);
    }
  }

  const gunSecenekleri = [
    { deger: 0, etiket: en ? "Same day" : "Ödeme günü" },
    { deger: 1, etiket: en ? "1 day before" : "1 gün önce" },
    { deger: 2, etiket: en ? "2 days before" : "2 gün önce" },
    { deger: 3, etiket: en ? "3 days before" : "3 gün önce" },
    { deger: 7, etiket: en ? "1 week before" : "1 hafta önce" },
  ];

  const hazirSaatler = [
    { saat: 9, dakika: 0, etiket: "09:00", alt: en ? "Morning" : "Sabah" },
    { saat: 12, dakika: 0, etiket: "12:00", alt: en ? "Noon" : "Öğle" },
    { saat: 18, dakika: 0, etiket: "18:00", alt: en ? "Evening" : "Akşam" },
    { saat: 21, dakika: 0, etiket: "21:00", alt: en ? "Night" : "Gece" },
  ];

  const kaynakYazisi = {
    internet: en ? "Synced from internet" : "İnternetten alındı",
    onbellek: en ? "Using cached device copy" : "Telefondaki son kayıt kullanılıyor",
    uygulama: en ? "Using bundled catalog" : "Uygulamayla gelen fiyatlar kullanılıyor",
  } as const;

  const temaKartlari: {
    kod: TemaTercihi;
    baslik: string;
    alt: string;
    ikon: "sunny" | "moon" | "phone-portrait-outline";
    vurgu: string;
    arka: string;
  }[] = [
    {
      kod: "acik",
      baslik: en ? "Light" : "Açık",
      alt: en ? "Clean & bright" : "Ferah görünüm",
      ikon: "sunny",
      vurgu: "#F59E0B",
      arka: koyuMu ? "rgba(245, 158, 11, 0.16)" : "#FEF3C7",
    },
    {
      kod: "koyu",
      baslik: en ? "Dark" : "Koyu",
      alt: en ? "Easy on eyes" : "Gece konforu",
      ikon: "moon",
      vurgu: R.ana,
      arka: R.anaAcik,
    },
    {
      kod: "sistem",
      baslik: en ? "System" : "Sistem",
      alt: en ? "Auto match" : "Otomatik",
      ikon: "phone-portrait-outline",
      vurgu: R.taksit,
      arka: R.taksitAcik,
    },
  ];

  const dilKartlari: { kod: DilKodu; baslik: string; alt: string; bayrak: string }[] = [
    { kod: "tr", baslik: "Türkçe", alt: "Varsayılan dil", bayrak: "🇹🇷" },
    { kod: "en", baslik: "English", alt: "Full interface", bayrak: "🇬🇧" },
  ];

  async function acKapat(acik: boolean) {
    const basarili = await ayarlariDegistir({ acik });
    if (!basarili) {
      Alert.alert(
        en ? "Notification permission needed" : "Bildirim izni gerekli",
        en
          ? "Please enable notifications for this app in your phone's system Settings."
          : "Hatırlatıcılar için bildirim iznini telefonun Ayarlar bölümünden açman gerekiyor.",
      );
    }
  }

  async function test() {
    const basarili = await testGonder();
    if (basarili) {
      Alert.alert(
        en ? "Test notification scheduled" : "Test bildirimi yolda",
        en
          ? "You will receive a notification in 5 seconds. You may background the app."
          : "5 saniye içinde bildirim gelecek. Beklerken uygulamayı arka plana alabilirsin.",
      );
    } else {
      Alert.alert(
        en ? "Notification permission needed" : "Bildirim izni gerekli",
        en
          ? "Enable notifications in your phone's Settings."
          : "Telefonun Ayarlar bölümünden bildirim iznini aç.",
      );
    }
  }

  async function isimKaydet() {
    const temiz = yeniIsim.trim();
    if (!temiz) {
      Alert.alert(
        en ? "Name required" : "İsim gerekli",
        en ? "Please enter a valid name." : "Lütfen geçerli bir kullanıcı adı yaz.",
      );
      return;
    }
    try {
      await profilAdiKaydet(temiz);
      setIsimModalAcik(false);
    } catch {
      Alert.alert(
        en ? "Error" : "Hata",
        en ? "Could not update name." : "Kullanıcı adı güncellenemedi.",
      );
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
      Alert.alert(
        en ? "Invalid hour" : "Geçersiz saat",
        en ? "Enter an hour between 00 and 23." : "Saati 00 ile 23 arasında gir.",
      );
      return;
    }
    if (!Number.isInteger(dNum) || dNum < 0 || dNum > 59) {
      Alert.alert(
        en ? "Invalid minute" : "Geçersiz dakika",
        en ? "Enter minutes between 00 and 59." : "Dakikayı 00 ile 59 arasında gir.",
      );
      return;
    }
    await ayarlariDegistir({ saat: sNum, dakika: dNum });
    setSaatModalAcik(false);
  }

  async function ozelLimitKaydet() {
    const deger = parseFloat(taslakLimit.replace(",", "."));
    if (!Number.isFinite(deger) || deger <= 0) {
      Alert.alert(
        en ? "Invalid amount" : "Geçersiz tutar",
        en
          ? "Please enter a monthly limit greater than zero."
          : "Lütfen sıfırdan büyük bir aylık limit tutarı gir.",
      );
      return;
    }
    await butceLimitiKaydet(deger);
    setLimitModalAcik(false);
  }

  async function kilitDegistir(yeniAcik: boolean) {
    const sonuc = await kilitTercihiDegistir(yeniAcik);
    if (!sonuc.basarili && sonuc.sebep === "donanim_yok") {
      Alert.alert(
        en ? "Biometrics not set up" : "Biyometrik kilit bulunamadı",
        en
          ? "Please configure Face ID, fingerprint, or device screen lock in your phone's Settings first."
          : "Önce telefonunun Ayarlar menüsünden parmak izi, yüz tanıma veya ekran kilidi tanımlamalısın.",
      );
    }
  }

  async function yedekDisaAktar() {
    if (yedekIslemde) return;
    setYedekIslemde(true);
    try {
      await jsonYedekPaylas({
        abonelikler: tumKayitlar,
        taksitler: tumTaksitler,
        profilAdi,
        butceLimiti,
        anaBirim,
        dil,
      });
    } catch (hata: any) {
      Alert.alert(
        en ? "Backup error" : "Yedekleme hatası",
        hata?.message || (en ? "Could not create backup file." : "Yedek dosyası oluşturulamadı."),
      );
    } finally {
      setYedekIslemde(false);
    }
  }

  async function yedekIceAktar() {
    if (yedekIslemde) return;
    setYedekIslemde(true);
    try {
      const okunan = await jsonYedekSecVeOku(dil);
      if (!okunan) return;
      const abAdet = okunan.abonelikler?.length ?? 0;
      const tkAdet = okunan.taksitler?.length ?? 0;

      Alert.alert(
        en ? "Restore Backup?" : "Yedek geri yüklensin mi?",
        en
          ? `Found ${abAdet} subscriptions and ${tkAdet} installments. This will replace your current records.`
          : `Yedek dosyasında ${abAdet} abonelik ve ${tkAdet} taksit kaydı bulundu. Mevcut kayıtların bu yedekle değiştirilsin mi?`,
        [
          { text: en ? "Cancel" : "Vazgeç", style: "cancel" },
          {
            text: en ? "Restore" : "Geri yükle",
            onPress: async () => {
              const sonuc = await yedektenYukle(okunan);
              if (okunan.anaBirim) {
                await anaBirimDegistir(okunan.anaBirim);
              }
              Alert.alert(
                en ? "Backup restored" : "Yedek yüklendi",
                en
                  ? `Restored ${sonuc.abonelikSayisi} subscriptions and ${sonuc.taksitSayisi} installments.`
                  : `${sonuc.abonelikSayisi} abonelik ve ${sonuc.taksitSayisi} taksit başarıyla geri yüklendi.`,
              );
            },
          },
        ],
      );
    } catch (hata: any) {
      Alert.alert(
        en ? "Restore failed" : "Geri yükleme başarısız",
        hata?.message || (en ? "Could not read backup file." : "Yedek dosyası okunamadı."),
      );
    } finally {
      setYedekIslemde(false);
    }
  }

  async function csvDisaAktar() {
    if (yedekIslemde) return;
    setYedekIslemde(true);
    try {
      await csvRaporPaylas({
        abonelikler: tumKayitlar,
        taksitler: tumTaksitler,
        anaBirim,
        kurlar,
        dil,
      });
    } catch (hata: any) {
      Alert.alert(
        en ? "Export error" : "Dışa aktarma hatası",
        hata?.message || (en ? "Could not export CSV." : "CSV tablosu oluşturulamadı."),
      );
    } finally {
      setYedekIslemde(false);
    }
  }

  const aktifSaatMetni = saatFormatla(ayarlar.saat, ayarlar.dakika);

  return (
    <SafeAreaView style={s.kap} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.ustEtiket}>{en ? "PREFERENCES" : "TERCİHLER"}</Text>
        <Text style={s.baslik}>{en ? "Settings" : "Ayarlar"}</Text>

        {/* Profil */}
        <Text style={s.bolum}>{en ? "Profile" : "Profil"}</Text>
        <View style={s.kart}>
          <View style={s.satir}>
            <View style={s.avatar}>
              <Text style={s.avatarHarf}>
                {(profilAdi.charAt(0) || "K").toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.ad}>{profilAdi || (en ? "User" : "Kullanıcı")}</Text>
              <Text style={s.soluk}>
                {en
                  ? `${liste.length} active subs · ${aktifTaksitler.length} active installments`
                  : `${liste.length} aktif abonelik · ${aktifTaksitler.length} aktif taksit`}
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
              <Text style={s.duzenleYazi}>{en ? "Edit" : "Düzenle"}</Text>
            </Pressable>
          </View>
        </View>

        {/* Görünüm / Koyu Mod Seçimi */}
        <Text style={s.bolum}>{en ? "Appearance" : "Görünüm"}</Text>
        <View style={s.temaIzgara}>
          {temaKartlari.map((tk) => {
            const aktif = tercih === tk.kod;
            return (
              <Pressable
                key={tk.kod}
                onPress={() => tercihDegistir(tk.kod)}
                style={[s.temaKart, aktif && s.seciliCerceve]}
              >
                <View style={s.temaKartUst}>
                  <View style={[s.temaIkonKutu, { backgroundColor: tk.arka }]}>
                    <Ionicons name={tk.ikon} size={20} color={tk.vurgu} />
                  </View>
                  {aktif && (
                    <Ionicons name="checkmark-circle" size={18} color={R.ana} />
                  )}
                </View>
                <Text style={s.temaBaslik}>{tk.baslik}</Text>
                <Text style={s.temaAlt}>{tk.alt}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Dil Seçimi */}
        <Text style={s.bolum}>{en ? "Language" : "Uygulama Dili"}</Text>
        <View style={s.dilIzgara}>
          {dilKartlari.map((dk) => {
            const aktif = dil === dk.kod;
            return (
              <Pressable
                key={dk.kod}
                onPress={() => dilDegistir(dk.kod)}
                style={[s.dilKart, aktif && s.seciliCerceve]}
              >
                <Text style={s.bayrak}>{dk.bayrak}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.dilBaslik}>{dk.baslik}</Text>
                  <Text style={s.temaAlt}>{dk.alt}</Text>
                </View>
                {aktif && (
                  <Ionicons name="checkmark-circle" size={20} color={R.ana} />
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Ana Para Birimi ve Döviz Kurları */}
        <Text style={s.bolum}>{en ? "Display Currency" : "Ana Para Birimi"}</Text>
        <View style={s.birimIzgara}>
          {PARA_BIRIMLERI.map((pb) => {
            const aktif = anaBirim === pb.kod;
            return (
              <Pressable
                key={pb.kod}
                onPress={() => anaParaBirimiSec(pb.kod)}
                style={[s.birimKart, aktif && s.seciliCerceve]}
              >
                <View style={[s.birimSembolKutu, aktif && { backgroundColor: R.ana }]}>
                  <Text style={[s.birimSembolYazi, aktif && { color: "#fff" }]}>
                    {pb.sembol}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.dilBaslik}>{pb.kod}</Text>
                  <Text style={s.temaAlt} numberOfLines={1}>
                    {en ? pb.etiketEn : pb.etiketTr}
                  </Text>
                </View>
                {aktif && (
                  <Ionicons name="checkmark-circle" size={19} color={R.ana} />
                )}
              </Pressable>
            );
          })}
        </View>
        <View style={[s.kart, { marginTop: 10 }]}>
          <View style={s.satir}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={s.kurBilgiBaslik}>
                1 € = {para(kurlar.EUR, "TRY")} · 1 $ = {para(kurlar.USD, "TRY")} · 1 £ ={" "}
                {para(kurlar.GBP, "TRY")}
              </Text>
              <Text style={s.soluk}>
                {kurKaynak === "internet"
                  ? en
                    ? "Live FX rates synced — totals convert automatically"
                    : "Canlı döviz kurları aktif — tüm toplamlar otomatik çevrilir"
                  : kurKaynak === "onbellek"
                    ? en
                      ? "Using cached FX rates on device"
                      : "Cihazdaki son kayıtlı döviz kurları kullanılıyor"
                    : en
                      ? "Using built-in offline FX rates"
                      : "Çevrimdışı varsayılan döviz kurları kullanılıyor"}
              </Text>
            </View>
            <Pressable
              onPress={kurlariYenile}
              disabled={kurYukleniyor}
              style={({ pressed }) => [
                s.duzenleButon,
                (pressed || kurYukleniyor) && { opacity: 0.6 },
              ]}
            >
              <Ionicons name="sync-outline" size={16} color={R.ana} />
              <Text style={s.duzenleYazi}>
                {kurYukleniyor ? "..." : en ? "Update" : "Yenile"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Aylık Sabit Ödeme Limiti */}
        <Text style={s.bolum}>
          {en ? "Monthly Fixed Payment Limit" : "Aylık Sabit Ödeme Limiti"}
        </Text>
        <View style={s.kart}>
          <View style={s.satir}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={s.ad}>
                {en ? "Track monthly spending cap" : "Aylık sabit ödeme hedefi"}
              </Text>
              <Text style={s.soluk}>
                {butceLimiti
                  ? en
                    ? `Current outflow: ${para(suAnkiAylikYuk, anaBirim)} / ${para(butceLimiti, anaBirim)}`
                    : `Şu anki yük: ${para(suAnkiAylikYuk, anaBirim)} / ${para(butceLimiti, anaBirim)}`
                  : en
                    ? "Show a budget progress bar on the Home screen"
                    : "Ana sayfada sabit ödeme limit çubuğu gösterir"}
              </Text>
            </View>
            <Switch
              value={butceLimiti !== null}
              onValueChange={(acik) => butceLimitiKaydet(acik ? varsayilanLimit : null)}
              trackColor={{ true: R.yesil, false: koyuMu ? "#334155" : "#D5D7E0" }}
              thumbColor="#fff"
            />
          </View>

          {butceLimiti !== null && (
            <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: R.cizgi }}>
              <View style={s.satir}>
                <View>
                  <Text style={s.soluk}>
                    {en ? "Selected monthly limit" : "Seçili aylık limit"}
                  </Text>
                  <Text style={s.buyukSaat}>{para(butceLimiti, anaBirim)}</Text>
                </View>
                <Pressable
                  onPress={() => {
                    setTaslakLimit(String(butceLimiti));
                    setLimitModalAcik(true);
                  }}
                  style={s.duzenleButon}
                >
                  <Ionicons name="options-outline" size={17} color={R.ana} />
                  <Text style={s.duzenleYazi}>
                    {en ? "Custom" : "Özel tutar"}
                  </Text>
                </Pressable>
              </View>

              <View style={[s.chipler, { marginTop: 12 }]}>
                {hazirLimitler.map((lim) => {
                  const aktif = butceLimiti === lim;
                  return (
                    <Pressable
                      key={lim}
                      onPress={() => butceLimitiKaydet(lim)}
                      style={[s.limitChip, aktif && s.chipAktif]}
                    >
                      <Text
                        style={{
                          color: aktif ? "#fff" : R.yazi,
                          fontWeight: "700",
                          fontSize: 12,
                        }}
                      >
                        {lim.toLocaleString("tr-TR")} {BIRIM_SEMBOL[anaBirim]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        {/* Hatırlatıcılar */}
        <Text style={s.bolum}>{en ? "Reminders" : "Hatırlatıcılar"}</Text>
        <View style={s.kart}>
          <View style={s.satir}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={s.ad}>
                {en ? "Payment & installment alerts" : "Ödeme ve taksit bildirimleri"}
              </Text>
              <Text style={s.soluk}>
                {ayarlar.acik
                  ? en
                    ? `Notifies at ${aktifSaatMetni} on the selected lead day`
                    : `Seçili gün saat ${aktifSaatMetni} itibarıyla haber verir`
                  : en
                    ? "Reminds you before upcoming renewals and due dates"
                    : "Yaklaşan abonelik ve taksit ödemelerini hatırlatır"}
              </Text>
            </View>
            <Switch
              value={ayarlar.acik}
              onValueChange={acKapat}
              trackColor={{ true: R.ana, false: koyuMu ? "#334155" : "#D5D7E0" }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {ayarlar.acik && (
          <>
            <Text style={s.bolum}>
              {en ? "When should we notify you?" : "Ne zaman haber verilsin?"}
            </Text>
            <View style={s.chipler}>
              {gunSecenekleri.map((g) => {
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

            <Text style={s.bolum}>
              {en ? "Notification time" : "Bildirim saati"}
            </Text>
            <View style={s.kart}>
              <View style={s.satir}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={s.saatIkonKutu}>
                    <Ionicons name="time-outline" size={22} color={R.ana} />
                  </View>
                  <View>
                    <Text style={s.soluk}>
                      {en ? "Scheduled reminder time" : "Seçili hatırlatma saati"}
                    </Text>
                    <Text style={s.buyukSaat}>{aktifSaatMetni}</Text>
                  </View>
                </View>
                <Pressable onPress={ozelSaatModalAc} style={s.duzenleButon}>
                  <Ionicons name="options-outline" size={17} color={R.ana} />
                  <Text style={s.duzenleYazi}>{en ? "Custom" : "Özel saat"}</Text>
                </Pressable>
              </View>

              <View style={s.hazirSaatSatir}>
                {hazirSaatler.map((hs) => {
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
              <Text style={s.ikincilYazi}>
                {en ? "Send test notification" : "Test bildirimi gönder"}
              </Text>
            </Pressable>
          </>
        )}

        {/* Güvenlik / Uygulama Kilidi */}
        <Text style={s.bolum}>{en ? "Security" : "Güvenlik"}</Text>
        <View style={s.kart}>
          <View style={s.satir}>
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 12 }}>
              <View style={s.saatIkonKutu}>
                <Ionicons name="finger-print" size={22} color={R.ana} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.ad}>
                  {en ? "Biometric App Lock" : "Biyometrik uygulama kilidi"}
                </Text>
                <Text style={s.soluk}>
                  {en
                    ? "Require Face ID, fingerprint, or PIN on app launch"
                    : "Açılışta parmak izi, Face ID veya ekran kilidi iste"}
                </Text>
              </View>
            </View>
            <Switch
              value={kilitAcik}
              onValueChange={kilitDegistir}
              trackColor={{ true: R.ana, false: koyuMu ? "#334155" : "#D5D7E0" }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Veri & Yedekleme */}
        <Text style={s.bolum}>
          {en ? "Backup & Export" : "Yedekleme ve Dışa Aktarma"}
        </Text>
        <View style={s.kart}>
          <Text style={s.ad}>
            {en ? "Protect or export your financial records" : "Verilerini güvenle yedekle veya tabloya aktar"}
          </Text>
          <Text style={s.soluk}>
            {en
              ? `${tumKayitlar.length} total subscriptions · ${tumTaksitler.length} total installments`
              : `Toplam ${tumKayitlar.length} abonelik · ${tumTaksitler.length} taksit kaydı`}
          </Text>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
            <Pressable
              onPress={yedekDisaAktar}
              disabled={yedekIslemde}
              style={({ pressed }) => [
                s.yedekButon,
                { backgroundColor: R.anaAcik },
                (pressed || yedekIslemde) && { opacity: 0.7 },
              ]}
            >
              <Ionicons name="cloud-upload-outline" size={18} color={R.ana} />
              <Text style={[s.yedekButonYazi, { color: R.ana }]}>
                {en ? "Backup (JSON)" : "Yedek Al (JSON)"}
              </Text>
            </Pressable>

            <Pressable
              onPress={yedekIceAktar}
              disabled={yedekIslemde}
              style={({ pressed }) => [
                s.yedekButon,
                { backgroundColor: R.taksitAcik },
                (pressed || yedekIslemde) && { opacity: 0.7 },
              ]}
            >
              <Ionicons name="cloud-download-outline" size={18} color={R.taksit} />
              <Text style={[s.yedekButonYazi, { color: R.taksit }]}>
                {en ? "Restore JSON" : "Yedek Yükle"}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={csvDisaAktar}
            disabled={yedekIslemde}
            style={({ pressed }) => [
              s.csvButon,
              (pressed || yedekIslemde) && { opacity: 0.75 },
            ]}
          >
            <Ionicons name="grid-outline" size={18} color={R.yesil} />
            <Text style={[s.yedekButonYazi, { color: R.yesil }]}>
              {en ? "Export Spreadsheet (CSV / Excel)" : "Excel / CSV Tablosu Olarak Paylaş"}
            </Text>
          </Pressable>
        </View>

        {/* Fiyat Listesi */}
        <Text style={s.bolum}>{en ? "Price Catalog" : "Fiyat Listesi"}</Text>
        <View style={s.kart}>
          <Text style={s.ad}>{kaynakYazisi[kaynak]}</Text>
          <Text style={s.soluk}>
            {en ? "Last checked: " : "Son kontrol: "}
            {kontrolTarihiCevir(kontrolTarihi, dil)}
          </Text>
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
              {yukleniyor
                ? en
                  ? "Checking..."
                  : "Kontrol ediliyor..."
                : en
                  ? "Refresh prices now"
                  : "Fiyatları şimdi güncelle"}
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
            <Text style={s.modalBaslik}>
              {en ? "Update your name" : "İsmini güncelle"}
            </Text>
            <Text style={s.modalAlt}>
              {en
                ? "Change the name displayed on the Home dashboard."
                : "Ana sayfada görünecek adını değiştirebilirsin."}
            </Text>
            <TextInput
              style={s.modalInput}
              value={yeniIsim}
              onChangeText={setYeniIsim}
              placeholder={en ? "Your name" : "Adın"}
              placeholderTextColor={R.soluk}
              maxLength={30}
              autoCapitalize="words"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={isimKaydet}
            />
            <View style={s.modalButonlar}>
              <Pressable style={s.modalIptal} onPress={() => setIsimModalAcik(false)}>
                <Text style={s.modalIptalYazi}>{en ? "Cancel" : "Vazgeç"}</Text>
              </Pressable>
              <Pressable style={s.modalKaydet} onPress={isimKaydet}>
                <Text style={s.modalKaydetYazi}>{en ? "Save" : "Kaydet"}</Text>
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
            <Text style={s.modalBaslik}>
              {en ? "Choose reminder time" : "Bildirim saatini seç"}
            </Text>
            <Text style={s.modalAlt}>
              {en
                ? "Set any hour and minute using arrows or typing (24-hour format)."
                : "İstediğin saat ve dakikayı oklarla veya yazarak belirleyebilirsin (24 saat)."}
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
                <Text style={s.birimEtiket}>{en ? "Hour" : "Saat"}</Text>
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
                <Text style={s.birimEtiket}>{en ? "Minute" : "Dakika"}</Text>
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
                <Text style={s.modalIptalYazi}>{en ? "Cancel" : "Vazgeç"}</Text>
              </Pressable>
              <Pressable style={s.modalKaydet} onPress={ozelSaatKaydet}>
                <Text style={s.modalKaydetYazi}>{en ? "Save time" : "Saati kaydet"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Özel Limit Modalı */}
      <Modal
        visible={limitModalAcik}
        transparent
        animationType="fade"
        onRequestClose={() => setLimitModalAcik(false)}
      >
        <View style={s.modalArka}>
          <View style={s.modalKart}>
            <Text style={s.modalBaslik}>
              {en ? "Set monthly payment limit" : "Aylık sabit ödeme limiti"}
            </Text>
            <Text style={s.modalAlt}>
              {en
                ? `Enter your target maximum monthly fixed spending (${BIRIM_SEMBOL[anaBirim]}).`
                : `Aylık abonelik ve taksitlerinin geçmesini istemediğin tutarı gir (${BIRIM_SEMBOL[anaBirim]}).`}
            </Text>
            <TextInput
              style={s.modalInput}
              value={taslakLimit}
              onChangeText={setTaslakLimit}
              placeholder={
                en
                  ? anaBirim === "TRY"
                    ? "e.g. 4000"
                    : "e.g. 150"
                  : anaBirim === "TRY"
                    ? "örn. 4000"
                    : "örn. 150"
              }
              placeholderTextColor={R.soluk}
              keyboardType="decimal-pad"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={ozelLimitKaydet}
            />
            <View style={s.modalButonlar}>
              <Pressable style={s.modalIptal} onPress={() => setLimitModalAcik(false)}>
                <Text style={s.modalIptalYazi}>{en ? "Cancel" : "Vazgeç"}</Text>
              </Pressable>
              <Pressable style={s.modalKaydet} onPress={ozelLimitKaydet}>
                <Text style={s.modalKaydetYazi}>{en ? "Save" : "Kaydet"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function stilleriOlustur(R: RenkPaleti, golge: ViewStyle, koyuMu: boolean) {
  const kartSinir = { borderWidth: 1.5, borderColor: koyuMu ? R.cizgi : "transparent" };
  return StyleSheet.create({
    kap: { flex: 1, backgroundColor: R.bg },
    ustEtiket: { color: R.ana, fontSize: 11, fontWeight: "800", letterSpacing: 1 },
    baslik: { fontSize: 28, fontWeight: "800", color: R.yazi, marginTop: 2 },
    bolum: { fontSize: 17, fontWeight: "800", color: R.yazi, marginTop: 22, marginBottom: 10 },
    kart: {
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 16,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: R.cizgi,
      ...golge,
    },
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
    temaIzgara: { flexDirection: "row", gap: 10 },
    temaKart: {
      flex: 1,
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 13,
      ...kartSinir,
      ...golge,
    },
    temaKartUst: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 10,
    },
    temaIkonKutu: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    temaBaslik: { color: R.yazi, fontSize: 14, fontWeight: "800" },
    temaAlt: { color: R.soluk, fontSize: 11, marginTop: 2 },
    dilIzgara: { flexDirection: "row", gap: 10 },
    dilKart: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 14,
      ...kartSinir,
      ...golge,
    },
    bayrak: { fontSize: 24 },
    dilBaslik: { color: R.yazi, fontSize: 15, fontWeight: "800" },
    birimIzgara: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    birimKart: {
      width: "47%",
      flexGrow: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 13,
      ...kartSinir,
      ...golge,
    },
    birimSembolKutu: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: R.anaAcik,
      alignItems: "center",
      justifyContent: "center",
    },
    birimSembolYazi: { color: R.ana, fontSize: 18, fontWeight: "800" },
    kurBilgiBaslik: { color: R.yazi, fontSize: 13, fontWeight: "800" },
    yedekButon: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 12,
      paddingHorizontal: 10,
      borderRadius: 14,
    },
    csvButon: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: R.yesilAcik,
      paddingVertical: 12,
      borderRadius: 14,
      marginTop: 10,
    },
    yedekButonYazi: { fontSize: 13, fontWeight: "800" },
    seciliCerceve: {
      borderColor: R.ana,
      backgroundColor: koyuMu ? "rgba(133, 119, 250, 0.1)" : "#F8F7FF",
    },
    chipler: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: {
      backgroundColor: R.kart,
      borderRadius: 18,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: R.cizgi,
      ...golge,
    },
    limitChip: {
      backgroundColor: R.girdi,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    chipAktif: { backgroundColor: R.ana, borderColor: R.ana },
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
      backgroundColor: R.girdi,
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
      backgroundColor: R.modalArka,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    modalKart: {
      width: "100%",
      maxWidth: 420,
      backgroundColor: R.kart,
      borderRadius: 24,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: R.cizgi,
      padding: 22,
      ...golge,
    },
    modalBaslik: { color: R.yazi, fontSize: 20, fontWeight: "800" },
    modalAlt: { color: R.soluk, marginTop: 4, marginBottom: 16, fontSize: 13 },
    modalInput: {
      backgroundColor: R.girdi,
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
      backgroundColor: R.girdi,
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
      backgroundColor: R.girdi,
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
}
