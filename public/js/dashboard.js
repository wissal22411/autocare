// AutoCare — Shared Dashboard
var currentUser = null;

function initTheme() {
  const t = localStorage.getItem('acTheme') || 'dark';
  if (t === 'light') document.documentElement.setAttribute('data-theme','light');
  const btn = document.getElementById('themeBtn'); if (btn) btn.textContent = t==='light'?'🌙':'☀️';
}
function toggleTheme() {
  const cur = localStorage.getItem('acTheme')||'dark', next = cur==='dark'?'light':'dark';
  if (next==='light') document.documentElement.setAttribute('data-theme','light');
  else document.documentElement.removeAttribute('data-theme');
  localStorage.setItem('acTheme', next);
  const btn = document.getElementById('themeBtn'); if (btn) btn.textContent = next==='light'?'🌙':'☀️';
}
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => { p.style.display='none'; p.classList.remove('active'); });
  const p = document.getElementById('page-'+id); if (p) { p.style.display='block'; p.classList.add('active'); }
  document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
  const ni = document.querySelector('.nav-item[onclick*="\''+id+'\'"]'); if (ni) ni.classList.add('active');
  document.querySelectorAll('.mobile-nav-item').forEach(i => i.classList.remove('active'));
  const mn = document.querySelector('.mobile-nav-item[onclick*="\''+id+'\'"]'); if (mn) mn.classList.add('active');
  const titles = { dashboard:'الرئيسية', cars:'سياراتي', maintenance:'الصيانة', search:'بحث عن تقني', notifications:'الإشعارات', social:'المجتمع', profile:'حسابي', services:'خدماتي', ratings:'التقييمات', users:'المستخدمون', technicians:'التقنيون', verification:'التحقق', monitoring:'المراقبة' };
  const tt = document.getElementById('topbarTitle'); if (tt) tt.textContent = titles[id]||id;
  if (window.innerWidth<=768) { const sb=document.getElementById('sidebar'); const ov=document.getElementById('sidebarOverlay'); if(sb)sb.classList.remove('open'); if(ov)ov.classList.remove('show'); }
  if (typeof loadPageData === 'function') loadPageData(id);
}
function toggleSidebar() {
  const sb=document.getElementById('sidebar'), ov=document.getElementById('sidebarOverlay');
  if(sb)sb.classList.toggle('open'); if(ov)ov.classList.toggle('show');
}
function openModal(id) { const m=document.getElementById(id); if(m){m.style.display='flex';document.body.style.overflow='hidden';} }
function closeModal(id) { const m=document.getElementById(id); if(m){m.style.display='none';document.body.style.overflow='';} }
async function handleLogout() {
  if (!confirm('هل تريد تسجيل الخروج؟')) return;
  await auth.signOut(); window.location.href='../index.html';
}
var selectedRating = 0;
function selectStar(v) { selectedRating=v; document.querySelectorAll('#starSelector .star').forEach((s,i)=>s.textContent=i<v?'⭐':'☆'); }

auth.onAuthStateChanged(async function(user) {
  if (!user) { window.location.href='../index.html'; return; }
  currentUser = await getCurrentUserData();
  if (!currentUser) { window.location.href='../index.html'; return; }
  initTheme();
  if (typeof initDashboard === 'function') initDashboard(currentUser);
});