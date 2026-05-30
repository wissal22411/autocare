// ============================================
//  AutoCare — Email API Client
//  يُستدعى من صفحات الموقع لإرسال الإيميلات
//  عبر خادم Node.js (لا يحتاج Firebase Extensions)
// ============================================

const EMAIL_API = '';  // نفس الخادم — لا تغير هذا

// ===== دالة مساعدة أساسية =====
async function callEmailAPI(endpoint, data) {
  try {
    const response = await fetch(EMAIL_API + '/api/email/' + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (result.success) {
      console.log('📧 Email sent via /api/email/' + endpoint);
    } else {
      console.log('⚠️ Email not sent (' + endpoint + '):', result.error || result.reason);
    }
    return result;
  } catch(err) {
    console.log('❌ Email API error (' + endpoint + '):', err.message);
    return { success: false, error: err.message };
  }
}

// ===== 1. إيميل ترحيب مستخدم جديد =====
async function emailWelcome(to, name) {
  return callEmailAPI('welcome', { to, name });
}

// ===== 2. إيميل موافقة تقني =====
async function emailTechApproved(to, name, speciality) {
  return callEmailAPI('tech-approved', { to, name, speciality });
}

// ===== 3. إيميل رفض تقني =====
async function emailTechRejected(to, name) {
  return callEmailAPI('tech-rejected', { to, name });
}

// ===== 4. إيميل إشعار المشرف بتقني جديد =====
async function emailAdminNewTech(adminEmail, techName, techEmail, speciality, location, experience, message, docFileName) {
  return callEmailAPI('admin-new-tech', {
    adminEmail, techName, techEmail,
    speciality, location, experience, message, docFileName
  });
}

// ===== 5. إيميل تذكير صيانة =====
async function emailMaintenanceReminder(to, userName, carName, maintType, nextDate, daysLeft) {
  return callEmailAPI('maintenance-reminder', {
    to, userName, carName, maintType, nextDate, daysLeft
  });
}

// ===== 6. إيميل إشعار عام =====
async function emailNotify(to, title, message) {
  return callEmailAPI('notify', { to, title, message });
}

// ===== 7. فحص الصيانات المنتهية وإرسال تذكيرات =====
async function checkAndSendMaintenanceReminders(userId, userEmail, userName) {
  if (!userId || !userEmail) return;

  try {
    // جلب كل سجلات الصيانة التي لها nextDate
    const snap = await db.collection('maintenance')
      .where('userId', '==', userId)
      .where('nextDate', '!=', '')
      .get();

    const now = new Date();
    let remindersSent = 0;

    for (const doc of snap.docs) {
      const m = doc.data();
      if (!m.nextDate) continue;

      const nextDate = new Date(m.nextDate);
      const daysLeft = Math.ceil((nextDate - now) / (1000 * 60 * 60 * 24));

      // أرسل تذكير إذا:
      // - انتهت (daysLeft < 0)
      // - بعد 7 أيام أو أقل
      // - بعد 30 يوم (تذكير مبكر)
      const shouldRemind = daysLeft < 0 || daysLeft <= 7 || daysLeft === 30 || daysLeft === 14;

      if (shouldRemind) {
        // تحقق هل أرسلنا تذكير اليوم لهذا السجل
        const lastRemindKey = 'lastRemind_' + doc.id;
        const lastRemind = localStorage.getItem(lastRemindKey);
        const today = now.toISOString().split('T')[0];

        if (lastRemind === today) continue; // لا تكرر في نفس اليوم

        await emailMaintenanceReminder(
          userEmail, userName,
          m.carName || 'سيارتك',
          m.type, m.nextDate, daysLeft
        );

        // أضف إشعار داخلي أيضاً
        await db.collection(COLLECTIONS.NOTIFICATIONS).add({
          userId: userId,
          title: daysLeft < 0 ? '🔴 صيانة منتهية!' : '🔧 تذكير صيانة',
          message: (daysLeft < 0
            ? 'انتهت صيانة ' + m.type + ' لـ ' + (m.carName || 'سيارتك') + ' منذ ' + Math.abs(daysLeft) + ' يوم'
            : 'موعد صيانة ' + m.type + ' لـ ' + (m.carName || 'سيارتك') + ' بعد ' + daysLeft + ' يوم'),
          type: 'maintenance_reminder',
          read: false,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        localStorage.setItem(lastRemindKey, today);
        remindersSent++;
      }
    }

    if (remindersSent > 0) {
      console.log('📧 Sent ' + remindersSent + ' maintenance reminder(s)');
    }
  } catch(err) {
    console.log('⚠️ Maintenance check error:', err.message);
  }
}
