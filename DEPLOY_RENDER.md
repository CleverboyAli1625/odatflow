# Render Free + GitHub Actions CI/CD Yo'riqnomasi

Bu yo'riqnoma `git push` qilganingizda loyihani **GitHub Actions** orqali avtomatik tekshirib (**CI**), **Render Free** serverida avtomatik yangilash (**CD**) uchun tayyorlangan.

## 1. Loyihani GitHub'ga yuklash

GitHub'da yangi repository yarating va quyidagi buyruqlarni bajaring:

```bash
git init
git branch -M main
git add .
git commit -m "Initial commit with CI/CD"
git remote add origin https://github.com/<USERNAME>/<REPO>.git
git push -u origin main
```

## 2. Render Free'da servis yaratish (1 marta)

1. [dashboard.render.com](https://dashboard.render.com) ga kiring (GitHub orqali ro'yxatdan o'tish bepul, karta shart emas).
2. **New + → Blueprint** tugmasini bosing.
3. GitHub repository'ngizni tanlang — Render avtomatik ravishda ildizdagi `render.yaml` faylini o'qiydi (`odatflow`, `Docker`, `Free` tarif, `JWT_SECRET` avtomatik generatsiya qilinadi).
4. **Apply** tugmasini bosing va birinchi deploy tugashini kuting (`https://<servis-nomi>.onrender.com/api/health` → `{"ok":true,...}`).

## 3. GitHub Actions → Render CD ulash (Deploy Hook)

1. Render Dashboard'da `odatflow` servisini oching → **Settings → Deploy Hook** bo'limidan hook URL ni nusxalang (`https://api.render.com/deploy/srv-...`).
2. GitHub repository'ngizda **Settings → Secrets and variables → Actions → New repository secret** ga kiring va quyidagilarni qo'shing:
   - `RENDER_DEPLOY_HOOK_URL` *(majburiy)* — Render'dan nusxalangan Deploy Hook URL
   - `RENDER_APP_URL` *(ixtiyoriy, lekin tavsiya etiladi)* — masalan `https://odatflow.onrender.com` (deploy'dan keyin `/api/health` ni avtomatik tekshirish uchun)

## 4. Qanday ishlaydi (har `git push` da)

`main` branchga `git push` qilishingiz bilan `.github/workflows/ci-cd.yml` avtomatik ishga tushadi:

1. **CI bosqichi**:
   - `npm ci` + Prisma Client generatsiya
   - `npm run lint` (backend + frontend TypeScript)
   - `npm test` (28 ta unit va API integratsion test)
   - `npm run build` (React + Express production build)
   - `mobile` → `npm ci` + `npm run typecheck`
   - `docker build` tekshiruvi
2. **CD bosqichi** *(faqat CI to'liq o'tsa ishlaydi)*:
   - Render Deploy Hook orqali yangi versiyani deploy qiladi
   - `/api/health` orqali server sog'lom ekanini tasdiqlaydi

## 5. Mobil APK ni Render serveriga ulash

1. APK ni qayta yig'ish shart emas! Telefondagi OdatFlow ilovasini oching.
2. **Kirish (Login)** ekranidagi **⚙ Server manzilini o‘zgartirish** yoki **Profil → Server manzili** bo'limiga `https://<servis-nomi>.onrender.com` ni kiriting.
3. **Tekshirish** tugmasini bosing (Render Free uxlab qolgan bo'lsa birinchi so'rov 20–40 soniya olishi mumkin).

> **Eslatma (Render Free)**: Free tarifda 15 daqiqa faollik bo'lmasa server uxlaydi va qayta uyg'onganda SQLite bazasi tozalanadi; ammo `backend/seed.ts` demo hisob (`talaba@odatflow.uz`), 3 ta odat, 15 ta check-in va 2 ta eslatmani avtomatik yaratib qo'yadi.
