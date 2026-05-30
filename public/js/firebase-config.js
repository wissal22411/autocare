const firebaseConfig = {
  apiKey: "AIzaSyCS4MyzqrGUeO0xh7JygFOlwF7c4FIUz-8",
  authDomain: "autocar-d2e2d.firebaseapp.com",
  projectId: "autocar-d2e2d",
  storageBucket: "autocar-d2e2d.firebasestorage.app",
  messagingSenderId: "1062339620508",
  appId: "1:1062339620508:web:a0af0edabd2624ce400759"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db   = firebase.firestore();
const COLLECTIONS = {
  USERS:'users', TECHNICIANS:'technicians',
  SERVICES:'services', RATINGS:'ratings', NOTIFICATIONS:'notifications',
  POSTS:'posts', COMMENTS:'comments'
};
async function getCurrentUserData() {
  const u = auth.currentUser; if (!u) return null;
  const doc = await db.collection(COLLECTIONS.USERS).doc(u.uid).get();
  if (!doc.exists) return null;
  const data = { uid: u.uid, ...doc.data() };
  if (data.role === 'technician') {
    try {
      const techDoc = await db.collection(COLLECTIONS.TECHNICIANS).doc(u.uid).get();
      data.verified = techDoc.exists ? techDoc.data().verified === true : false;
    } catch(e) { data.verified = data.verified === true; }
  }
  return data;
}
function showToast(msg, type='info') {
  const t = document.getElementById('toast'); if (!t) return;
  t.textContent = msg; t.className = 'show toast-' + type;
  clearTimeout(t._x); t._x = setTimeout(() => { t.className = ''; }, 3200);
}
function formatDate(ts) {
  if (!ts) return '—';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('ar-DZ', { year:'numeric', month:'short', day:'numeric' });
}
function timeAgo(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  const s = Math.floor((Date.now() - d) / 1000);
  if (s < 60) return 'الآن';
  if (s < 3600) return 'منذ ' + Math.floor(s/60) + ' د';
  if (s < 86400) return 'منذ ' + Math.floor(s/3600) + ' س';
  return 'منذ ' + Math.floor(s/86400) + ' يوم';
}
function getInitials(name) {
  if (!name) return '?';
  const p = name.trim().split(' ');
  return p.length >= 2 ? p[0][0] + p[1][0] : name.substring(0,2);
}
function renderStars(r) { return '<span class="stars">' + '⭐'.repeat(Math.floor(r||0)) + '</span>'; }
function redirectByRole(role) {
  const m = { user:'pages/user-dashboard.html', technician:'pages/tech-dashboard.html', admin:'pages/admin-dashboard.html' };
  window.location.href = m[role] || 'index.html';
}
console.log('✅ AutoCare Firebase OK - Project: autocar-d2e2d');