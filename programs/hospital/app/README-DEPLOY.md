# نظام المستشفيات — ملفات النشر

## محتوى الفولدر
```
index.html               ← الصفحة الرئيسية (SPA)
manifest.webmanifest     ← ملف PWA (التثبيت على الجهاز)
sw.js                    ← Service Worker (الشغل أوفلاين)
assets/style.css         ← التنسيق
assets/core.js           ← النواة (توجيه، واجهة، نسخ احتياطي)
assets/license.js        ← الترخيص (التحقق من السيرفر)
assets/config.js         ← رابط سيرفر الترخيص + مدة التجربة
assets/app.js            ← شاشات النظام ومنطقه
assets/fonts/*.ttf       ← خط Cairo محلي (يشتغل أوفلاين)
assets/icon-192.png, icon-512.png, apple-touch-icon.png
guide/                   ← دليل الاستخدام (HTML + PDF + صور)
```

## النشر على Cloudflare Pages
1. من لوحة Cloudflare: Workers & Pages → Create → Pages → **Upload assets**.
2. ارفع محتوى الفولدر ده كامل (بدون فولدر `guide` لو مش عايزه على الموقع، أو ارفعه في `guide/`).
3. المشروع اسمه `hosp-765` (أو أي اسم) — ولو هتنشره جوه الموقع الحالي: ارفع الملفات في `programs/hospital/app/`.
4. اربط الدومين أو استخدم `*.pages.dev`.
5. افتح اللينك على Chrome/Edge → هيظهر زر التثبيت في شريط العنوان.

مهم: لازم يبقى على HTTPS عشان التثبيت والـ Service Worker يشتغلوا. أي استضافة ثابتة تانية (Netlify / GitHub Pages / سيرفرك) بتشتغل برضه — المسارات كلها نسبية.

## الترخيص
- `assets/config.js` فيه رابط السيرفر `https://codes.abni-bi-edak.pages.dev` ومعرّف البرنامج `hospital`.
- لازم تنشر فولدر `server/` (اللي في الباكدج) على Cloudflare Pages الأول، وتعمل KV namespace باسم `LICENSE_KV`، وتضيف `ADMIN_TOKEN`.
- توليد الأكواد من `/api/admin` (التفاصيل في `server/README.md`).
- مفيش أي كود تفعيل أو مفتاح سري في ملفات البرنامج.

## البيانات والنسخ الاحتياطي
- كل البيانات في `localStorage` على جهاز المستخدم + نسخة في IndexedDB للترخيص.
- النسخة الاحتياطية: الإعدادات → «تنزيل نسخة احتياطية» (ملف JSON).
- الاسترجاع: الإعدادات → «استرجاع من ملف».

## تخصيص سريع
- اسم المستشفى والعنوان والتليفون وحرف الشعار: من داخل البرنامج → الإعدادات.
- الأقسام والأسرّة والصيدلية: من شاشاتها.
- التأمين: شاشة التأمين.
- الألوان: متغيرات CSS في أول `assets/style.css` (`--brand`, `--brand-2`).

## إصدار جديد
لو عدّلت أي ملف، غيّر رقم النسخة في `sw.js` (`CACHE = 'hosp-v1.0.1'`) عشان الأجهزة تسحب النسخة الجديدة، وغيّر `version` في `assets/app.js`.
