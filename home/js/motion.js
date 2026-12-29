/* Smooth scrolling and motion, needs GSAP and Lenis */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.gsap || !window.ScrollTrigger || !window.Lenis) return;

  gsap.registerPlugin(ScrollTrigger);
  var ease = "expo.out";

  /* Smooth scrolling */
  var lenis = new Lenis({ duration: 1.2, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);

  /* Smooth jump to links on the same page */
  document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var target = document.getElementById(link.hash.slice(1));
      if (!target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (window.location.hash !== link.hash) window.history.pushState(null, "", link.hash);
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      lenis.scrollTo(target, { offset: -80 });
    });
  });

  /* Pause scrolling while the menu is open */
  var menu = document.getElementById("site-menu");
  if (menu) {
    new MutationObserver(function () {
      if (menu.hidden) lenis.start(); else lenis.stop();
    }).observe(menu, { attributes: true, attributeFilter: ["hidden"] });
  }

  /* Hero title rises word by word, followed by its intro and actions. */
  var hero = document.querySelector(".hero, [data-visit-hero]");
  if (hero) {
    var title = hero.querySelector("h1");
    var text = title.textContent.trim();
    var words = document.createDocumentFragment();
    text.split(/\s+/).forEach(function (word, index) {
      var mask = document.createElement("span");
      var label = document.createElement("span");
      mask.className = "word";
      mask.setAttribute("aria-hidden", "true");
      label.textContent = word;
      mask.append(label);
      if (index) words.append(" ");
      words.append(mask);
    });
    title.setAttribute("aria-label", text);
    title.replaceChildren(words);

    var opening = document.querySelector(".opening");
    var intro = gsap.timeline({ defaults: { ease: ease }, delay: opening ? 1.6 : 0 });
    intro.from(title.querySelectorAll(".word > span"), { yPercent: 110, duration: 1.2, stagger: 0.045 });

    var lead = hero.querySelector(".hero-intro, [data-visit-hero-intro]");
    if (lead) intro.from(lead, { y: 24, opacity: 0, duration: 1 }, "-=0.9");

    var actions = hero.querySelectorAll(".btn-row > *");
    if (actions.length) intro.from(actions, { y: 20, opacity: 0, duration: 0.9, stagger: 0.08 }, "-=0.8");

    gsap.to(hero.querySelector(".hero-text, [data-visit-hero-text]"), {
      yPercent: -14, opacity: 0.25, ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
    });
  }

  /* Section titles slide in */
  gsap.utils.toArray(".section-head").forEach(function (head) {
    gsap.from(head.children, {
      y: 40, opacity: 0, duration: 1.1, ease: ease, stagger: 0.1,
      scrollTrigger: { trigger: head, start: "top 85%", once: true }
    });
  });

  /* Recheck positions after the page loads */
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
