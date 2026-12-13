// MADINA MARKET — Firebase live prices + admin login (phase 1)
(function(){
  var ADMIN_EMAIL = 'kamrulsumon04@gmail.com';
  var config = {
    apiKey: 'AIzaSyDxqyFzdDAFro5xfsqD91-QFOzR1zFn9fA',
    authDomain: 'madina-market-a21b9.firebaseapp.com',
    projectId: 'madina-market-a21b9',
    storageBucket: 'madina-market-a21b9.firebasestorage.app',
    messagingSenderId: '891078134929',
    appId: '1:891078134929:web:26c5ea9bfd9f980c610330'
  };
  if (!window.firebase) return;
  firebase.initializeApp(config);
  var auth = firebase.auth();
  var db = firebase.firestore();

  // Load live price archives for everyone; embedded prices remain as fallback.
  db.collection('priceArchives').get().then(function(snap){
    snap.forEach(function(doc){
      var data = doc.data() || {};
      if (window.mmApplyRemote && data.entries) window.mmApplyRemote(doc.id, data.entries);
    });
  }).catch(function(){ /* offline or rules pending: embedded prices still show */ });

  // Admin login box inside the price-update section.
  function buildAdminBox(){
    var host = document.getElementById('mmUpdate');
    if (!host || document.getElementById('fbAdminBox')) return;
    var box = document.createElement('div');
    box.id = 'fbAdminBox';
    box.style.cssText = 'border:2px solid #0b2a5b;border-radius:10px;padding:14px;margin:14px 0;background:#eef4ff';
    box.innerHTML =
      '<h3 style="margin:0 0 6px">অ্যাডমিন লগইন (লাইভ আপডেট)</h3>' +
      '<p class="muted" id="fbAdminStatus">লগইন করা নেই। লগইন ছাড়া দর বসালে তা শুধু এই ব্রাউজারেই থাকবে।</p>' +
      '<div class="formgrid">' +
      '<div class="field"><label for="fbEmail">অ্যাডমিন ইমেইল</label><input id="fbEmail" type="email" autocomplete="username" placeholder="আপনার ইমেইল"></div>' +
      '<div class="field"><label for="fbPass">পাসওয়ার্ড</label><input id="fbPass" type="password" autocomplete="current-password" placeholder="কমপক্ষে ৬ অক্ষর"></div>' +
      '</div>' +
      '<div class="mm-actions">' +
      '<button class="btn" type="button" id="fbLogin">লগইন করুন</button>' +
      '<button class="btn secondary" type="button" id="fbRegister">প্রথমবার অ্যাডমিন অ্যাকাউন্ট তৈরি</button>' +
      '<button class="btn secondary" type="button" id="fbLogout" style="display:none">লগআউট</button>' +
      '</div>';
    host.insertBefore(box, host.children[2] || null);

    function msg(t){ document.getElementById('fbAdminStatus').textContent = t; }
    function creds(){
      return { email: document.getElementById('fbEmail').value.trim().toLowerCase(),
               pass: document.getElementById('fbPass').value };
    }
    document.getElementById('fbLogin').onclick = function(){
      var c = creds();
      auth.signInWithEmailAndPassword(c.email, c.pass)
        .then(function(){ msg('লগইন হয়েছে। এখন দর বসালে তা সরাসরি লাইভ ওয়েবসাইটে সবার কাছে যাবে।'); })
        .catch(function(e){ msg('লগইন হয়নি: ' + e.message); });
    };
    document.getElementById('fbRegister').onclick = function(){
      var c = creds();
      if (c.email !== ADMIN_EMAIL) { msg('শুধু মালিকের ইমেইল দিয়ে অ্যাডমিন অ্যাকাউন্ট তৈরি করা যাবে।'); return; }
      auth.createUserWithEmailAndPassword(c.email, c.pass)
        .then(function(){ msg('অ্যাডমিন অ্যাকাউন্ট তৈরি ও লগইন হয়েছে। এখন দর বসালে তা লাইভ যাবে।'); })
        .catch(function(e){ msg('অ্যাকাউন্ট তৈরি হয়নি: ' + e.message); });
    };
    document.getElementById('fbLogout').onclick = function(){ auth.signOut(); };
    auth.onAuthStateChanged(function(user){
      var logged = !!(user && user.email === ADMIN_EMAIL);
      document.getElementById('fbLogout').style.display = user ? '' : 'none';
      if (logged) msg('অ্যাডমিন লগইন আছে (' + user.email + ')। দর বসালে তা সরাসরি লাইভ ওয়েবসাইটে যাবে।');
      else if (user) msg('এই অ্যাকাউন্ট অ্যাডমিন নয়, লাইভ আপডেট করা যাবে না।');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildAdminBox);
  else buildAdminBox();

  // When admin saves a price, also write it to Firestore for everyone.
  window.addEventListener('mm-price-saved', function(ev){
    var user = auth.currentUser;
    if (!user || user.email !== ADMIN_EMAIL) return;
    var d = ev.detail;
    var entry = d.note ? [d.min, d.max, d.note] : [d.min, d.max];
    var payload = { entries: {}, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: user.email };
    payload.entries[d.div] = {}; payload.entries[d.div][d.id] = entry;
    db.collection('priceArchives').doc(d.date).set(payload, { merge: true }).then(function(){
      var el = document.getElementById('mmUpdateMsg');
      if (el) el.textContent += ' লাইভ ওয়েবসাইটেও আপডেট হয়ে গেছে।';
    }).catch(function(e){
      var el = document.getElementById('mmUpdateMsg');
      if (el) el.textContent += ' লাইভ আপডেট হয়নি: ' + e.message;
    });
  });
})();
