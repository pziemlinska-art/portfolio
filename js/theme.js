/* Dark / light mode switch.
   Loaded in the <head> so the right colours are set before the page appears.
   First visit: follows the visitor's device setting. After they use the switch,
   their choice is remembered on that device. */
(function () {
  "use strict";
  var KEY = "pz-theme";
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(theme) {
    try { localStorage.setItem(KEY, theme); } catch (e) { /* private mode: just don't remember */ }
  }
  function preferred() {
    var s = saved();
    if (s === "dark" || s === "light") return s;
    return mq && mq.matches ? "dark" : "light";
  }

  function updateButtons(theme) {
    var next = theme === "dark" ? "light" : "dark";
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      b.setAttribute("aria-label", "Switch to " + next + " mode");
      b.title = "Switch to " + next + " mode";
      var label = b.querySelector(".tt-label");
      if (label) label.textContent = next === "dark" ? "Dark mode" : "Light mode";
    }
  }

  function apply(theme) {
    root.setAttribute("data-theme", theme);
    updateButtons(theme);
  }

  apply(preferred());

  // follow the device setting live, until the visitor makes their own choice
  if (mq) {
    var onChange = function () { if (!saved()) apply(preferred()); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-theme-toggle]") : null;
    if (!btn) return;
    var theme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    save(theme);
    apply(theme);
  });

  document.addEventListener("DOMContentLoaded", function () {
    updateButtons(root.getAttribute("data-theme"));
  });
})();
