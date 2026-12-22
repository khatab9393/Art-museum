/* The endless wall used by Gallery, Art, Paintings and Statues.
   The idea comes from Batuhan's "100 Masterpieces". */

/* ---------- Helpers ---------- */
function escapeText(text) {
  return String(text).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
}
/* Ignores capitals and accents, so "durer" finds "Dürer" */
function plain(text) {
  return text.replace(/[ıİ]/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function link(work) { return "artwork.html?id=" + work.id; }
function wrap(value, size) { return ((value % size) + size) % size; }

var wall = document.getElementById("wall");
var room = wall.dataset.room;
var works = ARTWORKS.filter(function (w) { return !room || w.room === room; });
var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Sizes: picture width and the space between columns ---------- */
var SIZES = { "": [230, 56], art: [270, 70], paintings: [270, 64], statues: [290, 84] };
/* Frame thickness on each side, the same as in css/gallery.css */
var FRAMES = { paintings: 14, statues: 0, art: 17 };
var CAPTION = 54;

/* ---------- Build the wall ----------
   Pictures stand in columns. Each column is a loop: what leaves at the
   bottom comes back at the top. The row of columns is a loop as well. */
var plane = document.createElement("div");
plane.className = "wall-plane";
wall.append(plane);
var tiles = [], wallWidth = 0, columnWidth = 0, edgeX = 0;
var at = { x: 0, y: 0 }, goal = { x: 0, y: 0 }, running = false;

function build() {
  var width = innerWidth, height = innerHeight;
  var small = width < 700 ? 0.6 : 1;
  var picture = Math.round(SIZES[room][0] * small), gap = Math.round(SIZES[room][1] * small);
  var spare = 0.05; /* extra around the screen, seen when the wall shrinks during a drag */
  columnWidth = picture + gap;
  edgeX = columnWidth + width * spare;
  var needed = Math.ceil((width * (1 + 2 * spare) + columnWidth) / columnWidth) + 1;
  tiles = [];
  plane.textContent = "";

  for (var column = 0, next = 0; column < needed || next < works.length; column++) {
    var y = 0, tallest = 0, inColumn = [];
    while (y < height * (1 + 2 * spare) + tallest + gap) {
      var work = works[next % works.length];
      var frame = FRAMES[work.room];
      var imageHeight = Math.round((picture - 2 * frame) * work.height / work.width + 2 * frame);
      inColumn.push({ work: work, copy: next >= works.length, x: column * columnWidth, y: y, w: picture, h: imageHeight + CAPTION, image: imageHeight });
      y += imageHeight + CAPTION + gap;
      tallest = Math.max(tallest, imageHeight + CAPTION);
      next++;
    }
    inColumn.forEach(function (t) {
      t.loop = y;
      t.edge = tallest + height * spare;
      t.y += column % 2 ? 0 : -y * 0.13;
      addTile(t);
    });
  }
  wallWidth = column * columnWidth;
  if (!at.x && !goal.x) at.x = goal.x = gap; /* a little space on the left at the start */
  place();
  tiles.forEach(function (t) {
    var away = Math.hypot(t.left + t.w / 2 - width / 2, t.top + t.h / 2 - height / 2);
    t.node.style.setProperty("--wait", Math.min(800, away * 0.6) + "ms");
  });
}

function addTile(t) {
  var a = document.createElement("a");
  a.className = "tile is-" + t.work.room;
  a.href = link(t.work);
  a.draggable = false;
  a.style.width = t.w + "px";
  /* A second copy only fills the wall, so screen readers and the Tab key skip it */
  if (t.copy) { a.tabIndex = -1; a.setAttribute("aria-hidden", "true"); }
  a.innerHTML = '<img src="images/art/' + t.work.id + '/small.webp" alt="" draggable="false" decoding="async" style="height:' + t.image + 'px"><strong>' +
    escapeText(t.work.short) + "</strong><span>" + escapeText(t.work.artist) + "</span>";
  t.node = a;
  plane.append(a);
  tiles.push(t);
}

/* ---------- Moving ---------- */
function place() {
  tiles.forEach(function (t) {
    t.left = wrap(t.x + at.x + edgeX, wallWidth) - edgeX;
    t.top = wrap(t.y + at.y + t.edge, t.loop) - t.edge;
    t.node.style.transform = "translate3d(" + t.left + "px," + t.top + "px,0)";
  });
}
function move() {
  var step = calm ? 1 : 0.09;
  at.x += (goal.x - at.x) * step;
  at.y += (goal.y - at.y) * step;
  place();
  running = Math.abs(goal.x - at.x) + Math.abs(goal.y - at.y) > 0.1;
  if (running) requestAnimationFrame(move);
}
function wake() { if (!running) { running = true; requestAnimationFrame(move); } }

var drag = null, dragged = false;
wall.addEventListener("pointerdown", function (e) {
  if (e.button || drag) return;
  dragged = false;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, goalX: goal.x, goalY: goal.y, speedX: 0, speedY: 0, lastX: e.clientX, lastY: e.clientY, time: 0 };
});
wall.addEventListener("pointermove", function (e) {
  if (!drag || e.pointerId !== drag.id) return;
  var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!dragged && Math.hypot(dx, dy) < 7) return;
  if (!dragged) { dragged = true; wall.setPointerCapture(e.pointerId); wall.classList.add("is-dragging"); }
  drag.speedX = e.clientX - drag.lastX;
  drag.speedY = e.clientY - drag.lastY;
  drag.lastX = e.clientX;
  drag.lastY = e.clientY;
  drag.time = e.timeStamp;
  goal.x = drag.goalX + dx * 1.4;
  goal.y = drag.goalY + dy * 1.4;
  wake();
});
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return;
  /* A quick flick keeps going for a moment */
  if (dragged && !calm && e.timeStamp - drag.time < 80) { goal.x += drag.speedX * 9; goal.y += drag.speedY * 9; wake(); }
  drag = null;
  wall.classList.remove("is-dragging");
}
wall.addEventListener("pointerup", drop);
wall.addEventListener("pointercancel", drop);
/* Letting go after a drag must not open a picture */
wall.addEventListener("click", function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);

wall.addEventListener("wheel", function (e) {
  if (e.ctrlKey) return; /* leaves zooming alone */
  e.preventDefault();
  var unit = e.deltaMode === 1 ? 16 : 1;
  goal.x -= (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit;
  goal.y -= (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * unit;
  wake();
}, { passive: false });

/* Arrow keys move the wall, and Tab brings the next picture to the middle */
addEventListener("keydown", function (e) {
  var arrows = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (!arrows || finder.open || document.body.classList.contains("menu-open")) return;
  goal.x += arrows[0] * 160;
  goal.y += arrows[1] * 160;
  wake();
});
wall.addEventListener("focusin", function (e) {
  if (!e.target.matches(":focus-visible")) return;
  wall.scrollTo(0, 0);
  var t = tiles.find(function (x) { return x.node === e.target; });
  if (!t) return;
  goal.x = at.x + innerWidth / 2 - t.left - t.w / 2;
  goal.y = at.y + innerHeight / 2 - t.top - t.h / 2;
  wake();
});

/* Phones change height when their address bar hides, so only a real change rebuilds */
var builtFor = [innerWidth, innerHeight];
addEventListener("resize", function () {
  if (innerWidth === builtFor[0] && Math.abs(innerHeight - builtFor[1]) < 130) return;
  builtFor = [innerWidth, innerHeight];
  build();
});

/* ---------- Header and footer slide in at the edges ---------- */
var body = document.body;
var header = document.querySelector(".site-header"), footer = document.querySelector(".site-footer");
addEventListener("pointermove", function (e) {
  if (e.pointerType !== "mouse") return;
  var busy = Boolean(drag);
  body.classList.toggle("show-header", !busy && e.clientY < (body.classList.contains("show-header") ? header.offsetHeight + 24 : 14));
  body.classList.toggle("show-footer", !busy && e.clientY > innerHeight - (body.classList.contains("show-footer") ? footer.offsetHeight + 24 : 10));
});
document.documentElement.addEventListener("pointerleave", function () { body.classList.remove("show-header", "show-footer"); });
document.getElementById("wall-menu").addEventListener("click", function () { document.querySelector(".menu-toggle").click(); });
/* Closing the menu puts the focus back on this bar, so the header stays out of sight */
document.querySelector(".menu-close").addEventListener("click", function () { document.getElementById("wall-menu").focus(); });

/* ---------- Search window ---------- */
var finder = document.getElementById("finder"), search = document.getElementById("finder-search");
function find() {
  var words = plain(search.value);
  var names = works.map(function (w) { return " " + plain(w.title + " " + w.artist).replace(/[("\u201c]/g, " "); });
  var found = works.filter(function (w, i) { return !words || names[i].indexOf(" " + words) !== -1; });
  if (!found.length) found = works.filter(function (w, i) { return names[i].indexOf(words) !== -1; });
  document.getElementById("finder-count").textContent = found.length ? found.length + (found.length === 1 ? " work" : " works") : "Nothing matches that. Try a shorter word.";
  document.getElementById("results").innerHTML = found.map(function (w) {
    return '<li><a class="card" href="' + link(w) + '"><img src="images/art/' + w.id + '/thumb.webp" alt="" width="360" height="360" loading="lazy"><strong>' + escapeText(w.title) + "</strong><span>" + escapeText(w.artist) + "</span></a></li>";
  }).join("");
}
document.getElementById("finder-open").addEventListener("click", function () { find(); finder.showModal(); search.focus(); });
document.getElementById("finder-close").addEventListener("click", function () { finder.close(); });
finder.addEventListener("click", function (e) { if (e.target === finder) finder.close(); });
search.addEventListener("input", find);

/* ---------- The clicked picture grows into its own page ---------- */
document.getElementById("main").addEventListener("click", function (e) {
  var picture = e.target.closest("a[href^='artwork.html']");
  if (picture && !e.defaultPrevented) picture.querySelector("img").style.viewTransitionName = "artwork";
});
addEventListener("pageshow", function () {
  document.querySelectorAll("#main img").forEach(function (img) { img.style.viewTransitionName = ""; });
});

build();
