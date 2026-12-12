here
"use strict";

/* =====================================
   RAFEEQ - JAVASCRIPT ENGINE
   Version 1.0.0
===================================== */

const $ = id => document.getElementById(id);

/* =====================================
   1. STORAGE
===================================== */

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    showToast("تعذر حفظ البيانات على الجهاز.");
  }
}

/* =====================================
   2. NOTIFICATIONS
===================================== */

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

/* =====================================
   3. NAVIGATION
===================================== */

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const target = $(pageId);
  if (!target) return;

  target.classList.add("active");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  if (pageId === "favorites") renderFavorites();
}

/* =====================================
   4. DARK MODE
===================================== */

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");

  const button = $("themeBtn");

  if (button) {
    button.textContent = theme === "dark" ? "☀" : "☾";
  }

  saveStorage("rafeeq_theme", theme);
}

function toggleTheme() {
  const next = document.body.classList.contains("dark")
    ? "light"
    : "dark";

  applyTheme(next);
}

if ($("themeBtn")) {
  $("themeBtn").addEventListener("click", toggleTheme);
}

applyTheme(readStorage("rafeeq_theme", "light"));

/* =====================================
   5. DATE
===================================== */

function updateDate() {
  const dateElement = $("todayDate");
  if (!dateElement) return;

  const now = new Date();

  const formatter = new Intl.DateTimeFormat("ar-EG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  dateElement.textContent = formatter.format(now);
}

/* =====================================
   6. QURAN DATA
===================================== */

const surahs = [
  "الفاتحة","البقرة","آل عمران","النساء","المائدة",
  "الأنعام","الأعراف","الأنفال","التوبة","يونس",
  "هود","يوسف","الرعد","إبراهيم","الحجر","النحل",
  "الإسراء","الكهف","مريم","طه","الأنبياء","الحج",
  "المؤمنون","النور","الفرقان","الشعراء","النمل",
  "القصص","العنكبوت","الروم","لقمان","السجدة",
  "الأحزاب","سبأ","فاطر","يس","الصافات","ص",
  "الزمر","غافر","فصلت","الشورى","الزخرف",
  "الدخان","الجاثية","الأحقاف","محمد","الفتح",
  "الحجرات","ق","الذاريات","الطور","النجم","القمر",
  "الرحمن","الواقعة","الحديد","المجادلة","الحشر",
  "الممتحنة","الصف","الجمعة","المنافقون","التغابن",
  "الطلاق","التحريم","الملك","القلم","الحاقة",
  "المعارج","نوح","الجن","المزمل","المدثر",
  "القيامة","الإنسان","المرسلات","النبأ","النازعات",
  "عبس","التكوير","الانفطار","المطففين","الانشقاق",
  "البروج","الطارق","الأعلى","الغاشية","الفجر",
  "البلد","الشمس","الليل","الضحى","الشرح","التين",
  "العلق","القدر","البينة","الزلزلة","العاديات",
  "القارعة","التكاثر","العصر","الهمزة","الفيل",
  "قريش","الماعون","الكوثر","الكافرون","النصر",
  "المسد","الإخلاص","الفلق","الناس"
];

function renderSurahs(filter = "") {
  const list = $("surahList");
  if (!list) return;

  list.innerHTML = "";

  surahs.forEach((name, index) => {
    if (filter && !name.includes(filter.trim())) return;

    const item = document.createElement("button");
    item.className = "surah-item";
    item.style.width = "100%";
    item.style.textAlign = "right";
    item.style.color = "var(--text)";

    const number = document.createElement("span");
    number.className = "surah-number";
    number.textContent = index + 1;

    const info = document.createElement("span");
    info.className = "surah-info";

    const title = document.createElement("strong");
    title.textContent = name;

    const subtitle = document.createElement("small");
    subtitle.textContent = "السورة رقم " + (index + 1);

    info.append(title, subtitle);

    const arrow = document.createElement("span");
    arrow.className = "surah-open";
    arrow.textContent = "←";

    item.append(number, info, arrow);

    item.addEventListener("click", () => {
      loadSurah(index + 1, name);
    });

    list.appendChild(item);
  });
}

if ($("surahSearch")) {
  $("surahSearch").addEventListener("input", event => {
    renderSurahs(event.target.value);
  });
}

/* =====================================
   7. QURAN READER
===================================== */

let readerFont = 20;

function changeFont(amount) {
  readerFont = Math.max(15, Math.min(34, readerFont + amount));

  const reader = $("readerText");

  if (reader) {
    reader.style.fontSize = readerFont + "px";
  }
}

async function loadSurah(number, name) {
  showPage("reader");

  $("readerTitle").textContent = "سورة " + name;
  $("readerText").textContent = "جارٍ تحميل السورة...";

  try {
    const response = await fetch(
      "https://api.alquran.cloud/v1/surah/" + number
    );

    if (!response.ok) {
      throw new Error("Network error");
    }

    const result = await response.json();

    if (result.code !== 200) {
      throw new Error("API error");
    }

    const fragment = document.createDocumentFragment();

    result.data.ayahs.forEach(ayah => {
      const span = document.createElement("span");
      span.className = "ayah";
      span.textContent = ayah.text + " ";

      const numberSpan = document.createElement("span");
      numberSpan.className = "ayah-number";
      numberSpan.textContent = "﴿" + ayah.numberInSurah + "﴾ ";

      fragment.append(span, numberSpan);
    });

    $("readerText").replaceChildren(fragment);
    $("readerText").style.fontSize = readerFont + "px";

  } catch (error) {
    $("readerText").textContent =
      "تعذر تحميل السورة. تحقق من الإنترنت وحاول مرة أخرى.";
  }
}

/* =====================================
   8. AZKAR
===================================== */

const azkar = [
  {
    text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    count: 100,
    category: "ذكر"
  },
  {
    text: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ",
    count: 100,
    category: "استغفار"
  },
  {
    text: "سُبْحَانَ اللَّهِ",
    count: 33,
    category: "تسبيح"
  },
  {
    text: "الْحَمْدُ لِلَّهِ",
    count: 33,
    category: "تحميد"
  },
  {
    text: "اللَّهُ أَكْبَرُ",
    count: 34,
    category: "تكبير"
  },
  {
    text: "لَا إِلَهَ إِلَّا اللَّهُ",
    count: 100,
    category: "تهليل"
  },
  {
    text: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    count: 1,
    category: "ذكر"
  },
  {
    text: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ",
    count: 10,
    category: "الصلاة على النبي"
  }
];

let azkarProgress = readStorage(
  "rafeeq_azkar_progress",
  {}
);

function renderAzkar() {
  const list = $("azkarList");
  if (!list) return;

  list.innerHTML = "";

  azkar.forEach((zikr, index) => {
    const current = azkarProgress[index] || 0;

    const card = document.createElement("div");
    card.className = "zikr-card";

    const category = document.createElement("small");
    category.style.color = "var(--muted)";
    category.textContent = zikr.category;

    const text = document.createElement("div");
    text.className = "zikr-text";
    text.textContent = zikr.text;

    const bottom = document.createElement("div");
    bottom.className = "zikr-bottom";

    const count = document.createElement("span");
    count.textContent = current + " / " + zikr.count;

    const button = document.createElement("button");
    button.className = "action-btn";
    button.textContent =
      current >= zikr.count ? "اكتمل ✓" : "سبّح +";

    button.addEventListener("click", () => {
      azkarProgress[index] = Math.min(
        (azkarProgress[index] || 0) + 1,
        zikr.count
      );

      saveStorage("rafeeq_azkar_progress", azkarProgress);

      renderAzkar();

      if (azkarProgress[index] === zikr.count) {
        showToast("أحسنت، اكتمل هذا الذكر.");
      }
    });

    bottom.append(count, button);
    card.append(category, text, bottom);
    list.appendChild(card);
  });
}

/* =====================================
   9. TASBIH
===================================== */

let counter = readStorage("rafeeq_counter", 0);

let zikrIndex = readStorage("rafeeq_zikr_index", 0);

const tasbihWords = [
  "سبحان الله",
  "الحمد لله",
  "الله أكبر",
  "أستغفر الله",
  "لا إله إلا الله",
  "لا حول ولا قوة إلا بالله",
  "اللهم صل وسلم على نبينا محمد"
];

function updateCounter() {
  $("counterNumber").textContent = counter;
  $("tasbihText").textContent = tasbihWords[zikrIndex];

  $("tasbihStatus").textContent = counter + " من 100";

  $("tasbihProgress").style.width =
    Math.min(counter, 100) + "%";

  $("homeCount").textContent = counter + " تسبيحة";

  $("homeProgress").style.width =
    Math.min(counter, 100) + "%";

  saveStorage("rafeeq_counter", counter);
}

if ($("countBtn")) {
  $("countBtn").addEventListener("click", () => {
    counter++;
    updateCounter();

    if (counter === 100) {
      showToast("ما شاء الله! وصلت إلى 100.");
    }
  });
}

function resetCounter() {
  counter = 0;
  updateCounter();
  showToast("تم تصفير العداد.");
}

function changeZikr() {
  zikrIndex = (zikrIndex + 1) % tasbihWords.length;

  saveStorage("rafeeq_zikr_index", zikrIndex);

  updateCounter();
}

/* =====================================
   10. FAVORITES
===================================== */

let favorites = readStorage("rafeeq_favorites", []);

function addFavorite(text) {
  if (favorites.includes(text)) {
    showToast("هذا العنصر موجود في المفضلة.");
    return;
  }

  favorites.push(text);

  saveStorage("rafeeq_favorites", favorites);

  showToast("تمت الإضافة إلى المفضلة ⭐");
}

function renderFavorites() {
  const box = $("favoritesList");
  if (!box) return;

  box.innerHTML = "";

  if (favorites.length === 0) {
    box.innerHTML =
      '<div class="empty-state">لا توجد عناصر محفوظة بعد.</div>';
    return;
  }

  favorites.forEach((text, index) => {
    const item = document.createElement("div");
    item.className = "favorite-item";

    const content = document.createElement("p");
    content.textContent = text;

    const remove = document.createElement("button");
    remove.className = "action-btn secondary";
    remove.textContent = "حذف";

    remove.addEventListener("click", () => {
      favorites.splice(index, 1);

      saveStorage("rafeeq_favorites", favorites);

      renderFavorites();
    });

    item.append(content, remove);
    box.appendChild(item);
  });
}

function clearFavorites() {
  if (!confirm("هل تريد حذف جميع المفضلة؟")) return;

  favorites = [];

  saveStorage("rafeeq_favorites", favorites);

  renderFavorites();

  showToast("تم مسح المفضلة.");
}

/* =====================================
   11. DUAS
===================================== */

const duas = [
  {
    title: "دعاء الاستفتاح",
    text: "سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ."
  },
  {
    title: "دعاء طلب العلم",
    text: "رَبِّ زِدْنِي عِلْمًا."
  },
  {
    title: "دعاء الدنيا والآخرة",
    text: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ."
  },
  {
    title: "دعاء المغفرة",
    text: "رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ."
  },
  {
    title: "دعاء التيسير",
    text: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي."
  },
  {
    title: "دعاء الهداية",
    text: "اللَّهُمَّ اهْدِنِي وَسَدِّدْنِي."
  },
  {
    title: "دعاء الحفظ",
    text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ."
  },
  {
    title: "دعاء الثبات",
    text: "يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ."
  }
];

function renderDuas() {
  const list = $("duasList");
  if (!list) return;

  list.innerHTML = "";

  duas.forEach(dua => {
    const card = document.createElement("div");
    card.className = "zikr-card";

    const heading = document.createElement("h3");
    heading.textContent = dua.title;

    const content = document.createElement("div");
    content.className = "zikr-text";
    content.textContent = dua.text;

    const button = document.createElement("button");
    button.className = "action-btn secondary";
    button.textContent = "⭐ أضف للمفضلة";

    button.addEventListener("click", () => {
      addFavorite(dua.text);
    });

    card.append(heading, content, button);
    list.appendChild(card);
  });
}

/* =====================================
   12. PRAYER TIMES
===================================== */

const prayerNames = [
  ["الفجر", "Fajr"],
  ["الشروق", "Sunrise"],
  ["الظهر", "Dhuhr"],
  ["العصر", "Asr"],
  ["المغرب", "Maghrib"],
  ["العشاء", "Isha"]
];

function cleanTime(value) {
  return value ? value.split(" ")[0] : "--:--";
}

function displayPrayerTimes(times) {
  const html = prayerNames.map(([arabic, key]) => {
    return '<div class="prayer"><strong>' +
      arabic +
      '</strong><span>' +
      cleanTime(times[key]) +
      '</span></div>';
  }).join("");

  $("prayerGrid").innerHTML = html;
  $("homePrayerGrid").innerHTML = html;
}

async function loadPrayerTimes() {
  if (!navigator.geolocation) {
    showToast("متصفحك لا يدعم تحديد الموقع.");
    return;
  }

  $("locationText").textContent = "جارٍ تحديد الموقع...";

  navigator.geolocation.getCurrentPosition(
    async position => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      try {
        const url =
          "https://api.aladhan.com/v1/timings?latitude=" +
          encodeURIComponent(lat) +
          "&longitude=" +
          encodeURIComponent(lon) +
          "&method=5";

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("API error");
        }

        const result = await response.json();

        if (result.code !== 200) {
          throw new Error("Invalid response");
        }

        displayPrayerTimes(result.data.timings);

        $("locationText").textContent =
          "تم تحديد موقعك وحساب المواقيت بنجاح.";

        showToast("تم تحديث مواقيت الصلاة.");

      } catch (error) {
        $("locationText").textContent =
          "تعذر جلب المواقيت. تحقق من اتصال الإنترنت.";

        showToast("تعذر تحميل مواقيت الصلاة.");
      }
    },
    error => {
      $("locationText").textContent =
        "لم نتمكن من الوصول إلى الموقع. راجع أذونات المتصفح.";

      showToast("يرجى السماح بالوصول إلى الموقع.");
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 60000
    }
  );
}

/* =====================================
   13. QIBLA
===================================== */

const KAABA_LAT = 21.4225;
const KAABA_LON = 39.8262;

function toRadians(degrees) {
  return degrees * Math.PI / 180;
}

function toDegrees(radians) {
  return radians * 180 / Math.PI;
}

function calculateBearing(lat1, lon1, lat2, lon2) {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const delta = toRadians(lon2 - lon1);

  const y = Math.sin(delta) * Math.cos(phi2);

  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(delta);

  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

function calculateQibla() {
  if (!navigator.geolocation) {
    showToast("تحديد الموقع غير مدعوم.");
    return;
  }

  $("qiblaLocation").textContent = "جارٍ تحديد موقعك...";

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      const bearing = calculateBearing(
        lat,
        lon,
        KAABA_LAT,
        KAABA_LON
      );

      $("qiblaDegree").textContent =
        "اتجاه القبلة: " + Math.round(bearing) + "°";

      $("qiblaArrow").style.transform =
        "rotate(" + bearing + "deg)";

      $("qiblaLocation").textContent =
        "تم الحساب من إحداثيات موقعك.";
    },
    error => {
      $("qiblaLocation").textContent =
        "تعذر تحديد موقعك. تحقق من إذن الموقع.";

      showToast("تعذر تحديد الموقع.");
    },
    {
      enableHighAccuracy: true,
      timeout: 15000
    }
  );
}

/* =====================================
   14. RESET DATA
===================================== */

function clearAllData() {
  if (!confirm(
    "سيتم حذف العدادات والمفضلة والإعدادات المحفوظة. هل أنت متأكد؟"
  )) return;

  const keys = [
    "rafeeq_counter",
    "rafeeq_zikr_index",
    "rafeeq_favorites",
    "rafeeq_azkar_progress",
    "rafeeq_theme"
  ];

  keys.forEach(key => localStorage.removeItem(key));

  counter = 0;
  zikrIndex = 0;
  favorites = [];
  azkarProgress = {};

  applyTheme("light");
  updateCounter();
  renderAzkar();
  renderFavorites();

  showToast("تمت إعادة ضبط التطبيق.");
}

/* =====================================
   15. INITIALIZATION
===================================== */

function initializeApp() {
  updateDate();
  renderSurahs();
  renderAzkar();
  renderDuas();
  updateCounter();
  renderFavorites();
}

initializeApp();

