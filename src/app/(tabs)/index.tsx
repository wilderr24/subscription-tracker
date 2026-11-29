import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Logo from "../../components/logo";
import { useBildirim } from "../../lib/bildirim";
import { useKatalog } from "../../lib/fiyatlar";
import {
  Abonelik,
  AYLAR_KISA,
  aylikTutar,
  kalanEtiket,
  kalanGun,
  para,
  sureEtiketi,
  Taksit,
  taksitDurumu,
  taksitKategoriTemasi,
  useSubs,
  yillikTahmin,
} from "../../lib/store";
import { buyukGolge, golge, R } from "../../lib/tema";

const POPULER_IDLER = ["netflix", "spotify", "youtube", "prime", "icloud", "chatgpt"];

type BirlesikKalem =
  | { tur: "abonelik"; id: string; kalan: number; veri: Abonelik }
  | { tur: "taksit"; id: string; kalan: number; veri: Taksit };

function gunSelami() {
  const saat = new Date().getHours();
  if (saat >= 6 && saat < 12) return "Günaydın";
  if (saat >= 12 && saat < 18) return "İyi günler";
  if (saat >= 18 && saat < 23) return "İyi akşamlar";
  return "İyi geceler";
}

function abonelikAltMetni(abonelik: Abonelik) {
  const sure = sureEtiketi(abonelik);
  if (abonelik.periyot === "yillik") {
    const ayAdi =
      AYLAR_KISA[abonelik.odemeAyi ?? new Date(abonelik.baslangicTarihi).getMonth()];
    return `${abonelik.plan} · Yıllık (${abonelik.odemeGunu} ${ayAdi}) · ${sure}`;
  }
  return `${abonelik.plan} · ${sure}`;
}

export default function AnaSayfa() {
  const {
    liste,
    aktifTaksitler,
    sil,
    kaliciSil,
    taksitSil,
    taksitKaliciSil,
    profilAdi,
  } = useSubs();
  const { katalog } = useKatalog();
  const { ayarlar } = useBildirim();

  const [filtre, setFiltre] = useState<"tumu" | "abonelik" | "taksit">("tumu");
  const [ekleMenuAcik, setEkleMenuAcik] = useState(false);

  const abonelikAylik = liste.reduce((t, a) => t + aylikTutar(a), 0);
  const taksitAylik = aktifTaksitler.reduce((t, x) => t + x.aylikTutar, 0);
  const genelAylik = abonelikAylik + taksitAylik;
  const kalanTaksitBorcu = aktifTaksitler.reduce(
    (t, x) => t + taksitDurumu(x).kalanBorc,
    0,
  );

  const simdi = new Date();
  const bugunGun = simdi.getDate();
  const buAyNo = simdi.getMonth();
  const tarihMetni = simdi.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
  });

  // Bu ay gerçekten karttan/hesaptan çekilen ödemelerin takvim akışı
  let buAyGecenTutar = 0;
  let buAyBekleyenTutar = 0;

  liste.forEach((a) => {
    if (a.periyot === "yillik") {
      const yillikAy = a.odemeAyi ?? new Date(a.baslangicTarihi).getMonth();
      if (yillikAy !== buAyNo) return;
      if (a.odemeGunu < bugunGun) buAyGecenTutar += a.tutar;
      else buAyBekleyenTutar += a.tutar;
      return;
    }
    if (a.odemeGunu < bugunGun) buAyGecenTutar += a.tutar;
    else buAyBekleyenTutar += a.tutar;
  });

  aktifTaksitler.forEach((t) => {
    if (t.odemeGunu < bugunGun) buAyGecenTutar += t.aylikTutar;
    else buAyBekleyenTutar += t.aylikTutar;
  });

  const buAyNakitToplam = buAyGecenTutar + buAyBekleyenTutar;
  const takvimOran = buAyNakitToplam > 0 ? buAyGecenTutar / buAyNakitToplam : 0;

  const birlesikTumu: BirlesikKalem[] = [
    ...liste.map((veri): BirlesikKalem => ({
      tur: "abonelik",
      id: `a-${veri.id}`,
      kalan: kalanGun(veri),
      veri,
    })),
    ...aktifTaksitler.map((veri): BirlesikKalem => ({
      tur: "taksit",
      id: `t-${veri.id}`,
      kalan: kalanGun(veri),
      veri,
    })),
  ].sort((a, b) => a.kalan - b.kalan);

  const gosterilenListe = birlesikTumu.filter((k) =>
    filtre === "tumu" ? true : k.tur === filtre,
  );

  const yaklasanlar = birlesikTumu.slice(0, 6);
  const yediGunIcindeSayisi = birlesikTumu.filter((k) => k.kalan <= 7).length;
  const populerServisler = POPULER_IDLER.map((id) =>
    katalog.find((s) => s.id === id),
  ).filter((s): s is NonNullable<typeof s> => Boolean(s));

  function abonelikKaldirOnay(id: string, ad: string) {
    Alert.alert(
      `${ad} kaldırılsın mı?`,
      "Sonlandır dersen geçmiş aylardaki gider kaydın korunur. Yanlış eklediysen Tamamen sil'i seç.",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Sonlandır", onPress: () => sil(id) },
        { text: "Tamamen sil", style: "destructive", onPress: () => kaliciSil(id) },
      ],
    );
  }

  function taksitKaldirOnay(id: string, ad: string) {
    Alert.alert(
      `${ad} taksiti kaldırılsın mı?`,
      "Erken kapattıysan Sonlandır'ı seçebilir, yanlış eklediysen Tamamen sil ile kaldırabilirsin.",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Sonlandır", onPress: () => taksitSil(id) },
        { text: "Tamamen sil", style: "destructive", onPress: () => taksitKaliciSil(id) },
      ],
    );
  }

  return (
    <SafeAreaView style={s.kap} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Üst Başlık */}
        <View style={s.ustBaslik}>
          <View style={{ flex: 1 }}>
            <Text style={s.tarihYazi}>
              {tarihMetni} · {gunSelami()}
            </Text>
            <Text style={s.kullaniciBaslik} numberOfLines={1}>
              {profilAdi ? `${profilAdi} 👋` : "Hoş Geldin 👋"}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/ayarlar")}
            accessibilityRole="button"
            accessibilityLabel="Profil ve ayarlar"
            style={s.avatarButon}
          >
            <Text style={s.avatarHarf}>
              {(profilAdi.charAt(0) || "A").toUpperCase()}
            </Text>
            {ayarlar.acik && <View style={s.bildirimNokta} />}
          </Pressable>
        </View>

        {/* Ana Finans Özeti Kartı */}
        <View style={s.heroKart}>
          <View style={s.halkaMor} />
          <View style={s.halkaTurkuaz} />

          <View style={s.heroUstSatir}>
            <Text style={s.heroEtiket}>AYLIK TOPLAM YÜK</Text>
            <View style={s.aktifRozet}>
              <Text style={s.aktifRozetYazi}>{birlesikTumu.length} aktif ödeme</Text>
            </View>
          </View>

          <Text style={s.heroTutar}>{para(genelAylik)}</Text>

          <View style={s.heroIkili}>
            <View style={s.heroIcKutu}>
              <View style={s.heroKutuBaslikSatir}>
                <View style={[s.nokta, { backgroundColor: "#A78BFA" }]} />
                <Text style={s.heroKutuEtiket}>Abonelik ({liste.length})</Text>
              </View>
              <Text style={s.heroKutuTutar}>{para(abonelikAylik)}</Text>
            </View>

            <View style={s.heroIcKutu}>
              <View style={s.heroKutuBaslikSatir}>
                <View style={[s.nokta, { backgroundColor: "#2DD4BF" }]} />
                <Text style={s.heroKutuEtiket}>Taksit ({aktifTaksitler.length})</Text>
              </View>
              <Text style={s.heroKutuTutar}>{para(taksitAylik)}</Text>
            </View>
          </View>

          <View style={s.heroAltSerit}>
            <Text style={s.heroAltMetin}>Yıllık abonelik: {para(yillikTahmin(liste))}</Text>
            <Text style={s.heroAltMetin}>Kalan taksit: {para(kalanTaksitBorcu)}</Text>
          </View>
        </View>

        {/* Hızlı İşlemler Şeridi */}
        <View style={s.hizliIzgara}>
          <Pressable
            style={({ pressed }) => [s.hizliKart, pressed && { transform: [{ scale: 0.96 }] }]}
            onPress={() => router.push("/ekle")}
          >
            <View style={[s.hizliIkon, { backgroundColor: R.anaAcik }]}>
              <Ionicons name="add-circle" size={22} color={R.ana} />
            </View>
            <Text style={s.hizliYazi}>Abonelik</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.hizliKart, pressed && { transform: [{ scale: 0.96 }] }]}
            onPress={() => router.push("/taksit-ekle")}
          >
            <View style={[s.hizliIkon, { backgroundColor: R.taksitAcik }]}>
              <Ionicons name="card" size={21} color={R.taksit} />
            </View>
            <Text style={s.hizliYazi}>Taksit Ekle</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.hizliKart, pressed && { transform: [{ scale: 0.96 }] }]}
            onPress={() => router.push("/ozel")}
          >
            <View style={[s.hizliIkon, { backgroundColor: R.turuncuAcik }]}>
              <Ionicons name="sparkles" size={20} color={R.turuncu} />
            </View>
            <Text style={s.hizliYazi}>Özel Ekle</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.hizliKart, pressed && { transform: [{ scale: 0.96 }] }]}
            onPress={() => router.push("/harcamalar")}
          >
            <View style={[s.hizliIkon, { backgroundColor: R.maviAcik }]}>
              <Ionicons name="pie-chart" size={20} color={R.mavi} />
            </View>
            <Text style={s.hizliYazi}>Analiz</Text>
          </Pressable>
        </View>

        {/* Aktif kayıt varsa: Bu Ayın Takvim Akışı & Yaklaşan Ödemeler */}
        {birlesikTumu.length > 0 ? (
          <>
            {buAyNakitToplam > 0 && (
              <View style={s.akisKart}>
                <View style={s.akisUst}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Ionicons name="calendar" size={18} color={R.ana} />
                    <Text style={s.akisBaslik}>Bu Ayın Ödeme Akışı</Text>
                  </View>
                  <Text style={s.akisYuzde}>%{Math.round(takvimOran * 100)} geçti</Text>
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
                  <Text style={s.akisAltSol}>Günü geçen: {para(buAyGecenTutar)}</Text>
                  <Text style={s.akisAltSag}>Ay sonuna kalan: {para(buAyBekleyenTutar)}</Text>
                </View>
              </View>
            )}

            <View style={s.bolumSatir}>
              <Text style={s.bolum}>Yaklaşan Ödemeler</Text>
              {yediGunIcindeSayisi > 0 && (
                <View style={s.yediGunRozet}>
                  <Text style={s.yediGunYazi}>7 günde {yediGunIcindeSayisi} ödeme</Text>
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
                            { backgroundColor: yakin ? R.kirmiziAcik : R.anaAcik },
                          ]}
                        >
                          <Text
                            style={[
                              s.kucukGunYazi,
                              { color: yakin ? R.kirmizi : R.ana },
                            ]}
                          >
                            {kalanEtiket(kalem.kalan)}
                          </Text>
                        </View>
                      </View>
                      <Text style={s.yaklasanAd} numberOfLines={1}>
                        {ab.ad}
                      </Text>
                      <Text style={s.yaklasanTur}>Abonelik</Text>
                      <Text style={s.yaklasanTutar}>{para(ab.tutar)}</Text>
                    </Pressable>
                  );
                }

                const tk = kalem.veri;
                const d = taksitDurumu(tk);
                const katBilgi = taksitKategoriTemasi(tk.kategori);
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
                          {kalanEtiket(kalem.kalan)}
                        </Text>
                      </View>
                    </View>
                    <Text style={s.yaklasanAd} numberOfLines={1}>
                      {tk.ad}
                    </Text>
                    <Text style={[s.yaklasanTur, { color: katBilgi.renk }]}>
                      {d.kacinci}/{d.toplam}. Taksit
                    </Text>
                    <Text style={s.yaklasanTutar}>{para(tk.aylikTutar)}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Sekmeli Filtre ve Tüm Kayıtlar */}
            <View style={s.bolumSatir}>
              <Text style={s.bolum}>Ödeme Listesi</Text>
              <Text style={s.ipucu}>Düzenlemek için dokun</Text>
            </View>

            <View style={s.filtreSerit}>
              <Pressable
                onPress={() => setFiltre("tumu")}
                style={[s.filtreButon, filtre === "tumu" && s.filtreAktif]}
              >
                <Text style={[s.filtreYazi, filtre === "tumu" && s.filtreYaziAktif]}>
                  Tümü ({birlesikTumu.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFiltre("abonelik")}
                style={[s.filtreButon, filtre === "abonelik" && s.filtreAktif]}
              >
                <Text style={[s.filtreYazi, filtre === "abonelik" && s.filtreYaziAktif]}>
                  Abonelik ({liste.length})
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
                  Taksit ({aktifTaksitler.length})
                </Text>
              </Pressable>
            </View>

            {gosterilenListe.length === 0 ? (
              <View style={s.filtreBosKart}>
                <Text style={s.filtreBosYazi}>Bu kategoride aktif ödeme bulunmuyor.</Text>
              </View>
            ) : (
              gosterilenListe.map((kalem) => {
                const yakin = kalem.kalan <= 3;
                if (kalem.tur === "abonelik") {
                  const item = kalem.veri;
                  return (
                    <Pressable
                      key={kalem.id}
                      onPress={() =>
                        router.push({ pathname: "/duzenle", params: { id: item.id } })
                      }
                      onLongPress={() => abonelikKaldirOnay(item.id, item.ad)}
                      style={({ pressed }) => [
                        s.listeKart,
                        pressed && { transform: [{ scale: 0.98 }] },
                      ]}
                    >
                      <Logo ad={item.ad} renk={item.renk} gorsel={item.gorsel} boyut={48} />
                      <View style={{ flex: 1, marginLeft: 13, marginRight: 8 }}>
                        <Text style={s.kartAd} numberOfLines={1}>
                          {item.ad}
                        </Text>
                        <Text style={s.kartAlt} numberOfLines={2}>
                          {abonelikAltMetni(item)}
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={s.kartTutar}>
                          {para(item.tutar)}
                          <Text style={s.periyotEk}>
                            {item.periyot === "yillik" ? " /yıl" : " /ay"}
                          </Text>
                        </Text>
                        {item.periyot === "yillik" && (
                          <Text style={s.aylikKarsilik}>~{para(aylikTutar(item))} /ay</Text>
                        )}
                        <View
                          style={[
                            s.rozet,
                            { backgroundColor: yakin ? R.kirmiziAcik : R.anaAcik },
                          ]}
                        >
                          <Text
                            style={[
                              s.rozetYazi,
                              { color: yakin ? R.kirmizi : R.ana },
                            ]}
                          >
                            {kalanEtiket(kalem.kalan)}
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                }

                const taksit = kalem.veri;
                const d = taksitDurumu(taksit);
                const katBilgi = taksitKategoriTemasi(taksit.kategori);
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
                          {taksit.kartAdi} · {d.kacinci}/{d.toplam}. taksit
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={s.kartTutar}>
                          {para(taksit.aylikTutar)}
                          <Text style={s.periyotEk}> /ay</Text>
                        </Text>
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
                            {kalanEtiket(kalem.kalan)}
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
          /* Kayıt yokken zengin Hızlı Başlangıç görünümü */
          <>
            <View style={s.bolumSatir}>
              <Text style={s.bolum}>Hızlı Başlangıç · Popüler Servisler</Text>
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
                    <Text style={s.populerEkleYazi}>Ekle</Text>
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
                  <Text style={s.rehberBaslik}>İlk ödemeni ekleyerek başla</Text>
                  <Text style={s.rehberAlt}>
                    Hem dijital aboneliklerini hem de kredi kartı taksitlerini tek ekrandan kontrol edebilirsin.
                  </Text>
                </View>
              </View>
              <View style={s.rehberButonlar}>
                <Pressable
                  style={[s.rehberButon, { backgroundColor: R.ana }]}
                  onPress={() => router.push("/ekle")}
                >
                  <Ionicons name="wallet-outline" size={17} color="#fff" />
                  <Text style={s.rehberButonYazi}>Abonelik Ekle</Text>
                </Pressable>
                <Pressable
                  style={[s.rehberButon, { backgroundColor: R.taksit }]}
                  onPress={() => router.push("/taksit-ekle")}
                >
                  <Ionicons name="card-outline" size={17} color="#fff" />
                  <Text style={s.rehberButonYazi}>Taksit Ekle</Text>
                </Pressable>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Hızlı Ekleme FAB */}
      <Pressable
        style={({ pressed }) => [s.fab, pressed && { transform: [{ scale: 0.92 }] }]}
        onPress={() => setEkleMenuAcik(true)}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </Pressable>

      {/* Hızlı Ekleme Seçim Menüsü */}
      <Modal
        visible={ekleMenuAcik}
        transparent
        animationType="fade"
        onRequestClose={() => setEkleMenuAcik(false)}
      >
        <Pressable style={s.menuArka} onPress={() => setEkleMenuAcik(false)}>
          <View style={s.menuKart}>
            <Text style={s.menuBaslik}>Ne eklemek istersin?</Text>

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
                <Text style={s.menuSecenekBaslik}>Katalogdan Abonelik</Text>
                <Text style={s.menuSecenekAlt}>Netflix, Spotify, iCloud ve 30+ hazır servis</Text>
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
                <Text style={s.menuSecenekBaslik}>Taksitli Harcama</Text>
                <Text style={s.menuSecenekAlt}>Kredi kartı veya alışveriş taksiti takibi</Text>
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
                <Text style={s.menuSecenekBaslik}>Özel Abonelik</Text>
                <Text style={s.menuSecenekAlt}>Spor salonu, dergi veya kendi aboneliğin</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={R.soluk} />
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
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
    ...golge,
  },
  akisUst: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  akisBaslik: { color: R.yazi, fontSize: 14, fontWeight: "800" },
  akisYuzde: { color: R.ana, fontSize: 12, fontWeight: "800" },
  akisCubukArka: {
    height: 8,
    backgroundColor: R.bg,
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
    ...golge,
  },
  taksitListeKart: {
    backgroundColor: R.kart,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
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
    backgroundColor: R.bg,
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
    backgroundColor: "rgba(21, 23, 38, 0.45)",
    justifyContent: "flex-end",
    padding: 16,
  },
  menuKart: {
    backgroundColor: R.kart,
    borderRadius: 26,
    padding: 20,
    gap: 10,
    ...buyukGolge,
  },
  menuBaslik: { color: R.yazi, fontSize: 18, fontWeight: "800", marginBottom: 4 },
  menuSecenek: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: R.bg,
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
});
