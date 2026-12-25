(function () {
  const CONFIG = window.SITE_CONFIG;

  // =========================================================
  // 1. METİNLERİ YERLEŞTİRME
  // =========================================================
  document.getElementById("intro-caption").textContent = CONFIG.introCaption;
  document.getElementById("start-btn").textContent = CONFIG.introButtonText;
  document.getElementById("question-badge").textContent = CONFIG.questionBadge;
  document.getElementById("question-title").textContent = CONFIG.questionTitle;
  document.getElementById("question-sub").textContent = CONFIG.questionSubtitle;
  document.getElementById("yes-btn").textContent = CONFIG.yesButtonText;
  document.getElementById("no-btn").textContent = CONFIG.noButtonText;
  document.getElementById("celebration-text").textContent = CONFIG.celebrationText;
  document.getElementById("site-tag").textContent = CONFIG.siteTag;
  document.getElementById("site-title").textContent = CONFIG.siteTitle;
  document.getElementById("site-subtitle").textContent = CONFIG.siteSubtitle;
  document.getElementById("note-heading").textContent = CONFIG.noteHeading;
  document.getElementById("note-body").textContent = CONFIG.noteBody;
  document.getElementById("gallery-heading").textContent = CONFIG.galleryHeading;
  document.getElementById("gallery-count").textContent = `${CONFIG.photos.length} anı`;
  document.getElementById("site-footer").textContent = CONFIG.footerText;

  // =========================================================
  // 2. MÜZİK YÖNETİMİ
  // =========================================================
  const audio = document.getElementById("bg-music");
  const musicToggle = document.getElementById("music-toggle");
  const musicLabel = document.getElementById("music-label");
  let isPlaying = false;

  if (CONFIG.music && CONFIG.music.enabled && CONFIG.music.src) {
    audio.src = CONFIG.music.src;
    audio.volume = CONFIG.music.volume ?? 0.45;
  }

  function updateMusicUI(playing) {
    isPlaying = playing;
    musicToggle.classList.toggle("playing", playing);
    musicLabel.textContent = playing ? CONFIG.music.playLabel : CONFIG.music.pauseLabel;
  }

  function startMusic() {
    if (!CONFIG.music || !CONFIG.music.enabled || !CONFIG.music.src) return;
    musicToggle.classList.remove("hidden");

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => updateMusicUI(true))
        .catch(() => updateMusicUI(false));
    }
  }

  musicToggle.addEventListener("click", () => {
    if (isPlaying) {
      audio.pause();
      updateMusicUI(false);
    } else {
      audio.play().then(() => updateMusicUI(true)).catch(() => {});
    }
  });

  // =========================================================
  // 3. GALERİ VE LIGHTBOX (TIKLAYINCA BÜYÜME + KAYDIRMA)
  // =========================================================
  const galleryGrid = document.getElementById("gallery-grid");
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbDate = document.getElementById("lightbox-date");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");

  let currentPhotoIndex = 0;

  CONFIG.photos.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "photo-card";

    const thumbWrap = document.createElement("div");
    thumbWrap.className = "photo-thumb-wrap";

    const img = document.createElement("img");
    img.src = item.url;
    img.alt = item.caption || `Fotoğraf ${index + 1}`;
    img.loading = "lazy";
    thumbWrap.appendChild(img);

    if (item.date) {
      const badge = document.createElement("span");
      badge.className = "photo-date-badge";
      badge.textContent = item.date;
      thumbWrap.appendChild(badge);
    }

    const caption = document.createElement("div");
    caption.className = "photo-caption";
    caption.textContent = item.caption || "";

    card.appendChild(thumbWrap);
    if (item.caption) card.appendChild(caption);

    card.addEventListener("click", () => openLightbox(index));
    galleryGrid.appendChild(card);
  });

  function renderLightbox() {
    const item = CONFIG.photos[currentPhotoIndex];
    if (!item) return;
    lbImg.src = item.url;
    lbImg.alt = item.caption || "";
    lbCaption.textContent = item.caption || "";
    lbDate.textContent = item.date || "";
    lbCounter.textContent = `${currentPhotoIndex + 1} / ${CONFIG.photos.length}`;
  }

  function openLightbox(index) {
    currentPhotoIndex = index;
    renderLightbox();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  }

  function showPrevPhoto() {
    currentPhotoIndex = (currentPhotoIndex - 1 + CONFIG.photos.length) % CONFIG.photos.length;
    renderLightbox();
  }

  function showNextPhoto() {
    currentPhotoIndex = (currentPhotoIndex + 1) % CONFIG.photos.length;
    renderLightbox();
  }

  lbClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", showPrevPhoto);
  lbNext.addEventListener("click", showNextPhoto);

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // Klavye kontrolleri (ESC ve sağ/sol ok)
  window.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showPrevPhoto();
    if (e.key === "ArrowRight") showNextPhoto();
  });

  // Mobilde parmakla sağa/sola kaydırma
  let touchStartX = 0;
  lightbox.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  lightbox.addEventListener("touchend", (e) => {
    const diff = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) showPrevPhoto();
      else showNextPhoto();
    }
  }, { passive: true });

  // =========================================================
  // 4. EKRAN GEÇİŞLERİ VE KAÇAN "HAYIR" BUTONU
  // =========================================================
  const introOverlay = document.getElementById("intro-overlay");
  const startBtn = document.getElementById("start-btn");
  const questionScreen = document.getElementById("question-screen");
  const yesBtn = document.getElementById("yes-btn");
  const noBtn = document.getElementById("no-btn");
  const celebrationOverlay = document.getElementById("celebration-overlay");
  const mainSite = document.getElementById("main-site");

  // 1 -> 2: Devam Et'e basılınca şarkı başlar ve soru ekranına geçilir
  startBtn.addEventListener("click", () => {
    startMusic();
    introOverlay.classList.add("hidden");
    document.body.classList.add("dim-canvas");
    setTimeout(() => {
      introOverlay.style.display = "none";
      questionScreen.classList.add("active");
      questionScreen.setAttribute("aria-hidden", "false");
    }, 450);
  });

  // Kaçan "Hayır" butonu
  let escapeCount = 0;
  let movedToBody = false;

  function dodgeNoButton(e) {
    if (e && e.cancelable) e.preventDefault();

    if (!movedToBody) {
      const rect = noBtn.getBoundingClientRect();
      document.body.appendChild(noBtn);
      noBtn.classList.add("escaping");
      noBtn.style.left = rect.left + "px";
      noBtn.style.top = rect.top + "px";
      movedToBody = true;
    }

    const phrase = CONFIG.noEscapeTexts[escapeCount % CONFIG.noEscapeTexts.length];
    noBtn.textContent = phrase;
    escapeCount++;

    const yesScale = Math.min(1 + escapeCount * 0.075, 1.48);
    yesBtn.style.transform = `scale(${yesScale})`;
    yesBtn.style.boxShadow = `0 0 ${24 + escapeCount * 5}px rgba(255, 105, 170, 0.95)`;

    const btnW = noBtn.offsetWidth || 130;
    const btnH = noBtn.offsetHeight || 48;
    const pad = 20;
    const maxX = Math.max(pad, window.innerWidth - btnW - pad);
    const maxY = Math.max(pad, window.innerHeight - btnH - pad);
    const yesRect = yesBtn.getBoundingClientRect();

    let newX = pad;
    let newY = pad;

    for (let tries = 0; tries < 25; tries++) {
      const rx = pad + Math.random() * (maxX - pad);
      const ry = pad + Math.random() * (maxY - pad);

      const overlapsYes =
        rx < yesRect.right + 28 &&
        rx + btnW > yesRect.left - 28 &&
        ry < yesRect.bottom + 28 &&
        ry + btnH > yesRect.top - 28;

      if (!overlapsYes) {
        newX = rx;
        newY = ry;
        break;
      }
    }

    requestAnimationFrame(() => {
      noBtn.style.left = `${newX}px`;
      noBtn.style.top = `${newY}px`;
    });
  }

  noBtn.addEventListener("mouseenter", dodgeNoButton);
  noBtn.addEventListener("touchstart", dodgeNoButton, { passive: false });
  noBtn.addEventListener("click", dodgeNoButton);

  // 2 -> 3 -> 4: "Evet"e basılınca kutlama ve ana site
  yesBtn.addEventListener("click", () => {
    questionScreen.classList.remove("active");
    noBtn.style.display = "none";
    document.body.classList.remove("dim-canvas");

    if (window.LilyScene) {
      window.LilyScene.spawnCelebrationBurst();
      setTimeout(window.LilyScene.spawnCelebrationBurst, 350);
    }
    celebrationOverlay.classList.add("active");

    setTimeout(() => {
      celebrationOverlay.classList.remove("active");
      questionScreen.style.display = "none";
      document.body.classList.add("main-active");

      mainSite.classList.add("visible");
      requestAnimationFrame(() => {
        mainSite.classList.add("shown");
      });
    }, 2100);
  });
})();