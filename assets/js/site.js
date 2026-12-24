// Studio|Graham — phone menu and photo lightbox (no libraries).
document.documentElement.classList.add("js");
(function () {
  // Photos still on their way are hidden behind a grey box, then fade in once loaded
  document.querySelectorAll("main img").forEach(function (img) {
    if (img.complete) return;
    function show() { img.classList.remove("waiting"); }
    img.classList.add("waiting");
    img.addEventListener("load", show);
    img.addEventListener("error", show);
  });

  // Phone menu
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".menu-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Read more links: draw the line as soon as a finger lands, and clear it after a scroll or on coming back
  document.querySelectorAll(".post-card .more").forEach(function (link) {
    function clear() { link.classList.remove("tapped"); }
    link.addEventListener("touchstart", function () { link.classList.add("tapped"); }, { passive: true });
    link.addEventListener("touchmove", clear, { passive: true });
    link.addEventListener("touchcancel", clear);
    link.addEventListener("touchend", function () { setTimeout(clear, 1500); });
    window.addEventListener("pageshow", clear);
  });

  // Lightbox
  var tiles = Array.prototype.slice.call(document.querySelectorAll("a[data-lightbox]"));
  if (!tiles.length) return;

  var lb = document.createElement("div");
  lb.className = "lb";
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.setAttribute("aria-label", "Photo viewer");
  lb.innerHTML =
    '<img alt="">' +
    '<button class="lb-close" aria-label="Close"><span class="mark cross"></span></button>' +
    '<button class="lb-prev" aria-label="Previous photo"><span class="mark arrow back"></span></button>' +
    '<button class="lb-next" aria-label="Next photo"><span class="mark arrow"></span></button>' +
    '<div class="lb-count"><span class="lb-caption"></span><span class="lb-num"></span></div>';
  document.body.appendChild(lb);
  var big = lb.querySelector("img");
  var count = lb.querySelector(".lb-num");
  var caption = lb.querySelector(".lb-caption");
  var current = 0;
  var lastFocus = null;
  // Collections only: where to go after the last photo
  var gallery = document.querySelector(".gallery[data-next]");
  var nextUrl = gallery ? gallery.getAttribute("data-next") : null;

  function show(i, instant) {
    current = (i + tiles.length) % tiles.length;
    var t = tiles[current];
    var next = t.getAttribute("href");
    var alt = (t.querySelector("img") || {}).alt || "";
    if (instant) { big.src = next; big.alt = alt; }
    else {
      // fade the current photo out, swap, fade the new one in once it has loaded
      big.classList.add("fading");
      setTimeout(function () {
        big.onload = function () { big.classList.remove("fading"); };
        big.src = next; big.alt = alt;
        if (big.complete) big.classList.remove("fading");
      }, 400);
    }
    count.textContent = (current + 1) + " / " + tiles.length;
    caption.textContent = t.getAttribute("data-caption") || "";
    // Warm the next photo so arrowing through is quick
    var n = new Image();
    var nextPhoto = gallery && gallery.getAttribute("data-next-photo");
    n.src = nextPhoto && current === tiles.length - 1 ? nextPhoto : tiles[(current + 1) % tiles.length].getAttribute("href");
  }
  var leaving = false;
  function forward() {
    if (nextUrl && current === tiles.length - 1) {
      leaving = true;
      window.location.href = nextUrl;
    } else show(current + 1);
  }
  // The cross-fade between pages ignores clicks while it runs, so skip it here
  window.addEventListener("pageswap", function (e) {
    if (leaving && e.viewTransition) e.viewTransition.skipTransition();
  });
  window.addEventListener("pageshow", function () { leaving = false; });
  function open(i) {
    lastFocus = document.activeElement;
    show(i, true);
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    lb.querySelector(".lb-close").focus();
  }
  function close() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  tiles.forEach(function (t, i) {
    t.addEventListener("click", function (e) {
      e.preventDefault();
      open(i);
    });
  });
  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.querySelector(".lb-prev").addEventListener("click", function () { show(current - 1); });
  lb.querySelector(".lb-next").addEventListener("click", forward);
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") show(current - 1);
    else if (e.key === "ArrowRight") forward();
  });

  // Swipe on phones
  var startX = null;
  lb.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (dx < -40) forward();
    else if (dx > 40) show(current - 1);
    startX = null;
  });

  // Arriving from the end of the previous collection: carry on in the viewer
  if (nextUrl && window.location.hash === "#view") {
    history.replaceState(null, "", window.location.pathname + window.location.search);
    open(0);
    // Two frames, so the viewer is already showing when its fade is switched back on
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { document.documentElement.classList.remove("viewing"); });
    });
  }
})();
