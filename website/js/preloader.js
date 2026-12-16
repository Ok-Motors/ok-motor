// Full-screen preloader: logo with a ring that draws itself (same as the dashboard).
// Loaded synchronously right after <body> so it covers the page before it paints.
(function () {
  if (document.getElementById("bb-loader")) return; // page has its own loader
  document.documentElement.classList.add("bb-pre"); // hero waits for the loader
  var base = "/";
  var css =
    '@property --bb-ring{syntax:"<angle>";inherits:false;initial-value:0deg}' +
    "#bb-loader{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#fff;transition:opacity .4s ease}" +
    "#bb-loader.hide{opacity:0;pointer-events:none}" +
    "#bb-loader::before,#bb-loader img{grid-area:1/1}" +
    '#bb-loader::before{content:"";width:120px;height:120px;border-radius:50%;' +
    "background:conic-gradient(#303e27 var(--bb-ring),#eee 0);" +
    "-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 3px));" +
    "mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 3px));" +
    "animation:bb-ring 1.4s cubic-bezier(.65,0,.35,1) infinite}" +
    "#bb-loader img{width:108px;height:108px;box-sizing:border-box;padding:10px;border-radius:50%;background:#303e27;object-fit:contain}" +
    "@keyframes bb-ring{from{--bb-ring:0deg}to{--bb-ring:360deg}}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var el = document.createElement("div");
  el.id = "bb-loader";
  el.innerHTML =
    '<img src="' + base + 'assets/images/okmotorbackweb.png" alt="Loading" />';
  document.body.prepend(el);

  var done = false;
  function hide() {
    if (done) return;
    done = true;
    el.classList.add("hide");
    // tell animations (count-up, card slide-in) the page is visible now
    document.documentElement.classList.add("bb-ready");
    window.dispatchEvent(new Event("bb:ready"));
    setTimeout(function () {
      el.remove();
    }, 400);
  }
  // let the ring complete one full lap (1.4s) before opening the page
  var started = Date.now();
  function hideAfterLap() {
    setTimeout(hide, Math.max(0, 1400 - (Date.now() - started)));
  }
  if (document.readyState !== "loading") hideAfterLap();
  else document.addEventListener("DOMContentLoaded", hideAfterLap);
  setTimeout(hide, 8000); // never block the page on a slow asset
})();
