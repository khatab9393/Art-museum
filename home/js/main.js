/* Menu: open and close */
(function () {
  var toggle = document.querySelector(".menu-toggle");
  var menu = document.getElementById("site-menu");
  if (!toggle || !menu) return;
  var closeBtn = menu.querySelector(".menu-close");

  function openMenu() {
    menu.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    closeBtn.focus();
  }
  function closeMenu() {
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    toggle.focus();
  }

  toggle.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", closeMenu);

  document.addEventListener("keydown", function (e) {
    if (menu.hidden) return;
    if (e.key === "Escape") closeMenu();
    if (e.key === "Tab") {
      var items = menu.querySelectorAll("a, button");
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();

/* Footer: current year */
(function () {
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();

/* Home: scrolling band you can drag */
(function () {
  var band = document.querySelector(".marquee");
  if (!band) return;
  var track = band.querySelector(".marquee-track");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  band.classList.add("is-draggable");

  var autoSpeed = reduce ? 0 : 0.6;
  var x = 0;
  var velocity = -autoSpeed;
  var dragging = false, lastX = 0, moved = 0;

  function loopWidth() { return track.scrollWidth / 2; }
  function wrap() {
    var w = loopWidth();
    if (w === 0) return;
    if (x <= -w) x += w;
    if (x > 0) x -= w;
  }

  function frame() {
    if (!dragging) {
      velocity += (-autoSpeed - velocity) * 0.04;
      x += velocity;
    }
    wrap();
    track.style.transform = "translateX(" + x + "px)";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  band.addEventListener("pointerdown", function (e) {
    dragging = true; moved = 0;
    lastX = e.clientX;
    band.classList.add("is-dragging");
  });
  band.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var dx = e.clientX - lastX;
    x += dx;
    velocity = dx;
    moved += Math.abs(dx);
    lastX = e.clientX;
    if (moved > 6 && !band.hasPointerCapture(e.pointerId)) band.setPointerCapture(e.pointerId);
  });
  function release() {
    if (!dragging) return;
    dragging = false;
    band.classList.remove("is-dragging");
    velocity = Math.max(-40, Math.min(40, velocity));
  }
  band.addEventListener("pointerup", release);
  band.addEventListener("pointercancel", release);

  band.addEventListener("click", function (e) {
    if (moved > 6) { e.preventDefault(); moved = 0; }
  }, true);
  band.addEventListener("dragstart", function (e) { e.preventDefault(); });

  band.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") autoSpeed = 0; });
  band.addEventListener("pointerleave", function () { autoSpeed = reduce ? 0 : 0.6; });
})();

/* Log in: form checks */
(function () {
  var form = document.getElementById("login-form");
  if (!form) return;
  var email = document.getElementById("email");
  var password = document.getElementById("password");
  var status = document.getElementById("login-status");
  var showBtn = document.querySelector(".show-password");

  showBtn.addEventListener("click", function () {
    var hidden = password.type === "password";
    password.type = hidden ? "text" : "password";
    showBtn.textContent = hidden ? "Hide" : "Show";
    showBtn.setAttribute("aria-pressed", hidden ? "true" : "false");
  });

  var submit = form.querySelector(".login-submit");
  var submitText = submit ? submit.querySelector(".login-submit-text") : null;

  function setError(input, message) {
    var box = document.getElementById(input.id + "-error");
    box.textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
    if (message) {
      input.classList.remove("shake");
      void input.offsetWidth;
      input.classList.add("shake");
    }
  }

  function checkEmail() {
    var value = email.value.trim();
    if (!value) { setError(email, "Enter your email address."); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setError(email, "Enter an email like name@example.com."); return false; }
    setError(email, ""); return true;
  }
  function checkPassword() {
    if (!password.value) { setError(password, "Enter your password."); return false; }
    if (password.value.length < 8) { setError(password, "Your password has at least 8 characters."); return false; }
    setError(password, ""); return true;
  }

  email.addEventListener("blur", function () { if (email.getAttribute("aria-invalid") === "true") checkEmail(); });
  password.addEventListener("blur", function () { if (password.getAttribute("aria-invalid") === "true") checkPassword(); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    status.textContent = "";
    if (submit && submitText) { submit.classList.remove("is-done"); submitText.textContent = "Log in"; }
    var okEmail = checkEmail();
    var okPassword = checkPassword();
    if (!okEmail) { email.focus(); return; }
    if (!okPassword) { password.focus(); return; }
    status.textContent = "You're logged in as " + email.value.trim() + ".";
    password.value = "";
    if (submit && submitText) { submit.classList.add("is-done"); submitText.textContent = "Logged in"; }
  });
})();

/* FAQ: search and topic filters */
(function () {
  var search = document.getElementById("faq-search");
  if (!search) return;
  var items = Array.prototype.slice.call(document.querySelectorAll(".faq-item"));
  var groups = document.querySelectorAll(".faq-group");
  var chips = document.querySelectorAll(".chip");
  var count = document.getElementById("faq-count");
  var empty = document.getElementById("faq-empty");
  var emptyText = document.getElementById("faq-empty-text");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var topic = "all";

  items.forEach(function (item) {
    var q = item.querySelector(".faq-q");
    item._question = q.textContent;
  });

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function highlight(item, words) {
    var q = item.querySelector(".faq-q");
    var text = item._question;
    if (!words) { q.textContent = text; return; }
    var at = text.toLowerCase().indexOf(words);
    if (at === -1) { q.textContent = text; return; }
    q.innerHTML = escapeHtml(text.slice(0, at)) + "<mark>" + escapeHtml(text.slice(at, at + words.length)) + "</mark>" + escapeHtml(text.slice(at + words.length));
  }

  function update() {
    var words = search.value.trim().toLowerCase();
    var shown = 0, perTopic = {}, allMatches = 0;
    items.forEach(function (item) {
      var matchWords = !words || item.textContent.toLowerCase().indexOf(words) !== -1;
      if (matchWords) { perTopic[item.dataset.topic] = (perTopic[item.dataset.topic] || 0) + 1; allMatches++; }
      var show = matchWords && (topic === "all" || item.dataset.topic === topic);
      item.hidden = !show;
      if (show) shown++;
      highlight(item, words);
    });
    groups.forEach(function (g) { g.hidden = !g.querySelector(".faq-item:not([hidden])"); });
    chips.forEach(function (chip) {
      var n = chip.dataset.topic === "all" ? allMatches : (perTopic[chip.dataset.topic] || 0);
      chip.querySelector(".chip-count").textContent = n;
    });
    count.textContent = shown + (shown === 1 ? " question" : " questions");
    empty.hidden = shown !== 0;
    if (shown === 0) emptyText.textContent = 'No questions match "' + search.value.trim() + '". Try another word, or show all questions.';
  }

  search.addEventListener("input", update);
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      topic = chip.dataset.topic;
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      update();
    });
  });
  document.getElementById("faq-reset").addEventListener("click", function () {
    search.value = ""; topic = "all";
    chips.forEach(function (c) { c.setAttribute("aria-pressed", c.dataset.topic === "all" ? "true" : "false"); });
    update(); search.focus();
  });

  items.forEach(function (item) {
    var summary = item.querySelector("summary");
    var answer = item.querySelector(".answer");
    summary.addEventListener("click", function (e) {
      if (reduce || !answer.animate) return;
      e.preventDefault();
      if (item._anim) item._anim.cancel();
      if (!item.open) {
        item.open = true;
        var h = answer.scrollHeight;
        item._anim = answer.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }],
          { duration: 450, easing: "cubic-bezier(.22, 1, .36, 1)" });
      } else {
        var from = answer.offsetHeight;
        item._anim = answer.animate([{ height: from + "px", opacity: 1 }, { height: "0px", opacity: 0 }],
          { duration: 300, easing: "ease-in" });
        item._anim.onfinish = function () { item.open = false; };
      }
    });
  });

  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target && target.tagName === "DETAILS") target.open = true;
  }
  update();
})();

/* Reveal sections on scroll */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var blocks = document.querySelectorAll("[data-reveal], [data-reveal-stagger]");
  if (reduce || !blocks.length || !("IntersectionObserver" in window)) return;

  document.documentElement.classList.add("reveal-on");
  document.querySelectorAll("[data-reveal-stagger]").forEach(function (list) {
    Array.prototype.forEach.call(list.children, function (child, i) {
      child.style.setProperty("--d", (i * 90) + "ms");
    });
  });

  var watcher = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        watcher.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  blocks.forEach(function (b) { watcher.observe(b); });
})();

/* Header: hide on scroll down */
(function () {
  var header = document.querySelector(".site-header");
  if (!header) return;
  var lastY = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 8);
    if (document.body.classList.contains("menu-open")) return;
    if (y > 160 && y > lastY + 4) header.classList.add("header-hidden");
    else if (y < lastY - 4 || y <= 160) header.classList.remove("header-hidden");
    lastY = y;
  }, { passive: true });
  header.addEventListener("focusin", function () { header.classList.remove("header-hidden"); });
})();

/* Home: museum map lights up */
(function () {
  var plan = document.querySelector(".plan");
  if (!plan) return;
  var rooms = plan.querySelectorAll(".plan-room");

  rooms.forEach(function (room) {
    room.addEventListener("pointermove", function (e) {
      var box = room.getBoundingClientRect();
      room.style.setProperty("--gx", ((e.clientX - box.left) / box.width * 100) + "%");
      room.style.setProperty("--gy", ((e.clientY - box.top) / box.height * 100) + "%");
    });
    room.addEventListener("pointerleave", function () {
      room.style.removeProperty("--gx");
      room.style.removeProperty("--gy");
    });
  });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  plan.classList.add("is-waiting");
  var watcher = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    rooms.forEach(function (room, i) {
      setTimeout(function () { room.classList.add("is-lit"); }, 250 + i * 280);
    });
    watcher.disconnect();
  }, { threshold: 0.35 });
  watcher.observe(plan);
})();

/* About: words light up as you read */
(function () {
  var paragraphs = document.querySelectorAll(".read-reveal");
  if (!paragraphs.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var groups = [];
  paragraphs.forEach(function (p) {
    var words = p.textContent.trim().split(/\s+/);
    p.setAttribute("aria-label", p.textContent.trim());
    p.innerHTML = words.map(function (w) { return '<span class="rr-word" aria-hidden="true">' + w + "</span>"; }).join(" ");
    groups.push({ el: p, words: p.querySelectorAll(".rr-word") });
  });

  var ticking = false;
  function update() {
    var vh = window.innerHeight;
    groups.forEach(function (g) {
      var box = g.el.getBoundingClientRect();
      var progress = (vh * 0.85 - box.top) / (vh * 0.85 - vh * 0.35 + box.height * 0.5);
      progress = Math.max(0, Math.min(1, progress));
      var lit = Math.round(progress * g.words.length);
      g.words.forEach(function (w, i) { w.classList.toggle("is-lit", i < lit); });
    });
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
