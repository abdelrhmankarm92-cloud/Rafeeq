// ===== Theme =====
(function () {
  const saved = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
})();
const themeBtn = document.getElementById('themeToggle');
function updateThemeBtn() {
  themeBtn.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? '☀️' : '🌙';
}
updateThemeBtn();
themeBtn.addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateThemeBtn();
});

// ===== PWA Install =====
let deferredPrompt;
const installBtn = document.getElementById('installBtn');
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.style.display = 'inline-block';
});
installBtn.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if (outcome === 'accepted') installBtn.style.display = 'none';
  deferredPrompt = null;
});

// ===== Navigation =====
function navigate(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(pageId);
  if (target) target.classList.add('active');
  document.querySelectorAll('.bottom-nav button').forEach(b => {
    b.classList.toggle('active', b.dataset.page === pageId);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
document.querySelectorAll('[data-page]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    const page = el.dataset.page;
    navigate(page);
    if (page === 'quran' && !quranLoaded) loadSurahs();
    if (page === 'adhkar' && !adhkarLoaded) renderAdhkar();
    if (page === 'names' && !namesLoaded) renderNames();
  });
});

// ===== Prayer Times =====
async function loadPrayerTimes(lat, lng) {
  const el = document.getElementById('prayerTimes');
  el.innerHTML = '<p class="hint">جارٍ التحميل...</p>';
  try {
    const today = new Date();
    const d = `${today.getDate()}-${today.getMonth()+1}-${today.getFullYear()}`;
    const res = await fetch(`https://api.aladhan.com/v1/timings/${d}?latitude=${lat}&longitude=${lng}&method=5`);
    if (!res.ok) throw new Error();
    const data = await res.json();
    const t = data.data.timings;
    const prayers = [
      ['الفجر', t.Fajr], ['الشروق', t.Sunrise], ['الظهر', t.Dhuhr],
      ['العصر', t.Asr], ['المغرب', t.Maghrib], ['العشاء', t.Isha]
    ];
    el.innerHTML = prayers.map(([n, v]) => `
      <div class="time-item">
        <span class="time-name">${n}</span>
        <span class="time-val">${v}</span>
      </div>
    `).join('');
    localStorage.setItem('lastLocation', JSON.stringify({ lat, lng }));
  } catch {
    el.innerHTML = '<p class="hint error">تعذر التحميل. تحقق من الاتصال.</p>';
  }
}
function locate() {
  if (!navigator.geolocation) { alert('جهازك لا يدعم تحديد الموقع'); return; }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      loadPrayerTimes(latitude, longitude);
      updateQibla(latitude, longitude);
    },
    err => alert('تعذر تحديد الموقع: ' + err.message),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
}
document.getElementById('locateBtn').addEventListener('click', locate);
(function initLocation() {
  const last = localStorage.getItem('lastLocation');
  if (last) {
    try {
      const { lat, lng } = JSON.parse(last);
      loadPrayerTimes(lat, lng);
      updateQibla(lat, lng);
    } catch {}
  }
})();

// ===== Qibla =====
function updateQibla(lat, lng) {
  const K_LAT = 21.4225, K_LNG = 39.8262;
  const toRad = d => d * Math.PI / 180;
  const toDeg = r => r * 180 / Math.PI;
  const dLng = toRad(K_LNG - lng);
  const y = Math.sin(dLng);
  const x = Math.cos(toRad(lat)) * Math.tan(toRad(K_LAT)) - Math.sin(toRad(lat)) * Math.cos(dLng);
  let brg = (toDeg(Math.atan2(y, x)) + 360) % 360;
  document.getElementById('needle').style.transform = `rotate(${brg}deg)`;
  document.getElementById('qiblaDeg').textContent = `اتجاه القبلة: ${brg.toFixed(1)}° من الشمال`;
}

// ===== Quran =====
let quranLoaded = false;
async function loadSurahs() {
  quranLoaded = true;
  const list = document.getElementById('surahList');
  try {
    const res = await fetch('https://api.alquran.cloud/v1/surah');
    const data = await res.json();
    list.innerHTML = data.data.map(s => `
      <div class="list-item" data-surah="${s.number}">
        <span class="num">${s.number}</span>
        <span class="name">${s.name}</span>
        <span class="meta">${s.numberOfAyahs} آية • ${s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}</span>
      </div>
    `).join('');
    list.querySelectorAll('[data-surah]').forEach(el => {
      el.addEventListener('click', () => loadSurah(el.dataset.surah));
    });
  } catch {
    list.innerHTML = '<p class="hint error">تعذر تحميل السور.</p>';
  }
}
async function loadSurah(n) {
  navigate('reader');
  const title = document.getElementById('readerTitle');
  const body = document.getElementById('readerBody');
  title.textContent = 'جارٍ التحميل...';
  body.innerHTML = '';
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${n}`);
    const data = await res.json();
    title.textContent = `${data.data.number}. ${data.data.name}`;
    body.innerHTML = data.data.ayahs.map(a =>
      `<span class="ayah">${a.text} <span class="ayah-num">﴿${a.numberInSurah}﴾</span></span>`
    ).join(' ');
  } catch {
    body.innerHTML = '<p class="hint error">تعذر تحميل السورة.</p>';
  }
}

// ===== Adhkar =====
let adhkarLoaded = false;
const adhkarData = [
  { title: '🌅 أذكار الصباح', items: [
    'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
    'آيَةُ الْكُرْسِيِّ',
    'قُلْ هُوَ اللَّهُ أَحَدٌ... وَالْمُعَوِّذَتَانِ (٣ مرات)',
    'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا شَرِيكَ لَهُ',
    'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',
    'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ',
    'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ (٣ مرات)',
    'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا (٣ مرات)',
    'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ (١٠٠ مرة)'
  ]},
  { title: '🌙 أذكار المساء', items: [
    'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا شَرِيكَ لَهُ',
    'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ',
    'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ... (٣ مرات)',
    'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ (٣ مرات)',
    'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي'
  ]},
  { title: '🛏️ أذكار النوم', items: [
    'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَجْمَعُ عِبَادَكَ (٣ مرات)',
    'آيَةُ الْكُرْسِيِّ',
    'سُبْحَانَ اللَّهِ (٣٣) وَالْحَمْدُ لِلَّهِ (٣٣) وَاللَّهُ أَكْبَرُ (٣٤)',
    'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ'
  ]},
  { title: '🕌 أذكار بعد الصلاة', items: [
    'أَسْتَغْفِرُ اللَّهَ (٣ مرات)',
    'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    'سُبْحَانَ اللَّهِ (٣٣) الْحَمْدُ لِلَّهِ (٣٣) اللَّهُ أَكْبَرُ (٣٣)',
    'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    'آيَةُ الْكُرْسِيِّ'
  ]}
];
function renderAdhkar() {
  adhkarLoaded = true;
  document.getElementById('adhkarList').innerHTML = adhkarData.map(g => `
    <div class="card">
      <h3>${g.title}</h3>
      <ul class="adhkar-list">
        ${g.items.map(item => `<li>${item}</li>`).join('')}
      </ul>
    </div>
  `).join('');
}

// ===== Names of Allah =====
let namesLoaded = false;
const namesAllah = ['الرحمن','الرحيم','الملك','القدوس','السلام','المؤمن','المهيمن','العزيز','الجبار','المتكبر','الخالق','البارئ','المصور','الغفار','القهار','الوهاب','الرزاق','الفتاح','العليم','القابض','الباسط','الخافض','الرافع','المعز','المذل','السميع','البصير','الحكم','العدل','اللطيف','الخبير','الحليم','العظيم','الغفور','الشكور','العلي','الكبير','الحفيظ','المقيت','الحسيب','الجليل','الكريم','الرقيب','المجيب','الواسع','الحكيم','الودود','المجيد','الباعث','الشهيد','الحق','الوكيل','القوي','المتين','الولي','الحميد','المحصي','المبدئ','المعيد','المحيي','المميت','الحي','القيوم','الواجد','الماجد','الواحد','الأحد','الصمد','القادر','المقتدر','المقدم','المؤخر','الأول','الآخر','الظاهر','الباطن','الوالي','المتعالي','البر','التواب','المنتقم','العفو','الرؤوف','مالك الملك','ذو الجلال والإكرام','المقسط','الجامع','الغني','المغني','المانع','الضار','النافع','النور','الهادي','البديع','الباقي','الوارث','الرشيد','الصبور'];
function renderNames() {
  namesLoaded = true;
  document.getElementById('namesList').innerHTML = namesAllah.map(n =>
    `<div class="name-card">${n}</div>`
  ).join('');
}

// ===== Tasbih =====
const tasbihBtn = document.getElementById('tasbihBtn');
const tasbihCount = document.getElementById('tasbihCount');
const tasbihReset = document.getElementById('tasbihReset');
const dhikrSelect = document.getElementById('dhikrSelect');
let tasbihData = JSON.parse(localStorage.getItem('tasbih') || '{}');
function renderTasbih() {
  tasbihCount.textContent = tasbihData[dhikrSelect.value] || 0;
}
dhikrSelect.addEventListener('change', renderTasbih);
tasbihBtn.addEventListener('click', () => {
  const d = dhikrSelect.value;
  tasbihData[d] = (tasbihData[d] || 0) + 1;
  tasbihCount.textContent = tasbihData[d];
  localStorage.setItem('tasbih', JSON.stringify(tasbihData));
  if (navigator.vibrate) navigator.vibrate(15);
  tasbihCount.style.transform = 'scale(1.15)';
  setTimeout(() => tasbihCount.style.transform = 'scale(1)', 100);
});
tasbihReset.addEventListener('click', () => {
  if (confirm('تصفير العداد لهذا الذكر؟')) {
    tasbihData[dhikrSelect.value] = 0;
    localStorage.setItem('tasbih', JSON.stringify(tasbihData));
    renderTasbih();
  }
});
renderTasbih();

// ===== Service Worker =====
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(console.error);
  });
}