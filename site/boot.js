// Runs before first paint: turn on animations only when scripts run and motion is welcome,
// and show the intro once per visit.
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  // the lights (pull cord in the nav) are remembered between visits
  try { if (localStorage.getItem("portfolio-theme") === "light") d.setAttribute("data-theme", "light"); } catch (e) { /* default: dark */ }
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  d.classList.add("motion");
  // the 3D journey needs room; hide the flat page until app.js has built the world
  var flat = false;
  try { flat = localStorage.getItem("portfolio-view") === "flat"; } catch (e) { /* default to 3D */ }
  if (!flat && window.innerWidth >= 1000 && window.innerHeight >= 600) d.classList.add("journey-pending");
  try {
    if (!sessionStorage.getItem("intro-seen")) {
      d.classList.add("intro");
      sessionStorage.setItem("intro-seen", "1");
    }
  } catch (e) { /* storage blocked: skip the intro */ }
})();
