# OdatFlow — Odatlar kuzatuvchisi

Talabalar va kundalik rivojlanish uchun mo‘ljallangan full-stack odatlar kuzatuvchisi (**Backend + Web + Mobile**). Foydalanuvchi odat yaratadi, har kuni bajarganini belgilaydi va uzluksiz bajarilgan kunlar soni — **streak** — ni kuzatadi.

- **Backend**: Node.js + Express + TypeScript + Prisma Client + SQLite. TaskFlow arxitekturasi: **`router → controller → service`**. `Habit` va `CheckIn` modellari uchun 10 ta CRUD endpoint, JWT autentifikatsiya va Postman to‘plami.
- **Web front**: React + Vite + TypeScript; backend REST API’dan foydalanadi. Talabni ko‘rsatadigan asosiy sahifalar: Bugun, Odatlar, Odat tafsiloti, Statistika. Ilovada qo‘shimcha login, profil, eslatma va boshqa sahifalar ham bor.
- **Mobile**: React Native + Expo + TypeScript; web bilan ayni API’dan foydalanadi. Asosiy oqim: kirish, Bugungi odatlar, odat qo‘shish, odat tafsiloti. Ilovada statistika/eslatma ekrani ham mavjud.
- **Joylashtirish**: Cloudflare Tunnel orqali backendni HTTPS bilan ochish va Android APK yaratish bo‘yicha [yo‘riqnoma](./DEPLOY_CLOUDFLARE.md).

---

## Texnologiyalar

- **Backend**: Node.js, Express, TypeScript (`tsx`), Prisma Client (`backend/prisma/schema.prisma`)
- **Ma’lumotlar bazasi**: SQLite (`data/odatflow.db`). Prisma Client `Habit` va `CheckIn` amallarini, `better-sqlite3` esa auth, eslatma va yordamchi amallarni bajaradi. Bazada `foreign_keys = ON`, WAL rejimi va `UNIQUE(habit_id, date)` cheklovi bor.
- **Vaqt zonasi**: Barcha sanalar `YYYY-MM-DD` formatida, `Asia/Tashkent` (`UTC+5`) bo‘yicha hisoblanadi
- **Xavfsizlik**: `bcryptjs` parol xeshlash, JWT access token + SHA-256 refresh token rotatsiyasi, resurs egaligini tekshirish (`404`), `helmet`, `express-rate-limit`, Prisma parametrli so‘rovlari
- **Testlar**: `node:test` + `supertest` (29 ta unit va integratsion test)
- **Web Frontend**: React, Vite, TypeScript, React Router, TanStack Query, Axios (401 refresh interceptor), React Hook Form + Zod, Recharts, Tailwind CSS
- **Mobile (`mobile/`)**: React Native (Expo), React Navigation (Stack + Bottom Tabs), Axios + AsyncStorage; navigatsiyasi web bilan mos: Bugun, Odatlar, markaziy qo‘shish, Statistika, Profil. Eslatmalar qo‘ng‘iroq tugmasidan ochiladi. Ekranlar tavsifi [mobile/README.md](./mobile/README.md) da.

### Texnologiyalar nimaga xizmat qiladi?

| Texnologiya | Loyiha ichidagi vazifasi |
|---|---|
| Node.js | TypeScript/JavaScript backend kodini serverda ishlatadi. |
| Express | HTTP server va REST API route’larini tashkil qiladi. |
| TypeScript | Kodga tiplar qo‘shib, ko‘p xatoni build/typecheck vaqtida topadi. |
| Prisma Client | `Habit` va `CheckIn` modellaridagi ma’lumotni SQLite’dan o‘qiydi va yozadi. |
| SQLite | Ma’lumotni `data/odatflow.db` faylida saqlaydi. |
| React | Web sahifalarning UI qismini komponentlar orqali chizadi. |
| Vite | Web dev serverni ishga tushiradi va production build yaratadi. |
| React Router | Web sahifalar orasidagi URL navigatsiyani boshqaradi. |
| TanStack Query | API ma’lumotlarini yuklash, cache va yangilashni boshqaradi. |
| Axios | Web va mobile’dan HTTP/API so‘rov yuboradi. |
| Tailwind CSS | Web UI uslublarini utility class’lar bilan beradi. |
| Recharts | Statistika grafiklarini ko‘rsatadi. |
| React Native | Mobil ilovani JavaScript/TypeScript bilan yaratadi. |
| Expo | React Native ilovasini ishga tushirish, Expo Go’da ko‘rish va build qilish vositalari. |
| React Navigation | Mobil ekranlar orasidagi navigatsiyani boshqaradi. |
| AsyncStorage | Mobilda sessiya tokenlarini qurilmada saqlaydi. |
| Zod | Backend request body va form ma’lumotlarini sxema bilan tekshiradi. |
| JWT + bcryptjs | Token bilan API’ga kirishni tekshiradi; parolni hash qilib saqlaydi. |
| Postman | REST API endpoint’larni UI’dan mustaqil qo‘lda sinaydi. |
| `node:test` + Supertest | Unit/integration testlarni, HTTP endpoint’larni test qiladi. |

---

## Papka tuzilmasi (GitHub Monorepo)

```text
├── backend/                   # Backend (TaskFlow: router -> controller -> service)
│   ├── server.ts              # Express + static dist (prod) serveri
│   ├── app.ts                 # Express ilova fabrikasi (helmet, cors, rate-limit, errorHandler)
│   ├── db.ts                  # SQLite ulanishi, PRAGMA va jadvallar
│   ├── prisma/client.ts       # Prisma Client'ni loyiha SQLite bazasiga ulash
│   ├── prisma/schema.prisma   # Habit va CheckIn ORM modellari
│   ├── seed.ts                # Idempotent seed (demo foydalanuvchi, 3 odat, 15 check-in, 2 eslatma)
│   ├── validation.ts          # Zod validatsiya va haqiqiy kalendar sanasi tekshiruvi
│   ├── errors/                # AppError klassi
│   ├── middlewares/           # authMiddleware (JWT/RBAC), errorHandler, rateLimitKey
│   ├── routes/                # /api/auth, /api/habits, /api/checkins, /api/stats, /api/reminders
│   ├── controllers/           # So'rov va javob boshqaruvchilari
│   ├── services/              # Biznes-mantiq (streak hisoblash, egalik tekshiruvi, statistika)
│   ├── utils/                 # Asia/Tashkent sana va streak hisob-kitoblari
│   ├── types/                 # Backend DTO tiplari
│   └── tests/api.test.ts      # Supertest integratsion testlar
├── frontend/                  # Frontend (React + Vite + TypeScript)
│   ├── index.html             # HTML kirish nuqtasi
│   └── src/
│       ├── api/               # Axios interceptor + barcha API metodlari
│       ├── hooks/             # useAuth, useHabits, useStats, useReminders
│       ├── components/        # Layout, ProtectedRoute, TodayHabitCard, Calendar30Days, ConfirmDialog
│       ├── pages/             # Login, Register, Home, Habits, HabitForm, HabitDetail, Stats, Reminders, Profile
│       └── utils/             # habitStats.ts va unit testlar
├── mobile/                    # Mobile ilova (React Native + Expo; login, bugun, odatlar, statistika, profil, eslatmalar)
│   ├── App.tsx                # Stack + Bottom Tabs navigatsiya
│   ├── src/api/client.ts      # Axios + AsyncStorage token va refresh interceptor
│   ├── src/context/           # AuthContext
│   └── src/screens/           # Login, Today, Habits, HabitForm, HabitDetail, Stats, Reminders, Profile
├── public/                    # Statik fayllar (robots.txt, sitemap.xml)
├── vite.config.ts             # Frontend root (./frontend) va dist chiqish papkasi sozlamasi
├── Dockerfile                 # Production Docker obrazi
├── docker-compose.yml         # Doimiy SQLite volume bilan ishga tushirish
├── docker-compose.cloudflare.yml # Cloudflare Tunnel bilan ishga tushirish
├── DEPLOY_CLOUDFLARE.md       # Cloudflare Tunnel va Android APK yo'riqnomasi
└── README.md
```

---

## O‘rnatish va ishga tushirish

### 1. Muhit o‘zgaruvchilari (`.env`)
Loyiha ildizida namunadan `.env` yarating va kamida `JWT_SECRET` ni o‘zgartiring:

```bash
cp .env.example .env
```

`.env` faylida `JWT_SECRET` qiymatini o'zingizga tegishli maxfiy qiymatga almashtiring.
Kerakli sozlamalar:

```env
PORT=3000
DATABASE_PATH="data/odatflow.db"
JWT_SECRET="replace-with-strong-secret"
CORS_ORIGIN="http://localhost:3000"
VITE_API_URL=""
```

### 2. Bog‘liqliklarni o‘rnatish va bazani to‘ldirish (idempotent seed)

```bash
npm install
npm run seed
```

### 3. Loyihani ishga tushirish

**Alohida terminallarda (Express API va React web):**
```bash
# Terminal 1 — Express backend API (http://localhost:4000)
npm run dev:backend

# Terminal 2 — React frontend (http://localhost:5173)
npm run dev:frontend
```

`npm run dev` ham faqat backend API’ni 4000-portda ishga tushiradi. Vite
frontend `/api` so‘rovlarini shu portga proxy qiladi; backend frontend bundler’ga
bog‘liq emas.

### 4. Mobile ilovani ishga tushirish
Backend ishlayotgan bo‘lsin. `mobile/npm start` kompyuterning Wi-Fi IP
manzilini aniqlab, telefon ulana oladigan backend manzilini Expo’ga uzatadi.
Telefon va kompyuter bir Wi-Fi tarmog‘ida bo‘lishi kerak.

```bash
cd mobile
npm install
npm start
```

Expo Go ilovasida terminaldagi QR kodni skanerlang. Android emulator uchun
`http://10.0.2.2:4000`, iOS simulator uchun `http://localhost:4000` ishlatiladi.
Internet orqali APK yaratish uchun [Cloudflare/APK yo‘riqnomasiga](./DEPLOY_CLOUDFLARE.md)
qarang.

### 5. Test, build va demo hisob

```bash
npm test              # backend API va streak unit testlari
npm run lint           # TypeScript tekshiruvi
npm run build          # web production build
npm run build:backend  # backend bundle
```

Demo hisob: `talaba@odatflow.uz` / `Talaba123!`. Demo ma’lumotlarini qayta
qo‘shish uchun `npm run seed`; seed takroran ishlatilsa ham bir xil demo
ma’lumotlari dublikat bo‘lmaydi.

Prisma sxemasini o‘zgartirgandan so‘ng `npm run db:generate` bilan Prisma Client
ni qayta yarating. Prisma schema [backend/prisma/schema.prisma](./backend/prisma/schema.prisma)
da. Prisma CLI schema’ni tekshirish yoki migration bilan ishlashda
`DATABASE_URL` talab qiladi; loyiha uchun namuna `.env.example` da bor.
Ishlayotgan server Prisma Client’ni `DATABASE_PATH` orqali tanlangan SQLite
fayliga ulaydi.

---

## API Endpointlar

Asosiy loyiha talabi `Habit` va `CheckIn` uchun jami **10 ta CRUD endpoint**:
har bir model uchun ro‘yxat/bitta yozuvni o‘qish (`GET`), yaratish (`POST`),
tahrirlash (`PUT`) va o‘chirish (`DELETE`). `CheckIn` yaratish yo‘li odat ID’si
bilan bog‘langanligi sabab URL’da `/api/habits/:id/checkins` ko‘rinishida.

### Auth (`/api/auth`, rate-limited)
| Metod | Manzil | Tavsif |
|---|---|---|
| `POST` | `/api/auth/register` | Ro‘yxatdan o‘tish (`bcrypt` + JWT + SHA-256 refresh token) |
| `POST` | `/api/auth/login` | Email va parol bilan kirish |
| `POST` | `/api/auth/demo` | Demo talaba hisobiga (`talaba@odatflow.uz`) kirish |
| `POST` | `/api/auth/refresh` | Refresh token rotatsiyasi |
| `POST` | `/api/auth/logout` | Refresh tokenni bekor qilish |
| `GET` | `/api/auth/me` | Joriy foydalanuvchi profili |
| `PUT` | `/api/auth/me` | Ism va eslatma sozlamalarini yangilash |

### Habit CRUD (Auth talab etiladi; Prisma Client)
| Metod | Manzil | Tavsif |
|---|---|---|
| `GET` | `/api/habits` | Foydalanuvchi odatlari (`currentStreak`, `longestStreak`, `doneToday`) |
| `GET` | `/api/habits/:id` | Bitta odat tafsiloti (begona odat → `404`) |
| `POST` | `/api/habits` | Yangi odat yaratish (`name` bo‘sh bo‘lsa `400`) |
| `PUT` | `/api/habits/:id` | Odatni tahrirlash |
| `DELETE` | `/api/habits/:id` | Odatni o‘chirish (`Cascade` bilan check-inlar ham o‘chadi) |

### CheckIn CRUD (Auth talab etiladi)
| Metod | Manzil | Tavsif |
|---|---|---|
| `GET` | `/api/checkins` | Foydalanuvchining barcha check-inlari |
| `GET` | `/api/habits/:id/checkins` | Muayyan odatning barcha belgilari |
| `POST` | `/api/habits/:id/checkins` | Kunni belgilash (kelajak sana → `400`, takroriy belgi → `409`) |
| `PUT` | `/api/checkins/:id` | Belgini tahrirlash |
| `DELETE` | `/api/checkins/:id` | Belgini bekor qilish |

### Statistika va Eslatmalar (Auth talab etiladi)
| Metod | Manzil | Tavsif |
|---|---|---|
| `GET` | `/api/habits/:id/stats` | Odat streak’i va oxirgi 7 kun natijalari |
| `GET` | `/api/stats/summary` | `{ date, totalHabits, doneTodayCount, completionRateToday }` |
| `GET` | `/api/stats/admin-overview` | Faqat `admin` roli uchun (`student` → `403`) |
| `GET` | `/api/reminders` | Kunlik eslatmalar va sozlamalar |
| `PUT` | `/api/reminders/preferences` | Kunlik eslatma vaqtini saqlash |
| `POST` | `/api/reminders/check-due` | Vaqti kelgan eslatmalarni yaratish |
| `POST` | `/api/reminders/test` | Sinov eslatma yaratish |
| `PATCH` | `/api/reminders/:id/read` | Eslatmani o‘qilgan deb belgilash |
| `POST` | `/api/reminders/read-all` | Barcha eslatmalarni o‘qilgan qilish |

### Har bir CRUD endpoint nimani bajaradi?

| Model | Amaliyot | HTTP | Endpoint |
|---|---|---|---|
| `Habit` | Ro‘yxatni o‘qish | `GET` | `/api/habits` |
| `Habit` | Bitta odatni o‘qish | `GET` | `/api/habits/:id` |
| `Habit` | Odat yaratish | `POST` | `/api/habits` |
| `Habit` | Odatni tahrirlash | `PUT` | `/api/habits/:id` |
| `Habit` | Odatni o‘chirish | `DELETE` | `/api/habits/:id` |
| `CheckIn` | Foydalanuvchi check-inlarini o‘qish | `GET` | `/api/checkins` |
| `CheckIn` | Bitta odat check-inlarini o‘qish | `GET` | `/api/habits/:id/checkins` |
| `CheckIn` | Odat uchun kunlik belgi yaratish | `POST` | `/api/habits/:id/checkins` |
| `CheckIn` | Belgini tahrirlash | `PUT` | `/api/checkins/:id` |
| `CheckIn` | Belgini o‘chirish | `DELETE` | `/api/checkins/:id` |

`GET` ro‘yxat va bitta yozuvni o‘qish amallari sifatida alohida sanaladi. Shu
sabab 2 model uchun 5 tadan, jami 10 endpoint chiqadi. Qo‘shimcha stats,
auth va reminder endpointlari bu 10 taga kiritilmagan.

---

## Arxitektura: so‘rov qanday ishlaydi?

Masalan, foydalanuvchi web’da “Bajardim” tugmasini bosganda:

1. **Web/Mobile UI** foydalanuvchi amalini oladi.
2. **API client** JSON so‘rov yuboradi: `POST /api/habits/1/checkins`.
3. **Route** URL va HTTP metodni tegishli controller’ga yo‘naltiradi.
4. **Middleware** JWT access token borligini va foydalanuvchini tekshiradi.
5. **Controller** request body’ni Zod sxemasi bilan tekshiradi, service’ni chaqiradi.
6. **Service** biznes qoidalarini bajaradi: odat egasini tekshiradi, sanani
   tekshiradi, shu kunda avval belgi bor-yo‘qligini aniqlaydi.
7. **Prisma Client** SQLite’da `CheckIn` yozuvini yaratadi.
8. Backend JSON javob qaytaradi; web/mobile ekrani yangi holatni ko‘rsatadi.

### Route, Controller, Service va Prisma vazifalari

- **Route** — HTTP yo‘lni belgilaydi; masalan `router.post('/:id/checkins', ...)`.
- **Controller** — HTTP request/response bilan ishlaydi, input validatsiyasini
  boshlaydi va natijani `201`, `200` yoki xato status bilan qaytaradi.
- **Service** — biznes qoidalari va amallar; misol uchun streak, dublikat belgi
  va foydalanuvchi egaligini tekshirish.
- **Prisma** — TypeScript’dan turib jadval va bog‘lanishlar bilan ishlashga
  yordam beradigan ORM. Bu loyihada `Habit` va `CheckIn` query’larini bajaradi.
- **SQLite** — haqiqiy ma’lumotlar saqlanadigan faylli ma’lumotlar bazasi.
- **Postman** — API endpointlarga qo‘lda HTTP so‘rov yuborib tekshiradigan dastur.

### Asosiy ma’lumotlar modellari

#### `Habit` — foydalanuvchining odati

`id`, `userId`, `name`, `description`, `category`, `frequency`,
`targetPerWeek`, `reminderTime`, `archived`, `createdAt` maydonlari bor.
Misol: “Kuniga 2 litr suv ichish”, `frequency = daily`.

#### `CheckIn` — odatning muayyan kundagi natijasi

`id`, `habitId`, `userId`, `date`, `status`, `note`, `mood`, `createdAt`
maydonlari bor. `habitId` orqali qaysi odatga tegishli ekani aniqlanadi.
Bir odat uchun bir kunda faqat bitta belgi qo‘yiladi:
`UNIQUE(habit_id, date)`.

Bog‘lanish **one-to-many**: bitta `Habit` ko‘p `CheckIn` yozuviga ega bo‘ladi.
Habit o‘chirilganda unga tegishli check-inlar foreign key `ON DELETE CASCADE`
orqali o‘chadi.

### Streak qanday hisoblanadi?

**Streak** — odat ketma-ket bajarilgan kunlar soni. Masalan, 4 va 5 dekabrda
bajarilgan bo‘lsa joriy streak 2. Sana `Asia/Tashkent` bo‘yicha hisoblanadi.
Bugun hali belgilanmagan, ammo kecha bajarilgan bo‘lsa, kun tugamagani sabab
joriy streak uzilmaydi. `skipped` yoki bajarilmagan kun zanjirni uzadi.
Hisoblash [backend/utils/habitStats.ts](./backend/utils/habitStats.ts) ichida,
unit testlar bilan tekshiriladi.

---

## Web va Mobile API bilan qanday ulanadi?

- **Web**: sahifalar `frontend/src/pages/` ichida; API chaqiruvlari
  `frontend/src/api/client.ts` da; `frontend/src/api/axios.ts` Axios sozlamalari
  va access token yangilanishini boshqaradi. Masalan `api.createCheckIn(...)`
  `POST /api/habits/:id/checkins` yuboradi.
- **Mobile**: ekranlar `mobile/src/screens/` ichida; API chaqiruvlari
  `mobile/src/api/client.ts` da; tokenlar `AsyncStorage` da saqlanadi.
- Ikkalasi ham **bir backend va bir SQLite bazadan** foydalanadi. Web’da
  yaratilgan odat mobil qurilmada ham API orqali ko‘rinadi; alohida mobil baza
  yo‘q.
- Mahalliy web manzili `http://localhost:5173`, backend esa
  `http://localhost:4000`. Android emulator backend’ga
  `http://10.0.2.2:4000` bilan ulanadi. Expo Go uchun `npm start` kompyuterning
  Wi-Fi IP manzilini avtomatik aniqlaydi.

### API’ni Postman’da sinash

1. Postman’ni oching va **Import** ni bosing.
2. `backend/postman_collection.json` faylini tanlang.
3. Birinchi bo‘lib **POST `/api/auth/demo`** ni yuboring.
4. Collection test skripti access token’ni saqlaydi; keyingi Habit/CheckIn
   so‘rovlari Bearer token bilan ishlaydi.
5. `POST /api/habits` orqali odat yarating, javobdagi `id` ni `habitId`
   o‘zgaruvchisiga kiriting.
6. `POST /api/habits/{{habitId}}/checkins` orqali bajarilgan kunni belgilang.
7. `GET /api/habits/{{habitId}}/stats` bilan streakni tekshiring.

Yangi odat yaratish body namunasi:

```json
{
  "name": "Kuniga 2 litr suv",
  "category": "Salomatlik",
  "frequency": "daily",
  "targetPerWeek": 7,
  "reminderTime": "09:00"
}
```

Check-in body namunasi:

```json
{
  "date": "2026-12-05",
  "status": "completed",
  "note": "Reja bajarildi",
  "mood": 5
}
```

`Authorization: Bearer <accessToken>` sarlavhasi kerak. Muvaffaqiyatli yaratish
`201`, topilmagan/begona resurs `404`, noto‘g‘ri ma’lumot `400`, bir kunlik
takroriy check-in `409` qaytaradi.

---

## SQL so‘rovlarini qayerda yozaman?

SQLite bazani VS Code’dagi **SQLite** kengaytmasi bilan ochib, SQL oynasida
so‘rovni bajarish mumkin. Tayyor misollar: [backend/queries.sql](./backend/queries.sql).
Ular `users`, `habits`, `check_ins` jadvallaridan ma’lumot o‘qiydi. SQL
so‘rovlarini mustaqil bajarish talab uchun; ilovaning asosiy Habit/CheckIn API
so‘rovlari esa Prisma Client orqali ishlaydi.

---

## Himoya/ustoz savollariga qisqa javoblar

| Savol | Javob |
|---|---|
| Loyiha nima qiladi? | Odat yaratadi, har kunlik bajarilishni qayd etadi va streak/statistikani ko‘rsatadi. |
| Asosiy 2 model qaysi? | `Habit` odatni, `CheckIn` muayyan kundagi bajarilish holatini saqlaydi. |
| CRUD degani nima? | Create, Read, Update, Delete — yaratish, o‘qish, tahrirlash, o‘chirish. |
| Talabdagi nechta endpoint bor? | Habit uchun 5, CheckIn uchun 5; jami 10 CRUD endpoint. |
| Nega `CheckIn`da `habitId` bor? | Har bir belgi qaysi odatga tegishli ekanini bog‘lash uchun. |
| Nega `UNIQUE(habit_id, date)` ishlatilgan? | Bir odatga bir sana uchun takroriy check-in kiritilmasligi uchun. |
| Streak nima va qayerda hisoblanadi? | Ketma-ket bajarilgan kunlar soni; `backend/utils/habitStats.ts` hisoblaydi. |
| Nega `router → controller → service`? | Mas’uliyatni ajratadi: URL, HTTP boshqaruvi, biznes qoidalari alohida bo‘ladi. |
| Prisma nima? | TypeScript kodidan bazaga model asosida murojaat qiladigan ORM. |
| ORM nima? | Jadval/qatorlarni dastur obyektlari orqali boshqarish usuli; ko‘p query’larni xavfsiz tuzadi. |
| SQLite nima? | Server talab qilmaydigan, loyiha ichidagi faylda saqlanadigan SQL ma’lumotlar bazasi. |
| Web va mobile ma’lumotni qanday bo‘lishadi? | Ikkalasi REST API’ga murojaat qiladi; API bitta SQLite bazani o‘qiydi/yozadi. |
| JWT nimaga kerak? | Foydalanuvchi login bo‘lganini keyingi himoyalangan API so‘rovlarida tasdiqlaydi. |
| Postman nimaga kerak? | UI’siz API’ga request yuborib endpoint va javoblarni tekshirish uchun. |
| Takroriy check-in bo‘lsa nima bo‘ladi? | `409 Conflict`; unique cheklov va servis tekshiruvi takrorni to‘xtatadi. |
| Odat boshqa foydalanuvchiga tegishli bo‘lsa-chi? | API `404` qaytaradi; servis `userId` egaligini tekshiradi. |

### 1 daqiqalik taqdimot namunasi

> «Mening loyiham OdatFlow — odatlarni kuzatish ilovasi. Backend Express va
> TypeScript’da yozilgan, TaskFlow kabi router, controller va service
> qatlamlariga bo‘lingan. Asosiy modellar Habit va CheckIn. Prisma Client ularni
> SQLite bilan bog‘laydi. Har bir model uchun create, read, update, delete
> amallari bor; list va bitta yozuvni o‘qishni alohida hisoblaganda jami 10
> CRUD endpoint bo‘ladi. Har kuni bajarilgan odat CheckIn sifatida saqlanadi,
> sanalar bo‘yicha streak hisoblanadi. Web frontend React’da, mobil ilova
> React Native va Expo’da yozilgan; ikkalasi ham bir REST API va ma’lumotlar
> bazasidan foydalanadi. API’larni Postman collection bilan sinash, testlarni
> `npm test` bilan bajarish mumkin.»
