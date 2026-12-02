/* runs before the page is drawn, so there is no flash of the wrong theme */
(function () {
  var d = document.documentElement;
  if (document.getElementById("favicon")) d.classList.add("js", "loading");
  try {
    var t = localStorage.getItem("pf_theme");
    if (t === "dark" || t === "light") d.setAttribute("data-theme", t);
  } catch (e) { }
})();
