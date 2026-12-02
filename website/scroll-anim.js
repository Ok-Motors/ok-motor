(function () {
  var targets = [
    ".section-header",
    ".sell-section",
    ".sell-content",
    ".sell-form-container",
    ".sell-steps .sell-step",
    ".stats-section",
    ".stat-card",
    ".stats-bar",
    ".stats-bar .stat-card",
    ".process-section",
    ".process-step",
    ".faq-item",
    ".faq-section",
    ".about-container",
    ".owner-message",
    ".owner-stats .stat-item",
    ".milestones-section",
    ".timeline-event",
    ".team-grid",
    ".why-choose-section",
    ".services-section",
    ".service-card",
    ".featured-section",
    ".featured-bikes-section",
    ".range-section",
    ".range-card",
    ".bikes-section",
    ".brands-section",
    ".brand-card",
    ".testimonials-section",
    ".testimonial-card",
    ".contact-card",
    ".book-content",
    ".book-form-container",
    ".book-steps .book-step",
    ".finance-hero",
    ".partner",
    ".process",
    ".why-choose-row",
    ".why-choose-item",
    ".more-bikes-section",
    ".bike-card",
    ".other-car-card",
    ".inventory-section",
    ".updates-section",
    ".cities-section",
    ".city-card",
    ".styles-section",
    ".style-card",
    ".trust-section",
    ".trust-card",
    ".gallery-section",
    ".process-sections",
    ".process-sections .process-step",
    ".additional-info-section",
    ".info-card",
    ".vehicle-main-section",
    ".vehicle-details-block",
    ".vehicle-image-block",
  ];

  function initScrollAnim() {
    if (!("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(replay(0.1), {
      threshold: [0, 0.1],
      rootMargin: "0px 0px -40px 0px",
    });

    targets.forEach(function (selector) {
      document.querySelectorAll(selector).forEach(function (el) {
        if (
          !el.classList.contains("scroll-anim") &&
          !el.classList.contains("scroll-anim-left") &&
          !el.classList.contains("scroll-anim-right") &&
          !el.classList.contains("scroll-anim-fade")
        ) {
          stagger(el);
          // inside a horizontal slider a vertical slide would overflow it
          // (and scroll it down), so those cards fade + grow instead
          el.classList.add(
            el.closest(".bike-slider, .brand-track, .hero-slider")
              ? "scroll-anim-fade"
              : "scroll-anim",
          );
          observer.observe(el);
        }
      });
    });
    initHero();
  }

  // Every section's components (headings, text, buttons, cards) slide in,
  // staggered by their position among siblings.
  var COMPONENTS =
    "section h2, section h3, section > p, .section-header p, section .btn, " +
    "section a[class*='btn'], section button[class*='btn'], section .card, " +
    "section [class$='-card'], section [class*='-card '], section li, section img:not(.hero-slide img)";
  var SKIP =
    ".hero-section, .hero-content, .brand-track, .brand-marquee, .bike-slider, " +
    ".hero-slider, .modal, .floating-buttons, .mobile-menu, nav, footer";

  function initComponents() {
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(replay(0.05), {
      threshold: [0, 0.05],
      rootMargin: "0px 0px -30px 0px",
    });
    document.querySelectorAll(COMPONENTS).forEach(function (el) {
      if (el.closest(SKIP)) return;
      if (/scroll-anim/.test(el.className)) return;
      var cs = getComputedStyle(el);
      // leave elements that already move (sliders, own animations) alone
      if (
        cs.animationName !== "none" ||
        cs.position === "fixed" ||
        cs.position === "sticky"
      )
        return;
      stagger(el);
      el.classList.add("scroll-anim");
      io.observe(el);
    });
  }

  // Replays every time: shown once `min` of it is on screen, reset after it
  // has fully left, so coming back to a section animates it again.
  function replay(min) {
    return function (entries) {
      entries.forEach(function (e) {
        var el = e.target;
        if (e.intersectionRatio >= min) {
          if (el.classList.contains("visible")) return;
          el.classList.add("visible");
          var delay = parseFloat(el.style.getPropertyValue("--d")) || 0;
          clearTimeout(el._animDone);
          el._animDone = setTimeout(function () {
            el.classList.add("anim-done");
          }, 900 + delay);
        } else if (!e.isIntersecting) {
          clearTimeout(el._animDone);
          el.classList.remove("visible", "anim-done");
        }
      });
    };
  }

  // stagger siblings: 0, 80, 160 … ms, wrapping every 6
  function stagger(el) {
    // a card wrapped alone in a link (<a><div class="card">) takes the
    // link's position, otherwise every card would get the same delay
    var node = el;
    while (
      node.parentNode &&
      node.parentNode.children.length === 1 &&
      node.parentNode !== document.body
    )
      node = node.parentNode;
    if (!node.parentNode) return;
    var sibs = Array.prototype.filter.call(
      node.parentNode.children,
      function (c) {
        return c.tagName === node.tagName || c.className === node.className;
      },
    );
    var i = Math.max(0, sibs.indexOf(node));
    el.style.setProperty("--d", (i % 6) * 120 + "ms");
  }

  // Hero pieces rise in order once the preloader is gone
  var HERO =
    ".hero-eyebrow, .hero-content .hero-line, .hero-content .search-container, " +
    ".hero-brands-label, .hero-brand-pill, .inventory-hero .hero-content > *";
  // The hero is on screen at load: play it once, right after the preloader,
  // for every piece at once (no waiting on scroll position). Brand pills share
  // one short stagger so the whole row lands together within ~0.9s.
  function initHero() {
    var els = [];
    var n = 0;
    var pill = 0;
    document.querySelectorAll(HERO).forEach(function (el) {
      if (/scroll-anim/.test(el.className)) return;
      var d = el.classList.contains("hero-brand-pill")
        ? 360 + Math.min(pill++, 10) * 40
        : Math.min(n++, 5) * 70;
      el.style.setProperty("--d", d + "ms");
      el.classList.add("scroll-anim");
      els.push(el);
    });
    if (!els.length) return;
    void document.body.offsetHeight; // commit the hidden state first
    requestAnimationFrame(function () {
      els.forEach(function (el) {
        el.classList.add("visible");
        setTimeout(
          function () {
            el.classList.add("anim-done");
          },
          900 + (parseFloat(el.style.getPropertyValue("--d")) || 0),
        );
      });
    });
  }

  // wait for the preloader so on-screen sections animate where you can see them
  function start() {
    var go = function () {
      initScrollAnim();
      initComponents();
    };
    if (
      document.documentElement.classList.contains("bb-ready") ||
      !document.getElementById("bb-loader")
    )
      return go();
    window.addEventListener("bb:ready", go, { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

/* Count-up for stat numbers ("2,000+", "4.8", "150+", "8 Yrs", "4.9/5").
   Starts when the number scrolls into view, after the preloader is gone. */
(function () {
  var SELECTOR = ".stat-number, .trust-rating-number, .trust-count";
  var DURATION = 1400;

  function whenReady(fn) {
    if (
      document.documentElement.classList.contains("bb-ready") ||
      !document.getElementById("bb-loader")
    )
      return fn();
    window.addEventListener("bb:ready", fn, { once: true });
  }

  // first text node that holds a number, e.g. "2,000" in "2,000<span>+</span>"
  function numberNode(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var n;
    while ((n = walker.nextNode())) if (/\d/.test(n.nodeValue)) return n;
    return null;
  }

  function animate(el) {
    var node = numberNode(el);
    if (!node) return;
    if (el._countRaf) cancelAnimationFrame(el._countRaf);
    var text = el._countText || (el._countText = node.nodeValue);
    var m = text.match(/\d[\d,]*(\.\d+)?/);
    if (!m) return;
    var target = parseFloat(m[0].replace(/,/g, ""));
    var decimals = m[1] ? m[1].length - 1 : 0;
    var commas = m[0].indexOf(",") !== -1;
    var before = text.slice(0, m.index);
    var after = text.slice(m.index + m[0].length);
    var fmt = function (v) {
      return commas
        ? v.toLocaleString("en-IN", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : v.toFixed(decimals);
    };
    var start = null;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / DURATION, 1);
      var eased = 1 - Math.pow(1 - p, 3); // ease-out
      node.nodeValue = before + fmt(target * eased) + after;
      if (p < 1) el._countRaf = requestAnimationFrame(step);
      else node.nodeValue = text; // land exactly on the original text
    }
    node.nodeValue = before + fmt(0) + after;
    // short wait so the card's own fade-in has started before counting
    el._countTimer = setTimeout(function () {
      el._countRaf = requestAnimationFrame(step);
    }, 250);
  }

  function reset(el) {
    clearTimeout(el._countTimer);
    if (el._countRaf) cancelAnimationFrame(el._countRaf);
    var node = numberNode(el);
    if (node && el._countText) node.nodeValue = el._countText;
  }

  function init() {
    var els = document.querySelectorAll(SELECTOR);
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) return;
    // keep width steady while digits change
    els.forEach(function (el) {
      el.style.fontVariantNumeric = "tabular-nums";
    });
    whenReady(function () {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (e.intersectionRatio >= 0.6) {
              if (!e.target._counting) {
                e.target._counting = true;
                animate(e.target);
              }
            } else if (!e.isIntersecting) {
              // fully off screen: reset so the next visit counts again
              e.target._counting = false;
              reset(e.target);
            }
          });
        },
        { threshold: [0, 0.6] },
      );
      els.forEach(function (el) {
        io.observe(el);
      });
    });
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
