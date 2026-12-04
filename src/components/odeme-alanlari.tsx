import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import { AYLAR_KISA_AD, DilKodu, kartAdiCevir, useDil } from "../lib/dil";
import { PARA_BIRIMLERI, ParaBirimi } from "../lib/kur";
import { HAZIR_KARTLAR, OdemePeriyodu, para } from "../lib/store";
import { RenkPaleti, useTema } from "../lib/tema";

const HIZLI_SURELER = ["3", "6", "12", "24"];
const HIZLI_DENEME_GUNLERI = ["7", "14", "30", "60", "90"];
const HIZLI_ORTAK_SAYILARI = ["2", "3", "4", "5", "6"];

export function ParaBirimiSecici({
  deger,
  onDegistir,
  vurguRenk,
}: {
  deger: ParaBirimi;
  onDegistir: (yeni: ParaBirimi) => void;
  vurguRenk?: string;
}) {
  const { R, golge, koyuMu } = useTema();
  const { dil } = useDil();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);
  const aktifRenk = vurguRenk ?? R.ana;

  return (
    <View>
      <Text style={s.etiket}>{en ? "Currency" : "Para birimi"}</Text>
      <View style={s.segmentKap}>
        {PARA_BIRIMLERI.map((b) => {
          const aktif = deger === b.kod;
          return (
            <Pressable
              key={b.kod}
              onPress={() => onDegistir(b.kod)}
              style={[
                s.segmentButon,
                { paddingVertical: 10, gap: 4 },
                aktif && { backgroundColor: aktifRenk },
              ]}
            >
              <Text style={[s.segmentYazi, aktif && s.segmentYaziAktif]}>
                {b.sembol} {b.kod}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function PeriyotSecici({
  deger,
  onDegistir,
}: {
  deger: OdemePeriyodu;
  onDegistir: (yeni: OdemePeriyodu) => void;
}) {
  const { R, golge, koyuMu } = useTema();
  const { dil } = useDil();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  return (
    <View>
      <Text style={s.etiket}>{en ? "Billing cycle" : "Ödeme periyodu"}</Text>
      <View style={s.segmentKap}>
        <Pressable
          onPress={() => onDegistir("aylik")}
          style={[s.segmentButon, deger === "aylik" && s.segmentAktif]}
        >
          <Ionicons
            name="calendar-outline"
            size={17}
            color={deger === "aylik" ? "#fff" : R.yazi}
          />
          <Text style={[s.segmentYazi, deger === "aylik" && s.segmentYaziAktif]}>
            {en ? "Monthly" : "Aylık"}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onDegistir("yillik")}
          style={[s.segmentButon, deger === "yillik" && s.segmentAktif]}
        >
          <Ionicons
            name="repeat-outline"
            size={17}
            color={deger === "yillik" ? "#fff" : R.yazi}
          />
          <Text style={[s.segmentYazi, deger === "yillik" && s.segmentYaziAktif]}>
            {en ? "Yearly" : "Yıllık"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function DenemeSuresiAlani({
  acik,
  onAcikDegistir,
  kalanGun,
  onKalanGunDegistir,
}: {
  acik: boolean;
  onAcikDegistir: (yeni: boolean) => void;
  kalanGun: string;
  onKalanGunDegistir: (v: string) => void;
}) {
  const { R, golge, koyuMu } = useTema();
  const { dil, yerelKod } = useDil();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  const gunSayisi = parseInt(kalanGun.trim(), 10);
  const gecerliGun = Number.isInteger(gunSayisi) && gunSayisi >= 1 && gunSayisi <= 365;
  const bitisTarihiMetni = useMemo(() => {
    if (!acik || !gecerliGun) return "";
    const t = new Date();
    t.setDate(t.getDate() + gunSayisi);
    return t.toLocaleDateString(yerelKod, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [acik, gecerliGun, gunSayisi, yerelKod]);

  return (
    <View style={{ marginTop: 18 }}>
      <View style={s.denemeKart}>
        <View style={s.denemeUst}>
          <View style={s.denemeIkonKutu}>
            <Ionicons name="gift-outline" size={20} color={R.turuncu} />
          </View>
          <View style={{ flex: 1, marginLeft: 10, paddingRight: 8 }}>
            <Text style={s.denemeBaslik}>
              {en ? "Free trial active" : "Ücretsiz deneme süresindeyim"}
            </Text>
            <Text style={s.denemeAlt}>
              {en
                ? "Warns you before the first charge happens"
                : "İlk ücret çekilmeden önce iptal uyarısı gönderir"}
            </Text>
          </View>
          <Switch
            value={acik}
            onValueChange={onAcikDegistir}
            trackColor={{ true: R.turuncu, false: koyuMu ? "#334155" : "#D5D7E0" }}
            thumbColor="#fff"
          />
        </View>

        {acik && (
          <View style={s.denemeAltAlan}>
            <View style={s.sureChipler}>
              {HIZLI_DENEME_GUNLERI.map((g) => {
                const secili = kalanGun.trim() === g;
                return (
                  <Pressable
                    key={g}
                    onPress={() => onKalanGunDegistir(g)}
                    style={[s.denemeChip, secili && s.denemeChipAktif]}
                  >
                    <Text style={[s.denemeChipYazi, secili && { color: "#fff" }]}>
                      {en ? `${g}d` : `${g}g`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              style={s.denemeInput}
              placeholder={
                en ? "Trial days left (e.g. 7 or 30)" : "Denemenin bitmesine kaç gün var? (örn. 7)"
              }
              placeholderTextColor={R.soluk}
              keyboardType="number-pad"
              value={kalanGun}
              onChangeText={onKalanGunDegistir}
              maxLength={3}
            />
            {bitisTarihiMetni !== "" && (
              <View style={s.denemeBilgiSerit}>
                <Ionicons name="alarm-outline" size={15} color={R.turuncu} />
                <Text style={s.denemeBilgiYazi}>
                  {en
                    ? `First billing date: ${bitisTarihiMetni}`
                    : `İlk çekim / bitiş tarihi: ${bitisTarihiMetni}`}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

export function OdemeTarihiAlanlari({
  periyot,
  gun,
  onGunDegistir,
  odemeAyi,
  onOdemeAyiDegistir,
}: {
  periyot: OdemePeriyodu;
  gun: string;
  onGunDegistir: (v: string) => void;
  odemeAyi: number;
  onOdemeAyiDegistir: (ay: number) => void;
}) {
  const { R, golge, koyuMu } = useTema();
  const { dil } = useDil();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);
  const kisaAylar = AYLAR_KISA_AD[dil];

  return (
    <View>
      {periyot === "yillik" ? (
        <>
          <Text style={s.etiket}>{en ? "Renewal month" : "Hangi ayda yenileniyor?"}</Text>
          <View style={s.ayIzgara}>
            {kisaAylar.map((ayAd, idx) => {
              const aktif = odemeAyi === idx;
              return (
                <Pressable
                  key={ayAd}
                  onPress={() => onOdemeAyiDegistir(idx)}
                  style={[s.ayChip, aktif && s.ayChipAktif]}
                >
                  <Text style={[s.ayChipYazi, aktif && s.ayChipYaziAktif]}>{ayAd}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={s.etiket}>{en ? "Day of the month" : "Ayın kaçıncı günü ödeniyor?"}</Text>
          <TextInput
            style={s.input}
            placeholder={en ? "Billing day (1-31)" : "Ödeme günü (1-31)"}
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={gun}
            onChangeText={onGunDegistir}
            maxLength={2}
          />
        </>
      ) : (
        <>
          <Text style={s.etiket}>
            {en ? "Which day of the month?" : "Her ayın kaçında ödeniyor?"}
          </Text>
          <TextInput
            style={s.input}
            placeholder={en ? "Billing day (1-31)" : "Ödeme günü (1-31)"}
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={gun}
            onChangeText={onGunDegistir}
            maxLength={2}
          />
        </>
      )}
    </View>
  );
}

export function SureAlanlari({
  suresiz,
  onSuresizDegistir,
  kalanAy,
  onKalanAyDegistir,
}: {
  suresiz: boolean;
  onSuresizDegistir: (yeni: boolean) => void;
  kalanAy: string;
  onKalanAyDegistir: (v: string) => void;
}) {
  const { R, golge, koyuMu } = useTema();
  const { dil } = useDil();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  return (
    <View>
      <Text style={s.etiket}>{en ? "Subscription duration" : "Abonelik süresi"}</Text>
      <View style={s.segmentKap}>
        <Pressable
          onPress={() => onSuresizDegistir(true)}
          style={[s.segmentButon, suresiz && s.segmentAktif]}
        >
          <Ionicons
            name="infinite-outline"
            size={18}
            color={suresiz ? "#fff" : R.yazi}
          />
          <Text style={[s.segmentYazi, suresiz && s.segmentYaziAktif]}>
            {en ? "Unlimited" : "Süresiz"}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onSuresizDegistir(false)}
          style={[s.segmentButon, !suresiz && s.segmentAktif]}
        >
          <Ionicons
            name="hourglass-outline"
            size={16}
            color={!suresiz ? "#fff" : R.yazi}
          />
          <Text style={[s.segmentYazi, !suresiz && s.segmentYaziAktif]}>
            {en ? "Fixed term" : "Belirli süreli"}
          </Text>
        </Pressable>
      </View>

      {suresiz ? (
        <Text style={s.ipucu}>
          {en
            ? "Automatically renews each period until canceled."
            : "İptal edene kadar her dönem otomatik devam eder."}
        </Text>
      ) : (
        <View style={{ marginTop: 12 }}>
          <View style={s.sureChipler}>
            {HIZLI_SURELER.map((deger) => {
              const aktif = kalanAy.trim() === deger;
              return (
                <Pressable
                  key={deger}
                  onPress={() => onKalanAyDegistir(deger)}
                  style={[s.sureChip, aktif && s.sureChipAktif]}
                >
                  <Text style={[s.sureChipYazi, aktif && s.sureChipYaziAktif]}>
                    {en ? `${deger} mo` : `${deger} ay`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            style={s.input}
            placeholder={en ? "Remaining months (e.g. 12)" : "Kalan ay sayısı (örn. 12)"}
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={kalanAy}
            onChangeText={onKalanAyDegistir}
            maxLength={3}
          />
        </View>
      )}
    </View>
  );
}

export function OrtakPaylasimAlani({
  ortakAcik,
  onOrtakAcikDegistir,
  kisiSayisi,
  onKisiSayisiDegistir,
  toplamTutar,
  birim = "TRY",
  periyot = "aylik",
}: {
  ortakAcik: boolean;
  onOrtakAcikDegistir: (yeni: boolean) => void;
  kisiSayisi: string;
  onKisiSayisiDegistir: (v: string) => void;
  toplamTutar: number;
  birim?: ParaBirimi;
  periyot?: OdemePeriyodu;
}) {
  const { R, golge, koyuMu } = useTema();
  const { dil } = useDil();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  const adet = parseInt(kisiSayisi.trim(), 10);
  const gecerliAdet = Number.isInteger(adet) && adet >= 2 && adet <= 20 ? adet : 2;
  const kisiBasi =
    Number.isFinite(toplamTutar) && toplamTutar > 0 ? toplamTutar / gecerliAdet : 0;

  return (
    <View style={{ marginTop: 18 }}>
      <View style={s.denemeKart}>
        <View style={s.denemeUst}>
          <View style={[s.denemeIkonKutu, { backgroundColor: R.maviAcik }]}>
            <Ionicons name="people-outline" size={20} color={R.mavi} />
          </View>
          <View style={{ flex: 1, marginLeft: 10, paddingRight: 8 }}>
            <Text style={s.denemeBaslik}>
              {en ? "Split / Shared subscription" : "Ortak / Bölüşülen abonelik"}
            </Text>
            <Text style={s.denemeAlt}>
              {en
                ? "Counts only your personal share in totals"
                : "Aile veya arkadaşlarla bölüşüyorsan senin payını hesaplar"}
            </Text>
          </View>
          <Switch
            value={ortakAcik}
            onValueChange={onOrtakAcikDegistir}
            trackColor={{ true: R.mavi, false: koyuMu ? "#334155" : "#D5D7E0" }}
            thumbColor="#fff"
          />
        </View>

        {ortakAcik && (
          <View style={s.denemeAltAlan}>
            <View style={s.sureChipler}>
              {HIZLI_ORTAK_SAYILARI.map((k) => {
                const secili = kisiSayisi.trim() === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => onKisiSayisiDegistir(k)}
                    style={[s.denemeChip, secili && { backgroundColor: R.mavi }]}
                  >
                    <Text style={[s.denemeChipYazi, secili && { color: "#fff" }]}>
                      {en ? `${k}p` : `${k} kişi`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              style={s.denemeInput}
              placeholder={
                en ? "Total people sharing (2-20)" : "Toplam kaç kişi bölüşüyor? (2-20)"
              }
              placeholderTextColor={R.soluk}
              keyboardType="number-pad"
              value={kisiSayisi}
              onChangeText={onKisiSayisiDegistir}
              maxLength={2}
            />
            {kisiBasi > 0 && (
              <View style={s.denemeBilgiSerit}>
                <Ionicons name="pie-chart-outline" size={15} color={R.mavi} />
                <Text style={[s.denemeBilgiYazi, { color: R.mavi }]}>
                  {en
                    ? `Your share (1/${gecerliAdet}): ${para(kisiBasi, birim)} / ${periyot === "yillik" ? "yr" : "mo"}`
                    : `Senin payın (1/${gecerliAdet}): ${para(kisiBasi, birim)} / ${periyot === "yillik" ? "yıl" : "ay"}`}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

export function OdemeKartiSecici({
  deger,
  onDegistir,
}: {
  deger: string;
  onDegistir: (yeni: string) => void;
}) {
  const { R, golge, koyuMu } = useTema();
  const { dil } = useDil();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  return (
    <View>
      <Text style={s.etiket}>
        {en ? "Payment card / account (optional)" : "Ödeme kartı / hesabı (isteğe bağlı)"}
      </Text>
      <View style={s.kartChipIzgara}>
        <Pressable
          onPress={() => onDegistir("")}
          style={[s.kartSecimChip, deger.trim() === "" && s.ayChipAktif]}
        >
          <Text
            style={[
              s.ayChipYazi,
              deger.trim() === "" && s.ayChipYaziAktif,
            ]}
          >
            {en ? "None" : "Belirtilmedi"}
          </Text>
        </Pressable>
        {HAZIR_KARTLAR.map((k) => {
          const aktif = deger.trim().toLowerCase() === k.toLowerCase();
          return (
            <Pressable
              key={k}
              onPress={() => onDegistir(k)}
              style={[s.kartSecimChip, aktif && s.ayChipAktif]}
            >
              <Text style={[s.ayChipYazi, aktif && s.ayChipYaziAktif]}>
                {kartAdiCevir(k, dil)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        style={[s.input, { marginTop: 10 }]}
        placeholder={
          en
            ? "Or type custom card/bank (e.g. N26, Wise, Bonus)"
            : "Veya kart/hesap adı yaz (örn. Enpara, Sanal Kart)"
        }
        placeholderTextColor={R.soluk}
        value={deger}
        onChangeText={onDegistir}
      />
    </View>
  );
}

export function DondurmaAlani({
  donduruldu,
  onDegistir,
}: {
  donduruldu: boolean;
  onDegistir: (yeni: boolean) => void;
}) {
  const { R, golge, koyuMu } = useTema();
  const { dil } = useDil();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, golge, koyuMu), [R, golge, koyuMu]);

  return (
    <View style={{ marginTop: 18 }}>
      <View style={s.denemeKart}>
        <View style={s.denemeUst}>
          <View style={[s.denemeIkonKutu, { backgroundColor: R.anaAcik }]}>
            <Ionicons name="pause-circle-outline" size={22} color={R.ana} />
          </View>
          <View style={{ flex: 1, marginLeft: 10, paddingRight: 8 }}>
            <Text style={s.denemeBaslik}>
              {en ? "Pause subscription" : "Aboneliği dondur (Duraklat)"}
            </Text>
            <Text style={s.denemeAlt}>
              {en
                ? "Pauses monthly charges & reminders without deleting history"
                : "Geçmişi silmeden aylık toplamdan ve bildirimlerden çıkarır"}
            </Text>
          </View>
          <Switch
            value={donduruldu}
            onValueChange={onDegistir}
            trackColor={{ true: R.ana, false: koyuMu ? "#334155" : "#D5D7E0" }}
            thumbColor="#fff"
          />
        </View>
      </View>
    </View>
  );
}

export function odemeVeSureDogrula(
  gunStr: string,
  suresiz: boolean,
  kalanAyStr: string,
  dil: DilKodu = "tr",
  denemeAcik: boolean = false,
  denemeGunStr: string = "7",
  ortakAcik: boolean = false,
  ortakKisiStr: string = "2",
) {
  const en = dil === "en";
  let denemeBitisTarihi: number | undefined;
  let ortakSayisi = 1;

  if (ortakAcik) {
    const oSayi = parseInt(ortakKisiStr.trim(), 10);
    if (!Number.isInteger(oSayi) || oSayi < 2 || oSayi > 20) {
      Alert.alert(
        en ? "Invalid split count" : "Geçersiz kişi sayısı",
        en
          ? "Enter a number of people between 2 and 20."
          : "Bölüşen kişi sayısını 2 ile 20 arasında gir.",
      );
      return null;
    }
    ortakSayisi = oSayi;
  }

  if (denemeAcik) {
    const dGun = parseInt(denemeGunStr.trim(), 10);
    if (!Number.isInteger(dGun) || dGun < 1 || dGun > 365) {
      Alert.alert(
        en ? "Invalid trial days" : "Geçersiz deneme süresi",
        en
          ? "Enter free trial days between 1 and 365."
          : "Ücretsiz deneme gün sayısını 1 ile 365 arasında gir.",
      );
      return null;
    }
    const bitis = new Date();
    bitis.setHours(0, 0, 0, 0);
    bitis.setDate(bitis.getDate() + dGun);
    denemeBitisTarihi = bitis.getTime();
  }

  const gun = parseInt(gunStr, 10);
  if (!Number.isInteger(gun) || gun < 1 || gun > 31) {
    Alert.alert(
      en ? "Invalid day" : "Geçersiz gün",
      en
        ? "Enter a billing day between 1 and 31."
        : "Ödeme gününü 1 ile 31 arasında bir sayı olarak gir.",
    );
    return null;
  }
  if (!suresiz) {
    const kalanAy = Number(kalanAyStr.trim());
    if (!Number.isInteger(kalanAy) || kalanAy < 1 || kalanAy > 999) {
      Alert.alert(
        en ? "Invalid duration" : "Geçersiz süre",
        en
          ? "Enter remaining months as a whole number between 1 and 999."
          : "Kalan ay sayısını 1 ile 999 arasında tam sayı olarak gir.",
      );
      return null;
    }
    return { gun, kalanAy, denemeBitisTarihi, ortakSayisi };
  }
  return { gun, kalanAy: undefined, denemeBitisTarihi, ortakSayisi };
}

function stilleriOlustur(R: RenkPaleti, golge: ViewStyle, koyuMu: boolean) {
  const kartSinir = koyuMu ? { borderWidth: 1, borderColor: R.cizgi } : {};
  return StyleSheet.create({
    etiket: { color: R.yazi, fontWeight: "700", fontSize: 16, marginTop: 18, marginBottom: 10 },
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
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 11,
      borderRadius: 12,
    },
    segmentAktif: { backgroundColor: R.ana },
    segmentYazi: { color: R.yazi, fontWeight: "700", fontSize: 14 },
    segmentYaziAktif: { color: "#fff" },
    denemeKart: {
      backgroundColor: R.kart,
      borderRadius: 18,
      padding: 14,
      ...kartSinir,
      ...golge,
    },
    denemeUst: { flexDirection: "row", alignItems: "center" },
    denemeIkonKutu: {
      width: 40,
      height: 40,
      borderRadius: 13,
      backgroundColor: R.turuncuAcik,
      alignItems: "center",
      justifyContent: "center",
    },
    denemeBaslik: { color: R.yazi, fontWeight: "800", fontSize: 14 },
    denemeAlt: { color: R.soluk, fontSize: 12, marginTop: 2 },
    denemeAltAlan: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: R.cizgi,
    },
    denemeChip: {
      flex: 1,
      backgroundColor: R.girdi,
      borderRadius: 11,
      paddingVertical: 8,
      alignItems: "center",
    },
    denemeChipAktif: { backgroundColor: R.turuncu },
    denemeChipYazi: { color: R.yazi, fontWeight: "700", fontSize: 12 },
    denemeInput: {
      backgroundColor: R.girdi,
      color: R.yazi,
      borderRadius: 12,
      padding: 12,
      fontWeight: "600",
    },
    denemeBilgiSerit: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 8,
    },
    denemeBilgiYazi: { color: R.turuncu, fontSize: 12, fontWeight: "700" },
    ayIzgara: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    kartChipIzgara: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    kartSecimChip: {
      backgroundColor: R.kart,
      borderRadius: 14,
      paddingHorizontal: 13,
      paddingVertical: 9,
      ...kartSinir,
      ...golge,
    },
    ayChip: {
      width: "23%",
      flexGrow: 1,
      backgroundColor: R.kart,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: "center",
      ...kartSinir,
      ...golge,
    },
    ayChipAktif: { backgroundColor: R.ana, borderColor: R.ana },
    ayChipYazi: { color: R.yazi, fontWeight: "700", fontSize: 13 },
    ayChipYaziAktif: { color: "#fff" },
    input: {
      backgroundColor: R.kart,
      color: R.yazi,
      borderRadius: 14,
      padding: 14,
      marginBottom: 4,
      ...kartSinir,
      ...golge,
    },
    ipucu: { color: R.soluk, fontSize: 12, marginTop: 8 },
    sureChipler: { flexDirection: "row", gap: 8, marginBottom: 10 },
    sureChip: {
      flex: 1,
      backgroundColor: R.kart,
      borderRadius: 12,
      paddingVertical: 9,
      alignItems: "center",
      ...kartSinir,
      ...golge,
    },
    sureChipAktif: { backgroundColor: R.ana, borderColor: R.ana },
    sureChipYazi: { color: R.yazi, fontWeight: "700", fontSize: 13 },
    sureChipYaziAktif: { color: "#fff" },
  });
}
