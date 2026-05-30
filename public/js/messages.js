// ============================================
//  AUTOCARE — Real-time Messages
// ============================================

let currentUser = null;
let activeConvId = null;
let messagesListener = null;
let allConversations = [];

// Auth guard
auth.onAuthStateChanged(async (user) => {
  if (!user) { window.location.href = '../index.html'; return; }
  currentUser = await getCurrentUserData();
  if (!currentUser) { window.location.href = '../index.html'; return; }
  await loadConversations();
});

// ===== CONVERSATION ID =====
function getConvId(uid1, uid2) {
  return [uid1, uid2].sort().join('_');
}

// ===== LOAD CONVERSATIONS =====
async function loadConversations() {
  const el = document.getElementById('convList');

  // Get all users to chat with
  const snap = await db.collection(COLLECTIONS.USERS)
    .where('uid', '!=', currentUser.uid)
    .get();

  allConversations = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  // For each user, get last message
  const convData = await Promise.all(allConversations.map(async (u) => {
    const convId = getConvId(currentUser.uid, u.uid);
    const lastMsgSnap = await db.collection('conversations')
      .doc(convId)
      .collection('messages')
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get();

    const lastMsg = lastMsgSnap.empty ? null : lastMsgSnap.docs[0].data();

    // Count unread
    const unreadSnap = await db.collection('conversations')
      .doc(convId)
      .collection('messages')
      .where('receiverId', '==', currentUser.uid)
      .where('read', '==', false)
      .get();

    return { ...u, lastMsg, unread: unreadSnap.size, convId };
  }));

  // Sort by last message time
  convData.sort((a, b) => {
    const aTime = a.lastMsg?.createdAt?.seconds || 0;
    const bTime = b.lastMsg?.createdAt?.seconds || 0;
    return bTime - aTime;
  });

  renderConversations(convData);
}

function renderConversations(convs) {
  const el = document.getElementById('convList');
  if (!convs.length) {
    el.innerHTML = `<div class="empty-state" style="padding:40px 20px"><div class="empty-icon">👥</div><p>لا يوجد مستخدمون بعد</p></div>`;
    return;
  }

  const roleLabels = { user: 'مستخدم', technician: '👨‍🔧 تقني', admin: '👑 مشرف' };

  el.innerHTML = convs.map(u => `
    <div class="conv-item ${activeConvId === u.convId ? 'active' : ''}"
         onclick="openChat('${u.uid}', '${u.name.replace(/'/g,"\\'")}', '${u.role || 'user'}')">
      <div class="avatar">${getInitials(u.name)}</div>
      <div class="conv-item-info">
        <div class="conv-item-name">${u.name}</div>
        <div class="conv-item-last">${u.lastMsg ? u.lastMsg.text : 'لا توجد رسائل'}</div>
      </div>
      <div class="conv-item-meta">
        <div class="conv-item-time">${u.lastMsg ? timeAgo(u.lastMsg.createdAt) : ''}</div>
        ${u.unread > 0 ? `<div class="conv-unread">${u.unread}</div>` : ''}
      </div>
    </div>
  `).join('');
}

function filterConvs() {
  const q = document.getElementById('convSearch').value.toLowerCase();
  const filtered = allConversations.filter(u => u.name.toLowerCase().includes(q));
  renderConversations(filtered.map(u => ({ ...u, convId: getConvId(currentUser.uid, u.uid) })));
}

// ===== OPEN CHAT =====
async function openChat(userId, userName, userRole) {
  const convId = getConvId(currentUser.uid, userId);
  activeConvId = convId;

  // Update UI
  document.getElementById('chatEmpty').style.display = 'none';
  const activeChat = document.getElementById('activeChat');
  activeChat.style.display = 'flex';
  activeChat.style.flexDirection = 'column';

  document.getElementById('chatAvatar').textContent = getInitials(userName);
  document.getElementById('chatUserName').textContent = userName;
  const roleLabels = { user: 'مستخدم', technician: '👨‍🔧 تقني', admin: '👑 مشرف' };
  document.getElementById('chatUserRole').textContent = roleLabels[userRole] || userRole;

  // Mobile: show chat panel
  if (window.innerWidth <= 768) {
    document.querySelector('.conversations-panel').classList.add('hidden');
    document.querySelector('.chat-panel').classList.add('active');
  }

  // Store receiver for sending
  activeChat.dataset.receiverId = userId;
  activeChat.dataset.receiverName = userName;

  // Mark messages as read
  const unreadSnap = await db.collection('conversations')
    .doc(convId).collection('messages')
    .where('receiverId', '==', currentUser.uid)
    .where('read', '==', false)
    .get();
  const batch = db.batch();
  unreadSnap.docs.forEach(d => batch.update(d.ref, { read: true }));
  await batch.commit();

  // Listen to messages in real-time
  if (messagesListener) messagesListener();
  messagesListener = db.collection('conversations')
    .doc(convId)
    .collection('messages')
    .orderBy('createdAt', 'asc')
    .onSnapshot(snap => renderMessages(snap.docs));

  await loadConversations();
  document.getElementById('msgInput').focus();
}

function renderMessages(docs) {
  const area = document.getElementById('messagesArea');
  if (!docs.length) {
    area.innerHTML = `<div style="text-align:center; color:var(--text-muted); margin-top:40px; font-size:13px">ابدأ المحادثة الآن 👇</div>`;
    return;
  }

  let lastDate = '';
  area.innerHTML = docs.map(d => {
    const msg = d.data();
    const mine = msg.senderId === currentUser.uid;
    const msgDate = msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleDateString('ar-DZ') : '';
    let dateDivider = '';
    if (msgDate && msgDate !== lastDate) {
      dateDivider = `<div class="msg-date-divider">${msgDate}</div>`;
      lastDate = msgDate;
    }
    const time = msg.createdAt?.toDate
      ? msg.createdAt.toDate().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })
      : '';

    return `
      ${dateDivider}
      <div class="msg-bubble ${mine ? 'mine' : 'theirs'}">
        ${msg.text}
        <span class="msg-time">${time} ${mine ? (msg.read ? '✓✓' : '✓') : ''}</span>
      </div>
    `;
  }).join('');

  // Scroll to bottom
  area.scrollTop = area.scrollHeight;
}

// ===== SEND MESSAGE =====
async function sendMessage() {
  const input = document.getElementById('msgInput');
  const text = input.value.trim();
  if (!text) return;

  const activeChat = document.getElementById('activeChat');
  const receiverId = activeChat.dataset.receiverId;
  const receiverName = activeChat.dataset.receiverName;

  if (!receiverId) return;

  const convId = getConvId(currentUser.uid, receiverId);
  input.value = '';

  try {
    await db.collection('conversations').doc(convId)
      .collection('messages').add({
        text,
        senderId: currentUser.uid,
        senderName: currentUser.name,
        receiverId,
        receiverName,
        read: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });

    // Update conversation metadata
    await db.collection('conversations').doc(convId).set({
      participants: [currentUser.uid, receiverId],
      lastMessage: text,
      lastMessageAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

  } catch (err) {
    showToast('خطأ في الإرسال: ' + err.message, 'error');
  }
}

function closeChat() {
  document.querySelector('.conversations-panel').classList.remove('hidden');
  document.querySelector('.chat-panel').classList.remove('active');
  if (messagesListener) messagesListener();
}

function callUser() {
  showToast('ميزة الاتصال قادمة قريباً 📞', 'info');
}
