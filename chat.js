/* Chat: Kimi, Claude and the other AIs, the same chat window, keys, models and chats as Dad's own site
   (asked for on 16 Dec 2026: "copy the current chat (chat window) and api keys and all setting in this to piano app,
   so the chat look the same").
   Nothing secret is in this app. The chat's address ("Chat home") is kept in the family's settings, which only the
   family can read, and only the person who made the family sees the Chat tile. Opening Chat sends this account's own
   Happy Home sign-in to that address; it answers only for an account with two-step sign-in that was allowed there, with
   a short chat pass, the chat's code and its look. Keys can be added or changed here too, but are never sent back to
   any browser.
   The chat is drawn inside its own shadow root, so it looks exactly like the original and the app's look stays apart. */
(function () {
  "use strict";
  const K = window.HHK; if (!K) return;
  const { S, ST, esc, toast } = K;
  const FB = "https://www.gstatic.com/firebasejs/11.0.2/";
  const HOME_RE = /^https:\/\/[a-z0-9-]+\.cloudfunctions\.net\/hhLink$|^https:\/\/hhlink-[a-z0-9-]+\.a\.run\.app$/;
  // built in, so nothing has to be pasted (Old, 16 Dec 2026: "can't find it"); Settings > Chat home can still point elsewhere
  const HOME = "https://australia-southeast1-melomancecivil-7nhir.cloudfunctions.net/hhLink";
  const home = () => { const h = ST.mode === "cloud" && ST.phase === "ready" ? (S().settings || {}).chatHome : ""; return typeof h === "string" && HOME_RE.test(h) ? h : HOME; };
  // every signed-in account sees it (Old, 16 Dec 2026: "Whete a chat?"); the chat's server decides who gets in and says why
  const mine = () => ST.mode === "cloud" && ST.phase === "ready" && !!ST.me.uid;
  const clean = v => { v = String(v || "").trim().replace(/[?#].*$/, "").replace(/\/+$/, ""); if (!v) return ""; if (!/^https:\/\//.test(v)) v = "https://" + v.replace(/^[a-z]+:\/*/i, ""); return HOME_RE.test(v) ? v : null; };

  // one host element for the life of the page: the chat is drawn once and moved back in when Chat is opened again
  let st = "", err = "", ai = null, host = null, shadow = null, pane = "chat", unlisten = null, loading = null;
  const shown = () => location.hash.replace("#", "") === "chat" && !!host && host.isConnected;

  async function link() {
    const u = ST.auth && ST.auth.currentUser; if (!u) throw new Error("Sign in first.");
    const idToken = await u.getIdToken(true);
    const r = await fetch(home(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ data: { idToken } }), credentials: "omit", cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error((j.error && j.error.message) || "The chat didn't answer (" + r.status + ").");
    return j.result;
  }
  function load() {
    return loading ||= (async () => {
      const L = await link();
      const [A, AU, FS, FN] = await Promise.all(["firebase-app.js", "firebase-auth.js", "firebase-firestore.js", "firebase-functions.js"].map(f => import(FB + f)));
      const app = A.getApps().find(a => a.name === "hhchat") || A.initializeApp(L.config, "hhchat");
      const auth = AU.initializeAuth ? (() => { try { return AU.initializeAuth(app, { persistence: AU.inMemoryPersistence }); } catch (e) { return AU.getAuth(app); } })() : AU.getAuth(app);
      await AU.signInWithCustomToken(auth, L.token);   // the pass only lives in this page's memory
      const db = FS.getFirestore(app), fns = FN.getFunctions(app, "australia-southeast1");
      const m = await import(URL.createObjectURL(new Blob([L.code], { type: "text/javascript" })));
      ai = await m.aiTab({ hh: true, cssRoot: shadow, db, fb: FB, esc, toast,
        call: (n, d) => FN.httpsCallable(fns, n)(d).then(r => r.data),
        callLong: (n, d) => FN.httpsCallable(fns, n, { timeout: 3600e3 })(d).then(r => r.data),
        errText: e => String((e && e.message) || e || "Something went wrong.").replace(/^Firebase: |\s*\(.*\)\.?$/g, ""),
        shown, openSettings: () => { pane = "keys"; paint(); },   // the same AI settings as the site, here
        bottom: () => { const n = document.querySelector("nav.tabs"); return n && !n.hidden ? n.getBoundingClientRect().height : 0; } });
      return { css: L.css || "" };
    })().catch(e => { loading = null; throw e; });
  }

  function paint() {
    if (!shadow) return;
    const box = shadow.getElementById("hc");
    if (st !== "ok") { box.innerHTML = `<div class="card"><p class="muted">${st === "fail" ? `<span class="err">${esc(err)}</span>` : "Opening the chat…"}</p>${st === "fail" ? `<button class="ghost sm" id="hcre">Try again</button>` : ""}</div>`;
      const re = shadow.getElementById("hcre"); if (re) re.onclick = () => { st = ""; open(); }; return; }
    shadow.querySelectorAll("[data-pane]").forEach(b => b.classList.toggle("on", b.dataset.pane === pane));
    if (pane === "chat") { box.innerHTML = ai.html(); if (!ai.on) unlisten = ai.listen(); ai.bind(box); }
    else if (pane === "notes") { box.innerHTML = ai.notes.html(); ai.notes.bind(box); }
    else if (pane === "tune" && ai.tune) { box.innerHTML = ai.tune.html(); ai.tune.bind(box); }   // which AI runs Chat (Old, 2026-12-17)
    else { box.innerHTML = `<div id="hck"></div>`; ai.settingsMount(shadow.getElementById("hck")); }   // the shared keys: names, last 4 letters, models
  }
  function open() {
    st = "loading"; paint();
    load().then(({ css }) => {
      const s = document.createElement("style"); s.textContent = css; shadow.prepend(s);
      st = "ok"; paint();
    }, e => { st = "fail"; err = e.message || String(e); paint(); });
  }

  window.HHChat = {
    can: () => mine() && !!home(),
    mount(el) {
      if (!host) {
        host = document.createElement("div"); shadow = host.attachShadow({ mode: "open" });
        shadow.innerHTML = `<style>.hcseg{display:flex;gap:4px;margin:0 0 10px}.hcseg button{flex:none;margin:0}.hcseg button.on{background:var(--accent);color:var(--accent-ink);border-color:transparent}</style>
          <div class="hcseg"><button class="ghost sm on" data-pane="chat">Exc list</button><button class="ghost sm" data-pane="notes">Notes</button><button class="ghost sm" data-pane="tune">Tune</button><button class="ghost sm" data-pane="keys">AI keys</button></div><div id="hc"></div>`;
        shadow.querySelectorAll("[data-pane]").forEach(b => (b.onclick = () => { if (pane !== b.dataset.pane) { pane = b.dataset.pane; paint(); } }));
      }
      el.appendChild(host);
      if (st === "ok") paint(); else if (st !== "loading") open();
    },
    off() { if (unlisten) { try { unlisten(); } catch (e) {} unlisten = null; } },
    // Settings (only for the person who made the family): where the chat lives
    settingsHtml: () => mine() ? `<div class="label" style="margin-top:6px">Chat home</div><div class="sub">Chat is on the Today page and in More. Leave this empty to use the built-in address.</div>
      <div class="row" style="gap:8px"><input id="s_ch" class="grow" value="${esc((S().settings || {}).chatHome || "")}" placeholder="Chat address" aria-label="Chat address" autocomplete="off" autocapitalize="none" spellcheck="false" inputmode="url" style="min-width:0;border:0;background:var(--sunk);border-radius:10px;padding:9px 12px"><button class="ghost" type="button" id="s_chs">Save</button></div>` : "",
    settingsBind(sh, done) {
      const b = sh.querySelector("#s_chs"); if (!b) return;
      b.onclick = () => { const v = clean(sh.querySelector("#s_ch").value);
        if (v === null) { toast("That isn't a chat address."); return; }
        if (v === ((S().settings || {}).chatHome || "")) { done(); return; }
        ST.setSettings({ chatHome: v }); loading = null; st = ""; done(); toast(v ? "Chat home saved. Chat is in More." : "Chat home cleared"); };
    },
  };
})();
