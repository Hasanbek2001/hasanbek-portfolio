# Hasanbek Tursunaliyev — Portfolio sayti

Interyer va eksteryer dizayn portfolio sayti. Texnologiya: React + Vite, ma’lumotlar bazasi va fayllar uchun Supabase, joylash uchun Netlify.

**Imkoniyatlari**
- 3 tilli sayt: O‘zbekcha, Ruscha, Inglizcha (tepadagi UZ / RU / EN tugmalari)
- Och, yengil dizayn; telefonda ham qulay
- Yashirin admin panel: `sizning-sayt.uz/admin` (saytda “Admin” tugmasi ko‘rinmaydi)
- Har bir loyiha uchun: nom, turi, joylashuvi, yili, batafsil matn, asosiy rasm, galereya (rasm/GIF/video tartibini o‘zgartirish bilan), video (fayl yoki YouTube/Vimeo), avtomatik takrorlanadigan animatsiya
- Qoralama / nashr etilgan holati
- Katta rasmlar yuklashdan oldin avtomatik kichraytiriladi (sayt tez ishlaydi)

---

## 1-qadam. Dasturlarni o‘rnating
1. **Node.js** (LTS versiyasi): https://nodejs.org
2. **VS Code**: https://code.visualstudio.com
3. Kompyuterni qayta ishga tushiring (kerak bo‘lsa).

## 2-qadam. Loyihani ishga tushiring
1. ZIP ni oching, VS Code → **File → Open Folder** orqali papkani oching.
2. **Terminal → New Terminal** ni oching va ketma-ket yozing:
```bash
npm install
cp .env.example .env
npm run dev
```
(Windows’da `cp` ishlamasa: `copy .env.example .env`)
3. Terminalda chiqqan manzilni (odatda http://localhost:5173) brauzerda oching.

Supabase ulanmaguncha sayt namunaviy loyihalar bilan ishlaydi.

## 3-qadam. Supabase (admin va fayllar uchun)
1. https://supabase.com da ro‘yxatdan o‘ting va **New project** yarating.
2. **SQL Editor** ni oching, `supabase/schema.sql` faylining **hammasini** nusxalab, **Run** bosing.
3. **Project Settings → API** dan `Project URL` va `anon public` kalitni nusxalang.
4. `.env` fayliga yozing:
```
VITE_SUPABASE_URL=https://SIZNING-LOYIHA.supabase.co
VITE_SUPABASE_ANON_KEY=SIZNING_KALIT
```
5. **Authentication → Users → Add user** orqali o‘zingiz uchun email va kuchli parol yarating. (Authentication → Sign In / Providers da ommaviy ro‘yxatdan o‘tishni o‘chirib qo‘ying.)
6. Shu foydalanuvchining **UUID** sini nusxalang.
7. **SQL Editor** da (UUID ni almashtirib) ishga tushiring:
```sql
insert into public.portfolio_admins (user_id) values ('SIZNING-UUID');
```
8. Terminalda `Ctrl+C`, so‘ng yana `npm run dev`.

> `service_role` kalitini hech qachon bu loyihaga qo‘ymang. Faqat `anon` kalit kerak.

## 4-qadam. Aloqa ma’lumotlari
`.env` fayliga o‘z ma’lumotlaringizni yozing:
```
VITE_SITE_EMAIL=siz@example.com
VITE_SITE_PHONE=+998 90 000 00 00
VITE_INSTAGRAM_URL=https://instagram.com/akkauntingiz
VITE_TELEGRAM_URL=https://t.me/akkauntingiz
```

## 5-qadam. Internetga joylash (Netlify)
1. Papkani GitHub’dagi yangi repozitoriyga yuklang (`.env` yuklanmaydi, `.gitignore` buni oldini oladi).
2. https://netlify.com → **Add new site → Import an existing project** → repozitoriyni tanlang. Build: `npm run build`, papka: `dist` (avtomatik to‘ldiriladi).
3. **Site configuration → Environment variables** ga `.env` dagi hamma `VITE_...` qiymatlarini kiriting.
4. **Deploys → Trigger deploy**.
5. O‘z domeningiz bo‘lsa: **Domain management** orqali ulang.

## Admin paneldan foydalanish
1. `saytingiz/admin` manziliga kiring va email/parol bilan kiring.
2. **Yangi loyiha** → ma’lumotlarni yozing → rasm, video, animatsiya yuklang.
3. “Saytda ko‘rsatish” belgisini qo‘yib **Saqlash** bosing.
4. Ro‘yxatda “Nashr etilgan / Qoralama” tugmasi orqali loyihani yashirish yoki ko‘rsatish mumkin.

## Eslatmalar
- Bitta fayl eng ko‘pi bilan 50 MB. Og‘ir videolar uchun YouTube/Vimeo havolasi qulayroq.
- Loyiha matnlari siz yozgan tilda ko‘rinadi; sayt interfeysi esa 3 tilda almashadi.
- Ranglarni o‘zgartirish: `src/styles.css` boshidagi `--accent` va `--accent-soft` qiymatlari.
- Ism va sarlavhalar: `src/config.js` va `src/i18n.js`.
