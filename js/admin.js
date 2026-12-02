(() => {
  "use strict";
  const { $, esc, safeUrl, normalizeUrl } = window.PF;

  /* ---------- what every tab edits ---------- */
  const f = (k, label, type = "text", extra = {}) => ({ k, label, type, ...extra });
  const image = (k, label, folder, extra) => f(k, label, "image", { folder, accept: "image/jpeg,image/png,image/webp", ...extra });
  const SECTION_NAMES = [["about", "About", "About me"], ["skills", "Skills", "Skills"], ["projects", "Projects", "Projects"],
    ["achievements", "Achievements", "Achievements"], ["journey", "Journey", "My journey"], ["contact", "Contact", "Get in touch"]];

  const PAGES = {
    profile: { label: "Profile", note: "Top part of your website.", groups: [["", [
      f("name", "Your name"),
      f("greeting", "Greeting above your name", "text", { hint: "Example: Hello, I am" }),
      f("roles", "Your roles (one per line)", "textarea", { hint: "With two or more lines, they type out one after another." }),
      f("intro", "Short introduction", "textarea"),
      image("photo_url", "Your photo", "profile", { hint: "A portrait (taller than wide) looks best." }),
      f("resume_url", "Resume (PDF)", "pdf", { folder: "resume", accept: "application/pdf" }),
      f("chip_one", "Floating label 1 on photo", "text", { hint: "Example: your city" }),
      f("chip_two", "Floating label 2 on photo", "text", { hint: "Example: your course or job title" }),
    ]]] },
    about: { label: "About", note: "The About section.", groups: [["", [
      f("about", "About you", "textarea", { rows: 8 }),
      f("show_stats", "Show the counters (projects, skills, achievements)", "toggle", { def: true }),
    ]]] },
    sections: { label: "Sections", note: "Hide a section or change its heading. A blank heading uses the default one.",
      groups: SECTION_NAMES.map(([k, n, def]) => [n, [
        f(`show_${k}`, `Show the ${n} section`, "toggle", { def: true }),
        f(`title_${k}`, "Heading", "text", { placeholder: def }),
        f(`label_${k}`, "Small label above the heading (optional)"),
      ]]) },
    contact: { label: "Contact and links", note: "Only the fields you fill in appear on the website.", groups: [
      ["Contact section", [
        f("contact_text", "Text under the heading", "textarea"),
        f("email", "Email shown on the website", "email"), f("phone", "Phone shown on the website"), f("location", "Location"),
        f("show_form", "Show the message form", "toggle", { def: true }),
      ]],
      ["Social links", [
        f("github_url", "GitHub", "url"), f("linkedin_url", "LinkedIn", "url"), f("instagram_url", "Instagram", "url"),
        f("twitter_url", "X (Twitter)", "url"), f("youtube_url", "YouTube", "url"),
        f("whatsapp", "WhatsApp number", "text", { hint: "With country code. A 10 digit number is treated as Indian (+91). This number becomes public." }),
      ]],
    ] },
    settings: { label: "Settings", note: "", groups: [["", [
      f("default_theme", "Theme for first-time visitors", "select", { options: [["light", "Light (beige and blue)"], ["dark", "Dark (black and green)"]] }),
      f("show_particles", "Moving dots in the background", "toggle", { def: true }),
      f("site_title", "Browser tab title", "text", { placeholder: "Your name | Portfolio" }),
      f("site_description", "Search description", "textarea", { rows: 2 }),
      f("footer_title", "Footer heading", "text", { placeholder: "Let’s work together" }),
      f("footer_note", "Footer line (optional)"),
    ]]] },
  };

  const LISTS = {
    project: { label: "Projects", one: "project", note: "Featured projects always show first.", fields: [
      f("title", "Project name", "text", { req: true }), f("description", "Description", "textarea"),
      f("tech", "Tools used (separate with commas)", "tags", { hint: "Logos for common tools appear automatically. Example: Python, Pandas, NumPy" }), image("image_url", "Cover image or screenshot", "projects"),
      f("live_url", "Live website link", "url"), f("github_url", "Code link (GitHub)", "url"),
      f("video_url", "Demo video link (YouTube or Vimeo)", "url"), f("featured", "Featured", "toggle"),
    ] },
    skill: { label: "Skills", one: "skill", note: "Logos for common tools appear automatically.", fields: [
      f("title", "Skill name", "text", { req: true }),
      f("category", "Group", "text", { placeholder: "Example: Frontend, Design, Languages", suggest: true }),
      image("logo_url", "Your own logo (only if the automatic one is missing)", "logos", { accept: "image/svg+xml,image/png,image/webp,image/jpeg", contain: true }),
    ] },
    achievement: { label: "Achievements", one: "achievement", note: "", fields: [
      f("title", "Title", "text", { req: true }), f("description", "Description", "textarea"),
      f("icon", "Icon (one emoji)", "text", { max: 8 }), f("link_url", "Certificate or proof link", "url"),
    ] },
    journey: { label: "Journey", one: "journey entry", note: "The entry at the top of this list shows first. Use the arrows to reorder.", fields: [
      f("when", "When", "text", { req: true, placeholder: "Example: 2024 to 2026" }), f("title", "Title", "text", { req: true }),
      f("org", "College, company or place"), f("description", "Description", "textarea"),
    ] },
  };

  const TABS = ["profile", "about", "sections", "project", "skill", "achievement", "journey", "contact", "messages", "settings"];
  const tabLabel = (t) => (PAGES[t] || LISTS[t] || { label: "Messages" }).label;

  let data = { settings: {}, items: [] };
  let current = "profile";
  let dirty = false;
  let unread = 0;
  let uploads = 0;
  const panel = $("panel");

  /* ---------- helpers ---------- */
  let toastTimer;
  function toast(msg, bad) {
    const t = $("toast"); t.textContent = msg; t.className = bad ? "toast bad" : "toast"; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, bad ? 6000 : 2800);
  }
  function fail(e) {
    console.error(e);
    if (Store.live && /log in again/i.test(e.message)) showLogin();
    toast(e.message || "Something went wrong.", true);
  }
  async function busy(btn, fn) {
    if (btn) btn.disabled = true;
    try { await fn(); } catch (e) { fail(e); } finally { if (btn) btn.disabled = false; }
  }
  const leaveOk = () => !dirty || confirm("You have changes that are not saved. Leave without saving?");

  /* ---------- form building ---------- */
  function fieldHtml(fd, value) {
    const id = `f_${fd.k}`;
    const hint = fd.hint ? `<span class="hint">${esc(fd.hint)}</span>` : "";
    const ph = fd.placeholder ? ` placeholder="${esc(fd.placeholder)}"` : "";
    if (fd.type === "toggle") {
      const on = value === undefined ? Boolean(fd.def) : Boolean(value);
      return `<label class="check"><input type="checkbox" id="${id}" ${on ? "checked" : ""}>${esc(fd.label)}</label>`;
    }
    if (fd.type === "textarea") return `<label class="field">${esc(fd.label)}<textarea id="${id}" rows="${fd.rows || 4}"${ph}>${esc(value)}</textarea>${hint}</label>`;
    if (fd.type === "select") return `<label class="field">${esc(fd.label)}<select id="${id}">${fd.options.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>${hint}</label>`;
    if (fd.type === "image" || fd.type === "pdf") {
      const v = value || "", link = v.startsWith("data:") ? "" : v;
      return `<div class="field upload" data-key="${fd.k}"><span>${esc(fd.label)}</span>${hint}
        <input type="hidden" id="${id}" value="${esc(v)}">
        <div class="upload-row">${fd.type === "image" ? `<span class="preview${fd.contain ? " contain" : ""}"></span>` : '<span class="hint status"></span><a class="btn sm view" target="_blank" rel="noopener noreferrer">Open file</a>'}
          <label class="btn sm">Upload ${fd.type === "pdf" ? "PDF" : "image"}<input type="file" accept="${fd.accept}"></label>
          <button class="btn sm danger remove" type="button">Remove</button></div>
        <input class="link" type="text" inputmode="url" aria-label="${esc(fd.label)} link" placeholder="Or paste a link" value="${esc(link)}"></div>`;
    }
    const v = fd.type === "tags" ? (value || []).join(", ") : value;
    const type = fd.type === "email" ? "email" : "text";
    const list = fd.suggest ? ' list="groupList"' : "";
    const groups = fd.suggest ? `<datalist id="groupList">${[...new Set(["Languages", "Frontend", "Backend", "Database", "Design", "Tools", ...data.items.filter((i) => i.kind === "skill").map((i) => i.data.category).filter(Boolean)])].map((g) => `<option value="${esc(g)}"></option>`).join("")}</datalist>` : "";
    return `<label class="field">${esc(fd.label)}<input id="${id}" type="${type}" value="${esc(v)}"${ph}${list}${fd.max ? ` maxlength="${fd.max}"` : ""}>${groups}${hint}</label>`;
  }

  function bindUploads(fields, form) {
    form.querySelectorAll(".upload").forEach((box) => {
      const fd = fields.find((x) => x.k === box.dataset.key);
      const hidden = $(`f_${fd.k}`), file = box.querySelector('input[type="file"]'), link = box.querySelector(".link");
      const paint = () => {
        const u = safeUrl(hidden.value);
        const p = box.querySelector(".preview");
        if (p) { p.classList.toggle("has", Boolean(u)); p.style.backgroundImage = u ? `url("${u.replace(/["\\\n]/g, encodeURIComponent)}")` : ""; p.textContent = u ? "" : "None"; }
        const view = box.querySelector(".view");
        if (view) {
          box.querySelector(".status").textContent = u ? "File added" : "No file";
          view.hidden = !u; view.href = u || "#";
          if (u.startsWith("data:")) view.download = "resume.pdf"; else view.removeAttribute("download");
        }
        box.querySelector(".remove").hidden = !hidden.value;
      };
      link.addEventListener("input", () => { hidden.value = normalizeUrl(link.value); paint(); });
      box.querySelector(".remove").addEventListener("click", () => { hidden.value = ""; link.value = ""; dirty = true; paint(); });
      file.addEventListener("change", async () => {
        const picked = file.files[0]; file.value = "";
        if (!picked) return;
        if (!fd.accept.split(",").includes(picked.type)) { toast(`This file type is not supported. Choose a ${fd.type === "pdf" ? "PDF" : "JPG, PNG or WebP image"}.`, true); return; }
        const save = form.querySelector('[type="submit"]');
        uploads++; save.disabled = true; toast("Uploading…");
        try {
          const url = await Store.upload(picked, fd.folder);
          hidden.value = url; link.value = url.startsWith("data:") ? "" : url; dirty = true; paint();
          toast("Uploaded. Press Save to keep it.");
        } catch (e) { fail(e); }
        finally { uploads--; save.disabled = uploads > 0; }
      });
      paint();
    });
  }

  function readFields(fields) {
    const out = {};
    fields.forEach((fd) => {
      const el = $(`f_${fd.k}`);
      if (fd.type === "toggle") { out[fd.k] = el.checked; return; }
      let v = el.value.trim();
      if (fd.type === "tags") { out[fd.k] = v.split(",").map((x) => x.trim()).filter(Boolean); return; }
      if (["url", "image", "pdf"].includes(fd.type) && v) {
        v = normalizeUrl(v);
        if (!safeUrl(v)) throw new Error(`"${fd.label}" needs a full link, for example https://example.com`);
      }
      if (fd.type === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) throw new Error("Please enter a valid email address.");
      if (fd.req && !v) throw new Error(`Please fill in "${fd.label}".`);
      out[fd.k] = v;
    });
    return out;
  }

  /* ---------- settings pages ---------- */
  function showPage(key) {
    const page = PAGES[key], fields = page.groups.flatMap((g) => g[1]);
    panel.innerHTML = `<h2>${page.label}</h2>${page.note ? `<p class="hint">${page.note}</p>` : ""}<form class="edit" novalidate>${page.groups.map(([title, list]) => {
      const inner = list.map((fd) => fieldHtml(fd, data.settings[fd.k])).join("");
      return title ? `<fieldset><legend>${title}</legend>${inner}</fieldset>` : inner;
    }).join("")}<div class="actions"><button class="btn primary" type="submit">Save changes</button></div></form>${key === "settings" ? toolsHtml() : ""}`;
    const form = panel.querySelector("form.edit");
    bindUploads(fields, form);
    form.addEventListener("input", () => { dirty = true; });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(form.querySelector('[type="submit"]'), async () => {
        const patch = readFields(fields);
        await Store.saveSettings(patch);
        Object.assign(data.settings, patch); dirty = false; toast("Saved");
      });
    });
    if (key === "settings") bindTools();
  }

  const toolsHtml = () => `<hr class="divider"><h3>Backup</h3><p class="hint">Download all your text, entries and messages as one file.</p>
    <div class="actions" style="margin-top:.8rem"><button class="btn" id="backupBtn" type="button">Download backup</button></div>
    <hr class="divider">${Store.live ? `<h3>Change password</h3><form class="edit" id="passForm">
      <label class="field">New password<input id="newPass" type="password" autocomplete="new-password" minlength="8"></label>
      <label class="field">Type it again<input id="newPass2" type="password" autocomplete="new-password"></label>
      <div class="actions"><button class="btn" type="submit">Change password</button></div></form>`
      : `<h3>Start over</h3><p class="hint">Removes everything saved in preview mode on this browser.</p><div class="actions" style="margin-top:.8rem"><button class="btn danger" id="wipeBtn" type="button">Erase preview data</button></div>`}`;

  function bindTools() {
    $("backupBtn").addEventListener("click", (e) => busy(e.currentTarget, async () => {
      const [all, messages] = await Promise.all([Store.getAll(), Store.listMessages()]);
      const url = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), ...all, messages }, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    }));
    const pass = $("passForm");
    if (pass) pass.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(pass.querySelector('[type="submit"]'), async () => {
        const a = $("newPass").value;
        if (a.length < 8) throw new Error("Use at least 8 characters.");
        if (a !== $("newPass2").value) throw new Error("The two passwords do not match.");
        await Store.changePassword(a); pass.reset(); toast("Password changed");
      });
    });
    const wipe = $("wipeBtn");
    if (wipe) wipe.addEventListener("click", () => {
      if (!confirm("Erase all preview data? This cannot be undone.")) return;
      try { localStorage.removeItem("pf_preview_v1"); } catch (e) { /* ignore */ }
      location.reload();
    });
  }

  /* ---------- list pages (projects, skills, ...) ---------- */
  const reload = async () => { data = await Store.getAll(); };
  const rowsOf = (kind) => data.items.filter((i) => i.kind === kind);

  function showList(kind) {
    const cfg = LISTS[kind], rows = rowsOf(kind);
    panel.innerHTML = `<div class="panel-top"><div><h2>${cfg.label}</h2>${cfg.note ? `<p class="hint">${cfg.note}</p>` : ""}</div><button class="btn primary" id="addBtn" type="button">Add ${cfg.one}</button></div>` +
      (rows.length ? rows.map((r, i) => `<div class="row" data-id="${esc(r.id)}">
        <div class="info"><b>${esc(r.data.title)}${r.published ? "" : '<span class="tag">Hidden</span>'}${r.data.featured ? '<span class="tag">Featured</span>' : ""}</b>
          <span class="hint">${esc(r.data.when || r.data.category || (r.data.tech || []).join(", ") || "")}</span></div>
        <div class="actions">
          <button class="btn sm move" data-act="up" type="button" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button>
          <button class="btn sm move" data-act="down" type="button" aria-label="Move down" ${i === rows.length - 1 ? "disabled" : ""}>↓</button>
          <button class="btn sm" data-act="toggle" type="button">${r.published ? "Hide" : "Show"}</button>
          <button class="btn sm" data-act="edit" type="button">Edit</button>
          <button class="btn sm danger" data-act="delete" type="button">Delete</button></div></div>`).join("")
        : `<p class="empty">No entries yet. Press “Add ${cfg.one}” to create the first one.</p>`);
    $("addBtn").addEventListener("click", () => showForm(kind, null));
    panel.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
      const row = rows.find((r) => r.id === b.closest(".row").dataset.id), i = rows.indexOf(row), act = b.dataset.act;
      if (act === "edit") { showForm(kind, row); return; }
      if (act === "delete" && !confirm(`Delete “${row.data.title}”? This cannot be undone.`)) return;
      panel.querySelectorAll("[data-act]").forEach((x) => { x.disabled = true; });
      busy(null, async () => {
        try {
          if (act === "delete") { await Store.deleteItem(row.id); toast("Deleted"); }
          else if (act === "toggle") { await Store.updateItem(row.id, { published: !row.published }); toast(row.published ? "Hidden from the website" : "Visible on the website"); }
          else {
            const order = [...rows], j = act === "up" ? i - 1 : i + 1;
            [order[i], order[j]] = [order[j], order[i]];
            for (let n = 0; n < order.length; n++) if (order[n].sort_order !== n) await Store.updateItem(order[n].id, { sort_order: n });
          }
        } finally { await reload(); if (current === kind) showList(kind); }
      });
    }));
  }

  function showForm(kind, row) {
    const cfg = LISTS[kind], values = row ? row.data : {};
    panel.innerHTML = `<h2>${row ? "Edit" : "Add"} ${cfg.one}</h2><form class="edit" novalidate>${cfg.fields.map((fd) => fieldHtml(fd, values[fd.k])).join("")}
      <label class="check"><input type="checkbox" id="published" ${!row || row.published ? "checked" : ""}>Visible on the website</label>
      <div class="actions"><button class="btn primary" type="submit">Save</button><button class="btn" id="cancelBtn" type="button">Cancel</button></div></form>`;
    const form = panel.querySelector("form");
    bindUploads(cfg.fields, form);
    form.addEventListener("input", () => { dirty = true; });
    $("cancelBtn").addEventListener("click", () => { if (leaveOk()) { dirty = false; showList(kind); } });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(form.querySelector('[type="submit"]'), async () => {
        const entry = { data: readFields(cfg.fields), published: $("published").checked };
        if (row) await Store.updateItem(row.id, entry);
        else await Store.addItem({ ...entry, kind, sort_order: rowsOf(kind).reduce((m, r) => Math.max(m, r.sort_order + 1), 0) });
        dirty = false; toast("Saved"); await reload(); showList(kind);
      });
    });
  }

  /* ---------- messages ---------- */
  async function showMessages() {
    panel.innerHTML = "<p>Loading…</p>";
    try {
      const rows = await Store.listMessages();
      if (current !== "messages") return;
      unread = rows.filter((r) => !r.is_read).length; renderTabs();
      panel.innerHTML = '<h2>Messages</h2><p class="hint" style="margin-bottom:1rem">Sent from the contact form on your website.</p>' + (rows.length ? rows.map((m) =>
        `<div class="row ${m.is_read ? "" : "unread"}" data-id="${esc(m.id)}"><div class="info"><b>${esc(m.subject)}</b>
          <span class="hint">${esc(m.name)} · <a href="mailto:${esc(encodeURIComponent(m.email).replace(/%40/g, "@"))}?subject=${esc(encodeURIComponent("Re: " + m.subject))}"><u>${esc(m.email)}</u></a> · ${esc(new Date(m.created_at).toLocaleString())}</span>
          <p class="msg-text">${esc(m.message)}</p></div><div class="actions">
          <button class="btn sm" data-act="read" type="button">${m.is_read ? "Mark unread" : "Mark read"}</button>
          <button class="btn sm danger" data-act="delete" type="button">Delete</button></div></div>`).join("") : '<p class="empty">No messages yet.</p>');
      panel.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
        const m = rows.find((r) => r.id === b.closest(".row").dataset.id);
        if (b.dataset.act === "delete" && !confirm("Delete this message?")) return;
        busy(b, async () => {
          if (b.dataset.act === "delete") await Store.deleteMessage(m.id); else await Store.setMessageRead(m.id, !m.is_read);
          await showMessages();
        });
      }));
    } catch (e) { panel.innerHTML = `<p class="error">${esc(e.message)}</p>`; fail(e); }
  }

  /* ---------- navigation ---------- */
  function renderTabs() {
    $("tabs").innerHTML = TABS.map((t) => `<button type="button" data-tab="${t}" ${t === current ? 'aria-current="page"' : ""}>${tabLabel(t)}${t === "messages" && unread ? `<span class="count">${unread}</span>` : ""}</button>`).join("");
  }
  function show(tab) {
    current = tab; dirty = false; renderTabs();
    const active = $("tabs").querySelector('[aria-current="page"]');
    $("tabs").scrollLeft = active.offsetLeft - $("tabs").offsetLeft - 20;
    if (PAGES[tab]) showPage(tab); else if (LISTS[tab]) showList(tab); else showMessages();
  }
  $("tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b && leaveOk()) show(b.dataset.tab); });
  addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- login ---------- */
  function showLogin() {
    dirty = false; panel.innerHTML = "";
    $("appView").hidden = true; $("logoutBtn").hidden = true; $("loginView").hidden = false;
  }
  async function enter() {
    await reload();
    try { unread = (await Store.listMessages()).filter((m) => !m.is_read).length; } catch (e) { console.error(e); }
    $("loginView").hidden = true; $("appView").hidden = false; $("logoutBtn").hidden = !Store.live;
    show(current);
  }
  async function logout() { await Store.logout(); showLogin(); }
  $("loginView").addEventListener("submit", (e) => {
    e.preventDefault();
    const err = $("loginError"); err.hidden = true;
    busy($("loginBtn"), async () => {
      try {
        await Store.login($("email").value.trim(), $("password").value);
        $("password").value = "";
        await enter();
      } catch (ex) { err.textContent = ex.message; err.hidden = false; }
    });
  });
  $("logoutBtn").addEventListener("click", () => { if (leaveOk()) busy(null, logout); });

  // logs out after 30 minutes without activity
  let lastActive = Date.now();
  ["click", "keydown", "pointermove", "touchstart"].forEach((ev) => addEventListener(ev, () => { lastActive = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (Store.live && !$("appView").hidden && Date.now() - lastActive > 30 * 60 * 1000) logout().then(() => toast("Logged out after 30 minutes without activity.", true));
  }, 60000);

  $("themeBtn").addEventListener("click", () => {
    const r = document.documentElement, t = r.dataset.theme === "dark" ? "light" : "dark";
    r.dataset.theme = t;
    try { localStorage.setItem("pf_theme", t); } catch (e) { /* ignore */ }
  });

  (async () => {
    if (!Store.live) {
      const b = $("banner"); b.hidden = false;
      b.textContent = Store.configError || "Preview mode: changes are saved only in this browser. Connect Supabase (see README) to put your content online.";
      b.classList.toggle("bad", Boolean(Store.configError));
    }
    try { if (await Store.restore()) await enter(); else showLogin(); }
    catch (e) { showLogin(); fail(e); }
  })();
})();
