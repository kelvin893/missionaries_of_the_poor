(function () {
  'use strict';

  /* ============================================================
     1. HAMBURGER / MOBILE NAV
  ============================================================ */
  var hamburger = document.getElementById('hamburgerBtn');
  var navLinks  = document.getElementById('navLinks');

  if (hamburger && navLinks) {
    hamburger.addEventListener('click', function (e) {
      e.stopPropagation();
      navLinks.classList.toggle('show');
    });
    document.addEventListener('click', function (e) {
      if (!hamburger.contains(e.target) && !navLinks.contains(e.target)) {
        navLinks.classList.remove('show');
      }
    });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { navLinks.classList.remove('show'); });
    });
  }

  /* ============================================================
     1b. STICKY NAVBAR — scroll-aware shadow & compact mode
  ============================================================ */
  var navbar = document.querySelector('.navbar');
  if (navbar) {
    function updateNavbar() {
      if (window.scrollY > 40) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    }
    window.addEventListener('scroll', updateNavbar, { passive: true });
    updateNavbar(); // run once on load in case page is already scrolled
  }

  /* ============================================================
     2. ACTIVE NAV LINK
  ============================================================ */
  var page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach(function (link) {
    var href = link.getAttribute('href');
    if (href === page) link.classList.add('active');
    if (page === 'admin.html' && href === 'admin.html') link.classList.add('active');
  });

  /* ============================================================
     3. GALLERY — load from API, then init carousel / about image
  ============================================================ */
  var FALLBACK_GALLERY = [
    { path: 'images/childrens home images (1).jpg', title: 'Pediatric PT', caption: 'Gait training & mobility support', alt: 'Physical therapy session' },
    { path: 'images/childrens home images (2).jpg', title: 'Occupational Therapy', caption: 'Fine motor & daily living skills', alt: 'Occupational therapy' },
    { path: 'images/childrens home images (3).jpg', title: 'Hydrotherapy', caption: 'Low-impact strength & range', alt: 'Aquatic therapy' },
    { path: 'images/childrens home images (4).jpg', title: 'Play-Based Rehab', caption: 'Engaging therapeutic fun', alt: 'Play therapy' }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildCarouselSlide(image) {
    var li = document.createElement('li');
    li.className = 'carousel-slide';
    li.innerHTML =
      '<div class="card">' +
        '<img src="' + escapeHtml(image.path) + '" alt="' + escapeHtml(image.alt || image.title || 'Gallery photo') + '">' +
        '<div class="card-content">' +
          '<h3>' + escapeHtml(image.title || 'Gallery photo') + '</h3>' +
          '<p>' + escapeHtml(image.caption || '') + '</p>' +
        '</div>' +
      '</div>';
    return li;
  }

  function loadGalleryImages() {
    return fetch('/api/images')
      .then(function (res) {
        if (!res.ok) throw new Error('Gallery unavailable');
        return res.json();
      })
      .catch(function () {
        return FALLBACK_GALLERY;
      });
  }

  function initCarouselWithSlides(slides) {
    var track = document.getElementById('carouselTrack');
    if (!track || !slides.length) return;

    track.innerHTML = '';
    slides.forEach(function (image) {
      track.appendChild(buildCarouselSlide(image));
    });

    initCarousel();
  }

  function buildPostedCard(image) {
    var article = document.createElement('article');
    article.className = 'posted-gallery-card';
    article.innerHTML =
      '<img src="' + escapeHtml(image.path) + '" alt="' + escapeHtml(image.alt || image.title || 'Gallery photo') + '">' +
      '<div class="posted-gallery-card-body">' +
        '<h3>' + escapeHtml(image.title || 'Gallery photo') + '</h3>' +
        '<p>' + escapeHtml(image.caption || '') + '</p>' +
      '</div>';
    return article;
  }

  function initPostedGallery(images) {
    var grid = document.getElementById('postedGalleryGrid');
    var scrollEl = document.getElementById('postedGalleryScroll');
    var leftBtn = document.getElementById('postedScrollLeft');
    var rightBtn = document.getElementById('postedScrollRight');
    if (!grid || !scrollEl) return;

    grid.innerHTML = '';
    images.forEach(function (image) {
      grid.appendChild(buildPostedCard(image));
    });

    function updateScrollButtons() {
      if (!leftBtn || !rightBtn) return;
      var maxScroll = scrollEl.scrollWidth - scrollEl.clientWidth;
      leftBtn.disabled = scrollEl.scrollLeft <= 4;
      rightBtn.disabled = scrollEl.scrollLeft >= maxScroll - 4;
    }

    function scrollGallery(direction) {
      var card = grid.querySelector('.posted-gallery-card');
      var step = card ? card.offsetWidth + 20 : 290;
      scrollEl.scrollBy({ left: direction * step, behavior: 'smooth' });
    }

    if (leftBtn) leftBtn.addEventListener('click', function () { scrollGallery(-1); });
    if (rightBtn) rightBtn.addEventListener('click', function () { scrollGallery(1); });
    scrollEl.addEventListener('scroll', updateScrollButtons, { passive: true });
    window.addEventListener('resize', updateScrollButtons);
    updateScrollButtons();
  }

  function initAboutGalleryImage(images) {
    var aboutImg = document.getElementById('scrollingImage');
    if (!aboutImg || !images.length) return;
    aboutImg.src = images[0].path;
    aboutImg.alt = images[0].alt || images[0].title || 'Care team and children at Good Shepherds Home';
  }

  function initCarousel() {
    var track = document.getElementById('carouselTrack');
    if (!track) return;
    var slides       = Array.from(document.querySelectorAll('.carousel-slide'));
    if (!slides.length) return;
    var prevBtn      = document.getElementById('prevBtn');
    var nextBtn      = document.getElementById('nextBtn');
    var dotsWrap     = document.getElementById('carouselDots');
    var current      = 0;
    var total        = slides.length;
    var autoTimer    = null;

    function setSlide(idx) {
      if (idx >= total) idx = 0;
      if (idx < 0)      idx = total - 1;
      current = idx;
      var container = document.querySelector('.carousel-track-container');
      var w = container ? container.clientWidth : track.parentElement.clientWidth;
      slides.forEach(function (s) { s.style.flex = '0 0 ' + w + 'px'; });
      track.style.transform = 'translateX(-' + (current * w) + 'px)';
      document.querySelectorAll('.dot').forEach(function (d, i) {
        d.classList.toggle('active', i === current);
      });
    }

    function buildDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = '';
      for (var i = 0; i < total; i++) {
        var d = document.createElement('div');
        d.className = 'dot' + (i === 0 ? ' active' : '');
        d.addEventListener('click', (function (n) { return function () { setSlide(n); resetAuto(); }; })(i));
        dotsWrap.appendChild(d);
      }
    }

    function startAuto() { autoTimer = setInterval(function () { setSlide(current + 1); }, 5000); }
    function stopAuto()  { clearInterval(autoTimer); autoTimer = null; }
    function resetAuto() { stopAuto(); startAuto(); }

    buildDots();
    setSlide(0);
    window.addEventListener('resize', function () { setSlide(current); });
    window.addEventListener('load',   function () { setTimeout(function () { setSlide(current); }, 100); });
    if (prevBtn) prevBtn.addEventListener('click', function () { setSlide(current - 1); resetAuto(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { setSlide(current + 1); resetAuto(); });

    var wrapper = document.querySelector('.carousel-wrapper');
    if (wrapper) {
      wrapper.addEventListener('mouseenter', stopAuto);
      wrapper.addEventListener('mouseleave', startAuto);
      wrapper.addEventListener('touchstart', stopAuto,  { passive: true });
      wrapper.addEventListener('touchend',   startAuto, { passive: true });
    }
    startAuto();
  }

  /* ============================================================
     4. ABOUT PAGE — 3D TILT-ON-HOVER IMAGE PANEL
     Tracks mouse position over the panel and applies a
     perspective rotateX/rotateY transform for a realistic
     3D card-tilt effect. Resets smoothly on mouse leave.
  ============================================================ */
  var tiltEl = document.getElementById('imageTilt');
  if (tiltEl) {
    var MAX_TILT   = 14;   // max degrees of rotation
    var SCALE_UP   = 1.04; // slight zoom on hover
    var isHovering = false;

    tiltEl.addEventListener('mousemove', function (e) {
      var rect    = tiltEl.getBoundingClientRect();
      var centerX = rect.left + rect.width  / 2;
      var centerY = rect.top  + rect.height / 2;
      var mouseX  = e.clientX - centerX;
      var mouseY  = e.clientY - centerY;
      // Normalise to -1 … +1
      var normX = mouseX / (rect.width  / 2);
      var normY = mouseY / (rect.height / 2);
      // rotateY tilts left/right, rotateX tilts up/down (inverted)
      var rotY =  normX * MAX_TILT;
      var rotX = -normY * MAX_TILT;

      tiltEl.style.transition = 'transform 0.08s linear, box-shadow 0.3s ease';
      tiltEl.style.transform  =
        'perspective(900px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg) scale3d(' + SCALE_UP + ',' + SCALE_UP + ',1)';
    });

    tiltEl.addEventListener('mouseenter', function () {
      isHovering = true;
    });

    tiltEl.addEventListener('mouseleave', function () {
      isHovering = false;
      tiltEl.style.transition = 'transform 0.55s cubic-bezier(0.23,1,0.32,1), box-shadow 0.4s ease';
      tiltEl.style.transform  = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)';
    });

    // Fallback image
    var img = tiltEl.querySelector('img');
    if (img) {
      img.addEventListener('error', function () {
        this.src = 'https://placehold.co/800x600/0f3b5f/ffffff?text=Good+Shepherds+Home';
      });
    }
  }

  /* ============================================================
     5. STATS COUNTER (about page)
  ============================================================ */
  var statsSection = document.getElementById('statsTrigger');
  if (statsSection) {
    var animated = false;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !animated) {
          animated = true;
          document.querySelectorAll('.stat-value').forEach(function (el) {
            var target = parseInt(el.dataset.target, 10);
            if (isNaN(target)) return;
            var start = 0;
            var step  = target / 80;
            var timer = setInterval(function () {
              start += step;
              if (start >= target) { el.textContent = target; clearInterval(timer); }
              else { el.textContent = Math.floor(start); }
            }, 20);
          });
          observer.unobserve(statsSection);
        }
      });
    }, { threshold: 0.4 });
    observer.observe(statsSection);
  }

  /* ============================================================
     6. DONATION PAGE — amount buttons + payment toggle + submit
  ============================================================ */
  var donationCard = document.querySelector('.donation-card');
  if (donationCard) {
    // Amount preset buttons
    var amountBtns  = donationCard.querySelectorAll('.amount-btn');
    var customInput = document.getElementById('customAmount');

    amountBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        amountBtns.forEach(function (b) { b.classList.remove('selected'); });
        btn.classList.add('selected');
        if (customInput) customInput.value = btn.dataset.amount;
      });
    });

    // Payment method toggle
    var mpesaOption = document.getElementById('mpesaOption');
    var cardOption  = document.getElementById('cardOption');
    var mpesaFields = document.getElementById('mpesaFields');
    var cardFields  = document.getElementById('cardFields');
    var radios      = document.querySelectorAll('input[name="paymentMethod"]');

    function syncPayment() {
      var method = document.querySelector('input[name="paymentMethod"]:checked');
      if (!method) return;
      var isMpesa = method.value === 'mpesa';
      if (mpesaOption) mpesaOption.classList.toggle('active', isMpesa);
      if (cardOption)  cardOption.classList.toggle('active', !isMpesa);
      if (mpesaFields) mpesaFields.style.display = isMpesa ? 'block' : 'none';
      if (cardFields)  cardFields.style.display  = isMpesa ? 'none'  : 'block';
    }

    radios.forEach(function (r) { r.addEventListener('change', syncPayment); });
    // Clicking the label div also triggers the radio
    if (mpesaOption) mpesaOption.addEventListener('click', function () {
      var r = mpesaOption.querySelector('input'); if (r) { r.checked = true; syncPayment(); }
    });
    if (cardOption) cardOption.addEventListener('click', function () {
      var r = cardOption.querySelector('input'); if (r) { r.checked = true; syncPayment(); }
    });
    syncPayment();

    // Submit
    var submitBtn = document.getElementById('donateSubmit');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        var amount = customInput ? customInput.value.replace(/[^0-9]/g, '') : '';
        if (!amount || Number(amount) <= 0) { alert('Please enter a valid donation amount.'); return; }
        var method = document.querySelector('input[name="paymentMethod"]:checked');
        var isMpesa = method && method.value === 'mpesa';
        if (isMpesa) {
          var phone = document.getElementById('mpesaPhone');
          if (!phone || !phone.value.trim()) { alert('Please enter your M-Pesa phone number.'); return; }
          alert('Simulating M-Pesa STK push to ' + phone.value.trim() + ' for KSh ' + amount + '.\nThank you for your generosity!');
        } else {
          var cn = document.getElementById('cardNumber');
          var ce = document.getElementById('cardExpiry');
          var cv = document.getElementById('cardCVC');
          if (!cn || !cn.value.trim() || !ce || !ce.value.trim() || !cv || !cv.value.trim()) {
            alert('Please fill in all card details.'); return;
          }
          alert('Simulating card payment of KSh ' + amount + '.\nThank you for your generosity!');
        }
      });
    }
  }

  loadGalleryImages().then(function (images) {
    initCarouselWithSlides(images);
    initPostedGallery(images);
    initAboutGalleryImage(images);
  });

})();
