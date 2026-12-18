/* Builds the Works grid and the painting overlay from content/works.json.
   Edit the works in the editor (Pages CMS) or in content/works.json.
   You shouldn't need to edit this file, except the two settings below. */
(function () {
  "use strict";

  /* ---------- settings ---------- */

  // How many works sit side by side, row after row: 2, then 3, then 2...
  var pattern = [2, 3];

  // Sections shown below the paintings, each under its own title.
  // A work goes into a section when its "Section" is set to that id.
  // pattern sets the section's rows: [3, 2] = a row of three, then two...
  var sections = [
    { id: "drawing", title: "Drawing", pattern: [3, 2] }
  ];

  var DATA_URL = "content/works.json";

  var works = [];    // all works in display order (filled in after loading)
  var groups = [];   // paintings first, then each section

  var grid = document.getElementById("works");
  var overlay = document.getElementById("overlay");
  if (!grid || !overlay) return;

  /* ---------- helpers ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function ratioOf(work) {
    var parts = String(work.ratio || "4/5").split("/");
    var r = Number(parts[0]) / Number(parts[1] || 1);
    return r > 0 && isFinite(r) ? r : 0.8;
  }

  // taller than wide (a square or landscape image is not vertical)
  function isVertical(work) {
    return ratioOf(work) < 0.95;
  }

  function imagesOf(work) {
    return (work.images && work.images.length) ? work.images : [""];
  }

  /* ---------- loading the works ---------- */

  function slug(text) {
    return String(text || "work").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "work";
  }

  // Paths may be saved as "/images/works/a.jpg" or "images/works/a.jpg": both work.
  function cleanPath(src) {
    return String(src || "").trim().replace(/^\/+/, "");
  }

  // Description: blank lines separate paragraphs.
  function paragraphs(text) {
    if (Array.isArray(text)) return text.filter(Boolean);
    return String(text || "").split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
  }

  function prepare(list) {
    var used = {};
    return (Array.isArray(list) ? list : []).filter(function (w) { return w && w.title; }).map(function (w) {
      var id = slug(w.title), n = 2;
      while (used[id]) id = slug(w.title) + "-" + n++;
      used[id] = true;
      return {
        id: id,
        title: String(w.title),
        year: w.year == null ? "" : String(w.year),
        medium: w.medium || "",
        size: w.size || "",
        status: w.status || "request",
        price: w.price || "",
        section: w.section || "",
        images: [].concat(w.images || []).map(cleanPath).filter(Boolean),
        description: paragraphs(w.description),
        ratio: ""
      };
    });
  }

  // Reads each work's first photo size, so the grid knows which works are vertical.
  // Only the start of each file is needed; the browser keeps the rest loading.
  function measure(work, index) {
    return new Promise(function (resolve) {
      var src = imagesOf(work)[0];
      if (!src) return resolve();
      var img = new Image(), done = false, timer;
      function finish() {
        if (done) return;
        done = true; clearInterval(timer);
        if (img.naturalWidth && img.naturalHeight) work.ratio = img.naturalWidth + "/" + img.naturalHeight;
        // Works further down only needed their shape: stop the download here,
        // so their photos load later, when the visitor scrolls to them.
        img.onload = img.onerror = null;
        if (index > 1 && !img.complete) img.src = "data:,";
        resolve();
      }
      img.onload = img.onerror = finish;
      timer = setInterval(function () { if (img.naturalWidth) finish(); }, 40);
      setTimeout(finish, 6000);
      img.src = src;
    });
  }

  function arrange(all) {
    var ids = sections.map(function (s) { return s.id; });
    groups = [{
      title: null,
      items: all.filter(function (w) { return ids.indexOf(w.section) < 0; })
    }];
    sections.forEach(function (s) {
      var items = all.filter(function (w) { return w.section === s.id; });
      if (items.length) groups.push({ title: s.title, items: items, pattern: s.pattern });
    });
    works = groups.reduce(function (list, g) { return list.concat(g.items); }, []);
  }

  function statusText(work) {
    if (work.status === "none") return "";
    if (work.status === "sold") return "Sold";
    if (work.status === "available") return work.price || "Available";
    return "Price on request";
  }

  function subline(work) {
    return [work.medium, work.size].filter(Boolean).join(", ");
  }

  /* A grey box at the painting's proportions; the photo replaces it once it loads. */
  function frame(src, ratio, alt, lazy) {
    var box = el("div", "frame is-empty");
    box.style.setProperty("--r", ratio);
    if (!src) return box;
    var img = new Image();
    img.alt = alt;
    img.decoding = "async";
    if (lazy) img.loading = "lazy";
    img.onload = function () { box.classList.remove("is-empty"); };
    img.onerror = function () { img.remove(); };
    img.src = src;
    box.appendChild(img);
    return box;
  }

  /* ---------- loading skeleton ---------- */

  // Grey shimmering cards shown until the works list and photo shapes are ready.
  function showSkeleton() {
    grid.setAttribute("aria-busy", "true");
    [2, 3].forEach(function (cols) {
      var row = el("div", "row is-skeleton");
      row.style.setProperty("--cols", cols);
      row.setAttribute("aria-hidden", "true");
      for (var c = 0; c < cols; c++) {
        var a = el("div", "card is-skeleton");
        var box = el("div", "frame is-empty");
        box.style.setProperty("--r", cols === 2 ? 1.25 : 0.8);
        a.appendChild(box);
        var cap = el("div", "caption");
        var left = el("div");
        left.appendChild(el("span", "sk-line sk-title"));
        left.appendChild(el("span", "sk-line sk-sub"));
        cap.appendChild(left);
        cap.appendChild(el("span", "sk-line sk-meta"));
        a.appendChild(cap);
        row.appendChild(a);
      }
      grid.appendChild(row);
    });
  }

  function hideSkeleton() {
    Array.prototype.forEach.call(grid.querySelectorAll(".is-skeleton.row"), function (r) { r.remove(); });
    grid.removeAttribute("aria-busy");
  }

  /* ---------- grid ---------- */

  function buildGrid() {
    var index = 0;
    groups.forEach(function (group) {
      if (group.title) grid.appendChild(el("h2", "works-section", group.title));
      // a section can have its own row layout, e.g. pattern: [3, 2]
      var rows = (group.pattern && group.pattern.length) ? group.pattern : pattern;
      var items = group.items, i = 0, p = 0;
      while (i < items.length) {
        var cols = rows[p % rows.length];
        // Rule: a row of two never holds two vertical images.
        // Such a pair becomes a row of three instead (the order of works is kept).
        if (cols === 2 && isVertical(items[i]) && items[i + 1] && isVertical(items[i + 1])) {
          cols = 3;
          p = rows.indexOf(3) >= 0 ? rows.indexOf(3) : p;
        }
        var row = el("div", "row");
        row.style.setProperty("--cols", cols);
        for (var c = 0; c < cols && i < items.length; c++, i++, index++) {
          row.appendChild(card(items[i], index));
        }
        grid.appendChild(row);
        p++;
      }
    });
  }

  function card(work, index) {
    var a = el("a", "card");
    a.href = "#work/" + encodeURIComponent(work.id);
    a.setAttribute("aria-label", work.title + ", " + work.year + " — open details");
    a.appendChild(frame(imagesOf(work)[0], ratioOf(work), work.title, index > 1));

    var cap = el("div", "caption");
    var left = el("div");
    left.appendChild(el("div", "c-title", work.title));
    if (subline(work)) left.appendChild(el("div", "c-sub", subline(work)));

    var right = el("div", "c-meta");
    right.appendChild(el("div", null, work.year));
    if (statusText(work)) right.appendChild(el("div", work.status === "sold" ? "is-sold" : null, statusText(work)));

    cap.appendChild(left);
    cap.appendChild(right);
    a.appendChild(cap);

    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      lastFocus = a;
      openedByClick = true;
      location.hash = "work/" + encodeURIComponent(work.id);
    });
    return a;
  }

  /* ---------- overlay ---------- */

  var q = function (sel) { return overlay.querySelector(sel); };
  var mainBox = q(".ov-main");
  var thumbs = q(".ov-thumbs");
  var titleEl = q(".ov-title");
  var detailsEl = q(".ov-details");
  var textEl = q(".ov-text");
  var countEl = q(".ov-count");
  var infoEl = q(".ov-info");
  var bodyEl = q(".ov-body");
  var closeBtn = q("[data-close]");
  var pageParts = document.querySelectorAll("[data-page]");

  var current = -1;
  var currentImage = 0;
  var openedByClick = false;
  var lastFocus = null;

  function showImage(work, n) {
    var list = imagesOf(work);
    currentImage = (n + list.length) % list.length;
    var src = list[currentImage];

    mainBox.innerHTML = "";
    var ph = el("div", "ov-ph");
    ph.style.setProperty("--r", ratioOf(work));
    mainBox.appendChild(ph);

    if (src) {
      var img = new Image();
      img.alt = work.title + (list.length > 1 ? " — image " + (currentImage + 1) + " of " + list.length : "");
      img.onload = function () { if (ph.parentNode) ph.replaceWith(img); };
      img.src = src;
    }

    Array.prototype.forEach.call(thumbs.children, function (t, i) {
      t.setAttribute("aria-current", i === currentImage ? "true" : "false");
    });
  }

  function buildThumbs(work) {
    var list = imagesOf(work);
    thumbs.innerHTML = "";
    thumbs.hidden = list.length < 2;
    if (list.length < 2) return;
    list.forEach(function (src, i) {
      var b = el("button", "thumb");
      b.type = "button";
      b.setAttribute("aria-label", "Show image " + (i + 1) + " of " + list.length);
      if (src) {
        var img = new Image();
        img.alt = "";
        img.onerror = function () { img.remove(); };
        img.src = src;
        b.appendChild(img);
      }
      b.addEventListener("click", function () { showImage(work, i); });
      thumbs.appendChild(b);
    });
  }

  function detailRow(label, value, cls) {
    var row = el("div");
    row.appendChild(el("dt", null, label));
    row.appendChild(el("dd", cls || null, value));
    return row;
  }

  function render(index) {
    var work = works[index];
    current = index;

    countEl.textContent = (index + 1) + " / " + works.length;
    titleEl.textContent = work.title;

    detailsEl.innerHTML = "";
    if (work.year) detailsEl.appendChild(detailRow("Year", work.year));
    if (work.medium) detailsEl.appendChild(detailRow("Medium", work.medium));
    if (work.size) detailsEl.appendChild(detailRow("Size", work.size));
    if (statusText(work)) detailsEl.appendChild(detailRow("Availability", statusText(work),
      "status" + (work.status === "sold" ? " is-sold" : "")));

    textEl.innerHTML = "";
    work.description.forEach(function (para) {
      var p = el("p");
      para.split("\n").forEach(function (line, i) {
        if (i) p.appendChild(document.createElement("br"));
        p.appendChild(document.createTextNode(line));
      });
      textEl.appendChild(p);
    });

    buildThumbs(work);
    showImage(work, 0);
    infoEl.scrollTop = 0;
    bodyEl.scrollTop = 0;
    preloadNeighbours(index);
  }

  function preloadNeighbours(index) {
    [index - 1, index + 1].forEach(function (i) {
      var w = works[(i + works.length) % works.length];
      var src = imagesOf(w)[0];
      if (src) { var img = new Image(); img.src = src; }
    });
  }

  function open(index) {
    var wasOpen = overlay.classList.contains("is-open");
    render(index);
    if (wasOpen) return;
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("ov-locked");
    Array.prototype.forEach.call(pageParts, function (p) { p.inert = true; });
    closeBtn.focus({ preventScroll: true });
  }

  function hide() {
    if (!overlay.classList.contains("is-open")) return;
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("ov-locked");
    Array.prototype.forEach.call(pageParts, function (p) { p.inert = false; });
    var back = lastFocus || grid.querySelectorAll(".card")[current];
    if (back) back.focus({ preventScroll: true });
    current = -1;
    openedByClick = false;
    lastFocus = null;
  }

  function close() {
    if (openedByClick) {
      history.back();            // the hashchange that follows hides the overlay
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      hide();
    }
  }

  function step(delta) {
    if (current < 0) return;
    var i = (current + delta + works.length) % works.length;
    history.replaceState(null, "", "#work/" + encodeURIComponent(works[i].id));
    render(i);
  }

  function indexFromHash() {
    var m = location.hash.match(/^#work\/(.+)$/);
    if (!m) return -1;
    var id = decodeURIComponent(m[1]);
    for (var i = 0; i < works.length; i++) if (works[i].id === id) return i;
    return -1;
  }

  function syncWithHash() {
    var i = indexFromHash();
    if (i >= 0) open(i); else hide();
  }

  /* ---------- controls ---------- */

  closeBtn.addEventListener("click", close);
  q("[data-prev]").addEventListener("click", function () { step(-1); });
  q("[data-next]").addEventListener("click", function () { step(1); });

  document.addEventListener("keydown", function (e) {
    if (current < 0) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "Tab") {
      // keep keyboard focus inside the overlay
      var f = overlay.querySelectorAll("button:not([hidden]), a[href]");
      f = Array.prototype.filter.call(f, function (n) { return n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // swipe left / right on the image (phones)
  var startX = 0, startY = 0;
  var stage = q(".ov-stage");
  stage.addEventListener("touchstart", function (e) {
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  window.addEventListener("hashchange", syncWithHash);

  showSkeleton();

  fetch(DATA_URL, { cache: "no-cache" })
    .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
    .then(function (data) {
      var all = prepare(data);
      return Promise.all(all.map(measure)).then(function () { return all; });
    })
    .then(function (all) {
      arrange(all);
      hideSkeleton();
      buildGrid();
      syncWithHash();   // a shared link like /#work/search opens that painting directly
    })
    .catch(function (err) {
      hideSkeleton();
      grid.appendChild(el("p", "works-error", "The works couldn't be loaded. Please refresh the page."));
      if (window.console) console.error("Could not load " + DATA_URL, err);
    });
})();
