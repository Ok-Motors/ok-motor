// "vehicledetail?id=1" -> clean URL live, real file on local static servers (no vercel.json rewrites there)
window.pageUrl = function (path) {
  return ["localhost", "127.0.0.1"].includes(location.hostname)
    ? "/pages/" + path.replace("?", ".html?")
    : "/" + path;
};

// Turns the "Buy Vehicle" dropdown into a mega menu: types on the left, company logos on the right.
(function () {
  const B = "/assets/images/brands/";
  const W = "https://cdn.worldvectorlogo.com/logos/";
  const groups = {
    Bikes: [
      ["Royal Enfield", "/assets/images/relogo.webp"],
      ["Bajaj", B + "bajaj.webp"],
      ["Hero", B + "hero.webp"],
      ["Honda", B + "honda.webp"],
      ["Yamaha", B + "yamaha.webp"],
      ["TVS", B + "tvs.webp"],
      ["KTM", B + "ktm.webp"],
      ["Suzuki", B + "suzuki.webp"],
      ["Kawasaki", B + "kawasaki.png"],
      ["BMW", B + "bmw.svg"],
      ["Ducati", B + "ducati.svg"],
      ["Harley-Davidson", B + "harley-davidson.svg"],
      ["Triumph", B + "triumph.svg"],
      ["Aprilia", B + "aprilia.svg"],
      ["Husqvarna", B + "husqvarna.png"],
      ["Indian", B + "indian.svg"],
      ["Yezdi", B + "yezdi.png"],
      ["Ather", B + "ather.png"],
      ["Ola", B + "ola.png"],
    ],
    Cars: [
      ["Maruti", W + "maruti-suzuki-logo.svg"],
      ["Hyundai", W + "hyundai-motor-company-2.svg"],
      ["Tata", W + "tata-logo.svg"],
      ["Mahindra", W + "mahindra-mahindra-logo.svg"],
      ["Toyota", W + "toyota-7.svg"],
      ["Honda", B + "honda.webp"],
      ["Kia", W + "kia-4.svg"],
      ["Renault", W + "renault.svg"],
      ["Ford", W + "ford-6.svg"],
      ["Volkswagen", W + "volkswagen-10.svg"],
      ["Nissan", W + "nissan-6.svg"],
      ["Skoda", W + "skoda-6.svg"],
      ["MG", W + "mg-1.svg"],
    ],
  };

  function init() {
    const link = document.querySelector(
      '.nav-dropdown .dropdown-menu a[href*="type=car"]',
    );
    if (!link) return;
    const menu = link.closest(".dropdown-menu");
    const names = Object.keys(groups);
    menu.classList.add("mega-menu");
    menu.innerHTML =
      '<div class="mega"><div class="mega-side"><input type="search" class="mega-search" placeholder="Search brands..." aria-label="Search brands">' +
      names
        .map(
          (n) =>
            `<button type="button" class="mega-tab" data-g="${n}">${n}</button>`,
        )
        .join("") +
      '</div><div class="mega-grid">' +
      names
        .map((n) =>
          groups[n]
            .map(
              ([brand, img]) =>
                `<a class="mega-item" data-g="${n}" href="/inventory?${n === "Cars" ? "type=car&" : ""}brand=${encodeURIComponent(brand)}"><img src="${img}" alt="${brand} used ${n.toLowerCase()}" loading="lazy"><span>${brand}</span></a>`,
            )
            .join(""),
        )
        .join("") +
      "</div></div>";

    const search = menu.querySelector(".mega-search");
    let current = names[0];
    function render() {
      const q = search.value.trim().toLowerCase();
      menu
        .querySelectorAll(".mega-tab")
        .forEach((t) =>
          t.classList.toggle("active", !q && t.dataset.g === current),
        );
      // a search looks through both bikes and cars
      menu.querySelectorAll(".mega-item").forEach((a) => {
        a.hidden = q
          ? !a.textContent.toLowerCase().includes(q)
          : a.dataset.g !== current;
      });
    }
    menu.querySelectorAll(".mega-tab").forEach((tab) => {
      const pick = (e) => {
        e.stopPropagation();
        current = tab.dataset.g;
        search.value = "";
        render();
      };
      tab.addEventListener("click", pick);
      tab.addEventListener("mouseenter", pick);
    });
    search.addEventListener("input", render);
    search.addEventListener("click", (e) => e.stopPropagation());
    render();

    // full-width panel sits right under the header
    const header =
      document.querySelector(".site-header") || menu.closest("header, nav");
    const place = () =>
      header &&
      menu.style.setProperty(
        "--mega-top",
        header.getBoundingClientRect().bottom + "px",
      );
    menu.parentElement.addEventListener("mouseenter", place);
    menu.parentElement.addEventListener("click", place);
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
