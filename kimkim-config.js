// ===== KIM KIM - Firebase + Cloudinary Config =====
(function() {
  'use strict';

  // ✅ FIX: Firebase Config الصحيح من Console
  const firebaseConfig = {
    apiKey: "AIzaSyCCTqma3m5vj4ig9_VhZDQML5A4fzu0uU0",
    authDomain: "kimkim-a01dd.firebaseapp.com",
    databaseURL: "https://kimkim-a01dd-default-rtdb.firebaseio.com",
    projectId: "kimkim-a01dd",
    storageBucket: "kimkim-a01dd.firebasestorage.app",
    messagingSenderId: "813380733728",
    appId: "1:813380733728:web:fa68809eda0c0a2aad6545",
    measurementId: "G-TNBVN4CN1C"
  };

  const CLOUDINARY = {
    cloudName: 'qfuqu0sv',
    uploadPreset: 'kimkim_uploads',
    folder: 'kimkim-reports'
  };

  const ROLES = {
    ADMIN: 'admin',
    DATA_MANAGER: 'data_manager',
    DATA_ENTRY: 'data_entry',
    PARENT: 'parent'
  };

  const PERMISSIONS = {
    admin: ['dashboard', 'finance', 'parents', 'students', 'accounts', 'create-assessment', 'assessment', 'daily-evaluation', 'data-entrants', 'admin-panel', 'employees', 'attendance'],
    data_manager: ['parents', 'students', 'create-assessment', 'assessment', 'daily-evaluation', 'data-entrants', 'admin-panel', 'employees', 'attendance'],
    data_entry: ['create-assessment', 'assessment', 'daily-evaluation'],
    parent: ['parent-portal'],
    employee: ['parents', 'students', 'create-assessment', 'assessment', 'daily-evaluation', 'data-entrants', 'admin-panel', 'employees', 'attendance']
  };

  // ✅ NEW: Promise بيتأكد إن Firebase جاهز
  let firebaseReadyResolve = null;
  const firebaseReadyPromise = new Promise((resolve) => {
    firebaseReadyResolve = resolve;
  });

  function waitForFirebase() {
    return firebaseReadyPromise;
  }

  function loadOneScript(src) {
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => { console.warn('⚠️ فشل:', src); resolve(false); };
      document.head.appendChild(s);
    });
  }

  async function loadSDK() {
    const scripts = [
      'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js',
      'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js',
      'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js'
    ];
    for (const src of scripts) { await loadOneScript(src); }
  }

  function init() {
    if (typeof firebase === 'undefined') { console.warn('⚠️ firebase مش موجود'); return; }
    if (typeof firebase.auth !== 'function') { console.warn('⚠️ firebase.auth مش جاهز'); return; }
    try {
      firebase.initializeApp(firebaseConfig);
      window.fbAuth = firebase.auth();
      window.fbDb = firebase.firestore();
      console.log('✅ Firebase جاهز');
      // ✅ NEW: نطلق الـ Promise بعد ما fbDb يتعمل
      if (firebaseReadyResolve) {
        firebaseReadyResolve(true);
        console.log('🔥 Firestore جاهز للاستخدام');
      }
    } catch (e) { console.error('❌', e); }
  }

  async function uploadToCloudinary(file) {
    if (!file) return null;
    if (file.size > 20 * 1024 * 1024) { alert('⚠️ الملف كبير: ' + file.name); return null; }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY.uploadPreset);
    formData.append('folder', CLOUDINARY.folder);
    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/auto/upload`, { method: 'POST', body: formData });
      const data = await res.json();
      return data.secure_url;
    } catch (e) { console.error('❌ Upload failed:', e); return null; }
  }

  // ✅ FIX: نستنى Firebase قبل ما نقرأ
  async function loadFromFirestore() {
    await waitForFirebase();
    if (!window.fbDb) {
      console.warn('⚠️ Firestore غير متاح بعد الانتظار');
      return null;
    }
    try {
      const doc = await window.fbDb.collection('kimkim_data').doc('main').get();
      if (doc.exists) {
        console.log('✅ تم تحميل البيانات من Firestore');
        return doc.data();
      } else {
        console.log('⚠️ لا توجد بيانات في Firestore');
        return null;
      }
    } catch (e) {
      console.error('❌ خطأ في تحميل البيانات من Firestore:', e);
      return null;
    }
  }

  // ✅ FIX: نستنى Firebase قبل ما نحفظ
  async function saveToFirestore(data) {
    await waitForFirebase();
    if (!window.fbDb) {
      console.warn('⚠️ Firestore غير متاح بعد الانتظار');
      return false;
    }
    try {
      const clean = JSON.parse(JSON.stringify(data));
      if (clean.reports) {
        clean.reports.forEach(r => {
          if (r.files) {
            r.files = r.files.map(f => ({ 
              name: f.name, 
              type: f.type, 
              url: f.url, 
              studentCode: f.studentCode 
            }));
          }
        });
      }
      await window.fbDb.collection('kimkim_data').doc('main').set(clean, { merge: true });
      console.log('✅ تم حفظ البيانات في Firestore');
      return true;
    } catch (e) {
      console.error('❌ خطأ في حفظ البيانات في Firestore:', e);
      return false;
    }
  }

  // ✅ FIX: نستنى Firebase قبل ما نبدأ الـ Real-time
  function listenToFirestore(callback) {
    waitForFirebase().then(function() {
      if (!window.fbDb) {
        console.warn('⚠️ Firestore غير متاح للـ Real-time Sync');
        return;
      }
      try {
        window.fbDb.collection('kimkim_data').doc('main')
          .onSnapshot(function(doc) {
            if (doc.exists) {
              console.log('🔄 تم تحديث البيانات من Firestore (Real-time)');
              if (callback) callback(doc.data());
            }
          }, function(error) {
            console.error('❌ خطأ في Real-time Sync:', error);
          });
        console.log('🔥 Real-time Sync مفعّل');
      } catch (e) {
        console.error('❌ خطأ في إعداد Real-time Sync:', e);
      }
    });
    return null;
  }

  async function getEmergencyLock() {
    await waitForFirebase();
    if (!window.fbDb) return false;
    try {
      const doc = await window.fbDb.collection('kimkim_data').doc('lock').get();
      return doc.exists && doc.data().locked === true;
    } catch (e) { return false; }
  }

  async function setEmergencyLock(locked, reason) {
    await waitForFirebase();
    if (!window.fbDb) return false;
    try {
      await window.fbDb.collection('kimkim_data').doc('lock').set({
        locked: locked,
        reason: reason || '',
        updatedAt: new Date().toISOString()
      });
      return true;
    } catch (e) { console.error('❌ Lock failed:', e); return false; }
  }

  function checkPermission(user, permission) {
    if (!user || !user.role) return false;
    let role = user.role;
    if (role === 'employee') role = 'data_manager';
    const allowed = PERMISSIONS[role] || [];
    return allowed.indexOf(permission) !== -1;
  }

  function hasPermission(user, permission) {
    return checkPermission(user, permission);
  }

  function getUserPermissions(user) {
    if (!user || !user.role) return [];
    let role = user.role;
    if (role === 'employee') role = 'data_manager';
    return PERMISSIONS[role] || [];
  }

  function getRoleName(role) {
    const names = {
      'admin': '👑 المدير الرئيسي',
      'data_manager': '👨‍💼 مدير إدخال البيانات',
      'employee': '👨‍💼 مدير إدخال البيانات',
      'data_entry': '✏️ مُدخل بيانات',
      'parent': '👨‍👩‍👧 ولي أمر'
    };
    return names[role] || role;
  }

  const DEFAULT_USERS = [
    {id: 1, loginId: 'admin1@kimkim.com', password: '102030', role: 'admin', name: 'المدير الرئيسي', type: 'admin'},
    {id: 2, loginId: 'em', password: '111213', role: 'data_manager', name: 'مدير إدخال البيانات', type: 'employee'},
    {id: 3, loginId: 'entry1@kimkim.com', password: '123456', role: 'data_entry', name: 'مُدخل بيانات 1', type: 'data_entry'},
    {id: 4, loginId: 'entry2@kimkim.com', password: '123456', role: 'data_entry', name: 'مُدخل بيانات 2', type: 'data_entry'}
  ];

  window.KIMKIM = { 
    CLOUDINARY, ROLES, PERMISSIONS, DEFAULT_USERS,
    loadSDK, init, uploadToCloudinary, loadFromFirestore, saveToFirestore,
    getEmergencyLock, setEmergencyLock, listenToFirestore,
    hasPermission, checkPermission, getUserPermissions, getRoleName,
    waitForFirebase
  };

  // ===== إخفاء صندوق بيانات الدخول =====
  function hideLoginBox() {
    try {
      var keyIcons = document.querySelectorAll('i.fa-key');
      for (var i = 0; i < keyIcons.length; i++) {
        var icon = keyIcons[i];
        var textParent = icon.parentElement;
        if (textParent && textParent.textContent.includes('بيانات الدخول')) {
          var box = textParent.closest('.mt-5');
          if (box) {
            box.style.display = 'none';
          }
        }
      }
    } catch (e) {}
  }

  // ===== إضافة رابط الحضور والغياب تلقائياً =====
  function injectAttendanceLink() {
    try {
      var sidebarMenu = document.getElementById('sidebarMenu');
      if (!sidebarMenu) return;
      if (sidebarMenu.querySelector('[href="attendance.html"]')) return;
      var raw = localStorage.getItem('kimkim_ses_v9');
      if (!raw) return;
      var session;
      try { session = JSON.parse(raw); } catch(e) { return; }
      if (!session || !session.role) return;
      var user = { role: session.role };
      if (!checkPermission(user, 'attendance')) return;
      var attendanceLink = document.createElement('a');
      attendanceLink.href = 'attendance.html';
      attendanceLink.className = 'side-link';
      attendanceLink.innerHTML = '<i class="fas fa-calendar-check w-5 text-center"></i> 📅 الحضور والغياب';
      if (window.location.pathname.includes('attendance.html')) {
        attendanceLink.classList.add('active');
      }
      var lastEvalLink = sidebarMenu.querySelector('[href="daily-evaluation.html"]');
      if (lastEvalLink && lastEvalLink.parentNode) {
        lastEvalLink.parentNode.insertBefore(attendanceLink, lastEvalLink.nextSibling);
      } else {
        var dataEntrantsLink = sidebarMenu.querySelector('[href="data-entrants.html"]');
        if (dataEntrantsLink && dataEntrantsLink.parentNode) {
          dataEntrantsLink.parentNode.insertBefore(attendanceLink, dataEntrantsLink.nextSibling);
        } else {
          sidebarMenu.appendChild(attendanceLink);
        }
      }
    } catch (e) {}
  }

  // ===== تشغيل الدوال =====
  function onReady() {
    loadSDK().then(init);
    hideLoginBox();
    injectAttendanceLink();
    var sidebarMenu = document.getElementById('sidebarMenu');
    if (sidebarMenu) {
      var observer = new MutationObserver(function() {
        injectAttendanceLink();
      });
      observer.observe(sidebarMenu, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }

  setTimeout(hideLoginBox, 500);
  setTimeout(hideLoginBox, 1500);
  setTimeout(injectAttendanceLink, 500);
  setTimeout(injectAttendanceLink, 1500);
  setTimeout(injectAttendanceLink, 3000);
})();
