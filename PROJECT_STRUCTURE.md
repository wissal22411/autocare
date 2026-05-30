# 🗂️ هيكل مشروع AutoCare الكامل

```
autocare/
│
├── 📄 server.js              ← خادم Node.js
├── 📄 package.json           ← تبعيات المشروع
├── 📄 firestore.rules        ← قواعد أمان Firestore
├── 📄 FIREBASE_SETUP.md      ← دليل الربط بـ Firebase
│
└── 📁 public/
    │
    ├── 📄 index.html          ← صفحة تسجيل الدخول / التسجيل
    │
    ├── 📁 css/
    │   ├── global.css         ← نظام التصميم العام
    │   ├── auth.css           ← أنماط صفحة الدخول
    │   ├── dashboard.css      ← أنماط لوحات التحكم
    │   └── messages.css       ← أنماط نظام المراسلة
    │
    ├── 📁 js/
    │   ├── firebase-config.js ← إعداد Firebase + مساعدات
    │   ├── auth.js            ← منطق الدخول والتسجيل
    │   ├── dashboard.js       ← أدوات مشتركة للوحات
    │   ├── user-dashboard.js  ← منطق لوحة المستخدم
    │   ├── tech-dashboard.js  ← منطق لوحة التقني
    │   ├── admin-dashboard.js ← منطق لوحة الإدارة
    │   └── messages.js        ← نظام المراسلة الفوري
    │
    └── 📁 pages/
        ├── user-dashboard.html  ← لوحة المستخدم
        ├── tech-dashboard.html  ← لوحة التقني
        ├── admin-dashboard.html ← لوحة الإدارة
        ├── messages.html        ← نظام الرسائل
        └── seed-data.html       ← أداة بيانات تجريبية
```

---

## 🔥 مجموعات Firestore (Collections)

```
users/
  {uid}/
    name, email, phone, role, banned, createdAt

technicians/
  {uid}/
    uid, name, email, phone, speciality, location
    rating, ratingsCount, verified, createdAt

requests/
  {id}/
    userId, userName, technicianId, technicianName
    vehicle, description, status, createdAt

services/
  {id}/
    technicianId, name, price, description, createdAt

ratings/
  {id}/
    userId, userName, technicianId, rating, comment, createdAt

notifications/
  {id}/
    userId, title, message, type, read, createdAt

posts/
  {id}/
    authorId, authorName, content, imageUrl
    likes, commentsCount, createdAt
  {id}/likes/{userId}/      ← subcollection

comments/
  {id}/
    postId, authorId, authorName, content, createdAt

conversations/
  {convId}/                 ← convId = sorted(uid1+uid2)
    participants[], lastMessage, lastMessageAt
  {convId}/messages/{id}/
    text, senderId, receiverId, read, createdAt

verifications/
  {id}/
    technicianId, documents[], status, createdAt
```

---

## 👤 أدوار المستخدمين (Roles)

| الدور | الوصول |
|-------|--------|
| `user` | بحث تقنيين، إرسال طلبات، منشورات، تقييمات |
| `technician` | إدارة طلبات، إضافة خدمات، عرض تقييمات |
| `admin` | إدارة كاملة للنظام |
