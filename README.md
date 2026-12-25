# LibrairiePro

نظام إدارة متكامل للمكتبات ومراكز الخدمات المتعددة — إصدار تجاري احترافي.

## المميزات

- **نقاط البيع (POS)** — واجهة سريعة، دعم قارئ الباركود، طرق دفع متعددة
- **المخزون والمستودعات** — دعم عدة مستودعات، تتبع دقيق
- **المحاسبة العامة (SCF)** — مطابقة للنظام المحاسبي الجزائري
- **الفواتير والطباعة** — حرارية 80mm + A4 رسمية + وصولات تسليم
- **المشتريات والموردون** — أوامر شراء، استلام جزئي، مرتجعات
- **المرتجعات** — حماية كاملة من التلاعب
- **العملاء والديون** — كشوف حساب تفصيلية
- **التقارير** — مبيعات، مخزون، أرباح، ميزانية، حساب النتيجة
- **الزكاة** — حساب النصاب والزكاة المستحقة
- **نظام تراخيص** — توقيع RSA + handshake مع خادم التحقق

## التقنيات

| المكون | التقنية |
|--------|---------|
| Backend | Spring Boot 3.4 + PostgreSQL 18 + Flyway |
| Frontend | HTML5 + CSS3 + Vanilla JS |
| Desktop | .NET 8 + WebView2 |
| JRE | Eclipse Temurin 21 |
| Service | WinSW v2.12 |

## المتطلبات

- **نظام التشغيل:** Windows 10 أو 11 (64-bit)
- **الذاكرة:** 4 GB RAM أو أكثر
- **القرص:** 3 GB مساحة حرة
- **الشبكة:** LAN (للعملاء المتعددين) — لا يحتاج إنترنت

## التثبيت السريع

### للخادم (حاسوب المالك)

1. شغّل `LibrairiePro-Setup-Full-1.0.1.exe` كمسؤول
2. اتبع المعالج (3-5 دقائق)
3. افتح `http://localhost:9090`
4. **بيانات الدخول الأولية** تُولّد تلقائياً عند أول تشغيل:
   - اسم المستخدم: `admin`
   - كلمة المرور: في الملف `%USERPROFILE%\.librairiepro\admin-password.txt`
5. **ستُجبَر على تغيير كلمة المرور** عند أول دخول
6. بعد التغيير، احذف الملف `admin-password.txt`

### للعملاء (حواسيب البيع)

1. انسخ مجلد `client/` إلى حاسوب البيع
2. عدّل `client-config.json` → ضع IP حاسوب المالك
3. شغّل `create-shortcut.ps1` مرة واحدة
4. استخدم أيقونة سطح المكتب

## البناء من المصدر

```powershell
.\scripts\generate-env.ps1     # توليد .env (JWT + DB password)
.\scripts\build.ps1            # بناء الـ backend
.\scripts\run-with-env.ps1     # تشغيل في وضع التطوير
```

## الدعم الفني

**EL GOLEA DEV**
- 📞 **00213542562194**
- 📍 المنيعة، الجزائر 🇩🇿
- 🌐 https://elgoleadev.com

---

© 2026 EL GOLEA DEV. All rights reserved.

---

> Source uploaded 2026-12-25 from the owner PC (`D:\App\DevAdminPanel\LibrairiePro`), code only: build output, installers and secrets excluded; literal credentials in installer scripts and PIN constants redacted in this copy (originals on the PC unchanged). Clean-clone build not yet verified.
