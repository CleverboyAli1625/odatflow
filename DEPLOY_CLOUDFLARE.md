# Cloudflare Quick Tunnel va Android

Backend Express + SQLite bo‘lgani uchun Cloudflare Workers’da bevosita ishlamaydi.
Quyidagi usul backendni shu kompyuterda Docker orqali ishga tushirib, Cloudflare
Quick Tunnel bilan vaqtinchalik HTTPS manzilda ochadi. Domen, Cloudflare akkaunti
yoki tunnel tokeni kerak emas.

## Serverni ishga tushirish

1. Loyiha ildizida `.env` yarating va JWT kalitini o‘rnating:

   ```bash
   cp .env.example .env
   openssl rand -hex 32
   ```

   Chiqqan tasodifiy qiymatni `.env` ichidagi `JWT_SECRET` ga yozing.

2. Docker Compose plugin bilan ishga tushiring:

   ```bash
   docker compose -f docker-compose.cloudflare.yml up -d --build
   docker compose -f docker-compose.cloudflare.yml logs -f cloudflared
   ```

3. Logda paydo bo‘ladigan `https://....trycloudflare.com` manzilini oling va
   `https://....trycloudflare.com/api/health` orqali `"ok": true` ekanini tekshiring.
   SQLite ma’lumotlari `odatflow_data` Docker volume’da saqlanadi.

Quick Tunnel manzili vaqtinchalik va container qayta yaratilganda o‘zgarishi mumkin.
Kompyuter o‘chiq yoki tunnel to‘xtagan bo‘lsa serverga ulanib bo‘lmaydi. Barqaror URL
uchun keyinchalik domen va Named Tunnel kerak bo‘ladi.

## APK yaratish

Expo akkaunti Expo Go yoki lokal APK build uchun kerak emas. APK’ni shu kompyuterda
yig‘ish uchun Android SDK `platform-tools`, `platforms;android-36`,
`build-tools;36.0.0` va Java 17+ kerak. SDK Manager o‘rnatib, yetishmayotgan
komponentlarni oling:

```bash
sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0"
```

Cloudflare logidagi URL’ni `TUNNEL_URL` o‘rniga qo‘yib build qiling:

```bash
cd mobile
npm ci
export EXPO_PUBLIC_API_URL="https://TUNNEL_URL.trycloudflare.com"
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

APK shu yerda yaratiladi: `mobile/android/app/build/outputs/apk/release/app-release.apk`.
Uni telefonga yuborib o‘rnating. Keyin tunnel URL o‘zgarsa, login oynasidagi
**Server sozlamalari** orqali yangi manzilni kiritish mumkin.

APK build o‘rniga sinab ko‘rish uchun Android telefonga Expo Go o‘rnating, mobil
papkada `EXPO_PUBLIC_API_URL` ni tunnel URL qilib `npm start` ishga tushiring va QR
kodni Expo Go bilan skanerlang.