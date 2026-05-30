// AutoCare — User Dashboard (All Bugs Fixed)
var allTechs=[], userCars=[], allMaint=[];
var COLORS={أبيض:'#f0f0f0',أسود:'#1a1a1a',رمادي:'#888',فضي:'#c0c0c0',أحمر:'#e74c3c',أزرق:'#3498db',بيج:'#d4a876',بني:'#8d6748',أخضر:'#27ae60'};
var FUEL={بنزين:'⛽',ديزل:'🛢️','غاز LPG':'💨',كهربائي:'⚡',هايبريد:'🔋'};

// Algeria wilayas
var WILAYAS = ['أدرار','الشلف','الأغواط','أم البواقي','باتنة','بجاية','بسكرة','بشار','البليدة','البويرة','تمنراست','تبسة','تلمسان','تيارت','تيزي وزو','الجزائر','الجلفة','جيجل','سطيف','سعيدة','سكيكدة','سيدي بلعباس','عنابة','قالمة','قسنطينة','المدية','مستغانم','المسيلة','معسكر','ورقلة','وهران','البيض','إليزي','برج بوعريريج','بومرداس','الطارف','تندوف','تيسمسيلت','الوادي','خنشلة','سوق أهراس','تيبازة','ميلة','عين الدفلى','النعامة','عين تيموشنت','غرداية','غليزان','تيميمون','برج باجي مختار','أولاد جلال','بني عباس','إن صالح','إن قزام','توقرت','جانت','المغير','المنيعة'];

async function initDashboard(user) {
  const name = user.name || user.email?.split('@')[0] || 'مستخدم';
  document.getElementById('sideAvatar').textContent = getInitials(name);
  document.getElementById('sideName').textContent = name;
  document.getElementById('sideEmail').textContent = user.email || '';
  document.getElementById('wName').textContent = name.split(' ')[0];
  fillYears();
  await Promise.all([loadStats(), loadDashCars(), loadDashNotifs(), loadUpcomingMaint()]);
  setTimeout(() => checkAndRemind(user.uid, user.email, user.name), 4000);
}

function fillYears() {
  const s = document.getElementById('carYear'); if(!s||s.options.length>1) return;
  for(let y=new Date().getFullYear();y>=1970;y--){const o=document.createElement('option');o.value=y;o.textContent=y;s.appendChild(o);}
}

async function loadPageData(page) {
  if(page==='cars') await loadCars();
  else if(page==='maintenance') await loadMaintenance();
  else if(page==='search') await loadTechs();
  else if(page==='notifications') await loadNotifs();
  else if(page==='social') await loadFeed();
  else if(page==='profile') await loadProfile();
}

// ═══════════════════ STATS ═══════════════════
function loadStats() {
  const uid = currentUser.uid;
  db.collection('cars').where('userId','==',uid).onSnapshot(s=>{
    document.getElementById('stCars').textContent=s.size;
    const e=document.getElementById('myCarCnt'); if(e) e.textContent=s.size;
  });
  db.collection('maintenance').where('userId','==',uid).onSnapshot(s=>{
    document.getElementById('stMaint').textContent=s.size;
    const e=document.getElementById('myMaintCnt'); if(e) e.textContent=s.size;
  });
  db.collection(COLLECTIONS.TECHNICIANS).where('verified','==',true).onSnapshot(s=>document.getElementById('stTechs').textContent=s.size);
  db.collection(COLLECTIONS.NOTIFICATIONS).where('userId','==',uid).where('read','==',false).onSnapshot(s=>{
    const n=s.size;
    document.getElementById('stNotifs').textContent=n;
    const badge=document.getElementById('notifBadge'),dot=document.getElementById('notifDot');
    if(n>0){if(badge){badge.textContent=n;badge.style.display='inline-flex';}if(dot)dot.style.display='block';}
    else{if(badge)badge.style.display='none';if(dot)dot.style.display='none';}
  });
}

// ═══════════════════ CARS ═══════════════════
async function loadDashCars() {
  const snap=await db.collection('cars').where('userId','==',currentUser.uid).orderBy('createdAt','desc').limit(3).get().catch(()=>db.collection('cars').where('userId','==',currentUser.uid).limit(3).get());
  const el=document.getElementById('dashCars'); if(!el) return;
  userCars=snap.docs.map(d=>({id:d.id,...d.data()}));
  if(!snap.size){el.innerHTML='<div class="empty-state"><div class="empty-icon">🚗</div><p>لا توجد سيارات</p></div>';return;}
  el.innerHTML=userCars.map(c=>`<div style="display:flex;align-items:center;gap:10px;padding:9px;border-radius:9px;border:1px solid var(--border-card);margin-bottom:7px"><span style="font-size:20px">🚗</span><div style="flex:1"><div style="font-size:13px;font-weight:800">${c.brand} ${c.model}</div><div style="font-size:11px;color:var(--primary)">${c.year} · ${c.fuel||''}</div></div><span class="badge badge-primary">${c.color||''}</span></div>`).join('');
}

async function loadCars() {
  const el=document.getElementById('carsList'); el.innerHTML='<div class="spinner"></div>';
  const snap=await db.collection('cars').where('userId','==',currentUser.uid).get().catch(e=>{el.innerHTML=`<p style="color:var(--danger)">${e.message}</p>`;return{docs:[]};});
  userCars=snap.docs.map(d=>({id:d.id,...d.data()})); syncCarSelects();
  if(!snap.docs.length){el.innerHTML='<div class="empty-state"><div class="empty-icon">🚗</div><p>لم تضف أي سيارة بعد</p></div><button class="btn-primary" style="margin-top:14px;width:auto;padding:10px 22px" onclick="openModal(\'addCarModal\')">➕ أضف سيارتك</button>';return;}
  el.innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:13px">'+userCars.map(carCard).join('')+'</div>';
}

function syncCarSelects() {
  ['maintCarId','maintCarFilter'].forEach(sid=>{
    const s=document.getElementById(sid); if(!s) return;
    const val=s.value;
    s.innerHTML=sid==='maintCarFilter'?'<option value="">كل السيارات</option>':'<option value="">-- اختر سيارة --</option>';
    userCars.forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.brand+' '+c.model+' ('+c.year+')';s.appendChild(o);});
    if(val) s.value=val;
  });
}

function carCard(c) {
  const dot=COLORS[c.color]||'#888';
  return `<div class="card" style="padding:16px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
      <div style="display:flex;gap:10px;align-items:center">
        <div style="width:48px;height:48px;border-radius:11px;background:rgba(255,107,0,.1);border:1px solid rgba(255,107,0,.2);display:flex;align-items:center;justify-content:center;font-size:22px">🚗</div>
        <div><div style="font-size:15px;font-weight:900">${c.brand} ${c.model}</div><div style="font-size:12px;color:var(--primary);font-weight:700">${c.year}</div></div>
      </div>
      <div style="display:flex;gap:4px">
        <button class="btn-icon" onclick="openEditCar('${c.id}')">✏️</button>
        <button class="btn-danger" style="padding:5px 9px;font-size:11px" onclick="deleteCar('${c.id}')">🗑️</button>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
      <div style="background:var(--bg-input);border-radius:7px;padding:8px"><div style="font-size:10px;color:var(--text-muted)">الوقود</div><div style="font-size:12px;font-weight:700;margin-top:1px">${FUEL[c.fuel]||'⛽'} ${c.fuel||'—'}</div></div>
      <div style="background:var(--bg-input);border-radius:7px;padding:8px"><div style="font-size:10px;color:var(--text-muted)">ناقل الحركة</div><div style="font-size:12px;font-weight:700;margin-top:1px">⚙️ ${c.transmission||'—'}</div></div>
      <div style="background:var(--bg-input);border-radius:7px;padding:8px"><div style="font-size:10px;color:var(--text-muted)">اللون</div><div style="font-size:12px;font-weight:700;margin-top:1px;display:flex;align-items:center;gap:4px"><span style="width:11px;height:11px;border-radius:50%;background:${dot};border:1px solid rgba(128,128,128,.3);flex-shrink:0"></span>${c.color||'—'}</div></div>
      <div style="background:var(--bg-input);border-radius:7px;padding:8px"><div style="font-size:10px;color:var(--text-muted)">الكيلومترات</div><div style="font-size:12px;font-weight:700;margin-top:1px">🛣️ ${c.mileage?Number(c.mileage).toLocaleString()+' km':'—'}</div></div>
    </div>
    ${c.plate?`<div style="margin-top:7px;padding:6px 9px;background:rgba(84,160,255,.08);border-radius:6px;font-size:11px;font-weight:700;color:var(--info)">🔢 ${c.plate}</div>`:''}
    <button class="btn-secondary" style="width:100%;font-size:11px;margin-top:10px;padding:8px" onclick="openMaintModal('${c.id}')">➕ إضافة صيانة</button>
  </div>`;
}

async function openEditCar(id) {
  const doc=await db.collection('cars').doc(id).get(); const c=doc.data();
  document.getElementById('editCarId').value=id;
  document.getElementById('carModalTitle').textContent='✏️ تعديل السيارة';
  document.getElementById('carBrand').value=c.brand||'';
  document.getElementById('carModel').value=c.model||'';
  document.getElementById('carYear').value=c.year||'';
  document.getElementById('carFuel').value=c.fuel||'بنزين';
  document.getElementById('carTrans').value=c.transmission||'يدوي';
  document.getElementById('carColor').value=c.color||'أبيض';
  document.getElementById('carPlate').value=c.plate||'';
  document.getElementById('carMileage').value=c.mileage||'';
  document.getElementById('carNotes').value=c.notes||'';
  openModal('addCarModal');
}

async function saveCar(e) {
  e.preventDefault();
  const id=document.getElementById('editCarId').value;
  const brand=document.getElementById('carBrand').value;
  const model=document.getElementById('carModel').value.trim();
  const year=document.getElementById('carYear').value;
  const errEl=document.getElementById('carError'); errEl.textContent='';
  if(!brand){errEl.textContent='اختر الماركة';return;}
  if(!model){errEl.textContent='أدخل الموديل';return;}
  if(!year){errEl.textContent='اختر سنة الصنع';return;}
  const data={userId:currentUser.uid,brand,model,year:parseInt(year),fuel:document.getElementById('carFuel').value,transmission:document.getElementById('carTrans').value,color:document.getElementById('carColor').value,plate:document.getElementById('carPlate').value.trim(),mileage:parseInt(document.getElementById('carMileage').value)||0,notes:document.getElementById('carNotes').value.trim(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
  try{
    if(id){await db.collection('cars').doc(id).update(data);showToast('تم تحديث السيارة ✅','success');}
    else{data.createdAt=firebase.firestore.FieldValue.serverTimestamp();await db.collection('cars').add(data);showToast('تم إضافة السيارة 🚗','success');}
    closeModal('addCarModal'); await loadCars(); await loadDashCars();
  }catch(err){errEl.textContent='خطأ: '+err.message;}
}

async function deleteCar(id) {
  if(!confirm('حذف السيارة وسجلات صيانتها؟')) return;
  const ms=await db.collection('maintenance').where('carId','==',id).get();
  const batch=db.batch(); ms.docs.forEach(d=>batch.delete(d.ref)); batch.delete(db.collection('cars').doc(id));
  await batch.commit(); showToast('تم الحذف 🗑️','info'); await loadCars(); await loadDashCars();
}

// ═══════════════════ MAINTENANCE ═══════════════════
function calcNext() {
  const d=document.getElementById('maintDate')?.value, intv=document.getElementById('maintInterval')?.value;
  if(!d||!intv) return;
  const next=new Date(d); next.setMonth(next.getMonth()+parseInt(intv));
  const nextStr=next.toISOString().split('T')[0];
  const nf=document.getElementById('maintNextDate'); if(nf) nf.value=nextStr;
  const info=document.getElementById('nextDateInfo');
  if(info){info.textContent='📅 الصيانة التالية: '+nextStr;info.style.display='block';}
}

async function openMaintModal(preCarId) {
  if(!userCars.length){const cs=await db.collection('cars').where('userId','==',currentUser.uid).get();userCars=cs.docs.map(d=>({id:d.id,...d.data()}));syncCarSelects();}
  document.getElementById('editMaintId').value='';
  document.getElementById('maintModalTitle').textContent='🔧 إضافة صيانة';
  document.getElementById('maintDate').value=new Date().toISOString().split('T')[0];
  ['maintNextDate','maintMileage','maintNextMileage','maintCost','maintTechName','maintNotes'].forEach(i=>{const e=document.getElementById(i);if(e)e.value='';});
  document.getElementById('maintType').value='';
  document.getElementById('maintInterval').value='';
  const info=document.getElementById('nextDateInfo'); if(info) info.style.display='none';
  if(preCarId) document.getElementById('maintCarId').value=preCarId;
  openModal('maintModal');
}

async function loadMaintenance() {
  const el=document.getElementById('maintList'); el.innerHTML='<div class="spinner"></div>';
  if(!userCars.length){const cs=await db.collection('cars').where('userId','==',currentUser.uid).get();userCars=cs.docs.map(d=>({id:d.id,...d.data()}));syncCarSelects();}
  const snap=await db.collection('maintenance').where('userId','==',currentUser.uid).get().catch(e=>{el.innerHTML=`<p style="color:var(--danger)">${e.message}</p>`;return{docs:[]};});
  allMaint=snap.docs.map(d=>({id:d.id,...d.data()}));
  allMaint.sort((a,b)=>{ const ta=a.maintDate||''; const tb=b.maintDate||''; return tb.localeCompare(ta); });
  renderMaint(allMaint);
}

function renderMaint(list) {
  const el=document.getElementById('maintList');
  if(!list.length){el.innerHTML='<div class="empty-state"><div class="empty-icon">🔧</div><p>لا توجد سجلات صيانة</p></div><button class="btn-primary" style="margin-top:12px;width:auto;padding:9px 18px" onclick="openMaintModal()">➕ أضف صيانة</button>';return;}
  const now=new Date();
  el.innerHTML=list.map(m=>{
    const car=userCars.find(c=>c.id===m.carId); const cn=car?car.brand+' '+car.model+' ('+car.year+')':'سيارة';
    const isExp=m.nextDate&&new Date(m.nextDate)<now; const isSoon=m.nextDate&&!isExp&&(new Date(m.nextDate)-now)<7*86400000;
    return `<div class="card" style="padding:16px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:9px">
        <div><div style="font-size:14px;font-weight:800">🔧 ${m.type}</div><div style="font-size:11px;color:var(--primary);margin-top:2px">🚗 ${cn}</div></div>
        <div style="display:flex;gap:5px;align-items:center"><span class="badge badge-info" style="font-size:10px">📅 ${m.maintDate||''}</span><button class="btn-danger" style="padding:4px 8px;font-size:11px" onclick="deleteMaint('${m.id}')">🗑️</button></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:7px;font-size:11px;color:var(--text-muted)">
        ${m.mileage?`<span>🛣️ ${Number(m.mileage).toLocaleString()} km</span>`:''}
        ${m.cost?`<span style="color:var(--success);font-weight:700">💰 ${Number(m.cost).toLocaleString()} DA</span>`:''}
        ${m.techName?`<span>👨‍🔧 ${m.techName}</span>`:''}
      </div>
      ${m.notes?`<div style="font-size:11px;color:var(--text-secondary);margin-top:7px">📝 ${m.notes}</div>`:''}
      ${m.nextDate?`<div style="display:flex;align-items:center;gap:7px;padding:7px 10px;border-radius:7px;margin-top:9px;background:${isExp?'rgba(255,71,87,.1)':isSoon?'rgba(255,165,2,.1)':'rgba(0,208,132,.07)'};border:1px solid ${isExp?'rgba(255,71,87,.25)':isSoon?'rgba(255,165,2,.25)':'rgba(0,208,132,.2)'};font-size:11px;font-weight:700;color:${isExp?'var(--danger)':isSoon?'var(--warning)':'var(--success)'}">
        ${isExp?'🔴 انتهى الموعد!':isSoon?'🟡 موعد قريب:':'🟢 الصيانة التالية:'} ${m.nextDate}
      </div>`:''}
    </div>`;
  }).join('');
}

async function filterMaint() {
  const cf=document.getElementById('maintCarFilter')?.value, tf=document.getElementById('maintTypeFilter')?.value;
  renderMaint(allMaint.filter(m=>(!cf||m.carId===cf)&&(!tf||m.type===tf)));
}

async function saveMaint(e) {
  e.preventDefault();
  const errEl=document.getElementById('maintError'); errEl.textContent='';
  const carId=document.getElementById('maintCarId').value;
  const type=document.getElementById('maintType').value;
  const maintDate=document.getElementById('maintDate').value;
  if(!carId){errEl.textContent='اختر السيارة';return;}
  if(!type){errEl.textContent='اختر نوع الصيانة';return;}
  if(!maintDate){errEl.textContent='أدخل تاريخ الصيانة';return;}
  const car=userCars.find(c=>c.id===carId);
  const data={userId:currentUser.uid,userEmail:currentUser.email,userName:currentUser.name,carId,carName:car?car.brand+' '+car.model:'',type,maintDate,nextDate:document.getElementById('maintNextDate')?.value||'',intervalMonths:parseInt(document.getElementById('maintInterval')?.value)||0,mileage:parseInt(document.getElementById('maintMileage')?.value)||0,nextMileage:parseInt(document.getElementById('maintNextMileage')?.value)||0,cost:parseInt(document.getElementById('maintCost')?.value)||0,techName:document.getElementById('maintTechName')?.value.trim()||'',notes:document.getElementById('maintNotes')?.value.trim()||'',lastReminderSent:'',updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
  try{
    const id=document.getElementById('editMaintId').value;
    if(id){await db.collection('maintenance').doc(id).update(data);showToast('تم التحديث ✅','success');}
    else{data.createdAt=firebase.firestore.FieldValue.serverTimestamp();await db.collection('maintenance').add(data);showToast('تم إضافة الصيانة 🔧','success');}
    closeModal('maintModal'); await loadMaintenance(); await loadUpcomingMaint();
  }catch(err){errEl.textContent='خطأ: '+err.message;}
}

async function deleteMaint(id){if(!confirm('حذف؟'))return;await db.collection('maintenance').doc(id).delete();showToast('تم الحذف','info');await loadMaintenance();await loadUpcomingMaint();}

async function loadUpcomingMaint() {
  const el=document.getElementById('upcomingMaint'); if(!el) return;
  const snap=await db.collection('maintenance').where('userId','==',currentUser.uid).get().catch(()=>({docs:[]}));
  const now=new Date();
  const alerts=snap.docs.map(d=>({id:d.id,...d.data()})).filter(m=>{if(!m.nextDate) return false;return Math.ceil((new Date(m.nextDate)-now)/86400000)<=30;}).sort((a,b)=>new Date(a.nextDate)-new Date(b.nextDate));
  const card=document.getElementById('upcomingCard');
  if(!alerts.length){if(card)card.style.display='none';return;}
  if(card)card.style.display='block';
  el.innerHTML=alerts.map(m=>{const d=Math.ceil((new Date(m.nextDate)-now)/86400000);const isExp=d<0,isSoon=!isExp&&d<=7;const col=isExp?'var(--danger)':isSoon?'var(--warning)':'var(--success)';const ico=isExp?'🔴':isSoon?'🟡':'🟢';return`<div style="display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;border:1px solid ${col}33;background:${col}14;margin-bottom:7px"><span style="font-size:20px">${ico}</span><div style="flex:1"><div style="font-weight:700;font-size:12px">${m.type} — ${m.carName||'سيارتك'}</div><div style="font-size:11px;color:${col};font-weight:700;margin-top:1px">${isExp?'انتهى منذ '+Math.abs(d)+' يوم!':'بعد '+d+' يوم ('+m.nextDate+')'}</div></div>${isExp?'<button class="btn-danger" style="font-size:11px;padding:5px 9px" onclick="showPage(\'search\')">ابحث عن تقني</button>':''}</div>`;}).join('');
}

async function checkAndRemind(uid,email,name){
  try{const snap=await db.collection('maintenance').where('userId','==',uid).get();const now=new Date(),today=now.toISOString().split('T')[0];for(const doc of snap.docs){const m=doc.data();if(!m.nextDate)continue;const d=Math.ceil((new Date(m.nextDate)-now)/86400000);const key='acR_'+doc.id+'_'+today;if(localStorage.getItem(key))continue;if([-3,-1,0,1,3,7,14,30].includes(d)){await db.collection(COLLECTIONS.NOTIFICATIONS).add({userId:uid,title:d<0?'🔴 صيانة منتهية!':'🔧 تذكير صيانة',message:'صيانة '+m.type+' لـ '+(m.carName||'سيارتك')+(d<0?' انتهت منذ '+Math.abs(d)+' يوم':' بعد '+d+' يوم'),type:'maintenance_reminder',read:false,createdAt:firebase.firestore.FieldValue.serverTimestamp()});fetch('/api/email/maintenance-reminder',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:email,userName:name,carName:m.carName||'سيارتك',maintType:m.type,nextDate:m.nextDate,daysLeft:d})}).catch(()=>{});localStorage.setItem(key,'1');}}}catch(e){console.log('remind:',e.message);}
}

// ═══════════════════ SEARCH — مع اختيار الولاية ═══════════════════
async function loadTechs() {
  const el=document.getElementById('techsGrid'); el.innerHTML='<div class="spinner"></div>';

  // ملء قائمة الولايات
  const wilaySel=document.getElementById('filterWilaya');
  if(wilaySel && wilaySel.options.length<=1){
    WILAYAS.forEach(w=>{const o=document.createElement('option');o.value=w;o.textContent=w;wilaySel.appendChild(o);});
  }

  const snap=await db.collection(COLLECTIONS.TECHNICIANS).where('verified','==',true).get().catch(e=>{el.innerHTML=`<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`;return{docs:[]};});
  allTechs=snap.docs.map(d=>({uid:d.id,...d.data()}));
  renderTechs(allTechs);
}

function renderTechs(list) {
  const el=document.getElementById('techsGrid');
  if(!list.length){el.innerHTML='<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">👨‍🔧</div><p>لا يوجد تقنيون مطابقون</p></div>';return;}
  el.innerHTML=list.map(t=>`<div class="tech-card">
    <div class="tech-card-header"><div class="tech-avatar">${getInitials(t.name||'ت')}</div>
    <div class="tech-info"><h3>${t.name||'—'}</h3><div class="specialty">🔧 ${t.speciality||'عام'}</div><div class="location">📍 ${t.location||'—'}</div></div>
    ${t.verified?'<span class="badge badge-success" style="align-self:flex-start;font-size:9px">✅</span>':''}
    </div>
    <div class="tech-stats">
      <div class="tech-stat"><div class="val">${t.rating?'⭐'.repeat(Math.min(5,Math.round(t.rating))):'—'}</div><div class="lbl">${t.rating?t.rating.toFixed(1)+'/5':'لا تقييم'}</div></div>
      <div class="tech-stat"><div class="val">📞</div><div class="lbl">${t.phone||'—'}</div></div>
    </div>
    <div class="tech-actions">
      <button class="btn-icon" onclick="viewTech('${t.uid}')">👁 الملف</button>
      <button class="btn-icon" onclick="openRateModal('${t.uid}')">⭐ تقييم</button>
      <a class="btn-icon" href="messages.html" style="text-decoration:none;color:var(--text-secondary)">✉️ راسله</a>
    </div>
  </div>`).join('');
}

function filterTechs() {
  const sp=document.getElementById('filterSpec')?.value;
  const rat=parseFloat(document.getElementById('filterRat')?.value)||0;
  const wil=document.getElementById('filterWilaya')?.value;
  const q=document.getElementById('searchQ')?.value.toLowerCase().trim();
  renderTechs(allTechs.filter(t=>
    (!sp||t.speciality===sp) &&
    (t.rating||0)>=rat &&
    (!wil||t.location===wil) &&
    (!q||t.name?.toLowerCase().includes(q))
  ));
}

async function viewTech(uid) {
  openModal('techModal'); const el=document.getElementById('techContent'); el.innerHTML='<div class="spinner"></div>';
  try{
    const[td,ss,rs]=await Promise.all([db.collection(COLLECTIONS.TECHNICIANS).doc(uid).get(),db.collection(COLLECTIONS.SERVICES).where('technicianId','==',uid).get(),db.collection(COLLECTIONS.RATINGS).where('technicianId','==',uid).limit(5).get()]);
    const t=td.data();
    el.innerHTML=`<div style="text-align:center;margin-bottom:16px"><div class="profile-avatar-lg" style="width:66px;height:66px;font-size:22px;margin:0 auto 10px">${getInitials(t.name||'ت')}</div><h3 style="font-size:17px;font-weight:900">${t.name||'—'}</h3><div style="color:var(--primary);font-size:12px;margin:3px 0">🔧 ${t.speciality||'عام'}</div><div style="font-size:12px;color:var(--text-muted)">📞 ${t.phone||'—'} | 📍 ${t.location||'—'}</div><div style="margin-top:6px">${renderStars(t.rating||0)} <span style="font-size:11px;color:var(--text-muted)">${t.rating?t.rating.toFixed(1)+'/5 ('+t.ratingsCount+')':'—'}</span></div></div>
    <div style="margin-bottom:13px"><div class="section-title" style="font-size:13px">🛠 الخدمات</div>${ss.docs.length?ss.docs.map(d=>{const s=d.data();return`<div class="service-item"><div class="service-name">${s.name}</div><div class="service-price">${(s.price||0).toLocaleString()} DA</div></div>`;}).join(''):'<p style="color:var(--text-muted);font-size:12px">لا توجد خدمات</p>'}</div>
    <div style="margin-bottom:13px"><div class="section-title" style="font-size:13px">⭐ التقييمات</div>${rs.docs.length?rs.docs.map(d=>{const r=d.data();return`<div style="padding:8px;border-radius:8px;border:1px solid var(--border-card);margin-bottom:6px"><div style="display:flex;justify-content:space-between;margin-bottom:2px"><strong style="font-size:11px">${r.userName||'مستخدم'}</strong><span>${'⭐'.repeat(r.rating||0)}</span></div>${r.comment?`<p style="font-size:11px;color:var(--text-secondary)">${r.comment}</p>`:''}</div>`;}).join(''):'<p style="color:var(--text-muted);font-size:12px">لا توجد تقييمات</p>'}</div>
    <div style="display:flex;gap:8px"><button class="btn-primary" onclick="openRateModal('${uid}');closeModal('techModal')">⭐ تقييم</button><a class="btn-secondary" href="messages.html" style="flex:1;display:flex;align-items:center;justify-content:center;text-decoration:none">✉️ مراسلة</a></div>`;
  }catch(e){el.innerHTML=`<p style="color:var(--danger)">${e.message}</p>`;}
}

var selectedRating=0;
function openRateModal(uid){document.getElementById('rateTechId').value=uid;selectedRating=0;document.querySelectorAll('#starSelector .star').forEach(s=>s.textContent='☆');openModal('rateModal');}
async function submitRating(){
  const uid=document.getElementById('rateTechId').value,comment=document.getElementById('rateComment').value.trim(),errEl=document.getElementById('rateErr');errEl.textContent='';
  if(!selectedRating){errEl.textContent='اختر تقييماً';return;}
  try{
    const ex=await db.collection(COLLECTIONS.RATINGS).where('userId','==',currentUser.uid).where('technicianId','==',uid).get();
    if(!ex.empty){errEl.textContent='قيّمت هذا التقني مسبقاً';return;}
    await db.collection(COLLECTIONS.RATINGS).add({userId:currentUser.uid,userName:currentUser.name,technicianId:uid,rating:selectedRating,comment,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
    const td=await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).get();const t=td.data();
    const nc=(t.ratingsCount||0)+1,nr=((t.rating||0)*(t.ratingsCount||0)+selectedRating)/nc;
    await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).update({rating:parseFloat(nr.toFixed(1)),ratingsCount:nc});
    closeModal('rateModal');showToast('تم إرسال تقييمك ⭐','success');
  }catch(err){errEl.textContent='خطأ: '+err.message;}
}

// ═══════════════════ NOTIFICATIONS (FIXED) ═══════════════════
async function loadDashNotifs() {
  const el=document.getElementById('dashNotifs'); if(!el) return;
  try{
    const snap=await db.collection(COLLECTIONS.NOTIFICATIONS).where('userId','==',currentUser.uid).get();
    if(!snap.size){el.innerHTML='<div class="empty-state"><div class="empty-icon">🔔</div><p>لا توجد إشعارات</p></div>';return;}
    // ترتيب يدوي
    const items=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?b.createdAt.toMillis():0)-(a.createdAt?.toMillis?a.createdAt.toMillis():0)).slice(0,4);
    el.innerHTML=items.map(n=>notifItem(n)).join('');
  }catch(e){el.innerHTML=`<p style="color:var(--danger);font-size:12px">${e.message}</p>`;}
}

async function loadNotifs() {
  const el=document.getElementById('notifList'); el.innerHTML='<div class="spinner"></div>';
  try{
    const snap=await db.collection(COLLECTIONS.NOTIFICATIONS).where('userId','==',currentUser.uid).get();
    if(!snap.size){el.innerHTML='<div class="empty-state"><div class="empty-icon">🔔</div><p>لا توجد إشعارات</p></div>';return;}
    const items=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?b.createdAt.toMillis():0)-(a.createdAt?.toMillis?a.createdAt.toMillis():0));
    el.innerHTML=items.map(n=>notifItem(n)).join('');
  }catch(e){el.innerHTML=`<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`;}
}

function notifItem(n){
  const icons={welcome:'🎉',accepted:'✅',rejected:'❌',info:'ℹ️',rating:'⭐',new_tech:'👨‍🔧',warning:'⚠️',maintenance_reminder:'🔧'};
  return `<div class="notif-item ${n.read?'':'unread'}" onclick="markRead('${n.id}')"><div class="notif-icon">${icons[n.type]||'🔔'}</div><div class="notif-text"><h4>${n.title}</h4><p>${n.message}</p><div class="notif-date">${timeAgo(n.createdAt)}</div></div>${!n.read?'<div class="badge badge-primary" style="align-self:flex-start;font-size:9px">جديد</div>':''}</div>`;
}
async function markRead(id){try{await db.collection(COLLECTIONS.NOTIFICATIONS).doc(id).update({read:true});}catch(e){}}
async function markAllRead(){
  try{const snap=await db.collection(COLLECTIONS.NOTIFICATIONS).where('userId','==',currentUser.uid).where('read','==',false).get();const b=db.batch();snap.docs.forEach(d=>b.update(d.ref,{read:true}));await b.commit();await loadNotifs();showToast('تم تحديد الكل ✅','success');}catch(e){showToast('خطأ: '+e.message,'error');}
}

// ═══════════════════ SOCIAL (FIXED COMMENTS) ═══════════════════
async function loadFeed(){
  const el=document.getElementById('feedList'); el.innerHTML='<div class="spinner"></div>';
  try{
    const snap=await db.collection(COLLECTIONS.POSTS).get();
    if(!snap.size){el.innerHTML='<div class="empty-state"><div class="empty-icon">💬</div><p>لا توجد منشورات بعد</p></div>';return;}
    const posts=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?b.createdAt.toMillis():0)-(a.createdAt?.toMillis?a.createdAt.toMillis():0));
    const postsWithLikes=await Promise.all(posts.map(async p=>{try{const l=await db.collection(COLLECTIONS.POSTS).doc(p.id).collection('likes').doc(currentUser.uid).get();p.likedByMe=l.exists;}catch(_){p.likedByMe=false;}return p;}));
    el.innerHTML=postsWithLikes.map(postCard).join('');
    loadActiveMembers(posts);
  }catch(e){el.innerHTML=`<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`;}
}

function postCard(p){
  return `<div class="post-card"><div class="post-header"><div class="avatar">${getInitials(p.authorName||'م')}</div><div><div class="post-user-name">${p.authorName||'—'}</div><div class="post-time">${timeAgo(p.createdAt)}</div></div></div><div class="post-body">${p.content||''}</div>${p.imageUrl?`<img src="${p.imageUrl}" class="post-img" onerror="this.style.display='none'"/>`:''}
  <div class="post-actions"><button class="post-action-btn ${p.likedByMe?'liked':''}" onclick="toggleLike('${p.id}',${p.likedByMe})">${p.likedByMe?'❤️':'🤍'} ${p.likes||0}</button><button class="post-action-btn" onclick="openComments('${p.id}')">💬 ${p.commentsCount||0}</button>${p.authorId===currentUser.uid?`<button class="post-action-btn" onclick="deletePost('${p.id}')" style="margin-right:auto;color:var(--danger)">🗑️</button>`:''}</div></div>`;
}

function loadActiveMembers(posts){
  const el=document.getElementById('activeMembers');if(!el)return;
  const map={};posts.forEach(p=>{if(!map[p.authorId])map[p.authorId]={name:p.authorName||'م',c:0};map[p.authorId].c++;});
  const s=Object.entries(map).sort((a,b)=>b[1].c-a[1].c).slice(0,5);
  el.innerHTML=s.map(e=>`<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border-subtle)"><div class="avatar" style="width:30px;height:30px;font-size:11px">${getInitials(e[1].name)}</div><div style="flex:1;font-size:12px;font-weight:700">${e[1].name}</div><span class="badge badge-primary">${e[1].c}</span></div>`).join('')||'<p style="color:var(--text-muted);font-size:12px">لا بيانات</p>';
}

async function submitPost(e){
  e.preventDefault();
  const content=document.getElementById('postContent').value.trim(),img=document.getElementById('postImage').value.trim();
  try{await db.collection(COLLECTIONS.POSTS).add({authorId:currentUser.uid,authorName:currentUser.name,content,imageUrl:img||'',likes:0,commentsCount:0,createdAt:firebase.firestore.FieldValue.serverTimestamp()});closeModal('postModal');e.target.reset();showToast('تم النشر 🚀','success');await loadFeed();}
  catch(err){const e2=document.getElementById('postErr');if(e2)e2.textContent='خطأ: '+err.message;}
}

async function toggleLike(id,liked){
  const lr=db.collection(COLLECTIONS.POSTS).doc(id).collection('likes').doc(currentUser.uid),pr=db.collection(COLLECTIONS.POSTS).doc(id);
  if(liked){await lr.delete();await pr.update({likes:firebase.firestore.FieldValue.increment(-1)});}
  else{await lr.set({userId:currentUser.uid});await pr.update({likes:firebase.firestore.FieldValue.increment(1)});}
  await loadFeed();
}

async function deletePost(id){if(!confirm('حذف؟'))return;await db.collection(COLLECTIONS.POSTS).doc(id).delete();showToast('تم الحذف','info');await loadFeed();}

// FIX: openComments and submitComment
async function openComments(postId){
  openModal('commentsModal');
  document.getElementById('commentPostId').value=postId;
  const el=document.getElementById('commentsList'); el.innerHTML='<div class="spinner"></div>';
  try{
    const snap=await db.collection(COLLECTIONS.COMMENTS).where('postId','==',postId).get();
    const comments=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.createdAt?.toMillis?a.createdAt.toMillis():0)-(b.createdAt?.toMillis?b.createdAt.toMillis():0));
    if(!comments.length){el.innerHTML='<p style="color:var(--text-muted);text-align:center;padding:16px">لا توجد تعليقات بعد</p>';return;}
    el.innerHTML=comments.map(c=>`<div style="padding:9px;border-radius:8px;border:1px solid var(--border-card);margin-bottom:7px"><div style="display:flex;gap:7px;align-items:center;margin-bottom:4px"><div class="avatar" style="width:26px;height:26px;font-size:9px">${getInitials(c.authorName||'م')}</div><strong style="font-size:12px">${c.authorName||'مستخدم'}</strong><span style="font-size:10px;color:var(--text-muted);margin-right:auto">${timeAgo(c.createdAt)}</span></div><p style="font-size:12px;color:var(--text-secondary);line-height:1.6">${c.content||''}</p></div>`).join('');
  }catch(e){el.innerHTML=`<p style="color:var(--danger);font-size:12px">${e.message}</p>`;}
}

// FIX: submitComment - was missing proper function
async function submitComment(e){
  e.preventDefault();
  const postId=document.getElementById('commentPostId').value;
  const input=document.getElementById('commentInput');
  const content=input.value.trim();
  if(!content){return;}
  try{
    await db.collection(COLLECTIONS.COMMENTS).add({
      postId,
      authorId:currentUser.uid,
      authorName:currentUser.name||'مستخدم',
      content,
      createdAt:firebase.firestore.FieldValue.serverTimestamp()
    });
    await db.collection(COLLECTIONS.POSTS).doc(postId).update({commentsCount:firebase.firestore.FieldValue.increment(1)});
    input.value='';
    showToast('تم إرسال التعليق 💬','success');
    await openComments(postId); // reload comments
  }catch(err){showToast('خطأ: '+err.message,'error');}
}

// ═══════════════════ PROFILE ═══════════════════
async function loadProfile(){
  document.getElementById('profAvatar').textContent=getInitials(currentUser.name||'م');
  document.getElementById('profName').textContent=currentUser.name||'—';
  document.getElementById('profInfo').innerHTML=`
    <div class="profile-info-item"><span class="profile-info-label">📧 البريد</span><span class="profile-info-value">${currentUser.email||'—'}</span></div>
    <div class="profile-info-item"><span class="profile-info-label">📞 الهاتف</span><span class="profile-info-value">${currentUser.phone||'غير مضاف'}</span></div>`;
  try{const posts=await db.collection(COLLECTIONS.POSTS).where('authorId','==',currentUser.uid).get();const e=document.getElementById('myPostCnt');if(e)e.textContent=posts.size;}catch(_){}
}

function openEditProfile(){
  document.getElementById('editNameInp').value=currentUser.name||'';
  document.getElementById('editPhoneInp').value=currentUser.phone||'';
  openModal('editProfileModal');
}

async function saveProfile(e){
  e.preventDefault();
  const name=document.getElementById('editNameInp').value.trim(),phone=document.getElementById('editPhoneInp').value.trim();
  try{
    await db.collection(COLLECTIONS.USERS).doc(currentUser.uid).update({name,phone});
    currentUser.name=name;currentUser.phone=phone;
    document.getElementById('sideName').textContent=name;
    document.getElementById('sideAvatar').textContent=getInitials(name);
    closeModal('editProfileModal');showToast('تم الحفظ ✅','success');await loadProfile();
  }catch(err){const e2=document.getElementById('editProfErr');if(e2)e2.textContent='خطأ: '+err.message;}
}

async function changePassword(e){
  e.preventDefault();
  const cp=document.getElementById('curPass').value,np=document.getElementById('newPass').value,errEl=document.getElementById('passErr');errEl.textContent='';
  try{
    const cred=firebase.auth.EmailAuthProvider.credential(currentUser.email,cp);
    await auth.currentUser.reauthenticateWithCredential(cred);
    await auth.currentUser.updatePassword(np);
    closeModal('changePassModal');showToast('تم تغيير كلمة المرور ✅','success');
  }catch(err){errEl.textContent=err.code==='auth/wrong-password'?'كلمة المرور الحالية خاطئة':'خطأ: '+err.message;}
}