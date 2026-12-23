/* About us, FAQ and Sign up: the moving strips. About us only: the drifting pictures */

/* ---------- Strips: each list is copied once, so it can loop without a jump ---------- */
document.querySelectorAll(".strip-track, .row-track").forEach(function (track) {
  track.innerHTML += track.innerHTML;
  track.classList.add("is-ready");
});

/* ---------- Pictures beside the text move a little slower or faster than the page ---------- */
(function () {
  var floats = document.querySelectorAll(".float"), story = document.querySelector(".about-story");
  if (!story || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var waiting = false;
  function drift() {
    waiting = false;
    var box = story.getBoundingClientRect();
    if (box.bottom < -200 || box.top > innerHeight + 200) return;
    var middle = box.top + box.height / 2 - innerHeight / 2;
    floats.forEach(function (el) { el.style.transform = "translate3d(0," + (middle * el.dataset.speed).toFixed(1) + "px,0)"; });
  }
  addEventListener("scroll", function () { if (!waiting) { waiting = true; requestAnimationFrame(drift); } }, { passive: true });
  addEventListener("resize", drift);
  drift();
})();
