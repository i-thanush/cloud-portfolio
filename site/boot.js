// Runs before first paint: turn on animations only when scripts run and motion is welcome,
// and show the intro once per visit.
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  d.classList.add("motion");
  try {
    if (!sessionStorage.getItem("intro-seen")) {
      d.classList.add("intro");
      sessionStorage.setItem("intro-seen", "1");
    }
  } catch (e) { /* storage blocked: skip the intro */ }
})();
