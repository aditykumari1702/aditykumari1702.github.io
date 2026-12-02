/* Data layer.
   config.js bhara hai  -> Supabase (live)
   config.js khali hai  -> localStorage (preview mode) */
(() => {
  "use strict";
  const cfg = window.PORTFOLIO_CONFIG || {};
  const BASE = String(cfg.SUPABASE_URL || "").trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const KEY = String(cfg.SUPABASE_KEY || "").trim();

  function isSecretKey(k) {
    if (k.startsWith("sb_secret_")) return true;
    try { return JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; }
    catch (e) { return false; }
  }
  let configError = "";
  if (KEY && isSecretKey(KEY)) configError = "config.js mein SECRET key hai. Use turant hatao, Supabase mein nayi key banao, aur sirf publishable (public) key daalo.";
  else if (Boolean(BASE) !== Boolean(KEY)) configError = "config.js mein SUPABASE_URL aur SUPABASE_KEY dono bharne zaroori hain.";
  const live = Boolean(BASE && KEY) && !configError;

  const MB = 1024 * 1024;
  const byOrder = (a, b) => (a.sort_order - b.sort_order) || String(a.created_at).localeCompare(String(b.created_at));

  /* ---------- images are resized in the browser before upload ---------- */
  async function shrink(file, max) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.85));
    if (!blob || blob.size >= file.size) return file;
    const ext = blob.type.split("/")[1];
    return new File([blob], file.name.replace(/\.\w+$/, "") + "." + ext, { type: blob.type });
  }

  /* =============== preview mode =============== */
  function localStore() {
    const LS = "pf_preview_v1";
    const empty = () => ({ settings: {}, items: [], messages: [] });
    const read = () => {
      try { return { ...empty(), ...JSON.parse(localStorage.getItem(LS) || "{}") }; } catch (e) { return empty(); }
    };
    const write = (d) => {
      try { localStorage.setItem(LS, JSON.stringify(d)); }
      catch (e) { throw new Error("Browser storage is full or blocked. Use smaller files, or connect Supabase."); }
    };
    const change = async (fn) => { const d = read(); const out = fn(d); write(d); return out; };
    const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    const find = (list, id) => { const r = list.find((x) => x.id === id); if (!r) throw new Error("This entry no longer exists. Refresh the page."); return r; };
    return {
      async getSite() { const d = read(); return { settings: d.settings, items: d.items.filter((i) => i.published).sort(byOrder) }; },
      async getAll() { const d = read(); return { settings: d.settings, items: d.items.sort(byOrder) }; },
      async restore() { return true; }, async login() {}, async logout() {},
      async changePassword() { throw new Error("Passwords work only after Supabase is connected."); },
      saveSettings: (patch) => change((d) => { Object.assign(d.settings, patch); }),
      addItem: (item) => change((d) => { d.items.push({ ...item, id: uid(), created_at: new Date().toISOString() }); }),
      updateItem: (id, patch) => change((d) => { Object.assign(find(d.items, id), patch); }),
      deleteItem: (id) => change((d) => { d.items = d.items.filter((i) => i.id !== id); }),
      sendMessage: (m) => change((d) => { d.messages.unshift({ ...m, id: uid(), is_read: false, created_at: new Date().toISOString() }); }),
      async listMessages() { return read().messages; },
      setMessageRead: (id, v) => change((d) => { find(d.messages, id).is_read = v; }),
      deleteMessage: (id) => change((d) => { d.messages = d.messages.filter((m) => m.id !== id); }),
      async upload(file) {
        if (file.size > 12 * MB) throw new Error("File is too big.");
        file = await shrink(file, 900);
        if (file.size > 1.5 * MB) throw new Error("Preview mode allows files up to 1.5 MB. Connect Supabase for larger files.");
        return new Promise((res, rej) => {
          const fr = new FileReader();
          fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error("Could not read the file."));
          fr.readAsDataURL(file);
        });
      },
    };
  }

  /* =============== Supabase (plain REST, no library) =============== */
  function liveStore() {
    const SKEY = "pf_admin_session";
    let session = null;
    const keep = (s) => {
      session = s ? {
        access_token: s.access_token, refresh_token: s.refresh_token,
        expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600),
      } : null;
      try { session ? sessionStorage.setItem(SKEY, JSON.stringify(session)) : sessionStorage.removeItem(SKEY); } catch (e) { /* ignore */ }
    };
    async function request(path, { method = "GET", body, headers = {}, raw } = {}) {
      const res = await fetch(BASE + path, {
        method, cache: "no-store",
        body: raw || (body === undefined ? undefined : JSON.stringify(body)),
        headers: { apikey: KEY, ...(raw ? {} : { "Content-Type": "application/json" }), ...headers },
      });
      const text = await res.text();
      let json = null; try { json = text ? JSON.parse(text) : null; } catch (e) { /* not json */ }
      if (!res.ok) {
        const err = new Error((json && (json.error_description || json.msg || json.message || json.error)) || `Request failed (${res.status})`);
        err.status = res.status; throw err;
      }
      return json;
    }
    async function authHeader() {
      if (!session) throw new Error("Please log in again.");
      if (session.expires_at - 60 < Date.now() / 1000) {
        try { keep(await request("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: session.refresh_token } })); }
        catch (e) { if (e.status >= 400 && e.status < 500) keep(null); throw new Error("Session expired. Please log in again."); }
      }
      return { Authorization: `Bearer ${session.access_token}` };
    }
    const admin = async (path, opts = {}) => request(path, { ...opts, headers: { ...(await authHeader()), ...(opts.headers || {}) } });
    // asks for the changed rows back, so a blocked write never looks like a success
    async function write(path, method, body) {
      const rows = await admin(`/rest/v1/${path}`, { method, body, headers: { Prefer: "return=representation" } });
      if (!rows || !rows.length) throw new Error("Nothing was changed. Check that this account is an admin.");
      return rows;
    }
    const id = (v) => encodeURIComponent(v);
    const ITEMS = "/rest/v1/items?select=*&order=sort_order.asc,created_at.asc";
    const SETTINGS = "/rest/v1/settings?select=data&id=eq.1";

    async function checkAdmin() {
      if ((await admin("/rest/v1/rpc/is_admin", { method: "POST", body: {} })) !== true) {
        await api.logout(); throw new Error("This account is not an admin. Run the last step of setup.sql with this email.");
      }
    }
    const api = {
      async getSite() {
        const [s, items] = await Promise.all([request(SETTINGS), request(`${ITEMS}&published=is.true`)]);
        return { settings: (s[0] && s[0].data) || {}, items };
      },
      async getAll() {
        const [s, items] = await Promise.all([admin(SETTINGS), admin(ITEMS)]);
        return { settings: (s[0] && s[0].data) || {}, items };
      },
      async restore() {
        try { session = JSON.parse(sessionStorage.getItem(SKEY) || "null"); } catch (e) { session = null; }
        if (!session) return false;
        try { await checkAdmin(); return true; } catch (e) { keep(null); return false; }
      },
      async login(email, password) {
        keep(await request("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } }));
        await checkAdmin();
      },
      async logout() {
        try { if (session) await request("/auth/v1/logout?scope=local", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } }); } catch (e) { /* ignore */ }
        keep(null);
      },
      async changePassword(password) { await admin("/auth/v1/user", { method: "PUT", body: { password } }); },
      async saveSettings(patch) {
        const s = await admin(SETTINGS);
        await write("settings?id=eq.1", "PATCH", { data: { ...((s[0] && s[0].data) || {}), ...patch }, updated_at: new Date().toISOString() });
      },
      async addItem(item) { await write("items", "POST", item); },
      async updateItem(i, patch) { await write(`items?id=eq.${id(i)}`, "PATCH", patch); },
      async deleteItem(i) { await write(`items?id=eq.${id(i)}`, "DELETE"); },
      async sendMessage(m) {
        await request("/rest/v1/messages", { method: "POST", body: m, headers: { Prefer: "return=minimal" } });
      },
      async listMessages() { return admin("/rest/v1/messages?select=*&order=created_at.desc&limit=500"); },
      async setMessageRead(i, v) { await write(`messages?id=eq.${id(i)}`, "PATCH", { is_read: v }); },
      async deleteMessage(i) { await write(`messages?id=eq.${id(i)}`, "DELETE"); },
      async upload(file, folder) {
        if (file.size > 12 * MB) throw new Error("File is too big (max 5 MB).");
        file = await shrink(file, 1600);
        if (file.size > 5 * MB) throw new Error("File is bigger than 5 MB. Please use a smaller file.");
        const path = `${folder}/${crypto.randomUUID()}.${(file.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "").slice(0, 5).toLowerCase()}`;
        await admin(`/storage/v1/object/media/${path}`, { method: "POST", raw: file, headers: { "Content-Type": file.type } });
        return `${BASE}/storage/v1/object/public/media/${path}`;
      },
    };
    return api;
  }

  window.Store = { live, configError, ...(live ? liveStore() : localStore()) };
})();
