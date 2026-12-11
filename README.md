# PYRAMID APP — io

منصة عرض تطبيقات أندرويد. الموقع ثابت (HTML/CSS/JS) ومستضاف على GitHub Pages:

https://pyramid-apps.github.io/io/

## الملفات

| ملف | الوظيفة |
| --- | --- |
| `index.html` | الصفحة الرئيسية: بحث، تصنيفات، مميز، أحدث التطبيقات |
| `app.html` | صفحة تفاصيل تطبيق (`app.html?id=<id>`) مع أزرار التحميل |
| `about.html` | صفحة «عن الموقع»: نبذة عن المنصة وكل روابط التواصل |
| `more.html` | تحويل قديم إلى `about.html` |
| `apps.json` | بيانات كل التطبيقات والتصنيفات — المصدر الوحيد للمحتوى |
| `style.css` | التصميم (RTL، خلفية بيضاء، لمسات بنفسجية) |
| `main.js` | قراءة `apps.json` وبناء الواجهة وأزرار التحميل |
| `logo.svg` / `favicon.svg` | الشعار |

## إضافة تطبيق

أضف كائنًا جديدًا داخل `apps` في `apps.json`:

```json
{
  "id": "my-app",
  "name": "اسم التطبيق",
  "developer": "اسم المطور",
  "category": "tools",
  "icon": "https://example.com/icon.png",
  "description": "وصف التطبيق.",
  "version": "1.0.0",
  "size": "12 MB",
  "updated": "2026-12-11",
  "featured": true,
  "published": true,
  "screenshots": ["https://example.com/s1.png"],
  "source_url": "https://example.com/app",
  "sources": [
    { "name": "Google Play", "url": "https://play.google.com/store/apps/details?id=...", "primary": true, "order": 1 },
    { "name": "APKPure", "url": "https://apkpure.com/...", "order": 2 }
  ]
}
```

- `id` لازم يكون فريد (حروف إنجليزية صغيرة وأرقام وشرطات) لأنه بيستخدم في رابط صفحة التفاصيل.
- كل عنصر في `sources` = زر تحميل واحد. الأزرار بتتولد تلقائيًا من عدد المصادر، مفيش أزرار ثابتة في الكود.
- `primary: true` بيخلي الزر هو الأساسي (لون بنفسجي). لو مفيش مصدر أساسي، أول مصدر بياخد الدور.
- `order` بيتحكم في ترتيب الأزرار.
- `published: false` بيخفي التطبيق من الموقع بدون حذف بياناته.
- `featured: true` بيحطه في قسم «التطبيقات المميزة».
- التصنيفات موجودة في `categories` في نفس الملف.

## الأمان

- مفيش أي توكن أو مفتاح داخل ملفات الموقع.
- الموقع للقراءة فقط: كل التعديلات بتتعمل على `apps.json` عن طريق صاحب الحساب.

## الترخيص

كل التطبيقات المعروضة ملك لأصحابها، وتُنشر بموافقة مالكها فقط.

> ملاحظة: لما تعدّل `style.css` أو `main.js`، زوّد رقم النسخة في الروابط جوه صفحات HTML (`style.css?v=2` → `?v=3`) عشان المتصفح ما يعرضش نسخة قديمة من الكاش.
