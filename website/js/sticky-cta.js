(function () {
  function createStickyBar() {
    if (document.getElementById("mobileStickyBar")) return;
    var bar = document.createElement("div");
    bar.className = "mobile-sticky-cta";
    bar.id = "mobileStickyBar";
    bar.innerHTML = [
      '<a href="tel:+917280012222" class="sticky-cta-btn call-btn" aria-label="Call Ok Motors">',
      '  <i class="fas fa-phone" aria-hidden="true"></i>',
      "  <span>Call Now</span>",
      "</a>",
      '<a href="https://wa.me/917280012222" target="_blank" rel="noopener noreferrer" class="sticky-cta-btn whatsapp-btn" aria-label="Chat on WhatsApp">',
      '  <i class="fab fa-whatsapp" aria-hidden="true"></i>',
      "  <span>WhatsApp</span>",
      "</a>",
      '<a href="https://www.instagram.com/ok_motors_patna/" target="_blank" rel="noopener noreferrer" class="sticky-cta-btn social-btn insta-btn" aria-label="Instagram">',
      '  <i class="fab fa-instagram" aria-hidden="true"></i>',
      "</a>",
      '<a href="https://www.facebook.com/profile.php?id=100092409081953" target="_blank" rel="noopener noreferrer" class="sticky-cta-btn social-btn fb-btn" aria-label="Facebook">',
      '  <i class="fab fa-facebook-f" aria-hidden="true"></i>',
      "</a>",
      // ponytail: no YouTube channel URL in repo yet, search link until real one is added
      '<a href="https://www.youtube.com/results?search_query=ok+motors+patna" target="_blank" rel="noopener noreferrer" class="sticky-cta-btn social-btn yt-btn" aria-label="YouTube">',
      '  <i class="fab fa-youtube" aria-hidden="true"></i>',
      "</a>",
    ].join("");

    document.body.appendChild(bar);
  }

  function addFloatingSocials() {
    var box = document.querySelector(".floating-buttons");
    if (!box || box.querySelector(".insta-btn")) return;
    [
      [
        "insta-btn",
        "fa-instagram",
        "Instagram",
        "https://www.instagram.com/ok_motors_patna/",
      ],
      [
        "fb-btn",
        "fa-facebook-f",
        "Facebook",
        "https://www.facebook.com/profile.php?id=100092409081953",
      ],
      // ponytail: no YouTube channel URL yet, search link until real one is added
      [
        "yt-btn",
        "fa-youtube",
        "YouTube",
        "https://www.youtube.com/results?search_query=ok+motors+patna",
      ],
    ].forEach(function (s) {
      var a = document.createElement("a");
      a.className = "floating-btn " + s[0];
      a.href = s[3];
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("aria-label", s[2]);
      a.setAttribute("data-tooltip", s[2]);
      a.innerHTML = '<i class="fab ' + s[1] + '" aria-hidden="true"></i>';
      box.appendChild(a);
    });
  }

  function init() {
    createStickyBar();
    addFloatingSocials();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
