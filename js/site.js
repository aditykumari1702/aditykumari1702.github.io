(() => {
  "use strict";
  const { $, esc, safeUrl, loadLogo } = window.PF;
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  // default headings; admin panel -> Sections se badal sakte ho
  const SECTIONS = {
    about: { nav: "About", title: "About me" },
    skills: { nav: "Skills", title: "Skills" },
    projects: { nav: "Projects", title: "Projects" },
    achievements: { nav: "Achievements", title: "Achievements" },
    journey: { nav: "Journey", title: "My journey" },
    contact: { nav: "Contact", title: "Get in touch" },
  };
  const svg = (d, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}>${d}</svg>`;
  const ICON = {
    github: svg('<path d="M12 2a10 10 0 0 0-3.200 19.500c.500.100.700-.200.700-.500v-1.700c-2.800.600-3.400-1.200-3.400-1.200-.500-1.200-1.100-1.500-1.100-1.500-.900-.600.100-.600.100-.600 1 .100 1.500 1 1.500 1 .900 1.600 2.400 1.100 2.900.900.100-.700.400-1.100.600-1.400-2.200-.300-4.600-1.100-4.600-4.900 0-1.100.400-2 1-2.700-.100-.300-.400-1.300.100-2.700 0 0 .800-.300 2.700 1a9.400 9.400 0 0 1 5 0c1.900-1.300 2.700-1 2.700-1 .500 1.400.200 2.400.100 2.700.6.700 1 1.600 1 2.700 0 3.800-2.300 4.600-4.600 4.900.4.300.7.900.7 1.800V21c0 .3.200.600.7.500A10 10 0 0 0 12 2Z"/>', true),
    linkedin: svg('<path d="M4.500 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 9h3v12H3zM9 9h2.900v1.700c.6-1 1.8-2 3.6-2 3 0 4 1.900 4 5V21h-3v-6.4c0-1.6-.3-2.9-2-2.9-1.9 0-2.500 1.3-2.500 3V21H9Z"/>', true),
    instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>'),
    twitter: svg('<path d="M4 4l16 16M20 4 4 20" />'),
    youtube: svg('<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3Z"/>'),
    whatsapp: svg('<path d="M3 21l1.700-5A8.500 8.500 0 1 1 8 19.300Z"/><path d="M9 9c0 3 3 6 6 6l1-1.500-2-1-1 1c-1-.5-2-1.500-2.500-2.500l1-1-1-2Z"/>'),
    email: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    phone: svg('<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/>'),
    pin: svg('<path d="M12 22s7-6.200 7-12a7 7 0 0 0-14 0c0 5.800 7 12 7 12Z"/><circle cx="12" cy="10" r="2.500"/>'),
  };
  const empty = '<p class="empty">Nothing here yet.</p>';
  const text = (v) => String(v ?? "").trim();
  const ext = (url, label) => (safeUrl(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>` : "");

  /* ---------- rendering ---------- */
  function setGhost(el, value, placeholder) {
    el.textContent = value || placeholder;
    el.classList.toggle("ghost-text", !value);
  }
  function renderName(name) {
    const h = $("heroName"), shown = name || "Your name";
    h.textContent = ""; h.setAttribute("aria-label", shown); h.classList.toggle("ghost-text", !name);
    let i = 0;
    shown.split(/\s+/).forEach((word, n) => {
      if (n) h.append(" ");
      const w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true");
      [...word].forEach((ch) => { const s = document.createElement("span"); s.style.setProperty("--i", i++); s.textContent = ch; w.append(s); });
      h.append(w);
    });
  }
  // shrinks the big name when one word is wider than the screen
  function fitName() {
    const h = $("heroName");
    h.style.fontSize = "";
    if (!h.clientWidth) return;
    const widest = Math.max(...[...h.querySelectorAll(".w")].map((w) => w.scrollWidth));
    if (widest > h.clientWidth) h.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(h).fontSize) * (h.clientWidth / widest) * 0.98)}px`;
  }
  function resume(id, url, name) {
    const a = $(id), u = safeUrl(url); a.hidden = !u; if (!u) return;
    a.href = u;
    if (u.startsWith("data:")) a.download = `${name || "resume"}.pdf`;
  }
  function renderProfile(s) {
    const name = text(s.name);
    $("brand").textContent = name ? name.split(/\s+/)[0] : "Portfolio";
    document.title = text(s.site_title) || (name ? `${name} | Portfolio` : "Portfolio");
    if (text(s.site_description)) document.querySelector('meta[name="description"]').content = text(s.site_description);
    const letter = esc((name || "P").charAt(0).toUpperCase());
    $("favicon").href = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#2148b0"/><text x="32" y="44" font-family="sans-serif" font-size="34" font-weight="700" text-anchor="middle" fill="#f9f3e5">${letter}</text></svg>`);

    $("greeting").textContent = text(s.greeting); $("greeting").hidden = !text(s.greeting);
    renderName(name);
    setGhost($("intro"), text(s.intro), "A short introduction about you will appear here.");
    const photo = safeUrl(s.photo_url);
    if (photo) { const img = new Image(); img.alt = name || "Profile photo"; img.src = photo; $("photo").replaceChildren(img); }
    [["chipA", s.chip_one], ["chipB", s.chip_two]].forEach(([id, v]) => { $(id).textContent = text(v); $(id).hidden = !text(v); });
    resume("navResume", s.resume_url, name); resume("heroResume", s.resume_url, name);

    const digits = (v) => String(v || "").replace(/\D/g, "");
    let wa = digits(s.whatsapp); if (wa.length === 10) wa = "91" + wa;
    $("socials").innerHTML = [
      ["github", "GitHub", s.github_url], ["linkedin", "LinkedIn", s.linkedin_url], ["instagram", "Instagram", s.instagram_url],
      ["twitter", "X (Twitter)", s.twitter_url], ["youtube", "YouTube", s.youtube_url], ["whatsapp", "WhatsApp", wa ? `https://wa.me/${wa}` : ""],
    ].filter(([, , u]) => safeUrl(u)).map(([k, label, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${label}" title="${label}">${ICON[k]}</a>`).join("");

    setGhost($("aboutText"), text(s.about), "Your story will appear here.");
    $("stats").hidden = s.show_stats === false;

    $("contactText").textContent = text(s.contact_text); $("contactText").hidden = !text(s.contact_text);
    const tel = String(s.phone || "").replace(/[^\d+]/g, "");
    $("info").innerHTML = [
      text(s.email) && `<li>${ICON.email}<a href="mailto:${esc(text(s.email))}">${esc(text(s.email))}</a></li>`,
      text(s.phone) && `<li>${ICON.phone}<a href="tel:${esc(tel)}">${esc(text(s.phone))}</a></li>`,
      text(s.location) && `<li>${ICON.pin}<span>${esc(text(s.location))}</span></li>`,
    ].filter(Boolean).join("");
    const form = s.show_form !== false;
    $("contactForm").hidden = !form; $("contactBox").classList.toggle("solo", !form);

    $("footTitle").textContent = text(s.footer_title) || "Let’s work together";
    $("footName").textContent = name || "Portfolio";
    const role = String(s.roles || "").split(/\n|\|/).map(text).filter(Boolean).join(", ");
    $("footRole").textContent = role; $("footRole").hidden = !role;
    const mail = text(s.email);
    $("footMail").textContent = mail; $("footMail").href = `mailto:${mail}`; $("footMail").hidden = !mail;
    $("footSocials").innerHTML = $("socials").innerHTML;
    $("footConnect").hidden = !mail && !$("footSocials").innerHTML;
    $("footBig").textContent = name; $("footBig").hidden = !name;
    $("footLine").textContent = [`© ${new Date().getFullYear()}${name ? " " + name : ""}`, text(s.footer_note)].filter(Boolean).join(". ");
  }
  function renderSections(s) {
    const nav = [];
    Object.entries(SECTIONS).forEach(([key, def]) => {
      const el = $(key), shown = s[`show_${key}`] !== false;
      el.hidden = !shown;
      el.querySelector("h2").textContent = text(s[`title_${key}`]) || def.title;
      const tag = el.querySelector(".tag"), label = text(s[`label_${key}`]);
      tag.textContent = label; tag.hidden = !label;
      if (shown) nav.push(`<a href="#${key}">${def.nav}</a>`);
    });
    $("links").innerHTML = nav.join("");
    $("footLinks").innerHTML = nav.map((a) => `<li>${a}</li>`).join("");
    $("footCta").hidden = s.show_contact === false;
    $("ctaProjects").hidden = s.show_projects === false;
    $("ctaContact").hidden = s.show_contact === false;
  }

  function renderSkills(list) {
    const box = $("skillsList");
    if (!list.length) { box.innerHTML = empty; return; }
    const groups = new Map();
    list.forEach((it) => { const c = text(it.data.category) || "Other"; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(it.data); });
    box.innerHTML = [...groups].map(([cat, skills]) => `<div class="card cat rv"><h3>${esc(cat)}</h3><div class="tiles">${skills.map((k) =>
      `<div class="tile"><span class="plate"><img alt="" data-logo="${esc(k.title)}" data-custom="${esc(k.logo_url)}"></span><span>${esc(k.title)}</span></div>`).join("")}</div></div>`).join("");
    box.querySelectorAll("img[data-logo]").forEach((img) => loadLogo(img, img.dataset.logo, img.dataset.custom));
  }
  function embedUrl(u) {
    try {
      const x = new URL(u), h = x.hostname.replace(/^(www|m)\./, "");
      let id = "";
      if (h === "youtu.be") id = x.pathname.slice(1);
      else if (h === "youtube.com") id = x.searchParams.get("v") || (x.pathname.match(/\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1] || "";
      if (/^[\w-]{6,15}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      const v = h === "vimeo.com" && x.pathname.match(/^\/(\d+)/);
      if (v) return `https://player.vimeo.com/video/${v[1]}?autoplay=1`;
    } catch (e) { /* not a url */ }
    return "";
  }
  // "Smart-data-pipeline" (a repository name) is shown as "Smart data pipeline"
  const niceTitle = (t) => (!/\s/.test(text(t)) && (text(t).match(/[-_]/g) || []).length > 1 ? text(t).replace(/[-_]+/g, " ") : text(t));
  function renderProjects(list, skills) {
    const sorted = [...list].sort((a, b) => Boolean(b.data.featured) - Boolean(a.data.featured));
    // a logo uploaded for a skill is reused for the same technology
    const own = new Map(skills.map((k) => [text(k.data.title).toLowerCase(), k.data.logo_url]));
    const box = $("projectsList");
    box.innerHTML = sorted.length ? sorted.map(({ data: p }) => {
      const img = safeUrl(p.image_url), vid = safeUrl(p.video_url), title = niceTitle(p.title);
      const initials = title.split(/\s+/).filter((w) => !/^(and|of|for|the|in|a)$/i.test(w)).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
      const video = !vid ? "" : embedUrl(vid) ? `<button type="button" data-video="${esc(vid)}">Watch demo</button>` : ext(vid, "Watch demo");
      const links = ext(p.live_url, "Visit site") + ext(p.github_url, "View code") + video;
      const tech = (p.tech || []).map((t) => `<li><span class="ic"><img alt="" data-tech="${esc(t)}" data-custom="${esc(own.get(text(t).toLowerCase()))}"></span>${esc(t)}</li>`).join("");
      return `<article class="card project rv"><div class="thumb">${img ? `<img src="${esc(img)}" alt="${esc(title)} screenshot" loading="lazy">` : `<b class="display">${esc(initials)}</b>`}</div>
        <div class="body">${p.featured ? '<span class="badge">Featured</span>' : ""}<h3>${esc(title)}</h3>${p.description ? `<p class="desc">${esc(p.description)}</p><button type="button" class="more" aria-expanded="false" hidden>Read more</button>` : ""}
        ${tech ? `<ul class="chips">${tech}</ul>` : ""}${links ? `<div class="plinks">${links}</div>` : ""}</div></article>`;
    }).join("") : empty;
    box.querySelectorAll("img[data-tech]").forEach((i) => loadLogo(i, i.dataset.tech, i.dataset.custom, () => i.parentElement.remove()));
    box.querySelectorAll(".more").forEach((btn) => btn.addEventListener("click", () => {
      const open = btn.previousElementSibling.classList.toggle("open");
      btn.textContent = open ? "Show less" : "Read more";
      btn.setAttribute("aria-expanded", open);
    }));
  }
  // "Read more" appears only where the description is actually cut off
  function checkDescriptions() {
    document.querySelectorAll(".desc:not(.open)").forEach((d) => { d.nextElementSibling.hidden = d.scrollHeight <= d.clientHeight + 2; });
  }
  function renderAchievements(list) {
    $("achList").innerHTML = list.length ? list.map(({ data: a }) =>
      `<article class="card ach rv"><div class="ico" aria-hidden="true">${esc(a.icon || "★")}</div><div><h3>${esc(a.title)}</h3>${a.description ? `<p>${esc(a.description)}</p>` : ""}${ext(a.link_url, "View certificate")}</div></article>`).join("") : empty;
  }
  const TL_LIMIT = 4;
  function renderJourney(list) {
    const box = $("journeyList");
    if (!list.length) { box.innerHTML = empty; return; }
    box.innerHTML = `<div class="tl-wrap" id="tlWrap"><div class="tl-fill"></div><ol class="tl">${list.map(({ data: t }, i) =>
      `<li class="tl-item${i >= TL_LIMIT ? " extra" : ""}"><span class="tl-dot"></span><div class="card tl-card rv"><div class="when">${esc(t.when)}</div><h3>${esc(t.title)}</h3>${t.org ? `<div class="org">${esc(t.org)}</div>` : ""}${t.description ? `<p>${esc(t.description)}</p>` : ""}</div></li>`).join("")}</ol></div>
      ${list.length > TL_LIMIT ? '<div class="tl-more"><button class="btn" type="button" id="tlToggle">Show all</button></div>' : ""}`;
    const wrap = $("tlWrap");
    let busy = false;
    const update = () => {
      busy = false;
      const line = innerHeight * 0.6, r = wrap.getBoundingClientRect();
      wrap.style.setProperty("--p", Math.min(Math.max((line - r.top) / Math.max(r.height, 1), 0), 1));
      wrap.querySelectorAll(".tl-item").forEach((li) => li.classList.toggle("on", li.getBoundingClientRect().top < line - 30));
    };
    const toggle = $("tlToggle");
    if (toggle) toggle.addEventListener("click", () => {
      const open = wrap.classList.toggle("open");
      toggle.textContent = open ? "Show less" : "Show all";
      if (!open) $("journey").scrollIntoView();
      update();
    });
    addEventListener("scroll", () => { if (!busy) { busy = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", update);
    update();
  }

  /* ---------- effects ---------- */
  function typewriter(roles) {
    const el = $("typed");
    if (!roles.length) { setGhost(el, "", "Your role"); $("caret").hidden = true; return; }
    if (reduced) { el.textContent = roles.join(", "); $("caret").hidden = true; return; }
    if (roles.length === 1) { el.textContent = roles[0]; $("caret").hidden = true; return; }
    let r = 0, c = 0, deleting = false;
    (function tick() {
      const word = Array.from(roles[r % roles.length]);
      el.textContent = word.slice(0, c).join("");
      let wait = deleting ? 35 : 70;
      if (!deleting && c === word.length) { deleting = true; wait = 1600; }
      else if (deleting && c === 0) { deleting = false; r++; wait = 300; }
      else c += deleting ? -1 : 1;
      setTimeout(tick, wait);
    })();
  }
  function reveal() {
    const els = document.querySelectorAll(".rv");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
    els.forEach((e) => io.observe(e));
  }
  function counters(values) {
    Object.entries(values).forEach(([id, n]) => {
      const el = $(id);
      if (reduced || !n || !("IntersectionObserver" in window)) { el.textContent = n; return; }
      const io = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        (function step(t) { const p = Math.min(Math.max((t - start) / 900, 0), 1); el.textContent = Math.round(n * p); if (p < 1) requestAnimationFrame(step); })(start);
      });
      io.observe(el);
    });
  }
  function particles() {
    if (reduced) return;
    const canvas = $("bg"), ctx = canvas.getContext("2d");
    let w, h, points = [], color = "";
    const readColor = () => { color = getComputedStyle(root).getPropertyValue("--accent").trim(); };
    const resize = () => {
      w = canvas.width = innerWidth; h = canvas.height = innerHeight;
      points = Array.from({ length: w < 700 ? 22 : 48 }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3 }));
    };
    readColor(); resize();
    addEventListener("resize", resize); addEventListener("pf-theme", readColor);
    (function frame() {
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = ctx.strokeStyle = color;
      points.forEach((p, i) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2); ctx.fill();
        for (let j = i + 1; j < points.length; j++) {
          const q = points[j], d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 130) { ctx.globalAlpha = (1 - d / 130) * 0.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
      });
      requestAnimationFrame(frame);
    })();
  }
  function cursorGlow() {
    if (!finePointer || reduced) return;
    addEventListener("pointermove", (e) => { const g = $("glow"); g.style.setProperty("--mx", `${e.clientX}px`); g.style.setProperty("--my", `${e.clientY}px`); }, { passive: true });
  }

  /* ---------- nav, theme, video, form ---------- */
  function chrome() {
    const nav = $("nav"), menu = $("menuBtn");
    const closeMenu = () => { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); };
    menu.addEventListener("click", () => menu.setAttribute("aria-expanded", nav.classList.toggle("open")));
    $("links").addEventListener("click", closeMenu);
    addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

    $("themeBtn").addEventListener("click", () => {
      const t = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = t;
      try { localStorage.setItem("pf_theme", t); } catch (e) { /* ignore */ }
      dispatchEvent(new Event("pf-theme"));
    });

    const onScroll = () => {
      $("progress").style.transform = `scaleX(${Math.min(scrollY / Math.max(root.scrollHeight - innerHeight, 1), 1)})`;
      let current = "";
      document.querySelectorAll("main section[id]:not([hidden])").forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) current = s.id; });
      if (scrollY + innerHeight >= root.scrollHeight - 4 && !$("contact").hidden) current = "contact";
      document.querySelectorAll(".links a").forEach((a) => a.classList.toggle("active", a.hash === `#${current}`));
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const modal = $("vModal"), frame = $("vFrame");
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-video]");
      if (b) { frame.src = embedUrl(b.dataset.video); modal.showModal(); }
    });
    $("vClose").addEventListener("click", () => modal.close());
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
    modal.addEventListener("close", () => { frame.src = "about:blank"; });
  }
  function contactForm() {
    const form = $("contactForm"), box = $("formStatus");
    const say = (msg, ok) => { box.hidden = false; box.textContent = msg; box.className = ok ? "note" : "note err"; };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = new FormData(form), get = (k) => text(d.get(k));
      const m = { name: get("name"), email: get("email"), subject: get("subject"), message: get("message") };
      if (get("website")) { form.reset(); say("Message sent. Thank you!", true); return; } // bot trap
      if (!m.name || !m.subject || !m.message || !/^\S+@\S+\.\S+$/.test(m.email)) { say("Please fill in every field with a valid email address.", false); return; }
      let last = 0; try { last = Number(localStorage.getItem("pf_last_sent") || 0); } catch (er) { /* ignore */ }
      if (Date.now() - last < 30000) { say("Please wait 30 seconds before sending another message.", false); return; }
      $("sendBtn").disabled = true;
      try {
        await Store.sendMessage(m);
        try { localStorage.setItem("pf_last_sent", String(Date.now())); } catch (er) { /* ignore */ }
        form.reset(); say("Message sent. Thank you!", true);
      } catch (er) { say("The message could not be sent. Please try again later or email me directly.", false); }
      finally { $("sendBtn").disabled = false; }
    });
  }

  /* ---------- start ---------- */
  async function start() {
    let data = null;
    try {
      data = await Promise.race([Store.getSite(), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 12000))]);
    } catch (e) { console.error(e); $("loadError").hidden = false; }
    const s = (data && data.settings) || {};
    const items = (data && data.items) || [];
    const of = (kind) => items.filter((i) => i.kind === kind);

    let saved = null; try { saved = localStorage.getItem("pf_theme"); } catch (e) { /* ignore */ }
    if (!saved) root.dataset.theme = s.default_theme === "dark" ? "dark" : "light";

    renderProfile(s); renderSections(s);
    renderSkills(of("skill")); renderProjects(of("project"), of("skill")); renderAchievements(of("achievement")); renderJourney(of("journey"));
    if (!data) [document.querySelector(".hero"), ...Object.keys(SECTIONS).map($)].forEach((el) => { el.hidden = true; });
    $("previewPill").hidden = Store.live;
    // preview mode: refresh this tab when the admin panel saves something
    if (!Store.live) addEventListener("storage", (e) => { if (e.key === "pf_preview_v1") location.reload(); });
    if (Store.configError) console.warn(Store.configError);
    root.classList.remove("loading");
    const fit = () => { fitName(); checkDescriptions(); };
    fit(); addEventListener("resize", fit);
    if (document.fonts) document.fonts.ready.then(fit);

    chrome(); contactForm(); cursorGlow();
    if (s.show_particles !== false) particles();
    typewriter(String(s.roles || "").split(/\n|\|/).map(text).filter(Boolean));
    counters({ stProjects: of("project").length, stSkills: of("skill").length, stAch: of("achievement").length });
    reveal();
    // jump to the #section in the address after content has been drawn
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }
  start();
})();
