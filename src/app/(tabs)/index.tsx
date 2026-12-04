import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Logo from "../../components/logo";
import { useBildirim } from "../../lib/bildirim";
import {
  AYLAR_KISA_AD,
  DilKodu,
  kartAdiCevir,
  planAdiCevir,
  useDil,
} from "../../lib/dil";
import { useKatalog } from "../../lib/fiyatlar";
import { useKur } from "../../lib/kur";
import {
  Abonelik,
  aylikTutar,
  denemeDurumu,
  fiyatDegisimBilgisi,
  kalanEtiket,
  kalanGun,
  kisiBasiFaturaTutari,
  para,
  sureEtiketi,
  Taksit,
  taksitDurumu,
  taksitKategoriTemasi,
  useSubs,
  yillikTahmin,
} from "../../lib/store";
import { RenkPaleti, useTema } from "../../lib/tema";

const POPULER_IDLER = ["netflix", "spotify", "youtube", "prime", "icloud", "chatgpt"];

type BirlesikKalem =
  | { tur: "abonelik"; id: string; kalan: number; veri: Abonelik }
  | { tur: "taksit"; id: string; kalan: number; veri: Taksit };

function gunSelami(dil: DilKodu) {
  const saat = new Date().getHours();
  if (dil === "en") {
    if (saat >= 6 && saat < 12) return "Good morning";
    if (saat >= 12 && saat < 18) return "Good afternoon";
    if (saat >= 18 && saat < 23) return "Good evening";
    return "Good night";
  }
  if (saat >= 6 && saat < 12) return "Günaydın";
  if (saat >= 12 && saat < 18) return "İyi günler";
  if (saat >= 18 && saat < 23) return "İyi akşamlar";
  return "İyi geceler";
}

function abonelikAltMetni(abonelik: Abonelik, dil: DilKodu) {
  const deneme = denemeDurumu(abonelik);
  const planMetni = planAdiCevir(abonelik.plan, dil);
  const payTutar = kisiBasiFaturaTutari(abonelik);
  const ortakEk =
    (abonelik.ortakSayisi ?? 1) >= 2
      ? dil === "en"
        ? ` · 👥 1/${abonelik.ortakSayisi} (${para(abonelik.tutar, abonelik.birim)})`
        : ` · 👥 1/${abonelik.ortakSayisi} (${para(abonelik.tutar, abonelik.birim)})`
      : "";
  const kartEk = abonelik.kartAdi ? ` · ${kartAdiCevir(abonelik.kartAdi, dil)}` : "";

  if (abonelik.donduruldu) {
    return dil === "en"
      ? `${planMetni}${ortakEk}${kartEk} · Paused`
      : `${planMetni}${ortakEk}${kartEk} · Donduruldu`;
  }
  if (deneme.aktif) {
    return dil === "en"
      ? `${planMetni} · Free Trial · Then ${para(payTutar, abonelik.birim)}${ortakEk}`
      : `${planMetni} · Ücretsiz Deneme · Sonra ${para(payTutar, abonelik.birim)}${ortakEk}`;
  }
  const sure = sureEtiketi(abonelik, new Date(), dil);
  if (abonelik.periyot === "yillik") {
    const ayAdi =
      AYLAR_KISA_AD[dil][abonelik.odemeAyi ?? new Date(abonelik.baslangicTarihi).getMonth()];
    return dil === "en"
      ? `${planMetni}${ortakEk}${kartEk} · Yearly (${ayAdi} ${abonelik.odemeGunu}) · ${sure}`
      : `${planMetni}${ortakEk}${kartEk} · Yıllık (${abonelik.odemeGunu} ${ayAdi}) · ${sure}`;
  }
  return `${planMetni}${ortakEk}${kartEk} · ${sure}`;
}

export default function AnaSayfa() {
  const {
    liste,
    aktifTaksitler,
    dondurDegistir,
    sil,
    kaliciSil,
    taksitSil,
    taksitKaliciSil,
    profilAdi,
    butceLimiti,
  } = useSubs();
  const { katalog } = useKatalog();
  const { ayarlar } = useBildirim();
  const { dil, yerelKod } = useDil();
  const { anaBirim, kurlar, cevir, anaPara } = useKur();
  const { R, golge, buyukGolge, koyuMu } = useTema();
  const en = dil === "en";

  const s = useMemo(
    () => stilleriOlustur(R, golge, buyukGolge, koyuMu),
    [R, golge, buyukGolge, koyuMu],
  );

  const [filtre, setFiltre] = useState<"tumu" | "abonelik" | "taksit">("tumu");
  const [ekleMenuAcik, setEkleMenuAcik] = useState(false);

  const abonelikAylik = liste.reduce(
    (t, a) => t + aylikTutar(a, undefined, anaBirim, kurlar),
    0,
  );
  const taksitAylik = aktifTaksitler.reduce((t, x) => t + cevir(x.aylikTutar, x.birim), 0);
  const genelAylik = abonelikAylik + taksitAylik;
  const kalanTaksitBorcu = aktifTaksitler.reduce(
    (t, x) => t + cevir(taksitDurumu(x).kalanBorc, x.birim),
    0,
  );

  const simdi = new Date();
  const bugunGun = simdi.getDate();
  const buAyNo = simdi.getMonth();
  const tarihMetni = simdi.toLocaleDateString(yerelKod, {
    day: "numeric",
    month: "long",
  });

  let buAyGecenTutar = 0;
  let buAyBekleyenTutar = 0;

  liste.forEach((a) => {
    if (a.donduruldu) return;
    const payFatura = kisiBasiFaturaTutari(a);
    const tutarAna = cevir(payFatura, a.birim);
    if (a.denemeBitisTarihi && Number.isFinite(a.denemeBitisTarihi)) {
      const bitis = new Date(a.denemeBitisTarihi);
      if (bitis.getFullYear() !== simdi.getFullYear() || bitis.getMonth() !== buAyNo) {
        return;
      }
      if (bitis.getDate() < bugunGun) buAyGecenTutar += tutarAna;
      else buAyBekleyenTutar += tutarAna;
      return;
    }
    if (a.periyot === "yillik") {
      const yillikAy = a.odemeAyi ?? new Date(a.baslangicTarihi).getMonth();
      if (yillikAy !== buAyNo) return;
      if (a.odemeGunu < bugunGun) buAyGecenTutar += tutarAna;
      else buAyBekleyenTutar += tutarAna;
      return;
    }
    if (a.odemeGunu < bugunGun) buAyGecenTutar += tutarAna;
    else buAyBekleyenTutar += tutarAna;
  });

  aktifTaksitler.forEach((t) => {
    const tutarAna = cevir(t.aylikTutar, t.birim);
    if (t.odemeGunu < bugunGun) buAyGecenTutar += tutarAna;
    else buAyBekleyenTutar += tutarAna;
  });

  const buAyNakitToplam = buAyGecenTutar + buAyBekleyenTutar;
  const takvimOran = buAyNakitToplam > 0 ? buAyGecenTutar / buAyNakitToplam : 0;

  const birlesikTumu: BirlesikKalem[] = [
    ...liste.map((veri): BirlesikKalem => ({
      tur: "abonelik",
      id: `a-${veri.id}`,
      kalan: veri.donduruldu ? 9999 : kalanGun(veri),
      veri,
    })),
    ...aktifTaksitler.map((veri): BirlesikKalem => ({
      tur: "taksit",
      id: `t-${veri.id}`,
      kalan: kalanGun(veri),
      veri,
    })),
  ].sort((a, b) => a.kalan - b.kalan);

  const aktifBirlesik = birlesikTumu.filter(
    (k) => !(k.tur === "abonelik" && k.veri.donduruldu),
  );

  const gosterilenListe = birlesikTumu.filter((k) =>
    filtre === "tumu" ? true : k.tur === filtre,
  );

  const yaklasanlar = aktifBirlesik.slice(0, 6);
  const yediGunIcindeSayisi = aktifBirlesik.filter((k) => k.kalan <= 7).length;

  // Akıllı Tasarruf & Zam İçgörüleri (Smart Insights)
  const akilliIcgoruler = useMemo(() => {
    const ipuclari: {
      id: string;
      ikon: "people" | "trending-up" | "sparkles" | "bulb-outline" | "pie-chart-outline";
      renk: string;
      arka: string;
      metin: string;
    }[] = [];

    // 1. Ortak abonelik tasarrufu
    const ortakTasarrufAylik = liste.reduce((t, a) => {
      if (a.donduruldu || (a.ortakSayisi ?? 1) < 2) return t;
      const tamAylik = a.periyot === "yillik" ? a.tutar / 12 : a.tutar;
      const payAylik = aylikTutar(a);
      return t + cevir(Math.max(0, tamAylik - payAylik), a.birim);
    }, 0);
    if (ortakTasarrufAylik > 0) {
      ipuclari.push({
        id: "ortak",
        ikon: "people",
        renk: R.mavi,
        arka: R.maviAcik,
        metin: en
          ? `Shared plans save you ${para(ortakTasarrufAylik, anaBirim)} every month.`
          : `Ortak kullandığın abonelikler sayesinde ayda ${para(ortakTasarrufAylik, anaBirim)} tasarruf ediyorsun.`,
      });
    }

    // 2. Son fiyat artışı (zam) uyarısı
    const zamlanan = liste.find((a) => !a.donduruldu && fiyatDegisimBilgisi(a)?.arttiMi);
    if (zamlanan) {
      const deg = fiyatDegisimBilgisi(zamlanan)!;
      ipuclari.push({
        id: "zam",
        ikon: "trending-up",
        renk: R.turuncu,
        arka: R.turuncuAcik,
        metin: en
          ? `${zamlanan.ad} increased by +${deg.yuzde}% (${para(deg.onceki, zamlanan.birim)} → ${para(zamlanan.tutar, zamlanan.birim)}).`
          : `${zamlanan.ad} son güncellemede +%${deg.yuzde} zamlandı (${para(deg.onceki, zamlanan.birim)} → ${para(zamlanan.tutar, zamlanan.birim)}).`,
      });
    }

    // 3. Bitmek üzere olan taksit rahatlaması
    const bitenTaksit = aktifTaksitler.find((tk) => taksitDurumu(tk).kalanAdet <= 2);
    if (bitenTaksit) {
      const td = taksitDurumu(bitenTaksit);
      const rahatlama = para(cevir(bitenTaksit.aylikTutar, bitenTaksit.birim), anaBirim);
      ipuclari.push({
        id: "taksit-bitis",
        ikon: "sparkles",
        renk: R.yesil,
        arka: R.yesilAcik,
        metin: en
          ? `${bitenTaksit.ad} finishes in ${td.kalanAdet} mo — freeing up ${rahatlama}/mo in your budget.`
          : `${bitenTaksit.ad} taksitinin bitmesine ${td.kalanAdet} ay kaldı; bitince ayda ${rahatlama} bütçen rahatlayacak.`,
      });
    }

    // 4. Yıllık paket tasarruf potansiyeli
    const aylikOdeyenler = liste.filter(
      (a) => !a.donduruldu && !denemeDurumu(a).aktif && a.periyot === "aylik",
    );
    if (ipuclari.length < 3 && aylikOdeyenler.length >= 2) {
      const yillikBaz = aylikOdeyenler.reduce(
        (t, a) => t + aylikTutar(a, undefined, anaBirim, kurlar) * 12,
        0,
      );
      const tahminiKazanc = yillikBaz * 0.16;
      if (tahminiKazanc > 0) {
        ipuclari.push({
          id: "yillik-ipucu",
          ikon: "bulb-outline",
          renk: R.ana,
          arka: R.anaAcik,
          metin: en
            ? `Switching ${aylikOdeyenler.length} monthly subs to annual plans could save ~${para(tahminiKazanc, anaBirim)}/yr (~16%).`
            : `Aylık ödediğin ${aylikOdeyenler.length} aboneliği yıllık plana geçirirsen yılda ~${para(tahminiKazanc, anaBirim)} (~%16) kazanabilirsin.`,
        });
      }
    }

    return ipuclari.slice(0, 3);
  }, [liste, aktifTaksitler, anaBirim, kurlar, cevir, R, en]);
  const populerServisler = POPULER_IDLER.map((id) =>
    katalog.find((srv) => srv.id === id),
  ).filter((srv): srv is NonNullable<typeof srv> => Boolean(srv));

  function abonelikKaldirOnay(id: string, ad: string, dondurulduMu?: boolean) {
    Alert.alert(
      en ? `Manage ${ad}` : `${ad} aboneliği`,
      en
        ? "Pause temporarily, End to preserve past expense history, or Delete all."
        : "Geçici olarak dondurabilir, geçmişi korumak için Sonlandırabilir veya Tamamen silebilirsin.",
      [
        { text: en ? "Cancel" : "Vazgeç", style: "cancel" },
        {
          text: dondurulduMu
            ? en
              ? "Resume"
              : "Devam ettir"
            : en
              ? "Pause"
              : "Dondur",
          onPress: () => dondurDegistir(id),
        },
        { text: en ? "End" : "Sonlandır", onPress: () => sil(id) },
        { text: en ? "Delete all" : "Tamamen sil", style: "destructive", onPress: () => kaliciSil(id) },
      ],
    );
  }

  function taksitKaldirOnay(id: string, ad: string) {
    Alert.alert(
      en ? `Remove ${ad}?` : `${ad} taksiti kaldırılsın mı?`,
      en
        ? "Choose 'End' if paid off early, or 'Delete all' if added by mistake."
        : "Erken kapattıysan Sonlandır'ı seçebilir, yanlış eklediysen Tamamen sil ile kaldırabilirsin.",
      [
        { text: en ? "Cancel" : "Vazgeç", style: "cancel" },
        { text: en ? "End" : "Sonlandır", onPress: () => taksitSil(id) },
        { text: en ? "Delete all" : "Tamamen sil", style: "destructive", onPress: () => taksitKaliciSil(id) },
      ],
    );
  }

  return (
    <SafeAreaView style={s.kap} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.ustBaslik}>
          <View style={{ flex: 1 }}>
            <Text style={s.tarihYazi}>
              {tarihMetni} · {gunSelami(dil)}
            </Text>
            <Text style={s.kullaniciBaslik} numberOfLines={1}>
              {profilAdi
                ? `${profilAdi} 👋`
                : en
                  ? "Welcome 👋"
                  : "Hoş Geldin 👋"}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/ayarlar")}
            accessibilityRole="button"
            accessibilityLabel={en ? "Profile and settings" : "Profil ve ayarlar"}
            style={s.avatarButon}
          >
            <Text style={s.avatarHarf}>
              {(profilAdi.charAt(0) || "A").toUpperCase()}
            </Text>
            {ayarlar.acik && <View style={s.bildirimNokta} />}
          </Pressable>
        </View>

        <View style={s.heroKart}>
          <View style={s.halkaMor} />
          <View style={s.halkaTurkuaz} />

          <View style={s.heroUstSatir}>
            <Text style={s.heroEtiket}>
              {en ? "MONTHLY TOTAL OUTFLOW" : "AYLIK TOPLAM YÜK"}
            </Text>
            <View style={s.aktifRozet}>
              <Text style={s.aktifRozetYazi}>
                {en
                  ? `${aktifBirlesik.length} active`
                  : `${aktifBirlesik.length} aktif ödeme`}
              </Text>
            </View>
          </View>

          <Text style={s.heroTutar}>{para(genelAylik, anaBirim)}</Text>

          <View style={s.heroIkili}>
            <View style={s.heroIcKutu}>
              <View style={s.heroKutuBaslikSatir}>
                <View style={[s.nokta, { backgroundColor: "#A78BFA" }]} />
                <Text style={s.heroKutuEtiket}>
                  {en ? `Subscriptions (${liste.length})` : `Abonelik (${liste.length})`}
                </Text>
              </View>
              <Text style={s.heroKutuTutar}>{para(abonelikAylik, anaBirim)}</Text>
            </View>

            <View style={s.heroIcKutu}>
              <View style={s.heroKutuBaslikSatir}>
                <View style={[s.nokta, { backgroundColor: "#2DD4BF" }]} />
                <Text style={s.heroKutuEtiket}>
                  {en
                    ? `Installments (${aktifTaksitler.length})`
                    : `Taksit (${aktifTaksitler.length})`}
                </Text>
              </View>
              <Text style={s.heroKutuTutar}>{para(taksitAylik, anaBirim)}</Text>
            </View>
          </View>

          <View style={s.heroAltSerit}>
            <Text style={s.heroAltMetin}>
              {en
                ? `Yearly subs: ${para(yillikTahmin(liste, anaBirim, kurlar), anaBirim)}`
                : `Yıllık abonelik: ${para(yillikTahmin(liste, anaBirim, kurlar), anaBirim)}`}
            </Text>
            <Text style={s.heroAltMetin}>
              {en
                ? `Rem. debt: ${para(kalanTaksitBorcu, anaBirim)}`
                : `Kalan taksit: ${para(kalanTaksitBorcu, anaBirim)}`}
            </Text>
          </View>
        </View>

        <View style={s.hizliIzgara}>
          <Pressable
            style={({ pressed }) => [s.hizliKart, pressed && { transform: [{ scale: 0.96 }] }]}
            onPress={() => router.push("/ekle")}
          >
            <View style={[s.hizliIkon, { backgroundColor: R.anaAcik }]}>
              <Ionicons name="add-circle" size={22} color={R.ana} />
            </View>
            <Text style={s.hizliYazi}>{en ? "Add Sub" : "Abonelik"}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.hizliKart, pressed && { transform: [{ scale: 0.96 }] }]}
            onPress={() => router.push("/taksit-ekle")}
          >
            <View style={[s.hizliIkon, { backgroundColor: R.taksitAcik }]}>
              <Ionicons name="card" size={21} color={R.taksit} />
            </View>
            <Text style={s.hizliYazi}>{en ? "Installment" : "Taksit Ekle"}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.hizliKart, pressed && { transform: [{ scale: 0.96 }] }]}
            onPress={() => router.push("/ozel")}
          >
            <View style={[s.hizliIkon, { backgroundColor: R.turuncuAcik }]}>
              <Ionicons name="sparkles" size={20} color={R.turuncu} />
            </View>
            <Text style={s.hizliYazi}>{en ? "Custom" : "Özel Ekle"}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.hizliKart, pressed && { transform: [{ scale: 0.96 }] }]}
            onPress={() => router.push("/harcamalar")}
          >
            <View style={[s.hizliIkon, { backgroundColor: R.maviAcik }]}>
              <Ionicons name="pie-chart" size={20} color={R.mavi} />
            </View>
            <Text style={s.hizliYazi}>{en ? "Analytics" : "Analiz"}</Text>
          </Pressable>
        </View>

        {butceLimiti !== null && butceLimiti > 0 && (() => {
          const oran = genelAylik / butceLimiti;
          const yuzde = Math.round(oran * 100);
          const asildi = genelAylik > butceLimiti;
          const uyariSeviyesi = oran >= 1 ? R.kirmizi : oran >= 0.75 ? R.turuncu : R.yesil;
          const uyariArka =
            oran >= 1 ? R.kirmiziAcik : oran >= 0.75 ? R.turuncuAcik : R.yesilAcik;
          const uyariIkon =
            oran >= 1
              ? ("alert-circle" as const)
              : oran >= 0.75
                ? ("warning" as const)
                : ("shield-checkmark" as const);
          return (
            <Pressable
              onPress={() => router.push("/ayarlar")}
              style={s.akisKart}
            >
              <View style={s.akisUst}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 9,
                      backgroundColor: uyariArka,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name={uyariIkon} size={16} color={uyariSeviyesi} />
                  </View>
                  <Text style={s.akisBaslik}>
                    {en ? "Monthly Payment Limit" : "Aylık Sabit Ödeme Limiti"}
                  </Text>
                </View>
                <Text style={[s.akisYuzde, { color: uyariSeviyesi }]}>%{yuzde}</Text>
              </View>
              <View style={s.akisCubukArka}>
                <View
                  style={[
                    s.akisCubukDolu,
                    {
                      width: `${Math.min(100, Math.max(yuzde, 3))}%`,
                      backgroundColor: uyariSeviyesi,
                    },
                  ]}
                />
              </View>
              <View style={s.akisAlt}>
                <Text style={s.akisAltSol}>
                  {para(genelAylik, anaBirim)} / {para(butceLimiti, anaBirim)}
                </Text>
                <Text style={[s.akisAltSag, asildi && { color: R.kirmizi }]}>
                  {asildi
                    ? en
                      ? `Over by ${para(genelAylik - butceLimiti, anaBirim)}`
                      : `Limit ${para(genelAylik - butceLimiti, anaBirim)} aşıldı`
                    : en
                      ? `${para(butceLimiti - genelAylik, anaBirim)} remaining`
                      : `Kalan kapasite: ${para(butceLimiti - genelAylik, anaBirim)}`}
                </Text>
              </View>
            </Pressable>
          );
        })()}

        {birlesikTumu.length > 0 ? (
          <>
            {buAyNakitToplam > 0 && (
              <View style={s.akisKart}>
                <View style={s.akisUst}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Ionicons name="calendar" size={18} color={R.ana} />
                    <Text style={s.akisBaslik}>
                      {en ? "This Month's Cashflow" : "Bu Ayın Ödeme Akışı"}
                    </Text>
                  </View>
                  <Text style={s.akisYuzde}>
                    {en
                      ? `${Math.round(takvimOran * 100)}% passed`
                      : `%${Math.round(takvimOran * 100)} geçti`}
                  </Text>
                </View>
                <View style={s.akisCubukArka}>
                  <View
                    style={[
                      s.akisCubukDolu,
                      { width: `${Math.min(100, Math.round(takvimOran * 100))}%` },
                    ]}
                  />
                </View>
                <View style={s.akisAlt}>
                  <Text style={s.akisAltSol}>
                    {en
                      ? `Passed: ${para(buAyGecenTutar, anaBirim)}`
                      : `Günü geçen: ${para(buAyGecenTutar, anaBirim)}`}
                  </Text>
                  <Text style={s.akisAltSag}>
                    {en
                      ? `Left this month: ${para(buAyBekleyenTutar, anaBirim)}`
                      : `Ay sonuna kalan: ${para(buAyBekleyenTutar, anaBirim)}`}
                  </Text>
                </View>
              </View>
            )}

            {akilliIcgoruler.length > 0 && (
              <View style={s.icgoruKart}>
                <View style={s.icgoruBaslikSatir}>
                  <Ionicons name="sparkles" size={16} color={R.ana} />
                  <Text style={s.icgoruBaslik}>
                    {en ? "Smart Insights & Price Watch" : "Akıllı İçgörüler & Zam Takibi"}
                  </Text>
                </View>
                {akilliIcgoruler.map((ipucu) => (
                  <View key={ipucu.id} style={s.icgoruSatir}>
                    <View style={[s.icgoruIkonKutu, { backgroundColor: ipucu.arka }]}>
                      <Ionicons name={ipucu.ikon} size={15} color={ipucu.renk} />
                    </View>
                    <Text style={s.icgoruMetin}>{ipucu.metin}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={s.bolumSatir}>
              <Text style={s.bolum}>
                {en ? "Upcoming Payments" : "Yaklaşan Ödemeler"}
              </Text>
              {yediGunIcindeSayisi > 0 && (
                <View style={s.yediGunRozet}>
                  <Text style={s.yediGunYazi}>
                    {en
                      ? `${yediGunIcindeSayisi} in 7 days`
                      : `7 günde ${yediGunIcindeSayisi} ödeme`}
                  </Text>
                </View>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.yaklasanSerit}
            >
              {yaklasanlar.map((kalem) => {
                const yakin = kalem.kalan <= 3;
                if (kalem.tur === "abonelik") {
                  const ab = kalem.veri;
                  const deneme = denemeDurumu(ab);
                  return (
                    <Pressable
                      key={kalem.id}
                      onPress={() => router.push({ pathname: "/duzenle", params: { id: ab.id } })}
                      style={s.yaklasanKart}
                    >
                      <View style={s.yaklasanUst}>
                        <Logo ad={ab.ad} renk={ab.renk} gorsel={ab.gorsel} boyut={38} />
                        <View
                          style={[
                            s.kucukGunRozet,
                            {
                              backgroundColor: yakin
                                ? R.kirmiziAcik
                                : deneme.aktif
                                  ? R.turuncuAcik
                                  : R.anaAcik,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              s.kucukGunYazi,
                              {
                                color: yakin
                                  ? R.kirmizi
                                  : deneme.aktif
                                    ? R.turuncu
                                    : R.ana,
                              },
                            ]}
                          >
                            {kalanEtiket(kalem.kalan, dil)}
                          </Text>
                        </View>
                      </View>
                      <Text style={s.yaklasanAd} numberOfLines={1}>
                        {ab.ad}
                      </Text>
                      <Text
                        style={[
                          s.yaklasanTur,
                          deneme.aktif && { color: R.turuncu },
                        ]}
                      >
                        {deneme.aktif
                          ? en
                            ? "Free Trial"
                            : "Deneme"
                          : en
                            ? "Subscription"
                            : "Abonelik"}
                      </Text>
                      <Text style={s.yaklasanTutar}>
                        {para(kisiBasiFaturaTutari(ab), ab.birim)}
                      </Text>
                    </Pressable>
                  );
                }

                const tk = kalem.veri;
                const d = taksitDurumu(tk);
                const katBilgi = taksitKategoriTemasi(tk.kategori, koyuMu);
                return (
                  <Pressable
                    key={kalem.id}
                    onPress={() =>
                      router.push({ pathname: "/taksit-ekle", params: { id: tk.id } })
                    }
                    style={s.yaklasanKart}
                  >
                    <View style={s.yaklasanUst}>
                      <View
                        style={[
                          s.yaklasanTaksitIkon,
                          { backgroundColor: katBilgi.renk },
                        ]}
                      >
                        <Ionicons name={katBilgi.ikon} size={19} color="#fff" />
                      </View>
                      <View
                        style={[
                          s.kucukGunRozet,
                          { backgroundColor: yakin ? R.kirmiziAcik : katBilgi.acik },
                        ]}
                      >
                        <Text
                          style={[
                            s.kucukGunYazi,
                            { color: yakin ? R.kirmizi : katBilgi.renk },
                          ]}
                        >
                          {kalanEtiket(kalem.kalan, dil)}
                        </Text>
                      </View>
                    </View>
                    <Text style={s.yaklasanAd} numberOfLines={1}>
                      {tk.ad}
                    </Text>
                    <Text style={[s.yaklasanTur, { color: katBilgi.renk }]}>
                      {en
                        ? `${d.kacinci}/${d.toplam} Installment`
                        : `${d.kacinci}/${d.toplam}. Taksit`}
                    </Text>
                    <Text style={s.yaklasanTutar}>{para(tk.aylikTutar, tk.birim)}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={s.bolumSatir}>
              <Text style={s.bolum}>{en ? "All Payments" : "Ödeme Listesi"}</Text>
              <Text style={s.ipucu}>
                {en ? "Tap to edit" : "Düzenlemek için dokun"}
              </Text>
            </View>

            <View style={s.filtreSerit}>
              <Pressable
                onPress={() => setFiltre("tumu")}
                style={[s.filtreButon, filtre === "tumu" && s.filtreAktif]}
              >
                <Text style={[s.filtreYazi, filtre === "tumu" && s.filtreYaziAktif]}>
                  {en ? `All (${birlesikTumu.length})` : `Tümü (${birlesikTumu.length})`}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFiltre("abonelik")}
                style={[s.filtreButon, filtre === "abonelik" && s.filtreAktif]}
              >
                <Text style={[s.filtreYazi, filtre === "abonelik" && s.filtreYaziAktif]}>
                  {en ? `Subs (${liste.length})` : `Abonelik (${liste.length})`}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFiltre("taksit")}
                style={[
                  s.filtreButon,
                  filtre === "taksit" && { backgroundColor: R.taksit },
                ]}
              >
                <Text style={[s.filtreYazi, filtre === "taksit" && s.filtreYaziAktif]}>
                  {en
                    ? `Inst. (${aktifTaksitler.length})`
                    : `Taksit (${aktifTaksitler.length})`}
                </Text>
              </Pressable>
            </View>

            {gosterilenListe.length === 0 ? (
              <View style={s.filtreBosKart}>
                <Text style={s.filtreBosYazi}>
                  {en
                    ? "No active payments in this tab."
                    : "Bu kategoride aktif ödeme bulunmuyor."}
                </Text>
              </View>
            ) : (
              gosterilenListe.map((kalem) => {
                const yakin = kalem.kalan <= 3;
                if (kalem.tur === "abonelik") {
                  const item = kalem.veri;
                  const deneme = denemeDurumu(item);
                  const dondurulduMu = Boolean(item.donduruldu);
                  const payTutar = kisiBasiFaturaTutari(item);
                  const degisim = fiyatDegisimBilgisi(item);
                  return (
                    <Pressable
                      key={kalem.id}
                      onPress={() =>
                        router.push({ pathname: "/duzenle", params: { id: item.id } })
                      }
                      onLongPress={() =>
                        abonelikKaldirOnay(item.id, item.ad, dondurulduMu)
                      }
                      style={({ pressed }) => [
                        s.listeKart,
                        dondurulduMu && { opacity: 0.68 },
                        pressed && { transform: [{ scale: 0.98 }] },
                      ]}
                    >
                      <Logo ad={item.ad} renk={item.renk} gorsel={item.gorsel} boyut={48} />
                      <View style={{ flex: 1, marginLeft: 13, marginRight: 8 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Text style={[s.kartAd, { flexShrink: 1 }]} numberOfLines={1}>
                            {item.ad}
                          </Text>
                          {degisim && (
                            <View
                              style={[
                                s.zamRozet,
                                {
                                  backgroundColor: degisim.arttiMi
                                    ? R.turuncuAcik
                                    : R.yesilAcik,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  s.zamRozetYazi,
                                  { color: degisim.arttiMi ? R.turuncu : R.yesil },
                                ]}
                              >
                                {degisim.arttiMi ? `+${degisim.yuzde}%` : `${degisim.yuzde}%`}
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text
                          style={[
                            s.kartAlt,
                            deneme.aktif && !dondurulduMu && { color: R.turuncu, fontWeight: "700" },
                          ]}
                          numberOfLines={2}
                        >
                          {abonelikAltMetni(item, dil)}
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={s.kartTutar}>
                          {dondurulduMu || deneme.aktif
                            ? para(0, item.birim)
                            : para(payTutar, item.birim)}
                          <Text style={s.periyotEk}>
                            {dondurulduMu
                              ? en
                                ? " paused"
                                : " pasif"
                              : deneme.aktif
                                ? en
                                  ? " trial"
                                  : " deneme"
                                : item.periyot === "yillik"
                                  ? en
                                    ? " /yr"
                                    : " /yıl"
                                  : en
                                    ? " /mo"
                                    : " /ay"}
                          </Text>
                        </Text>
                        {!dondurulduMu && !deneme.aktif && item.periyot === "yillik" && (
                          <Text style={s.aylikKarsilik}>
                            ~{para(aylikTutar(item), item.birim)} {en ? "/mo" : "/ay"}
                          </Text>
                        )}
                        {!dondurulduMu && !deneme.aktif && item.birim !== anaBirim && (
                          <Text style={s.aylikKarsilik}>
                            ≈ {anaPara(aylikTutar(item), item.birim)} {en ? "/mo" : "/ay"}
                          </Text>
                        )}
                        {dondurulduMu ? (
                          <Pressable
                            onPress={() => dondurDegistir(item.id)}
                            hitSlop={6}
                            style={[s.rozet, { backgroundColor: R.anaAcik }]}
                          >
                            <Text style={[s.rozetYazi, { color: R.ana }]}>
                              {en ? "▶ Resume" : "▶ Devam ettir"}
                            </Text>
                          </Pressable>
                        ) : (
                          <View
                            style={[
                              s.rozet,
                              {
                                backgroundColor: yakin
                                  ? R.kirmiziAcik
                                  : deneme.aktif
                                    ? R.turuncuAcik
                                    : R.anaAcik,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                s.rozetYazi,
                                {
                                  color: yakin
                                    ? R.kirmizi
                                    : deneme.aktif
                                      ? R.turuncu
                                      : R.ana,
                                },
                              ]}
                            >
                              {deneme.aktif
                                ? `⏳ ${kalanEtiket(kalem.kalan, dil)}`
                                : kalanEtiket(kalem.kalan, dil)}
                            </Text>
                          </View>
                        )}
                      </View>
                    </Pressable>
                  );
                }

                const taksit = kalem.veri;
                const d = taksitDurumu(taksit);
                const katBilgi = taksitKategoriTemasi(taksit.kategori, koyuMu);
                return (
                  <Pressable
                    key={kalem.id}
                    onPress={() =>
                      router.push({ pathname: "/taksit-ekle", params: { id: taksit.id } })
                    }
                    onLongPress={() => taksitKaldirOnay(taksit.id, taksit.ad)}
                    style={({ pressed }) => [
                      s.taksitListeKart,
                      pressed && { transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <View
                        style={[
                          s.taksitIkonKutu,
                          { backgroundColor: katBilgi.renk },
                        ]}
                      >
                        <Ionicons name={katBilgi.ikon} size={22} color="#fff" />
                      </View>
                      <View style={{ flex: 1, marginLeft: 13, marginRight: 8 }}>
                        <Text style={s.kartAd} numberOfLines={1}>
                          {taksit.ad}
                        </Text>
                        <Text style={s.kartAlt} numberOfLines={1}>
                          {en
                            ? `${kartAdiCevir(taksit.kartAdi, dil)} · ${d.kacinci}/${d.toplam} installment`
                            : `${taksit.kartAdi} · ${d.kacinci}/${d.toplam}. taksit`}
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={s.kartTutar}>
                          {para(taksit.aylikTutar, taksit.birim)}
                          <Text style={s.periyotEk}>{en ? " /mo" : " /ay"}</Text>
                        </Text>
                        {taksit.birim !== anaBirim && (
                          <Text style={s.aylikKarsilik}>
                            ≈ {anaPara(taksit.aylikTutar, taksit.birim)} {en ? "/mo" : "/ay"}
                          </Text>
                        )}
                        <View
                          style={[
                            s.rozet,
                            { backgroundColor: yakin ? R.kirmiziAcik : katBilgi.acik },
                          ]}
                        >
                          <Text
                            style={[
                              s.rozetYazi,
                              { color: yakin ? R.kirmizi : katBilgi.renk },
                            ]}
                          >
                            {kalanEtiket(kalem.kalan, dil)}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View style={s.miniCubukArka}>
                      <View
                        style={[
                          s.miniCubukDolu,
                          {
                            width: `${Math.round(d.oran * 100)}%`,
                            backgroundColor: katBilgi.renk,
                          },
                        ]}
                      />
                    </View>
                  </Pressable>
                );
              })
            )}
          </>
        ) : (
          <>
            <View style={s.bolumSatir}>
              <Text style={s.bolum}>
                {en ? "Quick Start · Popular Services" : "Hızlı Başlangıç · Popüler Servisler"}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.populerSerit}
            >
              {populerServisler.map((srv) => (
                <Pressable
                  key={srv.id}
                  onPress={() =>
                    router.push({ pathname: "/ekle", params: { servis: srv.id } })
                  }
                  style={({ pressed }) => [
                    s.populerKart,
                    pressed && { transform: [{ scale: 0.96 }] },
                  ]}
                >
                  <Logo ad={srv.ad} renk={srv.renk} boyut={46} />
                  <Text style={s.populerAd} numberOfLines={1}>
                    {srv.ad}
                  </Text>
                  <View style={s.populerEkleRozet}>
                    <Ionicons name="add" size={13} color={R.ana} />
                    <Text style={s.populerEkleYazi}>{en ? "Add" : "Ekle"}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>

            <View style={s.rehberKart}>
              <View style={s.rehberUst}>
                <View style={s.rehberIkon}>
                  <Ionicons name="sparkles" size={24} color={R.ana} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.rehberBaslik}>
                    {en ? "Add your first payment" : "İlk ödemeni ekleyerek başla"}
                  </Text>
                  <Text style={s.rehberAlt}>
                    {en
                      ? "Track both your digital subscriptions and credit card installments from one dashboard."
                      : "Hem dijital aboneliklerini hem de kredi kartı taksitlerini tek ekrandan kontrol edebilirsin."}
                  </Text>
                </View>
              </View>
              <View style={s.rehberButonlar}>
                <Pressable
                  style={[s.rehberButon, { backgroundColor: R.ana }]}
                  onPress={() => router.push("/ekle")}
                >
                  <Ionicons name="wallet-outline" size={17} color="#fff" />
                  <Text style={s.rehberButonYazi}>
                    {en ? "Add Subscription" : "Abonelik Ekle"}
                  </Text>
                </Pressable>
                <Pressable
                  style={[s.rehberButon, { backgroundColor: R.taksit }]}
                  onPress={() => router.push("/taksit-ekle")}
                >
                  <Ionicons name="card-outline" size={17} color="#fff" />
                  <Text style={s.rehberButonYazi}>
                    {en ? "Add Installment" : "Taksit Ekle"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <Pressable
        style={({ pressed }) => [s.fab, pressed && { transform: [{ scale: 0.92 }] }]}
        onPress={() => setEkleMenuAcik(true)}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </Pressable>

      <Modal
        visible={ekleMenuAcik}
        transparent
        animationType="fade"
        onRequestClose={() => setEkleMenuAcik(false)}
      >
        <Pressable style={s.menuArka} onPress={() => setEkleMenuAcik(false)}>
          <View style={s.menuKart}>
            <Text style={s.menuBaslik}>
              {en ? "What would you like to add?" : "Ne eklemek istersin?"}
            </Text>

            <Pressable
              style={s.menuSecenek}
              onPress={() => {
                setEkleMenuAcik(false);
                router.push("/ekle");
              }}
            >
              <View style={[s.menuIkon, { backgroundColor: R.anaAcik }]}>
                <Ionicons name="wallet" size={22} color={R.ana} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.menuSecenekBaslik}>
                  {en ? "Subscription from Catalog" : "Katalogdan Abonelik"}
                </Text>
                <Text style={s.menuSecenekAlt}>
                  {en
                    ? "Netflix, Spotify, iCloud and 30+ services"
                    : "Netflix, Spotify, iCloud ve 30+ hazır servis"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={R.soluk} />
            </Pressable>

            <Pressable
              style={s.menuSecenek}
              onPress={() => {
                setEkleMenuAcik(false);
                router.push("/taksit-ekle");
              }}
            >
              <View style={[s.menuIkon, { backgroundColor: R.taksitAcik }]}>
                <Ionicons name="card" size={22} color={R.taksit} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.menuSecenekBaslik}>
                  {en ? "Installment Plan" : "Taksitli Harcama"}
                </Text>
                <Text style={s.menuSecenekAlt}>
                  {en
                    ? "Credit card or shopping installment tracker"
                    : "Kredi kartı veya alışveriş taksiti takibi"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={R.soluk} />
            </Pressable>

            <Pressable
              style={s.menuSecenek}
              onPress={() => {
                setEkleMenuAcik(false);
                router.push("/ozel");
              }}
            >
              <View style={[s.menuIkon, { backgroundColor: R.turuncuAcik }]}>
                <Ionicons name="sparkles" size={22} color={R.turuncu} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.menuSecenekBaslik}>
                  {en ? "Custom Subscription" : "Özel Abonelik"}
                </Text>
                <Text style={s.menuSecenekAlt}>
                  {en
                    ? "Gym, membership, magazine or any custom bill"
                    : "Spor salonu, dergi veya kendi aboneliğin"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={R.soluk} />
            </Pressable>
          </View>
        </Pressable>
      </Modal>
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
    ustBaslik: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    tarihYazi: { color: R.soluk, fontSize: 13, fontWeight: "600" },
    kullaniciBaslik: { color: R.yazi, fontSize: 26, fontWeight: "800", marginTop: 2 },
    avatarButon: {
      width: 46,
      height: 46,
      borderRadius: 16,
      backgroundColor: R.kart,
      alignItems: "center",
      justifyContent: "center",
      ...kartSinir,
      ...golge,
    },
    avatarHarf: { color: R.ana, fontSize: 18, fontWeight: "800" },
    bildirimNokta: {
      position: "absolute",
      top: 8,
      right: 8,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: R.yesil,
    },
    heroKart: {
      backgroundColor: R.gece,
      borderRadius: 28,
      padding: 22,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: "rgba(133, 119, 250, 0.28)",
      overflow: "hidden",
      ...buyukGolge,
    },
    halkaMor: {
      position: "absolute",
      width: 190,
      height: 190,
      borderRadius: 95,
      backgroundColor: "rgba(108, 92, 231, 0.3)",
      top: -65,
      right: -45,
    },
    halkaTurkuaz: {
      position: "absolute",
      width: 140,
      height: 140,
      borderRadius: 70,
      backgroundColor: "rgba(13, 148, 136, 0.22)",
      bottom: -55,
      left: -30,
    },
    heroUstSatir: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    heroEtiket: { color: "#A5B4FC", fontSize: 11, fontWeight: "800", letterSpacing: 1 },
    aktifRozet: {
      backgroundColor: "rgba(255,255,255,0.12)",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },
    aktifRozetYazi: { color: "#E2E8F0", fontSize: 11, fontWeight: "700" },
    heroTutar: { color: "#fff", fontSize: 36, fontWeight: "800", marginVertical: 10 },
    heroIkili: { flexDirection: "row", gap: 10, marginTop: 4 },
    heroIcKutu: {
      flex: 1,
      backgroundColor: "rgba(255,255,255,0.09)",
      borderRadius: 16,
      padding: 12,
    },
    heroKutuBaslikSatir: { flexDirection: "row", alignItems: "center", gap: 6 },
    nokta: { width: 8, height: 8, borderRadius: 4 },
    heroKutuEtiket: { color: "#CBD5E1", fontSize: 12, fontWeight: "600" },
    heroKutuTutar: { color: "#fff", fontSize: 16, fontWeight: "800", marginTop: 5 },
    heroAltSerit: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: "rgba(255,255,255,0.1)",
    },
    heroAltMetin: { color: "#CBD5E1", fontSize: 12, fontWeight: "600" },
    hizliIzgara: { flexDirection: "row", gap: 10, marginTop: 16 },
    hizliKart: {
      flex: 1,
      backgroundColor: R.kart,
      borderRadius: 18,
      paddingVertical: 13,
      alignItems: "center",
      ...kartSinir,
      ...golge,
    },
    hizliIkon: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    hizliYazi: { color: R.yazi, fontSize: 11, fontWeight: "700" },
    akisKart: {
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 16,
      marginTop: 16,
      ...kartSinir,
      ...golge,
    },
    akisUst: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    akisBaslik: { color: R.yazi, fontSize: 14, fontWeight: "800" },
    akisYuzde: { color: R.ana, fontSize: 12, fontWeight: "800" },
    akisCubukArka: {
      height: 8,
      backgroundColor: R.girdi,
      borderRadius: 4,
      marginVertical: 10,
      overflow: "hidden",
    },
    akisCubukDolu: { height: 8, backgroundColor: R.ana, borderRadius: 4 },
    akisAlt: { flexDirection: "row", justifyContent: "space-between" },
    akisAltSol: { color: R.soluk, fontSize: 12, fontWeight: "600" },
    akisAltSag: { color: R.yazi, fontSize: 12, fontWeight: "700" },
    bolumSatir: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 22,
      marginBottom: 12,
    },
    bolum: { color: R.yazi, fontSize: 18, fontWeight: "800" },
    ipucu: { color: R.soluk, fontSize: 12 },
    yediGunRozet: {
      backgroundColor: R.anaAcik,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
    },
    yediGunYazi: { color: R.ana, fontSize: 11, fontWeight: "700" },
    yaklasanSerit: { gap: 12, paddingRight: 4 },
    yaklasanKart: {
      width: 148,
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 14,
      ...kartSinir,
      ...golge,
    },
    yaklasanUst: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 10,
    },
    yaklasanTaksitIkon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    kucukGunRozet: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
    kucukGunYazi: { fontSize: 10, fontWeight: "800" },
    yaklasanAd: { color: R.yazi, fontSize: 14, fontWeight: "800" },
    yaklasanTur: { color: R.ana, fontSize: 11, fontWeight: "700", marginTop: 2 },
    yaklasanTutar: { color: R.yazi, fontSize: 15, fontWeight: "800", marginTop: 6 },
    filtreSerit: {
      flexDirection: "row",
      backgroundColor: R.kart,
      borderRadius: 16,
      padding: 5,
      gap: 6,
      marginBottom: 12,
      ...kartSinir,
      ...golge,
    },
    filtreButon: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 12,
      alignItems: "center",
    },
    filtreAktif: { backgroundColor: R.ana },
    filtreYazi: { color: R.soluk, fontSize: 12, fontWeight: "700" },
    filtreYaziAktif: { color: "#fff" },
    filtreBosKart: {
      backgroundColor: R.kart,
      borderRadius: 18,
      padding: 20,
      alignItems: "center",
      ...kartSinir,
      ...golge,
    },
    filtreBosYazi: { color: R.soluk, fontSize: 13 },
    listeKart: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 14,
      marginBottom: 12,
      ...kartSinir,
      ...golge,
    },
    taksitListeKart: {
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 14,
      marginBottom: 12,
      ...kartSinir,
      ...golge,
    },
    taksitIkonKutu: {
      width: 48,
      height: 48,
      borderRadius: 15,
      alignItems: "center",
      justifyContent: "center",
    },
    miniCubukArka: {
      height: 5,
      backgroundColor: R.girdi,
      borderRadius: 3,
      marginTop: 12,
      overflow: "hidden",
    },
    miniCubukDolu: { height: 5, borderRadius: 3 },
    kartAd: { color: R.yazi, fontSize: 16, fontWeight: "700" },
    kartAlt: { color: R.soluk, fontSize: 12, marginTop: 2 },
    kartTutar: { color: R.yazi, fontSize: 16, fontWeight: "800" },
    periyotEk: { color: R.soluk, fontSize: 12, fontWeight: "600" },
    aylikKarsilik: { color: R.soluk, fontSize: 11, marginTop: 2 },
    rozet: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginTop: 5 },
    rozetYazi: { fontSize: 11, fontWeight: "700" },
    populerSerit: { gap: 10, paddingRight: 4 },
    populerKart: {
      width: 108,
      backgroundColor: R.kart,
      borderRadius: 20,
      paddingVertical: 14,
      paddingHorizontal: 10,
      alignItems: "center",
      ...kartSinir,
      ...golge,
    },
    populerAd: { color: R.yazi, fontSize: 12, fontWeight: "700", marginTop: 8 },
    populerEkleRozet: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      backgroundColor: R.anaAcik,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
      marginTop: 6,
    },
    populerEkleYazi: { color: R.ana, fontSize: 11, fontWeight: "700" },
    rehberKart: {
      backgroundColor: R.kart,
      borderRadius: 24,
      padding: 20,
      marginTop: 18,
      ...kartSinir,
      ...golge,
    },
    rehberUst: { flexDirection: "row", gap: 14, alignItems: "center" },
    rehberIkon: {
      width: 50,
      height: 50,
      borderRadius: 16,
      backgroundColor: R.anaAcik,
      alignItems: "center",
      justifyContent: "center",
    },
    rehberBaslik: { color: R.yazi, fontSize: 16, fontWeight: "800" },
    rehberAlt: { color: R.soluk, fontSize: 12, marginTop: 4, lineHeight: 18 },
    rehberButonlar: { flexDirection: "row", gap: 10, marginTop: 16 },
    rehberButon: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 13,
      borderRadius: 14,
    },
    rehberButonYazi: { color: "#fff", fontSize: 13, fontWeight: "800" },
    fab: {
      position: "absolute",
      right: 22,
      bottom: 24,
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: R.ana,
      alignItems: "center",
      justifyContent: "center",
      ...buyukGolge,
    },
    menuArka: {
      flex: 1,
      backgroundColor: R.modalArka,
      justifyContent: "flex-end",
      padding: 16,
    },
    menuKart: {
      backgroundColor: R.kart,
      borderRadius: 26,
      borderWidth: koyuMu ? 1 : 0,
      borderColor: R.cizgi,
      padding: 20,
      gap: 10,
      ...buyukGolge,
    },
    menuBaslik: { color: R.yazi, fontSize: 18, fontWeight: "800", marginBottom: 4 },
    menuSecenek: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: R.girdi,
      borderRadius: 18,
      padding: 14,
    },
    menuIkon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    menuSecenekBaslik: { color: R.yazi, fontSize: 15, fontWeight: "800" },
    menuSecenekAlt: { color: R.soluk, fontSize: 12, marginTop: 2 },
    icgoruKart: {
      backgroundColor: R.kart,
      borderRadius: 20,
      padding: 15,
      marginTop: 12,
      gap: 10,
      ...kartSinir,
      ...golge,
    },
    icgoruBaslikSatir: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginBottom: 2,
    },
    icgoruBaslik: { color: R.yazi, fontSize: 14, fontWeight: "800" },
    icgoruSatir: { flexDirection: "row", alignItems: "center", gap: 10 },
    icgoruIkonKutu: {
      width: 28,
      height: 28,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    icgoruMetin: { flex: 1, color: R.soluk, fontSize: 12, lineHeight: 17, fontWeight: "600" },
    zamRozet: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
    },
    zamRozetYazi: { fontSize: 10, fontWeight: "800" },
  });
}
