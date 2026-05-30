require('dotenv').config();
const API  = process.env.BREVO_API_KEY;
const FROM = process.env.FROM_EMAIL || 'noreply@autocare.dz';
const NAME = process.env.FROM_NAME  || 'AutoCare';
const URL  = process.env.APP_URL    || 'http://localhost:3000';

if (!API) console.log('⚠️  BREVO_API_KEY مفقود في .env');
else      console.log('✅ Brevo جاهز | ' + FROM);

async function send(to, toName, subject, html) {
  if (!API) return { success: false, reason: 'no_api_key' };
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-key': API },
      body: JSON.stringify({
        sender: { name: NAME, email: FROM },
        to: [{ email: to, name: toName || to }],
        subject,
        htmlContent: wrap(html)
      })
    });
    const d = await r.json();
    if (r.ok) { console.log('📧 → ' + to); return { success: true, messageId: d.messageId }; }
    return { success: false, error: d.message };
  } catch(e) { return { success: false, error: e.message }; }
}

function wrap(body) {
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"/><style>
*{box-sizing:border-box;margin:0;padding:0;}body{font-family:Arial,sans-serif;background:#f0f2f5;direction:rtl;}
.w{max-width:540px;margin:20px auto;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.1);}
.hd{background:linear-gradient(135deg,#1a1a2e,#16213e);padding:24px;text-align:center;}
.logo{font-size:26px;font-weight:900;color:#FF6B00;letter-spacing:3px;}
.bd{background:#fff;padding:28px 24px;}
.ft{background:#f8fafc;padding:14px;text-align:center;font-size:12px;color:#94a3b8;}
h2{color:#1e293b;font-size:19px;margin:0 0 12px;font-weight:800;}p{color:#475569;font-size:14px;line-height:1.8;margin:0 0 10px;}
.btn{display:inline-block;background:#FF6B00;color:#fff!important;padding:12px 28px;border-radius:9px;text-decoration:none;font-weight:700;font-size:14px;margin:10px 0;}
.box{border-radius:10px;padding:14px 18px;margin:12px 0;}
.g{background:#f0fdf4;border:1px solid #bbf7d0;} .y{background:#fefce8;border:1px solid #fef08a;} .r{background:#fef2f2;border:1px solid #fecaca;}
.otp{text-align:center;margin:22px 0;}.otp-box{display:inline-block;background:linear-gradient(135deg,#1a1a2e,#0f3460);border:2px solid #FF6B00;border-radius:12px;padding:18px 32px;}
.otp-num{font-size:38px;font-weight:900;color:#FF6B00;letter-spacing:12px;font-family:monospace;}
.otp-exp{font-size:11px;color:rgba(255,255,255,.4);margin-top:6px;}
</style></head><body><div class="w">
<div class="hd"><div class="logo">🔧 AutoCare</div></div>
<div class="bd">${body}</div>
<div class="ft">© ${new Date().getFullYear()} AutoCare — منصة الصيانة الذكية | هذا إيميل تلقائي</div>
</div></body></html>`;
}

async function sendVerificationCode(to, name, code) {
  return send(to, name, '🔐 كود التحقق: ' + code, `
    <h2>مرحباً ${name}! 👋</h2><p>كود التحقق لإنشاء حسابك:</p>
    <div class="otp"><div class="otp-box"><div class="otp-num">${code}</div><div class="otp-exp">⏰ صالح 10 دقائق</div></div></div>
    <div class="box y"><p style="margin:0;font-size:13px;color:#854d0e">⚠️ لا تشارك هذا الكود مع أحد.</p></div>`);
}

async function sendWelcomeEmail(to, name) {
  return send(to, name, '🎉 مرحباً بك في AutoCare!', `
    <h2>مرحباً ${name}! 🎉</h2><p>تم إنشاء حسابك بنجاح.</p>
    <div class="box g"><p style="margin:0;color:#166534;font-weight:700">✅ حسابك جاهز</p></div>
    <p>🚗 أضف سياراتك | 🔧 تتبع الصيانة | 🔍 ابحث عن تقنيين</p>
    <div style="text-align:center"><a href="${URL}" class="btn">🚀 ابدأ الآن</a></div>`);
}

async function sendTechApprovalEmail(to, name, speciality) {
  return send(to, name, '✅ تمت الموافقة على حسابك', `
    <h2>مرحباً ${name}! 🎉</h2>
    <div class="box g"><p style="margin:0;color:#166534;font-weight:700">✅ تمت الموافقة على حسابك كتقني معتمد — ${speciality||'عام'}</p></div>
    <div style="text-align:center"><a href="${URL}" class="btn">👨‍🔧 سجّل دخولك</a></div>`);
}

async function sendTechRejectionEmail(to, name) {
  return send(to, name, 'بخصوص طلبك في AutoCare', `
    <h2>مرحباً ${name}</h2>
    <div class="box r"><p style="margin:0;color:#dc2626;font-weight:700">❌ لم يتم قبول طلبك في الوقت الحالي</p></div>
    <p>يمكن إعادة التقديم مع وثائق أوضح.</p>`);
}

async function sendAdminNewTechEmail(adminEmail, techName, techEmail, speciality, location, experience, message, docFileName) {
  return send(adminEmail, 'المشرف', '👨‍🔧 طلب تقني: ' + techName, `
    <h2>طلب تقني جديد يحتاج مراجعتك</h2>
    <p>الاسم: <strong>${techName}</strong> | البريد: ${techEmail}<br/>
    التخصص: ${speciality} | الموقع: ${location||'—'}<br/>
    الوثيقة: ${docFileName||'لم يرفق'}</p>
    ${message ? `<p>رسالته: <em>"${message}"</em></p>` : ''}
    <div style="text-align:center"><a href="${URL}/pages/admin-dashboard.html" class="btn">⚙️ مراجعة الطلب</a></div>`);
}

async function sendMaintenanceReminderEmail(to, userName, carName, maintType, nextDate, daysLeft) {
  const exp=daysLeft<0, soon=!exp&&daysLeft<=7;
  const icon=exp?'🔴':soon?'🟡':'🔵';
  const subject=exp?`🔴 صيانة ${carName} منتهية!`:soon?`🟡 صيانة ${carName} بعد ${daysLeft} أيام`:`🔵 تذكير صيانة: ${maintType}`;
  return send(to, userName, subject, `
    <h2>${icon} تذكير صيانة السيارة</h2>
    <p>مرحباً <strong>${userName}</strong>,</p>
    <p>${exp?`صيانة <strong>${maintType}</strong> لـ <strong>${carName}</strong> انتهت منذ <strong>${Math.abs(daysLeft)} يوم</strong>!`:
    soon?`موعد صيانة <strong>${maintType}</strong> لـ <strong>${carName}</strong> بعد <strong>${daysLeft} أيام</strong>`:
    `تذكير: صيانة <strong>${maintType}</strong> لـ <strong>${carName}</strong> بتاريخ ${nextDate}`}</p>
    ${exp||soon?`<div style="text-align:center"><a href="${URL}/pages/user-dashboard.html" class="btn">🔍 ابحث عن تقني</a></div>`:''}`);
}

async function testConnection() {
  if (!API) return { ok: false, reason: 'BREVO_API_KEY not set' };
  try {
    const r = await fetch('https://api.brevo.com/v3/account', { headers: { 'api-key': API } });
    const d = await r.json();
    if (r.ok) return { ok: true, email: d.email, plan: d.plan?.[0]?.type };
    return { ok: false, reason: d.message };
  } catch(e) { return { ok: false, reason: e.message }; }
}

module.exports = { sendVerificationCode, sendWelcomeEmail, sendTechApprovalEmail, sendTechRejectionEmail, sendAdminNewTechEmail, sendMaintenanceReminderEmail, testConnection };