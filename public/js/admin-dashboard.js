// ======// ============================================
//  AutoCare — Admin Dashboard (Complete)
//  FIX: التحقق من التقنيين يعمل صح
// ============================================

var allUsers = [], allTechs = [];

async function initDashboard(user) {
  document.getElementById('sideAvatar').textContent = getInitials(user.name || 'A');
  document.getElementById('sideName').textContent = user.name || 'مشرف';
  document.getElementById('sideEmail').textContent = user.email || '';
  await Promise.all([loadStats(), loadDashPending(), loadDashUsers()]);
}

async function loadPageData(page) {
  if (page === 'users')        await loadUsers();
  else if (page === 'technicians')   await loadTechnicians();
  else if (page === 'verification')  await loadVerification();
  else if (page === 'monitoring')    await loadMonitoring();
}

// ══════════════════════════════════════
//  STATS
// ══════════════════════════════════════
async function loadStats() {
  try {
    // مستخدمون عاديون
    db.collection(COLLECTIONS.USERS).where('role','==','user')
      .onSnapshot(s => document.getElementById('stUsers').textContent = s.size);

    // تقنيون معتمدون
    db.collection(COLLECTIONS.TECHNICIANS).where('verified','==',true)
      .onSnapshot(s => document.getElementById('stTechs').textContent = s.size);

    // طلبات التحقق المعلقة — FIX: نبحث في technicians فقط
    db.collection(COLLECTIONS.TECHNICIANS).where('verified','==',false)
      .onSnapshot(s => {
        var n = s.size;
        document.getElementById('stPending').textContent = n;
        var badge = document.getElementById('verBadge');
        var dot = document.getElementById('verDot');
        if (n > 0) {
          if (badge) { badge.textContent = n; badge.style.display = 'inline-flex'; }
          if (dot) dot.style.display = 'block';
        } else {
          if (badge) badge.style.display = 'none';
          if (dot) dot.style.display = 'none';
        }
      });

    // المنشورات
    db.collection(COLLECTIONS.POSTS)
      .onSnapshot(s => document.getElementById('stPosts').textContent = s.size);
  } catch(e) { console.log('stats error:', e.message); }
}

// ══════════════════════════════════════
//  DASHBOARD WIDGETS
// ══════════════════════════════════════
async function loadDashPending() {
  var el = document.getElementById('dashPending'); if (!el) return;
  try {
    // FIX: بدون orderBy لتجنب index error
    var snap = await db.collection(COLLECTIONS.TECHNICIANS).where('verified','==',false).limit(5).get();
    if (!snap.size) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">✅</div><p>لا توجد طلبات معلقة</p></div>';
      return;
    }
    el.innerHTML = snap.docs.map(d => {
      var t = { id: d.id, ...d.data() };
      return `<div style="display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;border:1px solid var(--border-card);margin-bottom:8px">
        <div class="avatar" style="background:linear-gradient(135deg,#FF6B00,#cc5500)">${getInitials(t.name||'ت')}</div>
        <div style="flex:1">
          <div style="font-size:13px;font-weight:700">${t.name||'—'}</div>
          <div style="font-size:11px;color:var(--text-muted)">${t.speciality||'—'} | ${t.email||'—'}</div>
        </div>
        <button class="btn-success" style="font-size:11px;padding:5px 10px" onclick="quickApprove('${t.id}','${(t.name||'').replace(/'/g,"\\'")}','${t.email||''}','${t.speciality||''}')">✅ قبول</button>
        <button class="btn-danger" style="font-size:11px;padding:5px 10px" onclick="quickReject('${t.id}','${(t.name||'').replace(/'/g,"\\'")}','${t.email||''}')">❌ رفض</button>
      </div>`;
    }).join('');
  } catch(e) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>خطأ: ${e.message}</p></div>`;
  }
}

async function loadDashUsers() {
  var el = document.getElementById('dashUsers'); if (!el) return;
  try {
    var snap = await db.collection(COLLECTIONS.USERS).limit(5).get();
    if (!snap.size) { el.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><p>لا يوجد مستخدمون</p></div>'; return; }
    var users = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    el.innerHTML = users.map(u => `
      <div style="display:flex;align-items:center;gap:10px;padding:9px;border-radius:9px;border:1px solid var(--border-card);margin-bottom:7px">
        <div class="avatar">${getInitials(u.name||u.email||'م')}</div>
        <div style="flex:1"><div style="font-size:13px;font-weight:700">${u.name||'—'}</div><div style="font-size:11px;color:var(--text-muted)">${u.email||'—'}</div></div>
        <span class="badge ${u.role==='admin'?'badge-warning':u.role==='technician'?'badge-info':'badge-success'}">${u.role==='admin'?'👑 أدمن':u.role==='technician'?'👨‍🔧 تقني':'👤 مستخدم'}</span>
      </div>`).join('');
  } catch(e) { el.innerHTML = `<p style="color:var(--danger);font-size:12px">${e.message}</p>`; }
}

// ══════════════════════════════════════
//  USERS PAGE
// ══════════════════════════════════════
async function loadUsers() {
  var tbody = document.getElementById('usersTable');
  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px"><div class="spinner"></div></td></tr>';
  try {
    var snap = await db.collection(COLLECTIONS.USERS).get();
    allUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderUsersTable(allUsers);
  } catch(e) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--danger);padding:20px">${e.message}</td></tr>`;
  }
}

function renderUsersTable(users) {
  var tbody = document.getElementById('usersTable');
  if (!users.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted)">لا يوجد مستخدمون</td></tr>';
    return;
  }
  tbody.innerHTML = users.map(u => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:8px"><div class="avatar" style="width:32px;height:32px;font-size:11px">${getInitials(u.name||u.email||'م')}</div><span style="font-weight:600">${u.name||'—'}</span></div></td>
      <td style="font-size:12px">${u.email||'—'}</td>
      <td style="font-size:12px">${u.phone||'—'}</td>
      <td><span class="badge ${u.role==='admin'?'badge-warning':u.role==='technician'?'badge-info':'badge-success'}">${u.role==='admin'?'👑 أدمن':u.role==='technician'?'👨‍🔧 تقني':'👤 مستخدم'}</span></td>
      <td><span class="badge ${u.banned?'badge-danger':'badge-success'}">${u.banned?'محظور':'نشط'}</span></td>
      <td>
        <div style="display:flex;gap:5px">
          ${u.banned
            ? `<button class="btn-success" style="padding:5px 10px;font-size:11px" onclick="unbanUser('${u.id}')">✅ رفع الحظر</button>`
            : (u.role !== 'admin' ? `<button class="btn-danger" style="padding:5px 10px;font-size:11px" onclick="banUser('${u.id}')">🚫 حظر</button>` : '')}
          ${u.role !== 'admin' ? `<button class="btn-icon" style="font-size:11px" onclick="deleteUser('${u.id}','${(u.name||'').replace(/'/g,"\\'")}')">🗑️ حذف</button>` : ''}
        </div>
      </td>
    </tr>`).join('');
}

function filterUsers() {
  var q = document.getElementById('userSearch').value.toLowerCase();
  if (!q) { renderUsersTable(allUsers); return; }
  renderUsersTable(allUsers.filter(u =>
    (u.name||'').toLowerCase().includes(q) ||
    (u.email||'').toLowerCase().includes(q) ||
    (u.phone||'').includes(q)
  ));
}

async function banUser(uid) {
  if (!confirm('حظر هذا المستخدم؟')) return;
  await db.collection(COLLECTIONS.USERS).doc(uid).update({ banned: true });
  showToast('تم الحظر 🚫', 'info'); await loadUsers();
}

async function unbanUser(uid) {
  await db.collection(COLLECTIONS.USERS).doc(uid).update({ banned: false });
  showToast('تم رفع الحظر ✅', 'success'); await loadUsers();
}

async function deleteUser(uid, name) {
  if (!confirm('حذف المستخدم "' + name + '" نهائياً؟')) return;
  try {
    // حذف من Firestore
    await db.collection(COLLECTIONS.USERS).doc(uid).delete();

    // حذف من Firebase Auth عبر Node.js API
    try {
      await fetch('/api/admin/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid })
      });
    } catch(e) { console.log('Auth delete via API failed:', e.message); }

    showToast('تم الحذف 🗑️', 'info');
    await loadUsers();
  } catch(e) { showToast('خطأ: ' + e.message, 'error'); }
}

// ══════════════════════════════════════
//  TECHNICIANS PAGE
// ══════════════════════════════════════
async function loadTechnicians() {
  var el = document.getElementById('techsGrid');
  el.innerHTML = '<div class="spinner"></div>';
  try {
    var snap = await db.collection(COLLECTIONS.TECHNICIANS).where('verified','==',true).get();
    if (!snap.size) {
      el.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">👨‍🔧</div><p>لا يوجد تقنيون معتمدون بعد</p></div>';
      return;
    }
    el.innerHTML = snap.docs.map(d => {
      var t = { id: d.id, ...d.data() };
      return `<div class="tech-card">
        <div class="tech-card-header">
          <div class="tech-avatar">${getInitials(t.name||'ت')}</div>
          <div class="tech-info">
            <h3>${t.name||'—'}</h3>
            <div class="specialty">🔧 ${t.speciality||'عام'}</div>
            <div class="location">📍 ${t.location||'—'} | 📞 ${t.phone||'—'}</div>
          </div>
          <span class="badge badge-success" style="align-self:flex-start;font-size:9px">✅ موثق</span>
        </div>
        <div class="tech-stats">
          <div class="tech-stat"><div class="val">${t.rating ? t.rating.toFixed(1)+'⭐' : '—'}</div><div class="lbl">التقييم</div></div>
          <div class="tech-stat"><div class="val">${t.ratingsCount||0}</div><div class="lbl">تقييمات</div></div>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn-danger" style="flex:1;padding:7px;font-size:12px" onclick="revokeTech('${t.id}','${(t.name||'').replace(/'/g,"\\'")}')">❌ إلغاء التوثيق</button>
          <button class="btn-icon" onclick="deleteTech('${t.id}','${(t.name||'').replace(/'/g,"\\'")}','${t.email||''}')">🗑️</button>
        </div>
      </div>`;
    }).join('');
  } catch(e) {
    el.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">⚠️</div><p>خطأ: ${e.message}</p></div>`;
  }
}

async function revokeTech(uid, name) {
  if (!confirm('إلغاء توثيق التقني "' + name + '"؟')) return;
  await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).update({ verified: false });
  showToast('تم إلغاء التوثيق', 'info');
  await loadTechnicians();
}

async function deleteTech(uid, name, email) {
  if (!confirm('حذف التقني "' + name + '" نهائياً؟')) return;
  try {
    var batch = db.batch();
    batch.delete(db.collection(COLLECTIONS.TECHNICIANS).doc(uid));
    batch.delete(db.collection(COLLECTIONS.USERS).doc(uid));
    await batch.commit();
    // حذف من Auth
    try { await fetch('/api/admin/delete-user', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ uid }) }); } catch(e2) {}
    showToast('تم الحذف 🗑️', 'info');
    await loadTechnicians();
  } catch(e) { showToast('خطأ: ' + e.message, 'error'); }
}

// ══════════════════════════════════════
//  VERIFICATION — FIX COMPLETE
// ══════════════════════════════════════
async function loadVerification() {
  var el = document.getElementById('verificationList');
  el.innerHTML = '<div class="spinner"></div>';
  try {
    // البحث في technicians حيث verified = false
    var snap = await db.collection(COLLECTIONS.TECHNICIANS).where('verified','==',false).get();

    if (snap.empty) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">✅</div>
          <p style="font-size:15px;font-weight:700;color:var(--success);margin-bottom:6px">لا توجد طلبات تحقق معلقة</p>
          <p>كل التقنيين تم التحقق منهم</p>
        </div>`;
      return;
    }

    el.innerHTML = snap.docs.map(d => {
      var t = { id: d.id, ...d.data() };
      var expMap = {'1':'أقل من سنة','2':'1-3 سنوات','5':'3-5 سنوات','10':'5-10 سنوات','15':'+10 سنوات'};
      return `
        <div class="card" style="margin-bottom:14px;border-color:rgba(255,165,2,0.3)">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:14px">

            <!-- معلومات التقني -->
            <div style="display:flex;gap:14px;align-items:flex-start">
              <div class="tech-avatar" style="width:54px;height:54px;font-size:20px;flex-shrink:0">${getInitials(t.name||'ت')}</div>
              <div>
                <div style="font-size:17px;font-weight:900;margin-bottom:4px">${t.name||'—'}</div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
                  <span class="badge badge-info">🔧 ${t.speciality||'غير محدد'}</span>
                  ${t.experience ? `<span class="badge badge-primary">⏱️ ${expMap[t.experience]||t.experience}</span>` : ''}
                  ${t.location ? `<span class="badge badge-warning">📍 ${t.location}</span>` : ''}
                </div>
                <div style="font-size:12px;color:var(--text-muted);line-height:1.8">
                  📧 ${t.email||'—'}<br/>
                  📞 ${t.phone||'لم يُضف'}<br/>
                  📅 ${formatDate(t.createdAt)}
                </div>
                ${t.message ? `
                  <div style="margin-top:8px;padding:9px 12px;background:rgba(84,160,255,0.08);border:1px solid rgba(84,160,255,0.2);border-radius:8px;font-size:12px;color:var(--info)">
                    💬 <strong>رسالة التقني:</strong> ${t.message}
                  </div>` : ''}
              </div>
            </div>

            <!-- الوثيقة والأزرار -->
            <div style="display:flex;flex-direction:column;gap:9px;min-width:180px">
              ${t.docFileName ? `
                <div style="padding:10px 13px;background:rgba(255,107,0,0.08);border:1px solid rgba(255,107,0,0.25);border-radius:9px;font-size:12px">
                  <div style="font-weight:700;color:var(--primary);margin-bottom:3px">📎 الوثيقة المرفوعة:</div>
                  <div style="color:var(--text-secondary)">${t.docFileName}</div>
                </div>` :
                `<div style="padding:10px 13px;background:rgba(255,71,87,0.08);border:1px solid rgba(255,71,87,0.2);border-radius:9px;font-size:12px;color:var(--danger)">
                  ⚠️ لم يرفق وثيقة إثبات
                </div>`}

              <button class="btn-success" onclick="approveTech('${t.id}','${(t.name||'').replace(/'/g,"\\'")}','${t.email||''}','${t.speciality||''}')">
                ✅ قبول وتوثيق
              </button>
              <button class="btn-danger" onclick="rejectTech('${t.id}','${(t.name||'').replace(/'/g,"\\'")}','${t.email||''}')">
                ❌ رفض وحذف
              </button>
              <button class="btn-secondary" onclick="viewTechDetail('${t.id}')" style="font-size:12px;padding:7px">
                👁 عرض التفاصيل
              </button>
            </div>
          </div>
        </div>`;
    }).join('');

  } catch(e) {
    el.innerHTML = `
      <div style="padding:20px;background:rgba(255,71,87,0.1);border:1px solid rgba(255,71,87,0.3);border-radius:12px;color:var(--danger)">
        <strong>❌ خطأ في تحميل الطلبات:</strong><br/>
        ${e.message}<br/><br/>
        <strong>الحل:</strong> تأكد من تطبيق Firestore Rules الجديدة في Firebase Console
      </div>`;
  }
}

// قبول تقني
async function approveTech(uid, name, email, speciality) {
  if (!confirm('قبول وتوثيق التقني "' + name + '"؟')) return;
  try {
    // 1. تحديث في technicians (المصدر الأساسي لـ verified)
    await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).update({ verified: true });

    // 2. تحديث في users (مزامنة)
    await db.collection(COLLECTIONS.USERS).doc(uid).update({ verified: true, role: 'technician' });

    // 3. إشعار للتقني
    await db.collection(COLLECTIONS.NOTIFICATIONS).add({
      userId: uid,
      title: '✅ تمت الموافقة على حسابك!',
      message: 'مرحباً ' + name + '! تم قبول حسابك كتقني معتمد في AutoCare. يمكنك الآن تسجيل الدخول.',
      type: 'accepted',
      read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // 4. إيميل موافقة
    fetch('/api/email/tech-approved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: email, name, speciality })
    }).catch(() => {});

    showToast('تم قبول التقني ✅', 'success');
    await Promise.all([loadVerification(), loadStats(), loadDashPending()]);
  } catch(e) { showToast('خطأ: ' + e.message, 'error'); }
}

// رفض تقني
async function rejectTech(uid, name, email) {
  if (!confirm('رفض وحذف طلب التقني "' + name + '"؟\nسيتم حذف حسابه نهائياً.')) return;
  try {
    // 1. حذف من technicians
    await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).delete();

    // 2. حذف من users
    await db.collection(COLLECTIONS.USERS).doc(uid).delete();

    // 3. حذف من Firebase Auth
    try {
      await fetch('/api/admin/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid })
      });
    } catch(e2) { console.log('Auth delete failed:', e2.message); }

    // 4. إيميل رفض
    fetch('/api/email/tech-rejected', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: email, name })
    }).catch(() => {});

    showToast('تم رفض الطلب وحذف الحساب', 'info');
    await Promise.all([loadVerification(), loadStats(), loadDashPending()]);
  } catch(e) { showToast('خطأ: ' + e.message, 'error'); }
}

// قبول سريع من الداشبورد
async function quickApprove(uid, name, email, speciality) {
  await approveTech(uid, name, email, speciality);
}
async function quickReject(uid, name, email) {
  await rejectTech(uid, name, email);
}

// عرض تفاصيل التقني
async function viewTechDetail(uid) {
  openModal('techDetailModal');
  var el = document.getElementById('techDetailContent');
  el.innerHTML = '<div class="spinner"></div>';
  try {
    var doc = await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).get();
    var t = doc.data();
    var expMap = {'1':'أقل من سنة','2':'1-3 سنوات','5':'3-5 سنوات','10':'5-10 سنوات','15':'+10 سنوات'};
    el.innerHTML = `
      <div style="text-align:center;margin-bottom:20px">
        <div class="profile-avatar-lg" style="margin:0 auto 12px">${getInitials(t.name||'ت')}</div>
        <h3 style="font-size:18px;font-weight:900">${t.name||'—'}</h3>
        <div style="color:var(--primary);font-size:13px;margin:4px 0">🔧 ${t.speciality||'—'} | ⏱️ ${expMap[t.experience]||t.experience||'—'}</div>
      </div>
      <div style="background:var(--bg-input);border-radius:12px;padding:14px;margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border-subtle);font-size:13px"><span style="color:var(--text-muted)">البريد</span><span>${t.email||'—'}</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border-subtle);font-size:13px"><span style="color:var(--text-muted)">الهاتف</span><span>${t.phone||'—'}</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border-subtle);font-size:13px"><span style="color:var(--text-muted)">الموقع</span><span>${t.location||'—'}</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border-subtle);font-size:13px"><span style="color:var(--text-muted)">الوثيقة</span><span style="color:var(--primary)">${t.docFileName||'لم يرفق'}</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;font-size:13px"><span style="color:var(--text-muted)">تاريخ التسجيل</span><span>${formatDate(t.createdAt)}</span></div>
      </div>
      ${t.message ? `<div style="padding:12px;background:rgba(84,160,255,0.08);border:1px solid rgba(84,160,255,0.2);border-radius:10px;font-size:13px;color:var(--info);margin-bottom:16px"><strong>💬 رسالة التقني:</strong><br/>${t.message}</div>` : ''}
      <div style="display:flex;gap:9px">
        <button class="btn-success" style="flex:1" onclick="approveTech('${uid}','${(t.name||'').replace(/'/g,"\\'")}','${t.email||''}','${t.speciality||''}');closeModal('techDetailModal')">✅ قبول وتوثيق</button>
        <button class="btn-danger" style="flex:1" onclick="rejectTech('${uid}','${(t.name||'').replace(/'/g,"\\'")}','${t.email||''}');closeModal('techDetailModal')">❌ رفض وحذف</button>
      </div>`;
  } catch(e) { el.innerHTML = `<p style="color:var(--danger)">${e.message}</p>`; }
}

// ══════════════════════════════════════
//  MONITORING
// ══════════════════════════════════════
async function loadMonitoring() {
  // Posts
  try {
    var pSnap = await db.collection(COLLECTIONS.POSTS).limit(10).get();
    var pEl = document.getElementById('postsList');
    if (!pSnap.size) { pEl.innerHTML = '<div class="empty-state"><div class="empty-icon">💬</div><p>لا توجد منشورات</p></div>'; }
    else {
      var posts = pSnap.docs.map(d => ({id:d.id,...d.data()}));
      posts.sort((a,b) => (b.createdAt?.toMillis?b.createdAt.toMillis():0) - (a.createdAt?.toMillis?a.createdAt.toMillis():0));
      pEl.innerHTML = posts.map(p => `
        <div style="padding:10px;border-radius:9px;border:1px solid var(--border-card);margin-bottom:7px">
          <div style="display:flex;justify-content:space-between;margin-bottom:5px">
            <strong style="font-size:12px">${p.authorName||'—'}</strong>
            <div style="display:flex;gap:5px;align-items:center">
              <span style="font-size:10px;color:var(--text-muted)">${timeAgo(p.createdAt)}</span>
              <button class="btn-danger" style="padding:3px 7px;font-size:10px" onclick="deletePost('${p.id}')">🗑️</button>
            </div>
          </div>
          <p style="font-size:12px;color:var(--text-secondary);line-height:1.6">${(p.content||'').substring(0,100)}${p.content?.length>100?'...':''}</p>
        </div>`).join('');
    }
  } catch(e) { document.getElementById('postsList').innerHTML = `<p style="color:var(--danger);font-size:12px">${e.message}</p>`; }

  // Comments
  try {
    var cSnap = await db.collection(COLLECTIONS.COMMENTS).limit(10).get();
    var cEl = document.getElementById('commentsList');
    if (!cSnap.size) { cEl.innerHTML = '<div class="empty-state"><div class="empty-icon">💬</div><p>لا توجد تعليقات</p></div>'; }
    else {
      var comments = cSnap.docs.map(d=>({id:d.id,...d.data()}));
      comments.sort((a,b) => (b.createdAt?.toMillis?b.createdAt.toMillis():0) - (a.createdAt?.toMillis?a.createdAt.toMillis():0));
      cEl.innerHTML = comments.map(c => `
        <div style="padding:10px;border-radius:9px;border:1px solid var(--border-card);margin-bottom:7px">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <strong style="font-size:12px">${c.authorName||'—'}</strong>
            <div style="display:flex;gap:5px;align-items:center">
              <span style="font-size:10px;color:var(--text-muted)">${timeAgo(c.createdAt)}</span>
              <button class="btn-danger" style="padding:3px 7px;font-size:10px" onclick="deleteComment('${c.id}')">🗑️</button>
            </div>
          </div>
          <p style="font-size:12px;color:var(--text-secondary)">${(c.content||'').substring(0,80)}${c.content?.length>80?'...':''}</p>
        </div>`).join('');
    }
  } catch(e) { document.getElementById('commentsList').innerHTML = `<p style="color:var(--danger);font-size:12px">${e.message}</p>`; }
}

async function deletePost(id) {
  if (!confirm('حذف هذا المنشور؟')) return;
  await db.collection(COLLECTIONS.POSTS).doc(id).delete();
  showToast('تم الحذف', 'info'); await loadMonitoring();
}
async function deleteComment(id) {
  if (!confirm('حذف هذا التعليق؟')) return;
  await db.collection(COLLECTIONS.COMMENTS).doc(id).delete();
  showToast('تم الحذف', 'info'); await loadMonitoring();
}   