require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const cron    = require('node-cron');
const mailer  = require('./emailService');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ══ OTP STORE ══════════════════════════════
const otpStore = new Map();
function genOTP() { return String(Math.floor(100000 + Math.random() * 900000)); }

app.post('/api/otp/send', async (req, res) => {
  const { email, name } = req.body;
  if (!email) return res.status(400).json({ success: false, error: 'email required' });
  const ex = otpStore.get(email);
  if (ex && (ex.expiresAt - Date.now()) > 9 * 60 * 1000)
    return res.json({ success: false, error: 'wait_resend', message: 'انتظر دقيقة قبل إعادة الإرسال' });
  const code = genOTP();
  otpStore.set(email, { code, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });
  const result = await mailer.sendVerificationCode(email, name || email, code);
  console.log('🔐 OTP [' + email + '] = ' + code + (result.success ? ' ✅' : ' ⚠️ DEV'));
  res.json({ success: true, devCode: (!result.success && process.env.NODE_ENV !== 'production') ? code : undefined });
});

app.post('/api/otp/verify', (req, res) => {
  const { email, code } = req.body;
  const r = otpStore.get(email);
  if (!r)                     return res.json({ success:false, error:'no_otp',    message:'لا يوجد كود، أرسل جديداً' });
  if (Date.now()>r.expiresAt) { otpStore.delete(email); return res.json({ success:false, error:'expired',  message:'انتهت صلاحية الكود' }); }
  if (r.attempts>=5)          { otpStore.delete(email); return res.json({ success:false, error:'too_many', message:'محاولات كثيرة، أرسل جديداً' }); }
  if (r.code !== code.trim()) { r.attempts++; return res.json({ success:false, error:'wrong_code', message:'الكود خاطئ — ' + (5-r.attempts) + ' محاولات' }); }
  r.verified = true; otpStore.set(email, r);
  res.json({ success: true });
});

// ══ EMAIL API ══════════════════════════════
app.get('/api/email/status',        async (req,res) => res.json(await mailer.testConnection()));
app.post('/api/email/welcome',      async (req,res) => res.json(await mailer.sendWelcomeEmail(req.body.to, req.body.name)));
app.post('/api/email/tech-approved',async (req,res) => res.json(await mailer.sendTechApprovalEmail(req.body.to, req.body.name, req.body.speciality)));
app.post('/api/email/tech-rejected',async (req,res) => res.json(await mailer.sendTechRejectionEmail(req.body.to, req.body.name)));
app.post('/api/email/admin-new-tech',async(req,res) => { const d=req.body; res.json(await mailer.sendAdminNewTechEmail(d.adminEmail,d.techName,d.techEmail,d.speciality,d.location,d.experience,d.message,d.docFileName)); });
app.post('/api/email/maintenance-reminder',async(req,res) => { const d=req.body; res.json(await mailer.sendMaintenanceReminderEmail(d.to,d.userName,d.carName,d.maintType,d.nextDate,parseInt(d.daysLeft))); });

// ══ CRON JOB — يومياً 8 ص ══════════════
async function runCron() {
  console.log('\n⏰ [CRON] ' + new Date().toLocaleString('ar-DZ'));
  // Firebase Admin SDK (اختياري — يعمل فقط مع serviceAccountKey.json)
  try {
    const admin = require('firebase-admin');
    if (!admin.apps.length) {
      const sa = require('./serviceAccountKey.json');
      admin.initializeApp({ credential: admin.credential.cert(sa) });
    }
    const db = admin.firestore();
    const now = new Date(), today = now.toISOString().split('T')[0];
    const snap = await db.collection('maintenance').where('nextDate','!=','').get();
    let sent = 0;
    for (const doc of snap.docs) {
      const m = doc.data();
      if (!m.nextDate || !m.userEmail) continue;
      const daysLeft = Math.ceil((new Date(m.nextDate) - now) / 86400000);
      if (![-3,-1,0,1,3,7,14,30].includes(daysLeft)) continue;
      if ((m.lastReminderSent||'') === today) continue;
      const r = await mailer.sendMaintenanceReminderEmail(m.userEmail,m.userName||'عزيزي',m.carName||'سيارتك',m.type,m.nextDate,daysLeft);
      if (r.success) { await doc.ref.update({ lastReminderSent: today }); sent++; }
    }
    console.log('  ✅ تذكيرات مُرسَلة: ' + sent + '\n');
  } catch(e) {
    if (e.code !== 'MODULE_NOT_FOUND') console.error('  Cron error:', e.message);
  }
}
cron.schedule('0 8 * * *', runCron, { timezone: 'Africa/Algiers' });
app.post('/api/cron/run', async (req,res) => { await runCron(); res.json({ success:true }); });

// ══ PAGES ══════════════════════════════════
app.get('/', (req,res) => res.sendFile(path.join(__dirname,'public','index.html')));
app.get('/pages/:file', (req,res) => res.sendFile(path.join(__dirname,'public','pages',req.params.file), err => { if(err) res.redirect('/'); }));
app.use((req,res) => res.redirect('/'));

app.listen(PORT, () => {
  console.log('\n' + '═'.repeat(50));
  console.log('  🔧 AutoCare Server v3.0');
  console.log('  🌐 http://localhost:' + PORT);
  console.log('  📧 Email: Brevo API');
  console.log('  ⏰ Cron: كل يوم 8:00 ص');
  console.log('═'.repeat(50) + '\n');
});
