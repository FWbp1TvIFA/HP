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
  let st = "", err = "", ai = null, host = null, shadow = null, pane = "chat", unlisten = null, loading = null, F = null;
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
      F = { FS, db, auth, css: L.css || "" };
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
    if (pane === "chat") { box.innerHTML = xsWrap(ai.html()); if (!ai.on) unlisten = ai.listen(); ai.bind(shadow.getElementById("hcc")); xsBind(); }
    else if (pane === "notes") { box.innerHTML = ai.notes.html(); ai.notes.bind(box); }
    else if (pane === "tune" && ai.tune) { box.innerHTML = ai.tune.html(); ai.tune.bind(box); }   // which AI runs Chat (Old, 2026-12-17)
    else { box.innerHTML = `<div id="hck"></div>`; ai.settingsMount(shadow.getElementById("hck")); }   // the shared keys: names, last 4 letters, models
  }
  /* The Sheet beside Exc list, the same as on the site (List | Both | Sheet), but Happy Home's own workbook
     (Old, 19 Dec 2026: "Same format, not the same folder, because I don't want to mix data"): saved in the site's
     Firestore under this app's own chat pass (xsheet/hh-...), never the site's sheet. The sheet code is the site's
     (/vendor/xsheet). It sits in the page itself (slotted into the chat's layout), because the spreadsheet looks for
     its parts in the page. */
  const XS = "https://ilovefreeconverter.web.app/vendor/xsheet/";
  const XS_VIEWS = [["chat", "List"], ["both", "Both"], ["sheet", "Sheet"]];
  let xsView = (() => { try { return localStorage.getItem("hh-xs-view") || "both"; } catch (e) { return "both"; } })();
  let xsBox = null, xsP = null;
  function xsWrap(chat) {
    const v = XS_VIEWS.some(([k]) => k === xsView) ? xsView : "both";
    return `<div class="xsplit xs-${v}"><div class="seg hmodes xsp-seg" role="tablist" aria-label="Show">${XS_VIEWS.map(([k, l]) =>
      `<button role="tab" data-xsv="${k}" class="${v === k ? "on" : ""}" aria-selected="${v === k}">${l}</button>`).join("")}</div>
      <div class="xsp"><div class="xsp-chat" id="hcc">${chat}</div><div class="xsp-sheet"><slot name="xs"><p class="muted xsp-wait">Loading sheet…</p></slot></div></div></div>`;
  }
  function xsBind() {
    shadow.querySelectorAll("[data-xsv]").forEach(b => (b.onclick = () => { xsView = b.dataset.xsv; try { localStorage.setItem("hh-xs-view", xsView); } catch (e) {} paint(); }));
    if (xsView === "chat") return;
    xsLoad().then(() => { if (xsBox && !xsBox.isConnected) host.appendChild(xsBox); dispatchEvent(new Event("resize")); }, e => {
      xsP = null; const w = shadow.querySelector(".xsp-wait"); if (w) w.innerHTML = `<span class="err">Couldn't open the sheet: ${esc((e && e.message) || String(e))}</span>`; });
  }
  // the site's look for the sheet's bar and buttons, kept inside .hhxs so Happy Home's own look is untouched
  function scopeCss(css) {
    const sheet = new CSSStyleSheet(); try { sheet.replaceSync(css); } catch (e) { return ""; }
    const split = t => { const out = []; let d = 0, cur = ""; for (const ch of t) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && !d) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map(x => x.trim()).filter(Boolean); };
    const one = s => /^:host\b/.test(s) ? s.replace(/^:host(\([^)]*\))?/, ".hhxs") : ":where(.hhxs) " + s;
    const walk = rules => [...rules].map(r => r.selectorText != null ? `${split(r.selectorText).map(one).join(", ")} { ${r.style.cssText} }`
      : r.media ? `@media ${r.media.mediaText} { ${walk(r.cssRules)} }` : "").join("\n");
    return walk(sheet.cssRules);
  }
  function xsLoad() {
    return xsP ||= (async () => {
      const { FS, db, auth } = F, uid = auth.currentUser.uid, dref = FS.doc(db, "xsheet", uid), key = "hh-xs-" + uid;
      // the site's rules first, then the spreadsheet's own (the same order as on the site)
      if (!document.querySelector("style[data-hhxs]")) { const s = document.createElement("style"); s.dataset.hhxs = 1;
        s.textContent = scopeCss(F.css) + "\n.hhxs { display: flex; flex: 1; min-width: 0; min-height: 0; height: 100%; font-family: inherit; }"; document.head.appendChild(s); }
      if (!document.querySelector("link[data-hhxs]")) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = XS + "xsheet.css"; l.dataset.hhxs = 1; document.head.appendChild(l); }
      const [m, snap] = await Promise.all([import(XS + "xsheet.js"), FS.getDoc(dref).catch(() => null)]);
      let local = ""; try { local = localStorage.getItem(key) || ""; } catch (e) {}
      const remote = snap && snap.exists() ? snap.data() : null, lt = +(local.match(/^(\d+)\|/) || [])[1] || 0;
      const initial = remote && remote.updatedAt >= lt ? remote.data : local.replace(/^\d+\|/, "") || (remote && remote.data) || "";
      xsBox = document.createElement("div"); xsBox.slot = "xs"; xsBox.className = "hhxs";
      const inner = document.createElement("div"); xsBox.appendChild(inner); host.appendChild(xsBox);
      const sh = m.mountSheet(inner, { initial,
        save: data => { const at = Date.now(); try { localStorage.setItem(key, at + "|" + data); } catch (e) {}
          if (data.length > 900000) { toast("The sheet is too big to keep online (900 kB). It's kept on this device; download it as .xlsx."); return; }
          FS.setDoc(dref, { uid, data, updatedAt: at }).catch(e => toast("Sheet not saved: " + ((e && e.message) || e))); },
        // saved files (File > Save As / Open, folder tree, Relationships): Happy Home's own, xsheet/<hh uid>/books
        books: (() => { const col = FS.collection(db, "xsheet", uid, "books"); return {
          list: async () => (await FS.getDocs(col)).docs.map(d => Object.assign({ id: d.id }, d.data())),
          get: async id => { const s = await FS.getDoc(FS.doc(col, id)); return s.exists() ? Object.assign({ id }, s.data()) : null; },
          put: async (id, b) => { const r = id ? FS.doc(col, id) : FS.doc(col);
            if (b.data.length > 900000) throw new Error("too big to keep online (900 kB); download it as .xlsx");
            await FS.setDoc(r, { name: String(b.name).slice(0, 120), folder: String(b.folder || "").slice(0, 300), data: b.data, updatedAt: Date.now() }); return r.id; },
          del: id => FS.deleteDoc(FS.doc(col, id)) }; })() });
      // K / C's changes to this sheet (the chat's server writes them; applied once here, then deleted)
      const seen = new Set();
      FS.onSnapshot(FS.query(FS.collection(db, "xsheet", uid, "ops"), FS.orderBy("at", "asc")), s => {
        for (const d of s.docs) { if (seen.has(d.id)) continue; seen.add(d.id);
          try { sh.apply(d.data()); } catch (e) { console.warn(e); }
          FS.deleteDoc(d.ref).catch(() => {}); }
      }, () => {});
    })();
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
        shadow.innerHTML = `<style>.hcseg{display:flex;gap:4px;margin:0 0 10px}.hcseg button{flex:none;margin:0}.hcseg button.on{background:var(--accent);color:var(--accent-ink);border-color:transparent}
          .xsplit .xsp{height:calc(100dvh - 230px)} @media (max-width:760px){.xsplit.xs-both .xsp,.xsplit .xsp{height:calc(100dvh - 290px)}} .xsp-sheet ::slotted(.hhxs){flex:1}</style>
          <div class="hcseg"><button class="ghost sm on" data-pane="chat">Exc list</button><button class="ghost sm" data-pane="notes">Notes</button><button class="ghost sm" data-pane="tune">Tune</button><button class="ghost sm" data-pane="keys">AI keys</button></div><div id="hc"></div>`;
        shadow.querySelectorAll("[data-pane]").forEach(b => (b.onclick = () => { if (pane !== b.dataset.pane) { pane = b.dataset.pane; paint(); } }));
      }
      el.appendChild(host);
      // wide like the site while Chat is open, so the list and the sheet sit side by side on a PC
      if (!document.getElementById("hhwide")) { const w = document.createElement("style"); w.id = "hhwide"; w.textContent = "body.hh-wide .wrap{max-width:1400px}"; document.head.appendChild(w); }
      document.body.classList.add("hh-wide");
      if (st === "ok") paint(); else if (st !== "loading") open();
    },
    off() { document.body.classList.remove("hh-wide"); if (unlisten) { try { unlisten(); } catch (e) {} unlisten = null; } },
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
