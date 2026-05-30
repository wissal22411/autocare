# 🔥 AutoCare — دليل الربط بـ Firebase خطوة بخطوة

---

## 📋 الخطوة 1: إنشاء مشروع Firebase

1. افتح المتصفح وادخل على: https://console.firebase.google.com
2. اضغط على **"Add project"** / **"إضافة مشروع"**
3. اكتب اسم المشروع: `autocare-dz`
4. اضغط **Continue** → اختر **Enable Google Analytics** (اختياري) → **Create project**
5. انتظر حتى يتم الإنشاء ثم اضغط **Continue**

---

## 📋 الخطوة 2: إضافة تطبيق ويب

1. في صفحة المشروع، اضغط على أيقونة **`</>`** (Web App)
2. اكتب اسم التطبيق: `AutoCare Web`
3. ✅ فعّل **Firebase Hosting** (اختياري)
4. اضغط **Register app**
5. **انسخ** كود `firebaseConfig` الذي يظهر — سيبدو هكذا:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "autocare-dz.firebaseapp.com",
  projectId: "autocare-dz",
  storageBucket: "autocare-dz.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

6. افتح الملف: `public/js/firebase-config.js`
7. **استبدل** القيم الموجودة بقيمك الحقيقية

---

## 📋 الخطوة 3: تفعيل Authentication

1. في القائمة الجانبية: **Build → Authentication**
2. اضغط **Get started**
3. اختر **Email/Password**
4. فعّل **Email/Password** → اضغط **Save**

---

## 📋 الخطوة 4: إنشاء Firestore Database

1. في القائمة الجانبية: **Build → Firestore Database**
2. اضغط **Create database**
3. اختر **Start in test mode** (للتطوير) أو **Production mode**
4. اختر موقع الخادم: `europe-west6` (الأقرب للجزائر)
5. اضغط **Enable**

---

## 📋 الخطوة 5: إعداد قواعد الأمان Firestore Rules

1. في Firestore → اضغط على تبويب **Rules**
2. احذف كل المحتوى الموجود
3. انسخ محتوى ملف `firestore.rules` من المشروع
4. الصقه في المحرر
5. اضغط **Publish**

---

## 📋 الخطوة 6: إنشاء حساب المشرف (Admin)

1. في Firebase Console → **Authentication → Users**
2. اضغط **Add user**
3. أدخل:
   - Email: `admin@autocare.dz`
   - Password: `Admin@2024!` (غيّرها لاحقاً)
4. اضغط **Add user**
5. انسخ الـ **UID** الذي يظهر

الآن أنشئ وثيقة Admin في Firestore:
1. **Firestore → Data → + Start collection**
2. اسم المجموعة: `users`
3. Document ID: الـ UID الذي نسخته
4. أضف الحقول التالية:

| Field | Type | Value |
|-------|------|-------|
| uid | string | (نفس الـ UID) |
| name | string | مشرف النظام |
| email | string | admin@autocare.dz |
| role | string | admin |
| banned | boolean | false |
| createdAt | timestamp | (التاريخ الحالي) |

---

## 📋 الخطوة 7: إعداد هيكل Firestore Collections

المجموعات التي يحتاجها المشروع (تُنشأ تلقائياً عند أول استخدام):

```
📁 users/          — بيانات كل المستخدمين
📁 technicians/    — بيانات التقنيين
📁 requests/       — طلبات الخدمة
📁 services/       — خدمات التقنيين
📁 ratings/        — التقييمات
📁 notifications/  — الإشعارات
📁 posts/          — منشورات المجتمع
📁 comments/       — التعليقات
📁 messages/       — الرسائل
📁 verifications/  — طلبات التوثيق
```

---

## 📋 الخطوة 8: تشغيل المشروع محلياً

```bash
# تثبيت Node.js أولاً من: https://nodejs.org

# في مجلد المشروع:
npm install
npm start

# افتح المتصفح على:
http://localhost:3000
```

---

## 📋 الخطوة 9: نشر المشروع على الإنترنت

### باستخدام Firebase Hosting (مجاني):
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

### أو باستخدام Netlify (أسهل):
1. ادخل على: https://netlify.com
2. اسحب مجلد `public` وأفلته في الموقع
3. ✅ موقعك أونلاين في ثوانٍ!

---

## ⚠️ ملاحظات مهمة

- غيّر `ADMIN_EMAIL` في `firebase-config.js` ليطابق بريدك
- لا تشارك ملف `firebase-config.js` علناً (GitHub)
- في الإنتاج، استخدم **Production rules** وليس Test mode
- فعّل **Firebase App Check** للحماية من الاستخدام غير المشروع
