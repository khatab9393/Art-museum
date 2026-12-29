(function () {
  const main = document.querySelector("main.visit");
  if (!main || !Element.prototype.animate) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const visitPages = new Set([
    "hours-prices.html", "exhibitions.html", "gift-shop.html", "shopping-bag.html", "contact.html"
  ]);
  const directory = new URL(".", window.location.href).href;
  const curtain = document.createElement("div");
  curtain.className = "visit-transition";
  curtain.setAttribute("aria-hidden", "true");
  curtain.hidden = true;
  document.body.append(curtain);

  let curtainAnimation;
  let leaving = false;

  function playCurtain(closing) {
    curtainAnimation?.cancel();
    curtain.hidden = false;
    const reduced = reducedMotion.matches;
    const frames = reduced
      ? [{ opacity: closing ? 0 : 1 }, { opacity: closing ? 1 : 0 }]
      : [{ transform: closing ? "translateY(101%)" : "translateY(0)" },
         { transform: closing ? "translateY(0)" : "translateY(-101%)" }];
    const duration = reduced ? (closing ? 180 : 300) : (closing ? 310 : 540);
    const easing = reduced ? "ease-in-out" : (closing ? "cubic-bezier(.6, 0, .4, 1)" : "cubic-bezier(.76, 0, .24, 1)");
    curtainAnimation = curtain.animate(frames, { duration, easing, fill: "both" });
    return curtainAnimation;
  }

  function reveal() {
    const opening = playCurtain(false);
    opening.finished.then(() => {
      if (curtainAnimation === opening) curtain.hidden = true;
    }, () => {});

    const hero = main.querySelector("[data-visit-hero]");
    if (hero && !reducedMotion.matches) {
      hero.animate([
        { opacity: 0.55, translate: "0 22px" },
        { opacity: 1, translate: "0 0" }
      ], { duration: 540, delay: 140, easing: "cubic-bezier(.22, 1, .36, 1)" });
    }
  }

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest?.("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

    const destination = new URL(link.href);
    if (destination.protocol !== window.location.protocol ||
        destination.pathname === window.location.pathname ||
        new URL(".", destination).href !== directory ||
        !visitPages.has(destination.pathname.split("/").pop())) return;

    event.preventDefault();
    if (leaving) return;
    leaving = true;

    const closing = playCurtain(true);
    closing.finished.then(() => window.location.assign(destination.href), () => {});
  });

  window.addEventListener("pageswap", (event) => {
    if (leaving) event.viewTransition?.skipTransition();
  });
  window.addEventListener("pagereveal", (event) => {
    event.viewTransition?.skipTransition();
  });

  window.addEventListener("pagehide", () => {
    curtainAnimation?.cancel();
    curtain.hidden = true;
    leaving = false;
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) reveal();
  });

  reveal();
})();
