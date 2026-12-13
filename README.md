# BLACK SHARK

منصة عربية RTL لعرض التطبيقات والأدوات والبرمجيات التقنية.
كل تطبيق له صفحة مستقلة فيها الوصف وبياناته وروابط التحميل من كل مصادره،
وعدد أزرار التحميل بيتحدد من عدد المصادر المضافة للتطبيق.

- الموقع: https://black-shark-eg.github.io/io/

## الملفات
- `index.html` الرئيسية (هيرو، بحث، أحدث التطبيقات، الأقسام)
- `category.html` صفحة الأقسام (`?c=<id>`)
- `app.html` صفحة التطبيق (`?id=<id>`)
- `about.html` عن الموقع والروابط
- `style.css` التصميم
- `main.js` قراءة `apps.json` وبناء الصفحات
- `apps.json` بيانات الموقع والتصنيفات والتطبيقات

## إضافة تطبيق
أضف كائنًا داخل `apps` في `apps.json`:

```json
{
  "id": "app-id",
  "name": "اسم التطبيق",
  "developer": "المطور",
  "category": "security",
  "version": "1.0.0",
  "size": "12 MB",
  "updated": "2026-12-13",
  "description": "الوصف",
  "icon": "https://.../icon.png",
  "cover": "https://.../cover.png",
  "screenshots": [],
  "source_url": "https://...",
  "sources": [
    { "name": "GitHub", "url": "https://...", "primary": true, "order": 1 }
  ]
}
```

`icon` و`cover` و`screenshots` اختيارية. لو مفيش صورة، الكارت بيعرض حرف اسم التطبيق على خلفية متدرجة.

<!-- build-check 2026-12-13T20:35:49Z -->
