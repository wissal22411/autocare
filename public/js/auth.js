// AutoCare — Auth v3
const R = { name:'', email:'', pass:'', verified:false };
let timerID = null;
const G = id => document.getElementById(id);
function setBusy(id, on) {
  const b=G(id); if(!b) return;
  b.disabled=on;
  b.querySelector('.t')?.classList.toggle('hidden',on);
  b.querySelector('.l')?.classList.toggle('hidden',!on);
}
function setErr(id, msg) { const e=G(id); if(e) e.innerHTML=msg||''; }
function showPanel(id) {
  ['formLogin','formStep1','formStep2','formStep3','formPending'].forEach(x=>{
    const el=G(x); if(!el) return; el.classList.remove('active'); el.style.display='';
  });
  const el=G(id); if(!el) return;
  if(id==='formPending'){el.style.display='block';el.classList.add('active');}
  else el.classList.add('active');
}
function switchTab(tab) {
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab')[tab==='login'?0:1].classList.add('active');
  stopTimer(); showPanel(tab==='login'?'formLogin':'formStep1');
}
function goStep(n) { stopTimer(); if(n===1) showPanel('formStep1'); if(n===2) showPanel('formStep2'); if(n===3) showPanel('formStep3'); }
function toggleTech(role) { const tf=G('techFields'); if(tf) tf.style.display=role==='technician'?'block':'none'; }
function showDoc(inp) { const d=G('docName'); if(d) d.textContent=inp.files[0]?'✅ '+inp.files[0].name:''; }

auth.onAuthStateChanged(async u => {
  if(!u) return;
  const d=await getCurrentUserData(); if(!d) return;
  if(d.role==='technician'&&!d.verified){await auth.signOut();return;}
  redirectByRole(d.role);
});

// LOGIN
async function doLogin(e) {
  e.preventDefault(); setErr('loginErr'); setBusy('btnLogin',true);
  try {
    await auth.signInWithEmailAndPassword(G('lEmail').value.trim(),G('lPass').value);
    const d=await getCurrentUserData();
    if(!d){await auth.signOut();setErr('loginErr','خطأ في البيانات');return;}
    if(d.banned){await auth.signOut();setErr('loginErr','🚫 الحساب محظور');return;}
    if(d.role==='technician'&&!d.verified){await auth.signOut();setErr('loginErr','⏳ حسابك قيد المراجعة');return;}
    showToast('مرحباً '+d.name+' 👋','success');
    setTimeout(()=>redirectByRole(d.role),700);
  } catch(err) {
    const m={'auth/user-not-found':'البريد غير مسجل','auth/wrong-password':'كلمة المرور خاطئة','auth/invalid-credential':'بيانات خاطئة','auth/too-many-requests':'محاولات كثيرة'};
    setErr('loginErr',m[err.code]||'حدث خطأ');
  } finally { setBusy('btnLogin',false); }
}

// STEP 1
async function sendOTP() {
  setErr('err1');
  const name=G('s1Name').value.trim(), email=G('s1Email').value.trim().toLowerCase();
  const pass=G('s1Pass').value, pass2=G('s1Pass2').value;
  if(name.length<2){setErr('err1','⚠️ أدخل اسمك الكامل');return;}
  if(!email.includes('@')){setErr('err1','⚠️ بريد إلكتروني غير صحيح');return;}
  if(pass.length<6){setErr('err1','⚠️ كلمة المرور 6 أحرف على الأقل');return;}
  if(pass!==pass2){setErr('err1','❌ كلمتا المرور غير متطابقتين');return;}
  setBusy('btnSendOtp',true);
  try {
    const methods=await auth.fetchSignInMethodsForEmail(email);
    if(methods&&methods.length>0){
      G('err1').innerHTML='⚠️ البريد مسجل مسبقاً — <a href="#" onclick="switchTab(\'login\');return false" style="color:#FF6B00;font-weight:700">سجّل دخولك</a>';
      setBusy('btnSendOtp',false); return;
    }
  } catch(_){}
  R.name=name; R.email=email; R.pass=pass; R.verified=false;
  try {
    const res=await fetch('/api/otp/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,name})});
    const data=await res.json();
    showPanel('formStep2');
    G('otpHint').textContent='📩 تم إرسال الكود إلى '+email;
    clearBoxes(); startTimer(600);
    setTimeout(()=>G('o0').focus(),250);
    if(data.devCode){showToast('🛠 DEV الكود: '+data.devCode,'info');data.devCode.split('').forEach((c,i)=>{const b=G('o'+i);if(b){b.value=c;b.classList.add('filled');}});}
    else showToast('📩 تم إرسال الكود','success');
  } catch(_){setErr('err1','❌ الخادم غير شغّال — شغّل: npm start');}
  finally{setBusy('btnSendOtp',false);}
}

// OTP BOXES
function oIn(el,i){el.value=el.value.replace(/\D/g,'').slice(0,1);if(el.value){el.classList.add('filled');if(i<5)G('o'+(i+1)).focus();else setTimeout(verifyOTP,300);}else el.classList.remove('filled','success');}
function oKD(e,i){if(e.key==='Backspace'){const b=G('o'+i);if(!b.value&&i>0){const p=G('o'+(i-1));p.value='';p.classList.remove('filled','success');p.focus();}}if(e.key==='ArrowLeft'&&i>0)G('o'+(i-1)).focus();if(e.key==='ArrowRight'&&i<5)G('o'+(i+1)).focus();}
function oPst(e){const p=(e.clipboardData||window.clipboardData).getData('text').replace(/\D/g,'').slice(0,6);if(!p)return;e.preventDefault();p.split('').forEach((c,i)=>{const b=G('o'+i);if(b){b.value=c;b.classList.add('filled');}});G('o'+(Math.min(p.length,6)-1)).focus();if(p.length===6)setTimeout(verifyOTP,300);}
const getCode=()=>[0,1,2,3,4,5].map(i=>G('o'+i)?.value||'').join('');
function setBoxState(s){[0,1,2,3,4,5].forEach(i=>{const b=G('o'+i);if(!b)return;b.classList.remove('filled','success','error');if(s)b.classList.add(s);});}
function clearBoxes(){[0,1,2,3,4,5].forEach(i=>{const b=G('o'+i);if(b){b.value='';b.classList.remove('filled','success','error');}});}

// STEP 2
async function verifyOTP() {
  const code=getCode(); setErr('err2');
  if(code.length<6){setErr('err2','أدخل الكود كاملاً (6 أرقام)');return;}
  setBusy('btnVerify',true);
  try {
    const res=await fetch('/api/otp/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:R.email,code})});
    const data=await res.json();
    if(data.success){
      setBoxState('success'); stopTimer(); R.verified=true;
      showToast('✅ تم التحقق من بريدك!','success');
      setTimeout(()=>{showPanel('formStep3');const ve=G('verEmail');if(ve)ve.textContent=R.email;},500);
    } else {
      setErr('err2',data.message||'الكود خاطئ');
      setBoxState('error');
      setTimeout(()=>{setBoxState(null);clearBoxes();G('o0').focus();},700);
    }
  } catch(_){setErr('err2','❌ الخادم غير شغّال');}
  finally{setBusy('btnVerify',false);}
}

async function resendOTP() {
  G('btnResend').disabled=true; setErr('err2'); clearBoxes();
  try {
    const res=await fetch('/api/otp/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:R.email,name:R.name})});
    const data=await res.json();
    startTimer(600);
    if(data.devCode){showToast('🛠 DEV: '+data.devCode,'info');data.devCode.split('').forEach((c,i)=>{const b=G('o'+i);if(b){b.value=c;b.classList.add('filled');}});}
    else showToast('📩 تم إرسال كود جديد','success');
    setTimeout(()=>G('o0').focus(),200);
  } catch(_){showToast('❌ خطأ في الاتصال','error');}
}

function startTimer(secs) {
  stopTimer(); let rem=secs;
  G('btnResend').disabled=true;
  const tr=G('timerRow'); if(tr) tr.style.display='';
  timerID=setInterval(()=>{
    rem--;
    const m=Math.floor(rem/60),s=rem%60;
    const tn=G('timerNum'); if(tn){tn.textContent=m+':'+String(s).padStart(2,'0');tn.style.color=rem<=60?'#ff4757':'#FF6B00';}
    if(rem===540){const rb=G('btnResend');if(rb)rb.disabled=false;}
    if(rem<=0){
      stopTimer();
      const tr2=G('timerRow'); if(tr2) tr2.innerHTML='<span style="color:#ff4757">⏰ انتهت صلاحية الكود</span>';
      setBoxState('error'); setTimeout(()=>{setBoxState(null);clearBoxes();},800);
      const rb=G('btnResend');if(rb)rb.disabled=false;
    }
  },1000);
}
function stopTimer(){if(timerID){clearInterval(timerID);timerID=null;}}

// STEP 3
async function createAccount(e) {
  e.preventDefault(); setErr('err3');
  if(!R.verified){setErr('err3','❌ انتهت جلسة التحقق — ابدأ من جديد');setTimeout(()=>showPanel('formStep1'),1500);return;}
  const role=G('s3Role').value, phone=G('s3Phone').value.trim();
  let spec='',city='',exp='',msg='',docFile='';
 async function createAccount(e) {
  e.preventDefault();

  try {

    // إنشاء الحساب
    const cred = await auth.createUserWithEmailAndPassword(
      regData.email,
      regData.password
    );

    const user = cred.user;

    const role = document.getElementById('s3Role').value;

    // مستخدم عادي
    if (role === 'user') {

      await db.collection('users').doc(user.uid).set({
        uid: user.uid,
        name: regData.name,
        email: regData.email,
        role: 'user',
        banned: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      window.location.href = 'dashboard.html';
      return;
    }

    // تقني
    if (role === 'technician') {

      // users
      await db.collection('users').doc(user.uid).set({
        uid: user.uid,
        name: regData.name,
        email: regData.email,
        phone: document.getElementById('s3Phone').value || '',
        role: 'technician',
        verified: false,
        banned: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // technicians
      await db.collection('technicians').doc(user.uid).set({
        uid: user.uid,
        name: regData.name,
        email: regData.email,
        phone: document.getElementById('s3Phone').value || '',
        speciality: document.getElementById('s3Spec').value,
        location: document.getElementById('s3City').value,
        experience: document.getElementById('s3Exp').value,
        message: document.getElementById('s3Msg').value || '',
        docFileName: document.getElementById('s3Doc').files[0]?.name || '',
        verified: false,
        rating: 0,
        ratingsCount: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      document.getElementById('formStep3').style.display = 'none';
      document.getElementById('formPending').style.display = 'block';
    }

  } catch(err) {
    console.log(err);
    document.getElementById('err3').textContent = err.message;
  }
}
  setBusy('btnCreate',true);
  try {
    const result=await auth.createUserWithEmailAndPassword(R.email,R.pass);
    const uid=result.user.uid;
    await db.collection(COLLECTIONS.USERS).doc(uid).set({uid,name:R.name,email:R.email,phone:phone||'',role,emailVerified:true,banned:false, verified: role==='technician' ? false : true, createdAt:firebase.firestore.FieldValue.serverTimestamp()});
    if(role==='user'){
      await db.collection(COLLECTIONS.NOTIFICATIONS).add({userId:uid,title:'مرحباً بك في AutoCare 🎉',message:'أهلاً '+R.name+'! حسابك جاهز.',type:'welcome',read:false,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
      fetch('/api/email/welcome',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:R.email,name:R.name})}).catch(()=>{});
      showToast('تم إنشاء حسابك 🎉','success');
      setTimeout(()=>redirectByRole('user'),800);
    } else {
      await db.collection(COLLECTIONS.TECHNICIANS).doc(uid).set({uid,name:R.name,email:R.email,phone:phone||'',speciality:spec,location:city,experience:exp,message:msg,docFileName:docFile,rating:0,ratingsCount:0,verified:false,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
      const admins=await db.collection(COLLECTIONS.USERS).where('role','==','admin').get();
      const batch=db.batch();
      admins.docs.forEach(d=>{const ref=db.collection(COLLECTIONS.NOTIFICATIONS).doc();batch.set(ref,{userId:d.id,title:'👨‍🔧 طلب تقني: '+R.name,message:R.name+' — '+spec+' | '+R.email,type:'new_tech',techEmail:R.email,read:false,createdAt:firebase.firestore.FieldValue.serverTimestamp()});});
      await batch.commit();
      if(admins.docs.length>0){const ae=admins.docs[0].data().email;fetch('/api/email/admin-new-tech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({adminEmail:ae,techName:R.name,techEmail:R.email,speciality:spec,location:city,experience:exp,message:msg,docFileName:docFile})}).catch(()=>{});}
      await auth.signOut(); showPanel('formPending'); showToast('تم إرسال طلبك للإدارة ✅','success');
    }
  } catch(err) {
    const m={'auth/email-already-in-use':'هذا البريد مسجل مسبقاً','auth/weak-password':'كلمة المرور ضعيفة'};
    setErr('err3',m[err.code]||'حدث خطأ: '+err.message);
  } finally{setBusy('btnCreate',false);}
}
