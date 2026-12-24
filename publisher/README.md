# ناشر Tapoot Studio داخل GitHub

ينشر فيديو عبر واجهة TikTok الرسمية (Content Posting API) من GitHub Actions، دون Cloudflare.

## الأسرار (لا توضع في الكود أبداً)
في إعدادات المستودع ← Secrets and variables ← Actions، أضف:
- `TIKTOK_CLIENT_KEY`
- `TIKTOK_CLIENT_SECRET`
- `TIKTOK_REFRESH_TOKEN`

## التشغيل
Actions ← «نشر فيديو Tapoot Studio» ← Run workflow، ثم أدخل مسار الفيديو داخل المستودع وعنوانه.
الخصوصية الافتراضية `SELF_ONLY` (خاص) حتى يجتاز التطبيق مراجعة TikTok وتدقيقه.

## الاختبار المحلي
`node publisher/test.mjs` — ٥ اختبارات دون شبكة ودون مفاتيح حقيقية.

## ملاحظة
قد يجدّد TikTok رمز التحديث عند كل استعمال؛ عندها يجب تحديث سر `TIKTOK_REFRESH_TOKEN` يدوياً قبل التشغيل التالي. لا يُطبع أي سر في السجلات.
