/* Chhote helpers jo website aur admin panel dono use karte hain */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // only http(s) links and uploaded files are ever placed into href / src
  const safeUrl = (u) => {
    const v = String(u || "").trim();
    return /^https?:\/\//i.test(v) || /^data:(image\/(png|jpe?g|webp|gif|svg\+xml)|application\/pdf)[;,]/i.test(v) ? v : "";
  };
  // "github.com/me" -> "https://github.com/me"
  const normalizeUrl = (u) => {
    const v = String(u || "").trim();
    if (!v || /^(https?:|data:)/i.test(v)) return v;
    return /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(v) ? `https://${v}` : v;
  };

  const LOGO_ALIAS = {
    "c++": "cplusplus", "c#": "csharp", html: "html5", css: "css3", js: "javascript", ts: "typescript",
    node: "nodejs", "vue": "vuejs", "reactjs": "react", "expressjs": "express", tailwind: "tailwindcss",
    postgres: "postgresql", aws: "amazonwebservices", "vscode": "vscode", "visualstudiocode": "vscode",
    "scikit-learn": "scikitlearn", sklearn: "scikitlearn", "reactnative": "react", golang: "go",
    jupyternotebook: "jupyter", "jupyterlab": "jupyter", ".net": "dotnet", springboot: "spring", gcp: "googlecloud",
    googlecolab: "googlecolab", mongo: "mongodb", "shell": "bash", "restapi": "", seaborn: "",
  };
  const logoUrls = (name, custom) => {
    const raw = String(name || "").trim().toLowerCase().replace(/\s+/g, "");
    const noDot = raw.replace(/\./g, "");
    const slug = LOGO_ALIAS[raw] ?? LOGO_ALIAS[noDot] ?? noDot.replace(/[^a-z0-9]/g, "");
    const base = "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons";
    const list = safeUrl(custom) ? [custom] : [];
    if (slug) ["original", "plain", "original-wordmark"].forEach((v) => list.push(`${base}/${slug}/${slug}-${v}.svg`));
    return list;
  };
  // tries each logo URL in turn; if none works, runs onFail or shows the first letter
  const loadLogo = (img, name, custom, onFail) => {
    const urls = logoUrls(name, custom);
    let i = 0;
    const next = () => {
      if (i < urls.length) { img.src = urls[i++]; return; }
      if (onFail) { onFail(); return; }
      const b = document.createElement("b");
      b.textContent = String(name || "?").trim().charAt(0).toUpperCase();
      img.replaceWith(b);
    };
    img.addEventListener("error", next);
    next();
  };

  window.PF = { $, esc, safeUrl, normalizeUrl, loadLogo };
})();
