/* Menu: open and close */
(function () {
  var toggle = document.querySelector(".menu-toggle");
  var menu = document.getElementById("site-menu");
  if (!toggle || !menu) return;
  var closeBtn = menu.querySelector(".menu-close");

  /* Pictures for each room: id, width and height, all from js/gallery-data.js.
     The size keeps the right space free before a picture has loaded. */
  var PICTURES = [
    [[436535, 1280, 1002], [435868, 1280, 1032], [436947, 1280, 964], [437980, 1030, 1300]],
    [[437654, 1280, 844], [435844, 1280, 1006], [435888, 1280, 1206], [436038, 908, 1300]],
    [[436532, 1029, 1300], [437397, 1087, 1300], [437869, 1109, 1300], [436819, 964, 1300]],
    [[45434, 1280, 861], [196439, 950, 1300], [36490, 1280, 864], [318622, 964, 1300]],
    [[436528, 1280, 1015], [435882, 1280, 1028], [436575, 1141, 1300], [435683, 1280, 775]]
  ];
  function addPictures() {
    menu.querySelectorAll(".room").forEach(function (room, i) {
      if (!PICTURES[i] || room.querySelector(".room-strip")) return;
      var once = PICTURES[i].map(function (p) { return '<img src="images/art/' + p[0] + '/small.webp" width="' + p[1] + '" height="' + p[2] + '" alt="" decoding="async">'; }).join("");
      var strip = document.createElement("div");
      strip.className = "room-strip";
      strip.setAttribute("aria-hidden", "true");
      strip.innerHTML = '<div class="room-track">' + once + once + "</div>";
      room.append(strip);
    });
  }

  /* Get the pictures ready just before they are needed: when the mouse or a finger
     reaches a menu button, or a moment after the page has loaded. */
  function prepare() {
    addPictures();
    menu.querySelectorAll(".room-strip img").forEach(function (img) { if (img.decode) img.decode().catch(function () {}); });
  }
  ["pointerover", "focusin"].forEach(function (type) { toggle.addEventListener(type, prepare, { once: true }); });
  window.addEventListener("load", function () { setTimeout(prepare, 2500); });

  /* The scrollbar goes away while the menu is open. This fills its place, so the page doesn't jump. */
  function holdPage(on) {
    var bar = window.innerWidth - document.documentElement.clientWidth;
    if (on) document.body.style.paddingRight = bar ? bar + "px" : "";
    document.body.classList.toggle("menu-open", on);
    if (!on) document.body.style.paddingRight = "";
  }

  var closing = 0, covering = 0;
  function openMenu() {
    clearTimeout(closing);
    menu.classList.remove("is-closing");
    addPictures();
    if (!document.body.classList.contains("menu-open")) holdPage(true);
    menu.hidden = false;
    /* Once the menu covers everything, the page behind it is not drawn at all */
    covering = setTimeout(function () { document.body.classList.add("menu-covers"); }, 1300);
    toggle.setAttribute("aria-expanded", "true");
    closeBtn.focus();
  }
  function closeMenu() {
    /* Let the rooms slide out first, then hide the menu */
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    clearTimeout(covering);
    document.body.classList.remove("menu-covers");
    menu.classList.add("is-closing");
    closing = setTimeout(function () {
      menu.hidden = true;
      menu.classList.remove("is-closing");
      holdPage(false);
    }, calm ? 0 : 430);
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus();
  }

  toggle.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", closeMenu);

  document.addEventListener("keydown", function (e) {
    if (menu.hidden || menu.classList.contains("is-closing")) return;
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
    /* Rests while the menu covers it */
    if (document.body.classList.contains("menu-open")) { requestAnimationFrame(frame); return; }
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

/* Account: saved in this browser only (the site has no server) */
var arteAccount = {
  key: "arte-user",
  get: function () {
    try { return JSON.parse(localStorage.getItem(this.key)); } catch (e) { return null; }
  },
  set: function (user) {
    try { localStorage.setItem(this.key, JSON.stringify(user)); } catch (e) {}
  },
  clear: function () {
    try { localStorage.removeItem(this.key); } catch (e) {}
  }
};

/* Header: show who is signed in */
(function () {
  var user = arteAccount.get();
  if (!user) return;
  var label = user.guest ? "Guest" : "Hi, " + user.name.split(" ")[0];
  document.querySelectorAll(".btn-login").forEach(function (btn) {
    btn.textContent = label;
    btn.classList.add("is-user");
    btn.title = user.guest ? "Browsing as a guest" : "Signed in as " + user.email;
  });
})();

/* Sign up: form checks, guest mode */
(function () {
  var form = document.getElementById("signup-form");
  if (!form) return;
  var name = document.getElementById("name");
  var email = document.getElementById("email");
  var password = document.getElementById("password");
  var confirm = document.getElementById("confirm");
  var terms = document.getElementById("terms");
  var news = document.getElementById("news");
  var status = document.getElementById("signup-status");
  var showBtn = document.querySelector(".show-password");
  var strength = document.querySelector(".strength");
  var submit = form.querySelector(".signup-submit");
  var submitText = submit.querySelector(".signup-submit-text");
  var guestBtn = document.getElementById("guest-btn");
  var signedIn = document.getElementById("signed-in");
  var signedInText = document.getElementById("signed-in-text");
  var signOut = document.getElementById("sign-out");
  var guestParts = [document.querySelector(".or-divider"), guestBtn, document.querySelector(".guest-note")];

  function showSignedIn(user) {
    signedInText.textContent = user.guest
      ? "You're looking around as a guest. Make an account below any time to book tickets."
      : "You're signed in as " + user.name + " (" + user.email + ")." + (user.news ? " You get our museum news." : "");
    signedIn.hidden = false;
    guestParts.forEach(function (el) { el.hidden = true; });
    if (!user.guest) form.hidden = true;
    signOut.textContent = user.guest ? "Leave guest mode" : "Sign out";
  }

  var existing = arteAccount.get();
  if (existing) showSignedIn(existing);

  signOut.addEventListener("click", function () {
    arteAccount.clear();
    location.reload();
  });

  showBtn.addEventListener("click", function () {
    var hidden = password.type === "password";
    password.type = confirm.type = hidden ? "text" : "password";
    showBtn.textContent = hidden ? "Hide" : "Show";
    showBtn.setAttribute("aria-pressed", hidden ? "true" : "false");
  });

  function score(value) {
    if (!value) return 0;
    var points = 0;
    if (value.length >= 8) points++;
    if (/\d|[^A-Za-z0-9]/.test(value)) points++;
    if (value.length >= 12 && /[a-z]/.test(value) && /[A-Z]/.test(value)) points++;
    return Math.max(1, points);
  }
  password.addEventListener("input", function () {
    strength.dataset.level = score(password.value);
    if (password.getAttribute("aria-invalid") === "true") checkPassword();
    if (confirm.value && confirm.getAttribute("aria-invalid") === "true") checkConfirm();
  });

  function setError(input, message) {
    document.getElementById(input.id + "-error").textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
    if (message) {
      input.classList.remove("shake");
      void input.offsetWidth;
      input.classList.add("shake");
    }
  }

  function checkName() {
    var value = name.value.trim();
    if (!value) { setError(name, "Enter your name."); return false; }
    if (value.length < 2) { setError(name, "Your name needs at least 2 letters."); return false; }
    setError(name, ""); return true;
  }
  function checkEmail() {
    var value = email.value.trim();
    if (!value) { setError(email, "Enter your email address."); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setError(email, "Enter an email like name@example.com."); return false; }
    setError(email, ""); return true;
  }
  function checkPassword() {
    var value = password.value;
    if (!value) { setError(password, "Choose a password."); return false; }
    if (value.length < 8) { setError(password, "Use at least 8 characters."); return false; }
    if (!/\d|[^A-Za-z0-9]/.test(value)) { setError(password, "Add a number or a symbol."); return false; }
    setError(password, ""); return true;
  }
  function checkConfirm() {
    if (!confirm.value) { setError(confirm, "Type your password again."); return false; }
    if (confirm.value !== password.value) { setError(confirm, "The passwords don't match."); return false; }
    setError(confirm, ""); return true;
  }
  function checkTerms() {
    setError(terms, terms.checked ? "" : "Please agree to the museum rules.");
    return terms.checked;
  }

  var checks = [[name, checkName], [email, checkEmail], [password, checkPassword], [confirm, checkConfirm]];
  checks.forEach(function (pair) {
    pair[0].addEventListener("blur", function () { if (pair[0].value) pair[1](); });
    pair[0].addEventListener("input", function () { if (pair[0].getAttribute("aria-invalid") === "true") pair[1](); });
  });
  terms.addEventListener("change", function () { if (terms.getAttribute("aria-invalid") === "true") checkTerms(); });

  function goHome() { setTimeout(function () { location.href = "index.html"; }, 1400); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    status.textContent = "";
    var results = [checkName(), checkEmail(), checkPassword(), checkConfirm(), checkTerms()];
    var fields = [name, email, password, confirm, terms];
    var firstBad = results.indexOf(false);
    if (firstBad !== -1) { fields[firstBad].focus(); return; }

    var user = { name: name.value.trim(), email: email.value.trim(), news: news.checked, joined: new Date().toISOString() };
    arteAccount.set(user);
    password.value = confirm.value = "";
    strength.dataset.level = 0;
    submit.classList.add("is-done");
    submit.disabled = true;
    submitText.textContent = "Account created";
    status.textContent = "Welcome, " + user.name.split(" ")[0] + "!" + (user.news ? " We'll send museum news to " + user.email + "." : "") + " Taking you to the museum…";
    goHome();
  });

  guestBtn.addEventListener("click", function () {
    arteAccount.set({ guest: true });
    guestBtn.disabled = true;
    guestBtn.textContent = "Entering as guest…";
    goHome();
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
