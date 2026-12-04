# Abonelik & Taksit Takip · Subscription & Installment Tracker

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square&logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](LICENSE)

An **offline-first**, **bilingual (TR / EN)**, and **multi-currency (`₺ TRY`, `€ EUR`, `$ USD`, `£ GBP`)** personal finance mobile application built with **Expo Router** and **React Native** to track recurring digital subscriptions, shared plans, free trials, and credit card / shopping installments from a single unified dashboard.

Dijital aboneliklerini, ortak (bölüşülen) planlarını, ücretsiz deneme sürelerini ve kredi kartı / alışveriş taksitlerini tek ekrandan takip etmeni sağlayan; çevrimdışı öncelikli, çift dilli (**Türkçe & English**) ve çoklu para birimi (**`₺ TRY`**, **`€ EUR`**, **`$ USD`**, **`£ GBP`**) destekli mobil finans uygulaması.

---

## ✨ Key Features · Temel Özellikler

- **💱 Multi-Currency & Live FX Engine (Çoklu Para Birimi):**
  - Record each subscription or installment in **`₺ TRY`**, **`€ EUR`**, **`$ USD`**, or **`£ GBP`** independently.
  - Choose your global **Display Currency** in Settings — dashboard totals, 12-month analytics, card statements, calendar day sums, and monthly caps convert automatically via live cached exchange rates (`src/lib/kur.tsx`), while individual cards preserve their native billing currency alongside an `≈` live equivalent.
- **👥 Shared / Split Subscriptions (Ortak & Bölüşülen Abonelikler):**
  - Split family or roommate plans across `2–20` people — calculates only **your personal share** (`1/N`) across monthly/yearly totals and notifications while tracking total savings.
- **⏸️ Pause / Freeze Subscriptions (Abonelik Dondurma):**
  - Temporarily pause seasonal or unused subscriptions with one tap without losing historical expense records, excluding paused months from totals and reminders until resumed.
- **💳 Credit Card Installments & Statement Breakdown (`Taksitler` & Kart Özeti):**
  - Compute installment plans from total or monthly price, account for already-paid months, and link subscriptions/installments to specific cards or accounts (`World`, `Bonus`, `Enpara`, `N26`, `Wise`, etc.) to preview exact monthly load per card.
- **💡 Smart Insights & Price Hike Watch (Akıllı İçgörüler & Zam Takibi):**
  - Automatically tracks percentage price changes (`+25%`) when updating plans and surfaces personalized savings insights (shared savings, annual switch estimates, upcoming installment payoffs).
- **🔐 Biometric App Lock (Parmak İzi & Face ID Kilidi):**
  - Optional biometric/device-PIN lock (`expo-local-authentication`) on launch and when returning from the background (`src/lib/kilit.tsx`).
- **📦 JSON Backup / Restore & Excel CSV Export (Yedekleme ve CSV Çıktısı):**
  - One-tap full JSON backup & restore (`expo-file-system` + `expo-document-picker` + `expo-sharing`) plus UTF-8 BOM formatted CSV spreadsheet export compatible with Excel and Google Sheets (`src/lib/yedek.ts`).
- **🎁 Free Trial Tracking & Cancellation Alerts (Ücretsiz Deneme Takibi):**
  - Mark subscriptions on a free trial (`7d`, `14d`, `30d`, or custom days). Excludes pre-billing months from expense totals and schedules dedicated **2-day, 1-day, and same-day** trial-expiration warnings before the first charge hits.
- **📅 Pull-Down Interactive Payment Calendar & Monthly Budget Limit:**
  - Sleek Reanimated pull-down monthly calendar (`src/components/acilir-takvim.tsx`) inside Expenses, plus an optional monthly fixed spending cap with proportional FX conversion.
- **🌍 Bilingual Interface & Light / Dark / System Themes:**
  - Instant runtime switching between **Türkçe** and **English** (`src/lib/dil.tsx`) and **Light / Dark / System** appearance (`src/lib/tema.tsx`).
- **🤖 Automated Catalog Price Checker (GitHub Actions):**
  - Weekly scheduled workflow (`.github/workflows/fiyat-guncelle.yml` + `scripts/fiyat-guncelle.mjs`) inspects official pricing pages & FX rates with outlier guards and opens an automated Pull Request.

---

## 🏗️ Architecture & Project Structure · Mimari Yapı

```text
abonelik-takip/
├── .github/workflows/
│   └── fiyat-guncelle.yml       # Weekly automated catalog & FX price check PR pipeline
├── data/
│   └── fiyatlar.json            # Versioned remote catalog snapshot synced by clients
├── scripts/
│   └── fiyat-guncelle.mjs       # Scraper + outlier guardrails for subscription plans
└── src/
    ├── app/                     # Expo Router file-based navigation
    │   ├── (tabs)/
    │   │   ├── index.tsx        # Home Dashboard (summary, budget bar, insights, cashflow)
    │   │   ├── taksitler.tsx    # Installments tracker & debt payoff progress
    │   │   ├── harcamalar.tsx   # Liquid Glass analytics, 12-mo chart & card breakdown
    │   │   ├── guncel.tsx       # 30+ service catalog with online sync
    │   │   └── ayarlar.tsx      # Theme, language, currency, biometrics, backup & reminders
    │   ├── ekle.tsx             # Add subscription from catalog modal
    │   ├── duzenle.tsx          # Edit / pause / archive / delete subscription modal
    │   ├── ozel.tsx             # Custom subscription with photo picker modal
    │   ├── taksit-ekle.tsx      # Add & edit installment modal
    │   └── _layout.tsx          # Root Stack & context provider tree
    ├── components/
    │   ├── acilir-takvim.tsx    # Reanimated pull-down monthly payment calendar
    │   ├── karsilama.tsx        # First-launch onboarding screen
    │   ├── kilit-ekrani.tsx     # Biometric Face ID / Fingerprint lock screen
    │   ├── logo.tsx             # Brand avatar & custom image renderer
    │   ├── odeme-alanlari.tsx   # Reusable currency, split, card, pause, trial & term inputs
    │   └── tema-animasyon.tsx   # GPU-accelerated opacity crossfade layer (Reanimated)
    └── lib/
        ├── bildirim.tsx         # Local notification scheduler (payments + trial alerts)
        ├── dil.tsx              # TR / EN localization context & helpers
        ├── fiyatlar.tsx         # Offline-first catalog sync & AsyncStorage cache
        ├── katalog.ts           # Bundled fallback service catalog
        ├── kilit.tsx            # Biometric app lock state & background re-lock provider
        ├── kur.tsx              # Multi-currency FX engine (TRY, EUR, USD, GBP)
        ├── store.tsx            # Subscriptions, installments, split & price-watch store
        ├── tema.tsx             # Light / Dark / System palette provider
        └── yedek.ts             # JSON backup/restore & UTF-8 BOM CSV spreadsheet exporter
```

---

## 🚀 Getting Started · Kurulum ve Çalıştırma

### Prerequisites / Gereksinimler
- **Node.js** 20+
- **Expo Go** on iOS / Android (or an Android Emulator / iOS Simulator)

### Installation / Kurulum

```bash
# Clone the repository / Depoyu klonla
git clone https://github.com/wilderr24/subscription-tracker.git
cd subscription-tracker

# Install dependencies / Bağımlılıkları yükle
npm install

# Start the Expo development server / Geliştirme sunucusunu başlat
npx expo start
```

### Typecheck / Tip Kontrolü

```bash
npx tsc --noEmit
```

---

## 🗺️ Roadmap · Yol Haritası

- [x] Local payment reminders with custom hour/minute picker
- [x] Monthly & 12-month yearly expense analytics + projections
- [x] Automated catalog price updates via GitHub Actions PRs
- [x] Subscription editing, unlimited & fixed-term plans, yearly billing cycles
- [x] Credit card & shopping installment tracking (`Taksitler`)
- [x] Bilingual UI (**Türkçe & English**)
- [x] Dark, Light & System themes
- [x] Free trial tracking + pre-charge cancellation alerts
- [x] Pull-down interactive monthly payment calendar
- [x] Monthly fixed payment limit & capacity bar
- [x] Multi-currency support (**`₺ TRY`**, **`€ EUR`**, **`$ USD`**, **`£ GBP`**) with live FX conversion
- [x] Shared / split subscriptions (`1/N` personal share) & pause/freeze mode
- [x] Per-card monthly statement breakdown & smart price-hike insights
- [x] Biometric App Lock (Face ID / Fingerprint)
- [x] JSON backup/restore & CSV/Excel export

---

## 📄 License · Lisans

Released under the [MIT License](LICENSE).
