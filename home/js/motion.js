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
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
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

  /* Home: hero title animation */
  var title = document.querySelector(".hero h1");
  if (title) {
    var text = title.textContent.trim();
    title.setAttribute("aria-label", text);
    title.innerHTML = text.split(/\s+/).map(function (word) {
      return '<span class="word" aria-hidden="true"><span>' + word + "</span></span>";
    }).join(" ");

    /* Wait until the museum name has gone */
    var opening = document.querySelector(".opening");
    var intro = gsap.timeline({ defaults: { ease: ease }, delay: opening ? 1.6 : 0 });
    intro
      .from(".hero h1 .word > span", { yPercent: 110, duration: 1.2, stagger: 0.045 })
      .from(".hero-intro", { y: 24, opacity: 0, duration: 1 }, "-=0.9")
      .from(".hero .btn-row > *", { y: 20, opacity: 0, duration: 0.9, stagger: 0.08 }, "-=0.8");
  }

  /* Home: hero fades on scroll */
  var hero = document.querySelector(".hero");
  if (hero) {
    gsap.to(".hero-text", {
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
