/* Home, About us, FAQ and Sign up: the circling pictures, rows that slide in, and squares that show their name */

/* ---------- Pictures that circle like planets ----------
   Two rings fill the whole first screen: one goes around the headline,
   and a wider one passes through the corners. Numbers are the ids in js/gallery-data.js */
(function () {
  var box = document.getElementById("orbit");
  if (!box || !window.ARTWORKS) return;
  var PATHS = [
    { speed: 1, picture: 1, works: [436535, 196439, 45434, 436532, 544227, 435809, 337497, 437881, 544442, 436528, 318622, 436105] },
    { speed: 0.8, picture: 1.45, works: [436819, 253370, 438817, 467642, 39328, 435868, 36490, 204758] }
  ];
  var ROUND = 52; /* seconds for one full circle */
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var planets = [], turn = 0, push = 0, width = 0, height = 0;

  PATHS.forEach(function (path, p) {
    /* The thin line of the ring */
    path.line = document.createElement("span");
    path.line.className = "ring";
    box.append(path.line);
    path.works.forEach(function (id, i) {
      var work = ARTWORKS.find(function (w) { return w.id === id; });
      if (!work) return;
      var a = document.createElement("a");
      a.href = "artwork.html?id=" + id;
      a.draggable = false;
      a.className = "frame-" + work.room;
      a.innerHTML = '<img src="images/art/' + id + '/small.webp" draggable="false" decoding="async">';
      a.firstChild.alt = work.title;
      box.append(a);
      planets.push({ node: a, path: path, start: i / path.works.length * Math.PI * 2 + p * 0.4, shape: work.height / work.width });
    });
  });

  function measure() {
    width = box.clientWidth;
    height = box.clientHeight;
    /* Every picture gets about the same area, whatever its shape */
    var base = Math.max(66, Math.min(118, width * 0.075, height * 0.145));
    /* Half the width and half the height of each ring */
    var phone = width < 700;
    PATHS[0].x = phone ? width * 0.5 + base * 0.76 : width * 0.425;
    PATHS[0].y = height * 0.5 - base * 0.72;
    PATHS[1].x = phone ? width * 0.95 : width * 0.6;
    PATHS[1].y = height * 0.66;
    planets.forEach(function (o) {
      var w = base * o.path.picture / Math.sqrt(o.shape);
      o.node.style.width = w + "px";
      o.node.style.height = w * o.shape + "px";
      o.w = w;
      o.h = w * o.shape;
    });
  }
  /* open goes from 0 to 1: the pictures fly out from the middle */
  function place(open) {
    PATHS.forEach(function (path) {
      path.line.style.width = 2 * path.x * open + "px";
      path.line.style.height = 2 * path.y * open + "px";
      path.line.style.transform = "translate(-50%,-50%)";
    });
    planets.forEach(function (o) {
      var angle = o.start + turn * o.path.speed + (1 - open) * 2.2;
      var x = Math.cos(angle) * o.path.x * open, y = Math.sin(angle) * o.path.y * open;
      /* A little bigger at the bottom, as if it were nearer */
      var scale = (1 + Math.sin(angle) * 0.12) * (0.3 + 0.7 * open);
      o.node.style.transform = "translate(-50%,-50%) translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) scale(" + scale.toFixed(3) + ")";
      o.node.style.opacity = Math.min(1, open * 1.6);
    });
  }

  /* Drag to spin. After a drag the click must not open a picture. */
  var drag = null, dragged = false, over = false, speed = 1;
  function angleOf(e) {
    var area = box.getBoundingClientRect();
    return Math.atan2((e.clientY - area.top - height / 2) / height, (e.clientX - area.left - width / 2) / width);
  }
  box.addEventListener("pointerdown", function (e) { if (!e.button) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: angleOf(e) }; dragged = false; } });
  box.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!dragged && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    if (!dragged) { dragged = true; box.setPointerCapture(e.pointerId); box.classList.add("is-dragging"); }
    var angle = angleOf(e), step = angle - drag.angle;
    if (step > Math.PI) step -= Math.PI * 2;
    if (step < -Math.PI) step += Math.PI * 2;
    push = step;
    turn += step;
    drag.angle = angle;
    if (calm) place(1);
  });
  function drop() { drag = null; box.classList.remove("is-dragging"); }
  box.addEventListener("pointerup", drop);
  box.addEventListener("pointercancel", drop);
  box.addEventListener("click", function (e) {
    if (dragged) { e.preventDefault(); dragged = false; return; }
    /* The clicked picture grows into its own page */
    var link = e.target.closest("a");
    if (link) link.querySelector("img").style.viewTransitionName = "artwork";
  });
  addEventListener("pageshow", function () { planets.forEach(function (o) { o.node.firstChild.style.viewTransitionName = ""; }); });
  /* Slows down under the mouse or the Tab key, so a picture is easy to choose */
  box.addEventListener("pointerover", function (e) { over = e.pointerType === "mouse" && Boolean(e.target.closest("a")); });
  box.addEventListener("pointerleave", function () { over = false; });
  box.addEventListener("focusin", function () { over = true; });
  box.addEventListener("focusout", function () { over = false; });

  measure();
  addEventListener("resize", function () { measure(); if (calm) place(1); });
  if (calm) { place(1); return; }

  var seen = true;
  new IntersectionObserver(function (entries) { seen = entries[0].isIntersecting; }).observe(box);
  var wait = 1500; /* starts when the museum name fades */
  var begin = null, last = null;
  place(0);
  requestAnimationFrame(function frame(now) {
    if (begin === null) begin = now + wait;
    var gone = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    if (seen && now >= begin && !document.body.classList.contains("menu-open")) {
      speed += ((over ? 0.12 : 1) - speed) * 0.06;
      if (!drag) { turn += gone * speed * Math.PI * 2 / ROUND + push; push *= 0.94; }
      var t = Math.min(1, (now - begin) / 2200);
      place(1 - Math.pow(1 - t, 4));
    }
    requestAnimationFrame(frame);
  });
})();

/* ---------- Rows and columns slide in when you reach them ---------- */
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".lane, .find, .pillars, .faq-group").forEach(function (lane) {
    lane.classList.add("is-waiting");
    new IntersectionObserver(function (entries, watcher) {
      if (!entries[0].isIntersecting) return;
      watcher.disconnect();
      lane.classList.remove("is-waiting");
    }, { rootMargin: "0px 0px -18% 0px" }).observe(lane);
  });
})();

/* ---------- Squares: names play when you reach them ---------- */
(function () {
  var squares = document.querySelector(".visit-squares");
  if (!squares || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  [].forEach.call(squares.children, function (item) {
    item.classList.add("will-play");
    var watcher = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      watcher.disconnect();
      item.classList.add("is-playing");
      item.addEventListener("animationend", function end(e) {
        if (e.animationName !== "cover-away") return;
        item.classList.remove("will-play", "is-playing");
        item.classList.add("is-done");
        item.removeEventListener("animationend", end);
      });
    }, { threshold: 0.35 });
    watcher.observe(item);
  });
})();
