// ===== KIM KIM - Firebase + Cloudinary Config =====
(function() {
  'use strict';

  const firebaseConfig = {
    apiKey: "AIzaSyCTqna3mBvj4ig9_VhZQML5A4fzuBuU8",
    authDomain: "kimkim-a01dd.firebaseapp.com",
    projectId: "kimkim-a01dd",
    storageBucket: "kimkim-a01dd.firebasestorage.app",
    messagingSenderId: "813380733728",
    appId: "1:813380733728:web:fa68809cda0c0a2aade645"
  };

  const CLOUDINARY = {
    cloudName: 'qfuqu0sv',
    uploadPreset: 'kimkim_uploads',
    folder: 'kimkim-reports'
  };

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

  async function loadFromFirestore() {
    if (!window.fbDb) return null;
    try {
      const doc = await window.fbDb.collection('kimkim_data').doc('main').get();
      if (doc.exists) { console.log('✅ من Firestore'); return doc.data(); }
    } catch (e) { console.log('⚠️ Firestore failed'); }
    return null;
  }

  async function saveToFirestore(data) {
    if (!window.fbDb) return false;
    try {
      const clean = JSON.parse(JSON.stringify(data));
      if (clean.reports) {
        clean.reports.forEach(r => {
          if (r.files) r.files = r.files.map(f => ({ name: f.name, type: f.type, url: f.url, studentCode: f.studentCode }));
        });
      }
      await window.fbDb.collection('kimkim_data').doc('main').set(clean, { merge: true });
      console.log('✅ حفظ في Firestore');
      return true;
    } catch (e) { console.error('❌ Save failed:', e); return false; }
  }

  // ===== Emergency Lock =====
  async function getEmergencyLock() {
    if (!window.fbDb) return false;
    try {
      const doc = await window.fbDb.collection('kimkim_data').doc('lock').get();
      return doc.exists && doc.data().locked === true;
    } catch (e) { return false; }
  }

  async function setEmergencyLock(locked, reason) {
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

  window.KIMKIM = { CLOUDINARY, loadSDK, init, uploadToCloudinary, loadFromFirestore, saveToFirestore, getEmergencyLock, setEmergencyLock };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => loadSDK().then(init));
  } else {
    loadSDK().then(init);
  }
})();
