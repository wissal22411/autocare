// AutoCare — Tech Dashboard (Fixed: profile edit + messages)
async function initDashboard(user) {
  const name = user.name || user.email?.split('@')[0] || 'تقني';
  document.getElementById('sideAvatar').textContent = getInitials(name);
  document.getElementById('sideName').textContent = name;
  document.getElementById('sideEmail').textContent = user.email || '';
  document.getElementById('wName').textContent = name.split(' ')[0];
  try {
    const techDoc = await db.collection(COLLECTIONS.TECHNICIANS).doc(user.uid).get();
    if (techDoc.exists) {
      const t = techDoc.data();
      const b = document.getElementById('verBadge');
      if (b) { b.textContent = t.verified ? '✅ موثق' : '⏳ قيد التحقق'; b.style.background = t.verified ? 'var(--success)' : 'var(--warning)'; }
      if (t.rating) document.getElementById('stRating').textContent = t.rating.toFixed(1) + ' ⭐';
    }
  } catch(e) { console.log('tech init:', e.message); }
  await Promise.all([loadStats(), loadDashSvcs(), loadDashRatings()]);
}

async function loadPageData(page) {
  if (page === 'services')      await loadServices();
  else if (page === 'ratings')  await loadRatings();
  else if (page === 'notifications') await loadNotifsTech();
  else if (page === 'profile')  await loadTechProfile();
}

function loadStats() {
  const uid = currentUser.uid;
  db.collection(COLLECTIONS.SERVICES).where('technicianId','==',uid)
    .onSnapshot(s => document.getElementById('stSvcs').textContent = s.size, () => {});
  db.collection(COLLECTIONS.NOTIFICATIONS).where('userId','==',uid).where('read','==',false)
    .onSnapshot(s => {
      const n = s.size;
      document.getElementById('stNotifs').textContent = n;
      const b = document.getElementById('notifBadge'), d = document.getElementById('notifDot');
      if(n>0){if(b){b.textContent=n;b.style.display='inline-flex';}if(d)d.style.display='block';}
      else{if(b)b.style.display='none';if(d)d.style.display='none';}
    }, () => {});
}

async function loadDashSvcs() {
  const el = document.getElementById('dashSvcs'); if(!el) return;
  try {
    const snap = await db.collection(COLLECTIONS.SERVICES).where('technicianId','==',currentUser.uid).limit(3).get();
    if(!snap.size){el.innerHTML='<div class="empty-state"><div class="empty-icon">🛠</div><p>لا توجد خدمات بعد</p></div>';return;}
    el.innerHTML = snap.docs.map(d=>{const s=d.data();return`<div class="service-item"><div class="service-name">🔧 ${s.name}</div><div class="service-price">${(s.price||0).toLocaleString()} DA</div></div>`;}).join('');
  } catch(e) { el.innerHTML='<p style="color:var(--text-muted);font-size:12px">تعذّر التحميل</p>'; }
}

async function loadDashRatings() {
  const el = document.getElementById('dashRatings'); if(!el) return;
  try {
    const snap = await db.collection(COLLECTIONS.RATINGS).where('technicianId','==',currentUser.uid).limit(3).get();
    if(!snap.size){el.innerHTML='<div class="empty-state"><div class="empty-icon">⭐</div><p>لا توجد تقييمات بعد</p></div>';return;}
    const items = snap.docs.map(d=>d.data()).sort((a,b)=>(b.createdAt?.toMillis?b.createdAt.toMillis():0)-(a.createdAt?.toMillis?a.createdAt.toMillis():0));
    el.innerHTML = items.map(r=>`<div style="padding:10px;border-radius:9px;border:1px solid var(--border-card);margin-bottom:7px"><div style="display:flex;justify-content:space-between;margin-bottom:4px"><div style="display:flex;align-items:center;gap:7px"><div class="avatar" style="width:28px;height:28px;font-size:10px">${getInitials(r.userName||'م')}</div><strong style="font-size:12px">${r.userName||'مستخدم'}</strong></div><span>${'⭐'.repeat(r.rating||0)}</span></div>${r.comment?`<p style="font-size:11px;color:var(--text-secondary)">${r.comment}</p>`:''}</div>`).join('');
  } catch(e) { el.innerHTML='<p style="color:var(--text-muted);font-size:12px">تعذّر التحميل</p>'; }
}

// ═══ SERVICES ═══
async function loadServices() {
  const el = document.getElementById('servicesList'); el.innerHTML='<div class="spinner"></div>';
  try {
    const snap = await db.collection(COLLECTIONS.SERVICES).where('technicianId','==',currentUser.uid).get();
    if(!snap.size){el.innerHTML='<div class="empty-state"><div class="empty-icon">🛠</div><p>لم تضف أي خدمة بعد</p></div><button class="btn-primary" style="margin-top:14px;width:auto;padding:9px 18px" onclick="openServiceModal()">➕ أضف خدمة</button>';return;}
    const items = snap.docs.map(d=>({id:d.id,...d.data()}));
    el.innerHTML = items.map(s=>`<div class="service-item">
      <div><div class="service-name">🔧 ${s.name}</div><div style="font-size:11px;color:var(--text-muted);margin-top:2px">${s.description||''}</div></div>
      <div style="display:flex;align-items:center;gap:10px">
        <div class="service-price">${(s.price||0).toLocaleString()} DA</div>
        <button class="btn-icon" onclick="openEditSvc('${s.id}','${(s.name||'').replace(/'/g,"\\'")}',${s.price||0},'${(s.description||'').replace(/'/g,"\\'")}')">✏️</button>
        <button class="btn-danger" style="padding:5px 9px;font-size:11px" onclick="deleteSvc('${s.id}')">🗑️</button>
      </div>
    </div>`).join('');
  } catch(e) { el.innerHTML=`<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`; }
}

function openServiceModal() {
  document.getElementById('svcModalTitle').textContent='➕ إضافة خدمة';
  document.getElementById('editSvcId').value='';
  ['svcName','svcDesc'].forEach(i=>{const e=document.getElementById(i);if(e)e.value='';});
  const p=document.getElementById('svcPrice'); if(p) p.value='';
  openModal('serviceModal');
}

function openEditSvc(id, name, price, desc) {
  document.getElementById('svcModalTitle').textContent='✏️ تعديل الخدمة';
  document.getElementById('editSvcId').value=id;
  document.getElementById('svcName').value=name;
  document.getElementById('svcPrice').value=price;
  document.getElementById('svcDesc').value=desc;
  openModal('serviceModal');
}

async function saveService(e) {
  e.preventDefault();
  const id=document.getElementById('editSvcId').value;
  const name=document.getElementById('svcName').value.trim();
  const price=parseFloat(document.getElementById('svcPrice').value)||0;
  const description=document.getElementById('svcDesc').value.trim();
  const errEl=document.getElementById('svcError'); errEl.textContent='';
  if(!name){errEl.textContent='أدخل اسم الخدمة';return;}
  const data={technicianId:currentUser.uid,name,price,description,updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
  try {
    if(id){await db.collection(COLLECTIONS.SERVICES).doc(id).update(data);showToast('تم تعديل الخدمة ✅','success');}
    else{data.createdAt=firebase.firestore.FieldValue.serverTimestamp();await db.collection(COLLECTIONS.SERVICES).add(data);showToast('تم إضافة الخدمة ✅','success');}
    closeModal('serviceModal'); await loadServices(); await loadDashSvcs();
  } catch(err) { errEl.textContent='خطأ: '+err.message; }
}

async function deleteSvc(id) {
  if(!confirm('حذف هذه الخدمة؟')) return;
  await db.collection(COLLECTIONS.SERVICES).doc(id).delete();
  showToast('تم الحذف 🗑️','info'); await loadServices(); await loadDashSvcs();
}

// ═══ RATINGS ═══
async function loadRatings() {
  try {
    const snap = await db.collection(COLLECTIONS.RATINGS).where('technicianId','==',currentUser.uid).get();
    const ratings = snap.docs.map(d=>d.data());
    const count = ratings.length;
    const avg = count ? (ratings.reduce((s,r)=>s+(r.rating||0),0)/count) : 0;
    document.getElementById('avgRatingBig').textContent = avg ? avg.toFixed(1) : '—';
    document.getElementById('starsDisplay').innerHTML = renderStars(avg);
    document.getElementById('totalRatings').textContent = count+' تقييم';
    const breakdown = [5,4,3,2,1].map(star=>({star,count:ratings.filter(r=>r.rating===star).length}));
    document.getElementById('ratingsBreakdown').innerHTML = breakdown.map(b=>{
      const pct = count?Math.round((b.count/count)*100):0;
      return`<div style="display:flex;align-items:center;gap:9px;margin-bottom:9px"><span style="width:22px;font-size:12px;font-weight:700">${b.star}⭐</span><div style="flex:1;height:7px;background:rgba(255,255,255,.08);border-radius:99px;overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--primary);border-radius:99px"></div></div><span style="width:28px;font-size:11px;color:var(--text-muted)">${b.count}</span></div>`;
    }).join('');
    const listEl = document.getElementById('ratingsList');
    if(!ratings.length){listEl.innerHTML='<div class="empty-state"><div class="empty-icon">⭐</div><p>لا توجد تقييمات بعد</p></div>';return;}
    ratings.sort((a,b)=>(b.createdAt?.toMillis?b.createdAt.toMillis():0)-(a.createdAt?.toMillis?a.createdAt.toMillis():0));
    listEl.innerHTML = ratings.map(r=>`<div style="padding:14px;border-radius:10px;border:1px solid var(--border-card);margin-bottom:9px"><div style="display:flex;justify-content:space-between;margin-bottom:7px"><div style="display:flex;align-items:center;gap:9px"><div class="avatar" style="width:34px;height:34px;font-size:12px">${getInitials(r.userName||'م')}</div><div><strong style="font-size:13px">${r.userName||'مستخدم'}</strong><div style="font-size:10px;color:var(--text-muted)">${timeAgo(r.createdAt)}</div></div></div><span class="stars">${'⭐'.repeat(r.rating||0)}</span></div>${r.comment?`<p style="font-size:13px;color:var(--text-secondary);line-height:1.7">${r.comment}</p>`:''}</div>`).join('');
  } catch(e) { console.log('ratings:', e.message); }
}

// ═══ NOTIFICATIONS ═══
async function loadNotifsTech() {
  const el = document.getElementById('notifList'); el.innerHTML='<div class="spinner"></div>';
  try {
    const snap = await db.collection(COLLECTIONS.NOTIFICATIONS).where('userId','==',currentUser.uid).get();
    if(!snap.size){el.innerHTML='<div class="empty-state"><div class="empty-icon">🔔</div><p>لا توجد إشعارات</p></div>';return;}
    const items = snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?b.createdAt.toMillis():0)-(a.createdAt?.toMillis?a.createdAt.toMillis():0));
    const icons = {welcome:'🎉',accepted:'✅',rejected:'❌',info:'ℹ️',rating:'⭐',new_tech:'👨‍🔧',warning:'⚠️',maintenance_reminder:'🔧'};
    el.innerHTML = items.map(n=>`<div class="notif-item ${n.read?'':'unread'}" onclick="markReadTech('${n.id}')"><div class="notif-icon">${icons[n.type]||'🔔'}</div><div class="notif-text"><h4>${n.title}</h4><p>${n.message}</p><div class="notif-date">${timeAgo(n.createdAt)}</div></div>${!n.read?'<div class="badge badge-primary" style="align-self:flex-start;font-size:9px">جديد</div>':''}</div>`).join('');
  } catch(e) { el.innerHTML=`<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`; }
}
async function markReadTech(id){ try{ await db.collection(COLLECTIONS.NOTIFICATIONS).doc(id).update({read:true}); }catch(_){} }
async function markAllReadTech(){
  try{
    const snap=await db.collection(COLLECTIONS.NOTIFICATIONS).where('userId','==',currentUser.uid).where('read','==',false).get();
    const b=db.batch(); snap.docs.forEach(d=>b.update(d.ref,{read:true})); await b.commit();
    await loadNotifsTech(); showToast('تم تحديد الكل ✅','success');
  }catch(e){showToast('خطأ: '+e.message,'error');}
}

// ═══ PROFILE (FIXED) ═══
async function loadTechProfile() {
  const uid = currentUser.uid;
  try {
    const techDoc = await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).get();
    const t = techDoc.exists ? techDoc.data() : {};
    const name = currentUser.name || t.name || 'تقني';
    document.getElementById('profAvatar').textContent = getInitials(name);
    document.getElementById('profName').textContent = name;
    document.getElementById('profInfo').innerHTML=`
      <div class="profile-info-item"><span class="profile-info-label">📧 البريد</span><span class="profile-info-value">${currentUser.email||'—'}</span></div>
      <div class="profile-info-item"><span class="profile-info-label">📞 الهاتف</span><span class="profile-info-value">${t.phone||'غير مضاف'}</span></div>
      <div class="profile-info-item"><span class="profile-info-label">🔧 التخصص</span><span class="profile-info-value">${t.speciality||'غير محدد'}</span></div>
      <div class="profile-info-item"><span class="profile-info-label">📍 الموقع</span><span class="profile-info-value">${t.location||'غير محدد'}</span></div>
      <div class="profile-info-item"><span class="profile-info-label">✅ التحقق</span><span class="profile-info-value">${t.verified?'<span class="badge badge-success">✅ موثق</span>':'<span class="badge badge-warning">⏳ قيد التحقق</span>'}</span></div>`;
    try{const svcs=await db.collection(COLLECTIONS.SERVICES).where('technicianId','==',uid).get();const e=document.getElementById('profSvcs');if(e)e.textContent=svcs.size;}catch(_){}
    if(t.rating){const e=document.getElementById('profRating');if(e)e.textContent=t.rating.toFixed(1)+'⭐';}
    // FIX: prefill edit modal correctly
    const nameInp=document.getElementById('techEditName'); if(nameInp) nameInp.value=name;
    const phoneInp=document.getElementById('techEditPhone'); if(phoneInp) phoneInp.value=t.phone||'';
    const specInp=document.getElementById('techEditSpec'); if(specInp) specInp.value=t.speciality||'ميكانيك عام';
    const cityInp=document.getElementById('techEditCity'); if(cityInp) cityInp.value=t.location||'';
  } catch(e) { console.log('profile error:', e.message); }
}

// FIX: saveTechProfile - was not saving correctly
async function saveTechProfile(e) {
  e.preventDefault();
  const name=document.getElementById('techEditName').value.trim();
  const phone=document.getElementById('techEditPhone').value.trim();
  const spec=document.getElementById('techEditSpec').value;
  const city=document.getElementById('techEditCity').value.trim();
  const errEl=document.getElementById('techProfErr'); if(errEl) errEl.textContent='';
  if(!name){if(errEl)errEl.textContent='أدخل اسمك';return;}
  try {
    const uid=currentUser.uid;
    // تحديث في users
    await db.collection(COLLECTIONS.USERS).doc(uid).update({name, phone});
    // تحديث في technicians
    await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).update({name, phone, speciality:spec, location:city, updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
    // تحديث المتغير المحلي
    currentUser.name=name; currentUser.phone=phone;
    // تحديث الشريط الجانبي
    const sn=document.getElementById('sideName'); if(sn) sn.textContent=name;
    const sa=document.getElementById('sideAvatar'); if(sa) sa.textContent=getInitials(name);
    closeModal('editTechModal');
    showToast('تم حفظ الملف ✅','success');
    await loadTechProfile();
  } catch(err) {
    const errEl2=document.getElementById('techProfErr');
    if(errEl2) errEl2.textContent='خطأ: '+err.message;
  }
}

async function changeTechPass(e) {
  e.preventDefault();
  const cp=document.getElementById('curPass').value, np=document.getElementById('newPass').value;
  const errEl=document.getElementById('passErr'); if(errEl) errEl.textContent='';
  try {
    const cred=firebase.auth.EmailAuthProvider.credential(currentUser.email,cp);
    await auth.currentUser.reauthenticateWithCredential(cred);
    await auth.currentUser.updatePassword(np);
    closeModal('changePassModal');
    showToast('تم تغيير كلمة المرور ✅','success');
  } catch(err) {
    if(errEl) errEl.textContent=err.code==='auth/wrong-password'?'كلمة المرور الحالية خاطئة':'خطأ: '+err.message;
  }
}