/* ============================================
   KEROXEN - Main JavaScript
   Static Site Logic
   ============================================ */

(function () {
  'use strict';

  /* ==========================================
     1. BOT RATE LIMITER (30 req/min)
     ========================================== */
  const RateLimiter = {
    MAX_REQUESTS: 30,
    TIME_WINDOW: 60000, // 1 minute in ms
    STORAGE_KEY: 'keroxen_req_log',
    BLOCKED_KEY: 'keroxen_blocked_until',

    init() {
      // Check if currently blocked
      const blockedUntil = parseInt(localStorage.getItem(this.BLOCKED_KEY) || '0', 10);
      if (Date.now() < blockedUntil) {
        this.showBlockedOverlay();
        return false;
      }

      // Log this page request
      this.logRequest();

      // Intercept fetch and XMLHttpRequest
      this.interceptFetch();
      this.interceptXHR();

      return true;
    },

    getLog() {
      try {
        return JSON.parse(sessionStorage.getItem(this.STORAGE_KEY) || '[]');
      } catch {
        return [];
      }
    },

    logRequest() {
      const now = Date.now();
      let log = this.getLog().filter(t => now - t < this.TIME_WINDOW);
      log.push(now);
      sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(log));

      if (log.length > this.MAX_REQUESTS) {
        this.block();
      }
    },

    block() {
      const until = Date.now() + this.TIME_WINDOW;
      localStorage.setItem(this.BLOCKED_KEY, until.toString());
      this.showBlockedOverlay();
    },

    showBlockedOverlay() {
      const overlay = document.getElementById('botBlockedOverlay');
      if (overlay) {
        overlay.classList.add('active');
      }

      // Auto unblock after 1 minute
      const blockedUntil = parseInt(localStorage.getItem(this.BLOCKED_KEY) || '0', 10);
      const remaining = blockedUntil - Date.now();
      if (remaining > 0) {
        setTimeout(() => {
          localStorage.removeItem(this.BLOCKED_KEY);
          sessionStorage.removeItem(this.STORAGE_KEY);
          if (overlay) overlay.classList.remove('active');
        }, remaining);
      }
    },

    interceptFetch() {
      const originalFetch = window.fetch;
      const self = this;

      window.fetch = function (...args) {
        self.logRequest();
        return originalFetch.apply(this, args);
      };
    },

    interceptXHR() {
      const originalOpen = XMLHttpRequest.prototype.open;
      const self = this;

      XMLHttpRequest.prototype.open = function (...args) {
        self.logRequest();
        return originalOpen.apply(this, args);
      };
    }
  };

  /* ==========================================
     2. LANGUAGE SWITCHER
     ========================================== */
  const LangSwitcher = {
    STORAGE_KEY: 'keroxen_lang',
    currentLang: 'fr',

    init() {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved === 'en' || saved === 'fr') {
        this.currentLang = saved;
      }
      this.apply();
      this.bindEvents();
    },

    apply() {
      document.body.classList.toggle('lang-en', this.currentLang === 'en');
      document.documentElement.lang = this.currentLang;

      // Update toggle buttons
      document.querySelectorAll('.lang-toggle button').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.language === this.currentLang);
      });
    },

    setLang(lang) {
      this.currentLang = lang;
      localStorage.setItem(this.STORAGE_KEY, lang);
      this.apply();
    },

    bindEvents() {
      const toggle = document.getElementById('langToggle');
      if (!toggle) return;

      toggle.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-language]');
        if (btn) {
          this.setLang(btn.dataset.language);
        }
      });
    }
  };

  /* ==========================================
     3. NAVBAR
     ========================================== */
  const Navbar = {
    init() {
      const navbar = document.getElementById('navbar');
      const hamburger = document.getElementById('navHamburger');
      const navLinks = document.getElementById('navLinks');

      // Scroll effect
      let lastScroll = 0;
      window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;
        navbar.classList.toggle('scrolled', currentScroll > 60);
        lastScroll = currentScroll;
      }, { passive: true });

      // Hamburger toggle
      if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
          hamburger.classList.toggle('active');
          navLinks.classList.toggle('active');
        });

        // Close menu on link click
        navLinks.querySelectorAll('a').forEach(link => {
          link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navLinks.classList.remove('active');
          });
        });
      }
    }
  };

  /* ==========================================
     4. CAROUSEL
     ========================================== */
  const Carousel = {
    currentSlide: 0,
    totalSlides: 0,
    autoplayInterval: null,
    autoplayDelay: 5000, // 5 seconds per slide
    progressInterval: null,
    progressValue: 0,

    init() {
      const track = document.getElementById('carouselTrack');
      if (!track) return;

      this.totalSlides = track.children.length;
      this.bindEvents();
      this.startAutoplay();
    },

    goTo(index) {
      const track = document.getElementById('carouselTrack');
      if (!track) return;

      this.currentSlide = ((index % this.totalSlides) + this.totalSlides) % this.totalSlides;
      track.style.transform = `translateX(-${this.currentSlide * 100}%)`;
      this.updateDots();
      this.resetProgress();
    },

    next() {
      this.goTo(this.currentSlide + 1);
    },

    prev() {
      this.goTo(this.currentSlide - 1);
    },

    updateDots() {
      document.querySelectorAll('.carousel-dot').forEach((dot, i) => {
        dot.classList.toggle('active', i === this.currentSlide);
      });
    },

    startAutoplay() {
      this.resetProgress();
      this.autoplayInterval = setInterval(() => {
        this.next();
      }, this.autoplayDelay);
    },

    stopAutoplay() {
      clearInterval(this.autoplayInterval);
      clearInterval(this.progressInterval);
    },

    resetProgress() {
      const bar = document.getElementById('carouselProgressBar');
      if (!bar) return;

      clearInterval(this.progressInterval);
      this.progressValue = 0;
      bar.style.width = '0%';

      const step = 100 / (this.autoplayDelay / 50); // update every 50ms
      this.progressInterval = setInterval(() => {
        this.progressValue += step;
        bar.style.width = Math.min(this.progressValue, 100) + '%';
      }, 50);
    },

    bindEvents() {
      const prevBtn = document.getElementById('carouselPrev');
      const nextBtn = document.getElementById('carouselNext');
      const dots = document.getElementById('carouselDots');

      if (prevBtn) {
        prevBtn.addEventListener('click', () => {
          this.stopAutoplay();
          this.prev();
          this.startAutoplay();
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          this.stopAutoplay();
          this.next();
          this.startAutoplay();
        });
      }

      if (dots) {
        dots.addEventListener('click', (e) => {
          const dot = e.target.closest('.carousel-dot');
          if (dot) {
            this.stopAutoplay();
            this.goTo(parseInt(dot.dataset.slide, 10));
            this.startAutoplay();
          }
        });
      }

      // Touch support
      let touchStartX = 0;
      let touchEndX = 0;
      const carousel = document.getElementById('carousel');

      if (carousel) {
        carousel.addEventListener('touchstart', (e) => {
          touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        carousel.addEventListener('touchend', (e) => {
          touchEndX = e.changedTouches[0].screenX;
          const diff = touchStartX - touchEndX;
          if (Math.abs(diff) > 50) {
            this.stopAutoplay();
            if (diff > 0) this.next();
            else this.prev();
            this.startAutoplay();
          }
        }, { passive: true });
      }
    }
  };

  /* ==========================================
     5. SCROLL REVEAL ANIMATIONS
     ========================================== */
  const ScrollReveal = {
    init() {
      const elements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .stagger-children');

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              observer.unobserve(entry.target);
            }
          });
        }, {
          threshold: 0.15,
          rootMargin: '0px 0px -50px 0px'
        });

        elements.forEach(el => observer.observe(el));
      } else {
        // Fallback: show all
        elements.forEach(el => el.classList.add('visible'));
      }
    }
  };

  /* ==========================================
     6. COUNTER ANIMATION
     ========================================== */
  const CounterAnimation = {
    init() {
      const counters = document.querySelectorAll('.stat-number[data-count]');

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              this.animate(entry.target);
              observer.unobserve(entry.target);
            }
          });
        }, { threshold: 0.5 });

        counters.forEach(el => observer.observe(el));
      }
    },

    animate(el) {
      if (el.dataset.raw === 'true') return; // Skip raw values like "2022"

      const target = parseInt(el.dataset.count, 10);
      const duration = 2000;
      const increment = target / (duration / 16);
      let current = 0;

      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          el.textContent = (target >= 100 ? '+' : '') + target;
          clearInterval(timer);
        } else {
          el.textContent = Math.floor(current);
        }
      }, 16);
    }
  };

  /* ==========================================
     7. LEAFLET MAP
     ========================================== */
  const MapInit = {
    init() {
      if (typeof L === 'undefined') {
        console.warn('Leaflet not loaded');
        return;
      }

      const mapEl = document.getElementById('map');
      if (!mapEl) return;

      const lat = -18.933377994394096;
      const lng = 47.41539698876009;

      const map = L.map('map', {
        scrollWheelZoom: false
      }).setView([lat, lng], 16);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19
      }).addTo(map);

      // Custom marker
      const markerIcon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="
          width: 36px;
          height: 36px;
          background: linear-gradient(135deg, #1B8C3A, #2AAF4F);
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          box-shadow: 0 4px 20px rgba(27,140,58,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 3px solid #fff;
        "><span style="transform:rotate(45deg);font-size:14px;">☀️</span></div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -36]
      });

      L.marker([lat, lng], { icon: markerIcon })
        .addTo(map)
        .bindPopup(`
          <b>Keroxen</b><br>
          FAK 48 Antanimena<br>
          Antananarivo, Madagascar<br>
          <a href="tel:+261344082061" style="color:#1B8C3A;">034 40 820 61</a>
        `)
        .openPopup();
    }
  };

  /* ==========================================
     8. YOUTUBE VIDEO PLAYER
     ========================================== */
  const VideoPlayer = {
    init() {
      const thumbnail = document.getElementById('videoThumbnail');
      const playBtn = document.getElementById('playVideoBtn');
      const container = document.getElementById('videoContainer');

      if (!thumbnail || !playBtn || !container) return;

      const handlePlay = () => {
        thumbnail.style.display = 'none';
        container.style.display = 'block';
        container.innerHTML = `<iframe
          src="https://www.youtube-nocookie.com/embed/6febBoT65hM?autoplay=1&rel=0&mute=1"
          style="width:100%;height:100%;border:none;border-radius:inherit;"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          title="Vidéo de présentation Keroxen"
        ></iframe>`;
      };

      playBtn.addEventListener('click', handlePlay);
      thumbnail.addEventListener('click', handlePlay);
    }
  };

  /* ==========================================
     9. SCROLL TO TOP
     ========================================== */
  const ScrollTop = {
    init() {
      const btn = document.getElementById('scrollTopBtn');
      if (!btn) return;

      window.addEventListener('scroll', () => {
        btn.classList.toggle('visible', window.pageYOffset > 400);
      }, { passive: true });

      btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  };

  /* ==========================================
     10. SMOOTH SCROLL FOR ANCHOR LINKS
     ========================================== */
  const SmoothScroll = {
    init() {
      document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        const href = anchor.getAttribute('href');
        // Skip lone '#' or empty hash
        if (!href || href === '#') return;

        anchor.addEventListener('click', (e) => {
          const target = document.querySelector(href);
          if (target) {
            e.preventDefault();
            const navHeight = document.getElementById('navbar')?.offsetHeight || 70;
            const targetPos = target.getBoundingClientRect().top + window.pageYOffset - navHeight;
            window.scrollTo({ top: targetPos, behavior: 'smooth' });
          }
        });
      });
    }
  };

  /* ==========================================
     11. INIT ALL
     ========================================== */
  function init() {
    // Rate limiter (bot protection)
    const allowed = RateLimiter.init();
    if (!allowed) return;

    // Language
    LangSwitcher.init();

    // Navigation
    Navbar.init();

    // Carousel
    Carousel.init();

    // Scroll effects
    ScrollReveal.init();
    CounterAnimation.init();

    // Fix for partner logos (error handling)
    document.querySelectorAll('.partner-logo-img').forEach(img => {
      img.onerror = function() {
        this.parentElement.classList.add('img-error');
      };
      // For images already broken
      if (img.complete && img.naturalHeight === 0) {
        img.parentElement.classList.add('img-error');
      }
    });

    // Video Player
    VideoPlayer.init();

    // Map
    MapInit.init();

    // Utilities
    ScrollTop.init();
    SmoothScroll.init();
  }

  // DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Hide preloader when all resources (including images) are fully loaded
  window.addEventListener('load', () => {
    const preloader = document.getElementById('preloader');
    if (preloader) {
      preloader.classList.add('hidden');
    }
    document.body.classList.remove('loading');
  });
})();
