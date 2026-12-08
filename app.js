const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const VIEWS = ["week", "short", "long", "keywords", "accounts", "results", "saved", "settings"], EXPLORE = ["short", "long", "keywords"], NAV = [["week", "This week"], ["explore", "Explore"], ["results", "My posts"], ["saved", "Saved"]];
const NAMES = { short: "Short form", long: "Long form" };
const RANGES = [[1, "Today"], [7, "Last week"], [14, "Last 2 weeks"], [30, "Last 30 days"], [60, "Last 60 days"], [90, "Last 90 days"]], rangeName = (d) => RANGES.find(([k]) => k === d)?.[1] ?? `Last ${d} days`;
// Icons for the phone's tab bar.
const ICONS = { week: '<rect x="3.500" y="5" width="17" height="15.500" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4M8.500 15l2.500 2.200 4.500-4.200"/>', explore: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', accounts: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .8 3.200 2.700 3.500 5.500"/>', results: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>', saved: '<path d="M6.500 3.500h11v17L12 16.500l-5.500 4z"/>', settings: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.700"/><circle cx="8" cy="17" r="2.700"/>', out: '<path d="M14 4H6.500A1.500 1.500 0 0 0 5 5.500v13A1.500 1.500 0 0 0 6.500 20H14M10 12h10M16.500 8.500 20 12l-3.500 3.500"/>' };
const icon = (v) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[v]}</svg>`;
// An invite link carries its code after the #, which a browser never sends on. It's taken out of the address at once.
const inviteIn = (t) => /(?:#join=|^)([\w-]{43})\s*$/.exec(t.trim())?.[1] ?? "";
let invite = inviteIn(location.hash); if (invite) history.replaceState(null, "", location.pathname + location.search);
let S, range = 0, loaded = 0, chose = false, view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "week", timer, tab = "topics", format = "short", current = localStorage.getItem("slate-channel") ?? "";
const { remote: REMOTE, server } = window.SLATE;
const filter = { q: "", times: "3", theme: "", sort: "score" };

async function call(path, body) {
  if (REMOTE && !server) throw new Error("This page isn't connected to your Mac yet.");
  const token = REMOTE && localStorage.getItem("slate-login"), headers = { ...(body && { "content-type": "application/json" }), ...(token && { authorization: `Bearer ${token}` }) };
  const down = () => { throw new Error(REMOTE ? "Can't reach your Mac. Check that it's awake, online and running Slate." : "Slate isn't running. Start it again, then reload."); };
  const r = await fetch(`${server}/api${path}?${new URLSearchParams({ ...(current && { channel: current }), ...(range && path === "/state" && { days: range }) })}`, { headers, ...(body && { method: "POST", body: JSON.stringify(body) }) }).catch(down);
  const data = await r.json().catch(down);
  if (r.status === 401) { localStorage.removeItem("slate-login"); signIn("login"); }
  if (!r.ok) throw new Error(data.error); return data;
}
// Away from the Mac, nothing loads until someone logs in. New people come in with an invite.
const field = (id, label, more) => `<label><span>${label}</span><input class="wide" id="${id}" ${more}></label>`;
const PASS = 'type="password" required minlength="12" maxlength="200" autocomplete="new-password" placeholder="At least 12 characters"';
async function signIn(mode = invite ? "join" : "login", said = "") {
  clearTimeout(timer); S = undefined; if ($("#dialog").open) $("#dialog").close();
  $("#nav").innerHTML = ""; $("#channel").innerHTML = ""; $("#run").hidden = true; $("#me").hidden = true; $("#status").hidden = true; document.body.classList.remove("busy");
  let guest = { name: "", email: "", reset: false };
  if (mode === "join" && invite) try { guest = await call("/invited", { invite }); } catch (e) { if (/invite/.test(e.message)) invite = ""; said = e.message; }
  const name = `<h1><span class="logo big" role="img" aria-label="Slate"><i>S</i><i>l</i><i>a</i><i>t</i><i>e</i></span></h1>`, email = (v = "") => field("em", "Email", `type="email" required maxlength="200" autocomplete="username" value="${esc(v)}"`), tabs = toggle([["login", "Log in"], ["join", "Create account"]], mode);
  $("#main").innerHTML = `<form class="login">${name}${guest.reset ? `<p class="soft">Choose a new password for ${esc(guest.email)}.</p><input hidden autocomplete="username" value="${esc(guest.email)}">${field("pw", "New password", PASS)}<button class="main">Save and log in</button>`
    : mode === "login" ? `<p class="soft">Find out what's breaking out in your niche.</p>${tabs}${email()}${field("pw", "Password", 'type="password" required maxlength="200" autocomplete="current-password"')}<button class="main">Log in</button><p class="soft small">Forgot your password? Ask the person who invited you for a new link.</p>`
    : `<p class="soft">Find out what's breaking out in your niche.</p>${tabs}${said ? `<p class="said">${esc(said)}</p>` : ""}${invite ? "" : field("inv", "Invite link", 'required maxlength="300" autocomplete="off" placeholder="Paste the link you were sent"')}${field("nm", "Your name", `required maxlength="60" autocomplete="name" value="${esc(guest.name)}"`)}${email()}${field("pw", "Password", PASS)}<button class="main">Create account</button><p class="soft small">Your research is private to your account. It's kept on the computer that runs Slate, and the person who invited you can remove your account.</p>`}</form>`;
  $$(".login [data-t]").forEach((b) => (b.onclick = () => signIn(b.dataset.t)));
  $(".login").onsubmit = guard(async (e) => {
    e.preventDefault(); const password = $("#pw").value; let got;
    if (mode === "login") got = await call("/login", { email: $("#em").value, password });
    else { const code = invite || inviteIn($("#inv").value); if (!code) throw new Error("That isn't an invite link. Copy the whole link you were sent."); got = await call("/join", { invite: code, password, ...(!guest.reset && { name: $("#nm").value, email: $("#em").value }) }); invite = ""; }
    localStorage.setItem("slate-login", got.token); localStorage.removeItem("slate-channel"); current = ""; view = "week"; note.hidden = true; await refresh();
  });
}
// Every box opens in #dialog. Behind it is #veil, the dark area: tapping that closes the box, unless it would lose something typed or a suggestion that used searches.
{
  const shade = $("#shade"), box = $("#dialog");
  Object.defineProperties(box, { open: { get: () => shade.open }, close: { value: () => shade.close() }, showModal: { value: () => { shade.showModal(); ($("input:not([readonly])", box) ?? box).focus(); } } });
  $("#veil").onclick = () => { if ($("#g-no") || $$("input,textarea", box).some((x) => x.value !== x.defaultValue)) toast("Tap Cancel to close this, so you don't lose it by accident."); else box.close(); };
}
// Kept by name, because a form that opens while a message is showing inside it would otherwise throw the message box away.
const note = $("#toast");
function toast(t, undo) { ($("#dialog").open ? $("#dialog") : document.body).append(note); note.textContent = t; note.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { note.hidden = true; document.body.append(note); }, undo ? 8000 : 5000);
  if (!undo) return;
  const b = document.createElement("button"), from = current; b.textContent = "Undo"; note.append(b);
  b.onclick = guard(async () => { if (current !== from) throw new Error("Switch back to that channel first."); await call("/undo", { undo }); note.hidden = true; const y = scrollY; await refresh(); scrollTo(0, y); });
}
const guard = (fn) => async (e) => { const b = e?.submitter ?? (e?.currentTarget?.tagName === "BUTTON" ? e.currentTarget : null); if (b) b.disabled = true; try { await fn(e); } catch (err) { toast(err.message); } finally { if (b?.isConnected) b.disabled = b.id === "run" && Boolean(S?.job.running); } };
const short = (n) => n === null || n === undefined ? "n/a" : new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const times = (t) => t === null || t === undefined ? `<span class="soft" title="Too few recent videos to compare">n/a</span>` : `<span class="${t >= 3 ? "up" : ""}">${t >= 10 ? Math.round(t) : t.toFixed(1)}×</span>`;
const ago = (d) => { const n = Math.floor((Date.now() - new Date(d)) / 864e5); return n < 1 ? "today" : n === 1 ? "yesterday" : `${n} days ago`; };
const link = (v) => `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener noreferrer">${esc(v.title)}</a>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const isSaved = (id) => S.saved.some((s) => s.videoId === id);
const hasTopic = (name, kind = view) => S.saved.some((s) => !s.videoId && s.status !== "made" && s.theme === name && (s.format ?? "short") === kind);
const saveBtn = (v) => `<button data-save="${esc(v.id)}" ${isSaved(v.id) ? "disabled" : ""}>${isSaved(v.id) ? "Saved" : "Save"}</button>`;

// Shows that something is happening, what it is and how far along. `stages` are [name, where it starts], from 0 to 1.
const FIND = [["Search YouTube", 0], ["Check each channel", 0.4]], RUN = [["Search YouTube", 0], ["Read views and comments", 0.55], ["Compare with each channel's usual", 0.6]];
const working = (title, note, stages) => `<div class="working" role="status"><h2><i class="spin"></i>${title}</h2><progress max="1"></progress><p class="doing"></p><ul>${stages.map(([name]) => `<li><i></i>${name}</li>`).join("")}</ul><p class="soft small">${note}</p></div>`;
function advance(el, stages, now) {
  if (!el) return;
  $("progress", el).value = Math.max(0.03, now.done); $(".doing", el).textContent = now.text;
  const at = stages.filter(([, from]) => now.done >= from).length - 1; $$("li", el).forEach((li, i) => { li.className = i < at ? "did" : i === at ? "now" : ""; });
}
async function load() {
  const was = S?.job.running; S = await call("/state"); loaded = Date.now(); current = S.id; chrome(); clearTimeout(timer);
  advance($("#main .working"), RUN, S.job); if (S.job.running) timer = setTimeout(follow, 1500); else if (was) { range = 0; S = await call("/state"); if (view !== "settings") render(); chrome(); toast(S.job.error || (S.job.profile === S.id ? `Research finished. ${plural(S.videos.filter((v) => v.breakout).length, "breakout video")} found.` : `Research finished for ${S.job.name}.`)); }
}
// A phone often loses its connection for a moment, so a missed check on the research is tried again.
async function follow() { try { await load(); } catch (e) { if (S) timer = setTimeout(follow, 5000); else toast(e.message); } }
async function refresh() { await load(); render(); }
function chrome() {
  $("#channel").innerHTML = `<button id="pick" aria-haspopup="dialog" title="Switch channel"><span>${esc(S.channel)}</span></button>`; $("#pick").onclick = menu;
  const me = $("#me"); me.hidden = false; me.textContent = initial(S.me.name || S.me.email || S.channel); me.onclick = menu;
  document.body.classList.toggle("busy", S.job.running); $("#run").hidden = false; $("#run").disabled = S.job.running; $("#run").innerHTML = S.job.running ? `<b class="spin"></b>Researching` : "Run<i> research</i>";
  const todo = S.saved.filter((s) => s.status !== "made").length; $("#nav").innerHTML = NAV.map(([v, label]) => `<button data-v="${v}" ${v === view || (v === "explore" && EXPLORE.includes(view)) ? 'aria-current="page"' : ""}>${icon(v)}<span>${label}</span>${v === "saved" && todo ? ` <b class="count">${todo}</b>` : ""}</button>`).join("");
  $$("#nav button").forEach((b) => (b.onclick = () => go(b.dataset.v === "explore" ? format : b.dataset.v)));
  const st = $("#status"), p = S.lastRun?.problems ?? []; st.hidden = !(S.job.running || ((S.job.error || p.length) && (view === "week" || EXPLORE.includes(view)))); st.className = S.job.running ? "" : "note";
  const note = (title, more) => `<details><summary>${title}</summary><p>${esc(more)}</p></details>`;
  st.innerHTML = S.job.running ? `<progress max="1" value="${S.job.done}"></progress>${S.job.profile === S.id ? "" : esc(S.job.name) + ": "}${esc(S.job.text)}` : S.job.error ? note("The last research didn't finish", S.job.error) : S.lastRun?.skipped ? note(`The last run skipped ${S.lastRun.skipped} of ${S.lastRun.searches} searches`, S.lastRun.why) : p.length ? note(`The last run missed ${p.length === 1 ? "one search or channel" : p.length + " searches or channels"}`, p[0]) : "";
}
async function open(id, v) { const before = current; current = id; range = 0; try { await load(); } catch (e) { current = before; chrome(); throw e; } localStorage.setItem("slate-channel", id); go(v); }
const initial = (name) => ([...name.replace(/[^\p{L}\p{N}]/gu, "")][0] ?? "S").toUpperCase();
// The profile menu: switch channel, open Settings, sign out.
function menu() {
  const d = $("#dialog");
  d.innerHTML = `<div class="menu"><div class="bar"><div class="grow"><h2>${esc(S.me.name || "Your channels")}</h2>${S.me.name ? `<span class="soft small">${esc(S.me.email)}</span>` : ""}</div><button class="quiet" id="m-no">Close</button></div>${S.channels.map((c) => `<button data-c="${esc(c.id)}" ${c.id === S.id ? 'aria-current="true"' : ""}><i class="face">${esc(initial(c.name))}</i><span>${esc(c.name)}</span></button>`).join("")}<button id="m-add"><i class="face">+</i><span>Add a channel or niche</span></button><hr>
    ${S.me.owner ? `<button id="m-ppl"><i class="face">${icon("accounts")}</i><span>People and invites</span></button>` : ""}<button id="m-acc"><i class="face">${esc(initial(S.me.name || S.me.email || S.channel))}</i><span>Your account</span></button><button id="m-niche"><i class="face">${icon("explore")}</i><span>Niche and accounts</span></button><button id="m-set"><i class="face">${icon("settings")}</i><span>Settings</span></button>${REMOTE ? `<button id="m-out"><i class="face">${icon("out")}</i><span>Sign out</span></button>` : ""}<p class="soft small">${Math.max(0, 100 - S.usage.searches)} of about 100 YouTube searches left today</p></div>`;
  $("#m-no").onclick = () => d.close(); if (!d.open) d.showModal(); d.focus();
  $$("[data-c]", d).forEach((b) => (b.onclick = guard(async () => { if (b.dataset.c !== S.id) await open(b.dataset.c, view); d.close(); })));
  $("#m-add").onclick = () => { d.close(); addChannel(); }; $("#m-set").onclick = () => { d.close(); go("settings"); }; $("#m-niche").onclick = () => { d.close(); go("accounts"); };
  $("#m-acc").onclick = accountBox;
  if ($("#m-ppl")) $("#m-ppl").onclick = guard(() => peopleBox());
  if ($("#m-out")) $("#m-out").onclick = guard(signOut);
}
// A guide shows one step at a time and remembers the step, because people leave for Google or Meta and come back.
const pic = (name, alt, w, h) => `<img class="shot" src="guide-${name}.jpg" alt="${alt}" width="${w}" height="${h}">`;
const copyable = (t) => `<button type="button" class="copy" data-copy="${t}"><code>${t}</code><span>Copy</span></button>`;
function guide({ id, title, steps, label, save, confirm }) {
  const d = $("#dialog"), place = `slate-guide-${id}-${S.me.email}`, last = steps.length - 1;
  const show = (n) => {
    localStorage.setItem(place, n); const s = steps[n];
    d.innerHTML = `<div class="bar"><h2 class="grow">${title}</h2><button type="button" class="quiet" id="g-no">Close</button></div><div class="dots" aria-hidden="true">${steps.map((_, i) => `<i${i <= n ? ' class="on"' : ""}></i>`).join("")}</div>
    <p class="soft small">Step ${n + 1} of ${steps.length}</p><h3>${s.name}</h3>${s.html}${s.open ? `<a class="go" href="${s.open[0]}" target="_blank" rel="noopener noreferrer">${s.open[1]}</a>` : ""}${s.after ?? ""}
    <form id="g-f">${n === last ? `<div class="row paste"><input class="grow" type="password" id="g-v" required autocomplete="off" aria-label="${label}" placeholder="Paste it here">${navigator.clipboard?.readText ? `<button type="button" id="g-p">Paste</button>` : ""}</div>${confirm ? again("g-pw") : ""}<p class="said" id="g-said" role="alert" hidden></p>` : ""}
    ${n === 0 ? `<button type="button" class="quiet flat" id="g-have">I already have a ${label}</button>` : ""}<div class="row end">${n ? `<button type="button" id="g-back">Back</button>` : ""}<button class="main">${n === last ? "Check and save" : s.next ?? "Done, next step"}</button></div></form>`;
    if (!d.open) d.showModal(); d.focus(); d.scrollTop = 0; $("#g-no").onclick = () => d.close();
    if (n) $("#g-back").onclick = () => show(n - 1); else if ($("#g-have")) $("#g-have").onclick = () => show(last);
    $$("[data-copy]", d).forEach((b) => (b.onclick = guard(async () => { await navigator.clipboard.writeText(b.dataset.copy); $("span", b).textContent = "Copied"; })));
    if ($("#g-p")) $("#g-p").onclick = async () => { const t = await navigator.clipboard.readText().catch(() => ""); if (t) $("#g-v").value = t.trim(); else $("#g-v").focus(); };
    $("#g-f").onsubmit = async (e) => {
      e.preventDefault(); if (n < last) return show(n + 1);
      const b = $("#g-f .main"), said = $("#g-said"); b.disabled = true; b.textContent = "Checking"; said.hidden = true;
      try { await save($("#g-v").value.trim(), $("#g-pw")?.value); localStorage.removeItem(place); d.close(); await refresh(); }
      catch (x) { if (said.isConnected) { said.textContent = x.message; said.hidden = false; b.disabled = false; b.textContent = "Check and save"; } else toast(x.message); return; }
      if (id === "instagram" && S.niche && !hasNiche() && S.own.instagram) { if (view !== "accounts") go("accounts"); return guard(() => find($("#about").value.trim()))(); } // its username was waiting for this
      toast(id === "instagram" ? "Instagram is connected." : hasNiche() ? "The key works. You can run research now." : "The key works. Next, say what you're looking for.");
    };
  };
  show(Math.min(Number(localStorage.getItem(place)) || 0, last));
}
const keyBox = () => guide({ id: "key", title: "Add your YouTube key", label: "YouTube key", save: (key) => call("/key", { key }), steps: [
  { name: "Make a project", html: `<p>The key is free and lets Slate read public YouTube numbers. It can't see or change your account.</p><p>Open Google and log in. Type <b>Slate</b> as the project name, then press <b>Create</b>. Leave the rest as it is.</p>`, open: ["https://console.cloud.google.com/projectcreate", "Open Google"],
    after: `${pic("project", "Google's New Project form, with Project name and Create marked", 670, 514)}<p class="soft small">If it's your first time, Google asks you to agree to its terms first. You don't need to add a card.</p>` },
  { name: "Turn on YouTube", html: `<p>Press the blue <b>Enable</b> button and wait until the page changes.</p>`, open: ["https://console.cloud.google.com/apis/library/youtube.googleapis.com", "Open the YouTube page"],
    after: `${pic("enable", "The YouTube Data API v3 page, with Enable marked", 650, 660)}<p class="soft small">If Google asks for a project, pick Slate. If the button says Manage, it's already on.</p>` },
  { name: "Make the key", html: `<p>Open the form, then do these four things.</p>`, open: ["https://console.cloud.google.com/apis/credentials/key", "Open the key form"],
    after: `<ol class="shots"><li>Type <b>Slate</b> as the name.${pic("name", "The Create API key form, with Name marked", 608, 260)}</li><li>Scroll down and tap <b>Select API restrictions</b>.${pic("choose", "The Select API restrictions list, marked", 608, 220)}</li><li>Type <b>YouTube</b>, tick <b>YouTube Data API v3</b> and press <b>OK</b>.${pic("tick", "YouTube Data API v3 ticked, with OK marked", 615, 308)}</li><li>Leave <b>None</b> selected and press <b>Create</b>.${pic("create", "Application restrictions set to None, with Create marked", 608, 540)}</li></ol><p class="soft small">If YouTube isn't in the list, go back a step and press Enable. It can take a minute to appear.</p>` },
  { name: "Copy the key and paste it here", html: `<p>Google now shows your key, a long line of letters and numbers. Copy it, come back here and paste it.</p><p class="soft small">Closed it too soon? Open ${out("https://console.cloud.google.com/apis/credentials", "your keys")} and press <b>Show key</b> next to Slate. On a phone, swipe the table sideways to find it.</p>` }] });
// Away from the Mac, the owner types their password again to change the Instagram connection, so a borrowed phone isn't enough.
const ownerOnPhone = () => REMOTE && S.me.owner;
const again = (id) => `<input hidden autocomplete="username" value="${esc(S.me.email)}">${field(id, "Your Slate password", 'type="password" required maxlength="200" autocomplete="current-password"')}`;
function disconnectInstagram() {
  const d = $("#dialog"); d.innerHTML = `<h2>Disconnect Instagram</h2><p>Slate stops reading Instagram accounts. To connect again you'll need a token.</p><form>${again("o-pw")}<div class="row end"><button type="button" id="o-no">Cancel</button><button class="main">Disconnect</button></div></form>`;
  if (!d.open) d.showModal(); d.focus(); d.scrollTop = 0; $("#o-no").onclick = () => d.close();
  $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); await call("/instagram", { remove: true, current: $("#o-pw").value }); d.close(); await refresh(); toast("Instagram is disconnected."); });
}
const instagramBox = () => guide({ id: "instagram", title: "Connect Instagram", label: "token", confirm: ownerOnPhone(), save: (token, current) => call("/instagram", { token, current }), steps: [
  { name: "Check your accounts", html: `<p>This takes about 15 minutes and is easier on a computer. You need:</p><ul><li>an Instagram <b>business</b> or <b>creator</b> account. A personal one won't work, but you can switch for free in Instagram's settings.</li><li>a <b>Facebook Page</b> you manage, linked to that Instagram account.</li></ul><p class="soft small">Slate works without Instagram, so you can skip this.</p>`, open: ["https://www.facebook.com/business/help/connect-instagram-to-page", "How to link them"], next: "I have both" },
  { name: "Make a Meta app", html: `<p>The app is only for you. Nobody else sees it.</p><ol><li>Log in with the Facebook account that manages your Page.</li><li>Press <b>Create App</b> and name it Slate.</li><li>When it asks for a use case, pick <b>Manage messaging and content on Instagram</b>.</li><li>Open that use case and choose <b>API setup with Facebook login</b>. The one with Instagram login won't work here.</li><li>Press <b>Add all required permissions</b>.</li><li>Open <b>Permissions and features</b>, find this one and press <b>Add</b>:${copyable("instagram_manage_insights")}</li></ol>`, open: ["https://developers.facebook.com/apps/", "Open Meta for Developers"], after: `<p class="soft small">If Meta says the link is broken, press <b>Login</b> at the top of that page, then open it again from here. The first time, it also asks you to sign up as a developer, which is free.</p>` },
  { name: "Make a token", html: `<p>A token is like a key for Instagram.</p><ol><li>Choose your Slate app in the <b>Meta App</b> list, on the right.</li><li>Under <b>User or Page</b>, choose <b>Get User Access Token</b>. A Page token won't work.</li><li>Under <b>Permissions</b>, open the <b>Add a Permission</b> list and tick these four:${["instagram_basic", "instagram_manage_insights", "pages_show_list", "pages_read_engagement"].map(copyable).join("")}</li><li>Press <b>Generate Access Token</b>, then continue with your Facebook account. Tick your Page and your Instagram account if it asks.</li><li>Copy the token.</li></ol>`, open: ["https://developers.facebook.com/tools/explorer/", "Open the token page"], after: `<p class="soft small">If the Instagram ones aren't in the list, go back a step and add them to your app. If your Page is managed through a Meta business account, tick business_management too.</p>` },
  { name: "Make it last", html: `<p>A new token stops after about an hour, so swap it for a longer one.</p><ol><li>Paste the token and press <b>Debug</b>.</li><li>Press <b>Extend Access Token</b> at the bottom.</li><li>Copy the new token it shows.</li></ol>`, open: ["https://developers.facebook.com/tools/debug/accesstoken/", "Open the token checker"] },
  { name: "Paste the new token here", html: `<p>Slate checks that it works, then stores it encrypted.</p>` }] });
// Name and email. The password is asked for only when the email changes, and changing it is a step of its own.
function accountBox() {
  const d = $("#dialog"), current = (id) => field(id, "Current password", 'type="password" required maxlength="200" autocomplete="current-password"'), end = (label) => `<div class="row end"><button type="button" id="u-no">Cancel</button><button class="main">${label}</button></div>`;
  d.innerHTML = `<h2>Your account</h2><form>${field("u-n", "Name", `required maxlength="60" autocomplete="name" value="${esc(S.me.name)}"`)}${field("u-e", "Email you log in with", `type="email" required maxlength="200" autocomplete="email" value="${esc(S.me.email)}"`)}<div id="u-ask"></div>${REMOTE && !S.me.owner ? `<button type="button" class="quiet flat" id="u-pw">Change password</button>` : `<p class="soft small">Change your password in Settings${REMOTE ? " on your Mac" : ", under Phone access"}.</p>`}${end("Save")}</form>`;
  if (!d.open) d.showModal(); d.focus(); $("#u-no").onclick = () => d.close();
  $("#u-e").oninput = () => { const changed = REMOTE && $("#u-e").value.trim().toLowerCase() !== S.me.email; if (changed !== Boolean($("#u-c"))) $("#u-ask").innerHTML = changed ? current("u-c") : ""; };
  $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); await call("/account", { name: $("#u-n").value, email: $("#u-e").value, ...($("#u-c") && { current: $("#u-c").value }) }); d.close(); await refresh(); toast("Account saved."); });
  if ($("#u-pw")) $("#u-pw").onclick = () => {
    d.innerHTML = `<h2>Change password</h2><form><input hidden autocomplete="username" value="${esc(S.me.email)}">${current("u-c")}${field("u-p", "New password", PASS)}<p class="soft small">This signs you out on your other devices.</p>${end("Change password")}</form>`; $("#u-no").onclick = () => d.close();
    $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); const { token } = await call("/account", { password: $("#u-p").value, current: $("#u-c").value }); localStorage.setItem("slate-login", token); d.close(); await refresh(); toast("Password changed."); });
  };
}
// The owner invites people here. Each gets a Slate of their own; the owner sees who they are, not what they research.
async function peopleBox(made) {
  const d = $("#dialog"), { people, invites } = await call("/people"), left = (t) => plural(Math.max(1, Math.ceil((t - Date.now()) / 864e5)), "day");
  d.innerHTML = `<div class="bar"><h2 class="grow">People and invites</h2><button class="quiet" id="i-no">Close</button></div><p class="soft">Everyone you invite gets their own private Slate, with their own channels and YouTube key. They can't see yours.</p>
    ${made ? `<div class="made-link"><b>${made.reset ? `New password link for ${esc(made.name)}` : "Invite link"}</b><input class="wide" readonly value="${esc(made.link)}" aria-label="Link"><div class="row"><button class="main" id="i-copy">${navigator.share ? "Share link" : "Copy link"}</button><span class="soft small">Works once, for 7 days. Send it only to that person.</span></div></div>` : S.phone ? `<form id="i-new" class="row"><input class="grow" id="i-name" required maxlength="60" aria-label="Their name" placeholder="Their name"><button class="main">Create invite</button></form>` : `<p>Turn on phone access in Settings first, so invited people can get in.</p>`}
    ${people.map((p) => `<div class="who"><i class="face">${esc(initial(p.name))}</i><div class="grow"><b>${esc(p.name)}</b><div class="soft small">${esc(p.email)}, joined ${ago(p.joined)}</div></div><button class="quiet" data-reset="${esc(p.id)}">New password</button><button class="quiet" data-away="${esc(p.id)}">Remove</button></div>`).join("")}
    ${invites.filter((i) => !i.person).map((i) => `<div class="who"><i class="face">?</i><div class="grow"><b>${esc(i.name || "Invite")}</b><div class="soft small">Not used yet, ${left(i.until)} left</div></div><button class="quiet" data-cancel="${esc(i.id)}">Cancel invite</button></div>`).join("")}${people.length + invites.length ? "" : `<p class="soft small">Nobody else has an account yet.</p>`}`;
  if (!d.open) d.showModal(); d.focus(); $("#i-no").onclick = () => d.close();
  if ($("#i-new")) $("#i-new").onsubmit = guard(async (e) => { e.preventDefault(); await peopleBox(await call("/invite", { name: $("#i-name").value })); });
  if ($("#i-copy")) $("#i-copy").onclick = guard(async () => { if (navigator.share) await navigator.share({ url: made.link }).catch((e) => { if (e.name !== "AbortError") throw new Error("Couldn't share it. Copy the link from the box instead."); }); else { await navigator.clipboard.writeText(made.link); toast("Link copied."); } });
  const nameOf = (id) => people.find((p) => p.id === id).name;
  $$("[data-reset]", d).forEach((b) => (b.onclick = guard(async () => peopleBox({ ...(await call("/invite", { person: b.dataset.reset })), reset: true, name: nameOf(b.dataset.reset) }))));
  $$("[data-cancel]", d).forEach((b) => (b.onclick = guard(async () => { await call("/uninvite", { id: b.dataset.cancel }); await peopleBox(); })));
  $$("[data-away]", d).forEach((b) => (b.onclick = guard(async () => { if (!confirm(`Remove ${nameOf(b.dataset.away)}? This deletes their account and everything they've saved. It can't be undone.`)) return; await call("/person", { remove: b.dataset.away }); await peopleBox(); })));
}
// Signing out always works on this phone, even when the Mac can't be reached.
async function signOut() { await call("/logout", {}).catch(() => {}); localStorage.removeItem("slate-login"); localStorage.removeItem("slate-channel"); current = ""; signIn("login"); }
const EXAMPLE = "Example: documentaries. Or say more: budgeting for students, first credit cards, paying off debt. No crypto.";
function addChannel() {
  const d = $("#dialog");
  d.innerHTML = `<h2>Add a channel or niche</h2><p class="soft">Pick a ready-made one:</p>${readyList()}<p class="soft">Or make your own:</p><form><label><span>Name</span><input class="wide" id="c-name" required maxlength="60"></label><label><span>What are you looking for? You can also do this later.</span><textarea id="c-about" rows="5" maxlength="2000" placeholder="${EXAMPLE}"></textarea></label><p class="soft small">One word is enough. You don't need to link any account. Finding channels uses up to 6 of the day's searches.</p><div class="row end"><button type="button" id="c-no">Cancel</button><button class="main">Add channel</button></div></form>`;
  $("#c-no").onclick = () => d.close(); d.showModal(); wireReady(d);
  $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); const about = $("#c-about").value.trim(), { id } = await call("/channel", { name: $("#c-name").value }); d.close(); await open(id, "accounts"); if (about) { $("#about").value = about; $("#describe").requestSubmit(); } });
}
function go(v) { tab = "topics"; chose = false; Object.assign(filter, { q: "", theme: "", times: "3" }); if (NAMES[v]) format = v; view = v; location.hash = v; chrome(); render(); scrollTo(0, 0); }
function render() {
  ({ week, short: section, long: section, keywords, accounts, results, saved, settings })[view]();
  $$("[data-x]").forEach((b) => (b.onclick = () => go(b.dataset.x)));
}
// Accounts Slate can work out a niche from, with nothing written. Instagram ones count once Instagram is connected.
const linked = () => Boolean(S.own.youtube || S.tracked.length || (S.instagram.length && (S.own.instagram || S.social.some((a) => a.platform === "instagram"))));
const hasNiche = () => S.settings.searches.length + S.settings.longSearches.length > 0;
// What's left to do before the first results.
const nothing = () => {
  if (S.job.running && S.job.profile === S.id) return working("Researching", "The first run takes a few minutes. You can close Slate and come back. The results will be here.", RUN);
  const steps = [["Add your free YouTube key", REMOTE && S.me.owner ? "Do this in Settings on your Mac." : "It takes about five minutes, once. Slate shows you how.", S.hasKey, ...(REMOTE && S.me.owner ? ["Open Settings", "settings"] : ["Add the key", "key"])], ["Say what you're looking for", "Describe your niche in your own words, or add accounts that make that kind of video.", hasNiche(), "Set the niche", "accounts"], ["Run research", "The first run takes a few minutes.", false, "Run research", ""]], now = steps.findIndex((x) => !x[2]);
  return `<div class="start"><h1>${steps[0][2] && steps[1][2] ? "Ready to go" : "Get started"}</h1>${steps.map(([title, text, done, label, to], i) => `<div class="step ${done ? "done" : i === now ? "now" : ""}"><i class="face">${done ? "✓" : i + 1}</i><div><b>${title}</b><p class="soft">${text}</p>${i === now ? `<button class="main" data-go="${to}" ${S.job.running ? "disabled" : ""}>${label}</button>` : ""}</div></div>`).join("")}${hasNiche() ? "" : `<h2>Or start with a ready-made niche</h2>${readyList()}`}</div>`;
};
const wireEmpty = () => { $$("[data-go]").forEach((b) => (b.onclick = () => (b.dataset.go === "key" ? keyBox() : b.dataset.go ? go(b.dataset.go) : $("#run").click()))); wireReady(); };

const toggle = (options, now) => `<div class="toggle" role="group">${options.map(([k, l]) => `<button data-t="${k}" aria-pressed="${k === now}">${l}</button>`).join("")}</div>`;
// Short form, long form and keywords share one section.
const exploring = () => toggle([["short", "Short form"], ["long", "Long form"], ["keywords", "Keywords"]], view).replaceAll("data-t=", "data-x=");
const tabs = () => `<div class="bar head"><h1 class="grow">Explore</h1><select id="range" aria-label="Period">${RANGES.map(([d, l]) => `<option value="${d}" ${d === S.days ? "selected" : ""}>${l}</option>`).join("")}</select>${exploring()}<div class="light">${toggle([["topics", "Topics"], ["videos", "Videos"], ["history", "History"]], tab)}</div></div><p class="soft small">${view === "short" ? "Videos up to 3 minutes" : "Videos over 3 minutes"}, updated ${ago(S.lastRun.at)}.</p>${S.days === 1 && tab !== "history" ? `<p class="soft small">Videos from the last 24 hours, and older ones that sped up since the run before.</p>` : ""}`;
const inSection = () => S.videos.filter((v) => v.in && v.short === (view === "short"));
function section() {
  if (!S.lastRun) { $("#main").innerHTML = nothing(); advance($("#main .working"), RUN, S.job); return wireEmpty(); }
  // No topic stands out, but there are videos: show those instead of an empty page.
  if (tab === "topics" && !chose && !S[view].topics.length && inSection().length) { tab = "videos"; if (!inSection().some((v) => v.breakout)) filter.times = "0"; }
  ({ topics, videos, history: past })[tab]();
  const period = () => { $("#range").onchange = guard(async (e) => { const was = range; range = Number(e.target.value); try { await refresh(); } catch (x) { range = was; throw x; } }); };
  $$("[data-t]").forEach((b) => (b.onclick = () => { tab = b.dataset.t; chose = true; render(); }));
  const other = view === "short" ? "long" : "short", there = S.videos.filter((v) => v.in).length;
  if (tab !== "history" && there && !inSection().length) { $("#main").innerHTML = tabs() + `<div class="empty"><b>Nothing in ${NAMES[view].toLowerCase()}</b><p>This niche is mostly ${NAMES[other].toLowerCase()}. ${plural(there, "video")} found there.</p><button class="main" data-other>See ${NAMES[other].toLowerCase()}</button></div>`; $("[data-other]").onclick = () => go(other); $$("[data-t]").forEach((b) => (b.onclick = () => { tab = b.dataset.t; chose = true; render(); })); }
  period();
}
// What stood out on each day Slate looked, newest first, and what kept coming back.
function past() {
  const by = Object.fromEntries(S.videos.map((v) => [v.id, v])), days = S.history.filter((h) => Date.now() - new Date(h.at) < Math.max(1, S.days) * 864e5), count = new Map();
  const before = (h, name) => S.history.some((x) => x.day < h.day && x[view].some((t) => t.name === name)), first = S.history.at(-1)?.day, date = (d) => new Date(d + "T12:00").toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });
  for (const h of days) for (const t of h[view]) count.set(t.name, (count.get(t.name) ?? 0) + 1);
  const often = [...count].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 8);
  $("#main").innerHTML = tabs() + (often.length ? `<section class="block"><h2>Kept coming back</h2><p class="soft small">How many of the ${plural(days.length, "day")} in this period each topic stood out on.</p><div class="chips">${often.map(([t, n]) => `<button data-see="${esc(t)}">${esc(t)} <span class="soft">${plural(n, "day")}</span></button>`).join("")}</div></section>` : "")
    + (days.map((h) => { const broke = S.videos.filter((v) => v.broke === h.day && v.short === (view === "short")).slice(0, 5);
      return `<section class="block day"><h2>${date(h.day)}</h2>${h[view].length ? `<div class="chips">${h[view].slice(0, 8).map((t) => `<button data-topic="${esc(t.name)}" title="Save this topic">${esc(t.name)}${t.score === undefined ? "" : ` <span class="soft">${t.score}</span>`}${h.day !== first && !before(h, t.name) ? ` <b class="up">New</b>` : ""}</button>`).join("")}</div>` : `<p class="soft">No topic stood out.</p>`}
        ${broke.length && h.day !== first ? `<h3>Broke out that day</h3><ul class="plain">${broke.map((v) => `<li>${link(v)} <span class="soft small">${esc(v.channel)}, now ${short(v.views)} views</span></li>`).join("")}</ul>` : ""}</section>`; }).join("") || `<div class="empty"><b>Nothing in this period yet</b>Slate adds a day here each time research runs. Choose a longer period to look further back.</div>`);
  $$("[data-see]").forEach((b) => (b.onclick = () => { Object.assign(filter, { theme: b.dataset.see, q: "", times: "0" }); tab = "videos"; render(); scrollTo(0, 0); }));
  $$("[data-topic]").forEach((b) => (b.onclick = () => add({ title: b.dataset.topic, theme: b.dataset.topic, format: view })));
}
// One way of opening a post against all the others.
const versus = (o) => `Your ${o.posts} posts that do this typically got ${o.views === null ? `${o.times.toFixed(1)}× your normal views` : `${short(o.views)} views`}. The other ${o.others} got ${o.views === null ? `${o.rest.toFixed(1)}×` : short(o.restViews)}.`;
// How our own posts did. Slate reads them itself, so there's nothing to paste.
function results() {
  const r = S.results, ig = S.own.instagram, yt = S.own.youtube, full = r.posts.some((p) => p.reach !== undefined && p.reach !== null), n = (v) => (v === undefined ? null : v);
  const connected = S.instagram.find((u) => u.toLowerCase() !== ig?.username?.toLowerCase());
  const by = Object.fromEntries(r.posts.map((p) => [p.id, p]));
  const fold = (t, says) => `<details class="subject"><summary><b>${esc(t.name)}</b><span class="soft small">${says}</span></summary><ul class="plain">${t.ids.map((id) => by[id]).filter(Boolean).map((p) => `<li>${out(p.url, p.title || "Post without a caption")} <span class="soft small">${short(p.views)} views</span></li>`).join("")}</ul></details>`;
  const group = (title, list) => list.length ? `<h3>${title}</h3>${list.map((t) => fold(t, `${plural(t.posts, "post")}, ${than(t.times)}`)).join("")}` : "";
  // Did it work: the posts made from saved topics.
  const from = S.saved.filter((s) => s.post), known = from.filter((s) => s.post.times !== null && s.post.times !== undefined), worked = !from.length ? "" : `<section class="block"><h2>Did Slate's topics work?</h2><p class="soft">${plural(from.length, "post")} made from your saved topics.${known.length ? ` ${known.length > 1 ? "Typically they" : "It"} got ${than(middle(known.map((s) => s.post.times)))}.` : ""}</p>${from.map((s) => `<div class="post"><div class="grow"><b>${esc(s.title)}</b><div class="small">${out(s.post.url, s.post.title || "Post without a caption")}</div></div><span class="num">${times(s.post.times)} <span class="soft">${short(s.post.views)} views</span></span></div>`).join("")}</section>`;
  const opens = !r.openings.length ? "" : `<section class="block" id="openings"><h2>Which openings work for you</h2><p class="soft">How the first line of your caption or title starts, and how those posts did.</p>${r.openings.map((o) => fold(o, versus(o))).join("")}<p class="soft small">The subject and the day matter too, so treat it as a hint.</p></section>`;
  const subjects = !r.posts.length ? "" : `<section class="block"><h2>Which subjects work for you</h2><p class="soft">${r.usual ? `A normal post of yours gets about <b>${short(r.usual)} views</b>. ` : ""}${r.subjects.length ? "This is how your posts on each subject compare. Tap one to see the posts." : "Slate needs at least three posts on the same subject before it can compare them."}</p>${group("People watch these more", r.subjects.filter((t) => t.times >= 1.2))}${group("About the same as normal", r.subjects.filter((t) => t.times > 0.8 && t.times < 1.2))}${group("People watch these less", r.subjects.filter((t) => t.times <= 0.8).reverse())}${r.subjects.length ? `<p class="soft small">With only a few posts on a subject, treat it as a hint. A post can count for more than one.</p>` : ""}</section>`;
  const head = `<div class="bar"><div class="grow"><h1>My posts</h1><p class="soft">${[ig && "@" + ig.username, yt && yt.name].filter(Boolean).map(esc).join(" and ") || "What works on your own channel"}</p></div>${ig || yt ? `<button class="main" id="r-go">Update now</button>` : ""}</div>`;
  const offer = !ig && S.instagram.length ? `<div class="hint"><p>Instagram is connected as @${esc(S.instagram[0])}. Is that the account for ${esc(S.channel)}?</p><button data-use="${esc(S.instagram[0])}">Use this account</button></div>` : !S.instagram.length ? `<div class="hint"><p>Connect Instagram and Slate reads your posts by itself, with views, reach, saves, shares and watch time.</p><button data-ig>Connect Instagram</button></div>` : ig && r.posts.length && !full ? `<div class="hint"><p>Slate can only see the public numbers of @${esc(ig.username)}.${connected ? ` Reach, saves and watch time need a connection made with that account. Yours is @${esc(connected)}.` : " Press Update now to read reach, saves and watch time too."}</p></div>` : "";
  $("#main").innerHTML = head + offer + worked + subjects + opens
    + (r.posts.length ? `<section class="block"><h2>Your posts, best first</h2><p class="soft small">The × is how many times your normal views a post got.</p>${r.posts.slice(0, 30).map((p) => `<div class="post"><div class="grow">${out(p.url, p.title || "Post without a caption")}<div class="soft small">${[SITES[p.site], ago(p.published), n(p.reach) !== null && `${short(p.reach)} reached`, n(p.saves) !== null && plural(p.saves, "save"), n(p.shares) !== null && plural(p.shares, "share"), p.watch && `watched ${p.watch.toFixed(1)} sec on average`].filter(Boolean).join(", ")}</div></div><span class="num">${times(p.times)} <span class="soft">${short(p.views)} views</span></span></div>`).join("")}<p class="soft small">Instagram's own numbers can be up to two days behind.</p></section>` : ig || yt ? `<div class="empty"><b>No posts read yet</b>Press Update now.</div>` : `<div class="empty"><b>Add your own account</b><p>Slate compares each of your posts with what you usually get.</p><button class="main" data-niche>Add your account</button></div>`);
  if ($("#r-go")) $("#r-go").onclick = guard(async () => { $("#r-go").innerHTML = `<b class="spin"></b>Reading`; try { const { problems } = await call("/results", {}); await refresh(); toast(problems[0] ?? "Your posts are up to date."); } catch (e) { render(); throw e; } });
  $$("[data-use]").forEach((b) => (b.onclick = guard(async () => { const { clash } = await call("/own", { platform: "instagram", handle: b.dataset.use }); await refresh(); if (clash && hasNiche()) clashBox(clash, () => runNow({ keep: true })); })));
  $$("[data-ig]").forEach((b) => (b.onclick = instagramBox)); if ($("[data-niche]")) $("[data-niche]").onclick = () => go("accounts");
}
// The score in words. The number is still there, inside the card.
const strength = (t) => (!t.breakouts ? `<span class="strength fits">Works for you</span>` : `<span class="strength ${t.score >= 70 ? "hot" : t.score >= 40 ? "warm" : ""}">${t.score >= 70 ? "Very strong" : t.score >= 40 ? "Strong" : "Mild"}</span>`);
const broke = (t) => `${plural(t.breakouts, "video")} broke out on ${plural(t.channels, "channel")}`;
const than = (t) => (t >= 1.95 ? `about ${t >= 10 ? Math.round(t) : Number(t.toFixed(1))} times your normal views` : t >= 1.2 ? `about ${Math.round((t - 1) * 10) * 10}% more views than normal` : t > 0.8 ? "about your normal views" : `about ${Math.min(90, Math.round((1 - t) * 10) * 10)}% fewer views than normal`);
// Whether we've covered it: our episodes, or else our own posts that mention it.
const madeIt = (t) => t.made.length ? `You've made ${t.made.slice(0, 2).map((e) => esc(e.title)).join(", ")}${t.made.length > 2 ? ` and ${t.made.length - 2} more` : ""}.` : t.mine ? "" : t.posts ? `You've posted about this ${t.posts === 1 ? "once" : t.posts === 2 ? "twice" : t.posts + " times"}.` : S.knowsPast ? `<span class="up">You haven't made this yet.</span>` : "Add your own account to see whether you've covered this.";
const forYou = (t) => t.mine ? `Your ${plural(t.mine.posts, "post")} on this got ${than(t.mine.times)}.` : "";
const seeVideos = (theme, kind = view, least = "3") => { if (view !== kind) go(kind); Object.assign(filter, { theme, q: "", times: least }); tab = "videos"; chose = true; render(); scrollTo(0, 0); };
function topics() {
  const by = Object.fromEntries(S.videos.map((v) => [v.id, v]));
  $("#main").innerHTML = tabs() + (S[view].topics.map((t) => `<article class="topic"><div class="name"><h2>${esc(t.name)}</h2>${strength(t)}</div><p class="soft">${broke(t)}.</p>
    <div class="row"><button data-topic="${esc(t.name)}" ${hasTopic(t.name) ? "disabled" : ""}>${hasTopic(t.name) ? "Saved" : "Save topic"}</button></div><details><summary>Videos and details</summary>
    <ul>${t.examples.slice(0, 3).map((id) => by[id]).map((v) => `<li><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg"><span>${link(v)} <span class="soft small">${esc(v.channel)}</span></span><span class="num">${times(v.times)} <span class="soft">${short(v.views)}</span></span></li>`).join("")}</ul>
    <p>${madeIt(t)} ${forYou(t)}</p><p class="soft small">${t.score} of 100 for how far these videos went above their channels' usual, and on how many channels. Slate found ${plural(t.seen, "video")} on this topic.</p><button data-see="${esc(t.name)}">See all its breakouts</button></details></article>`).join("") || `<div class="empty"><b>Nothing is breaking out</b>Choose a longer period above, or run research again.</div>`);
  $$("[data-see]").forEach((b) => (b.onclick = () => seeVideos(b.dataset.see)));
  $$("[data-topic]").forEach((b) => (b.onclick = () => add({ title: b.dataset.topic, theme: b.dataset.topic, format: view })));
}

// The first screen: what to make next, and what's planned for the coming days.
const dayKey = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-CA"); };
const dayName = (key, how = { weekday: "long", month: "short", day: "numeric" }) => new Date(key + "T12:00").toLocaleDateString("en", how);
const dayOptions = (now) => [["", "No day yet"], ...(now && (now < dayKey(0) || now > dayKey(13)) ? [[now, dayName(now)]] : []), ...Array.from({ length: 14 }, (_, n) => [dayKey(n), n === 0 ? "Today" : n === 1 ? "Tomorrow" : dayName(dayKey(n))])].map(([k, l]) => `<option value="${k}" ${k === (now ?? "") ? "selected" : ""}>${l}</option>`).join("");
const STATUS = [["new", "To write"], ["script", "Script written"], ["made", "Video made"]], statusOptions = (now) => STATUS.map(([k, l]) => `<option value="${k}" ${now === k ? "selected" : ""}>${l}</option>`).join("");
function week() {
  if (!S.lastRun) { $("#main").innerHTML = nothing(); advance($("#main .working"), RUN, S.job); return wireEmpty(); }
  const lately = (name, kind) => S.saved.some((s) => !s.videoId && s.status === "made" && s.theme === name && (s.format ?? "short") === kind && Date.now() - new Date(s.added) < 30 * 864e5); // just made, so it waits a month
  const free = (kind) => S.picks[kind].filter((t) => !hasTopic(t.name, kind) && !lately(t.name, kind)), other = format === "short" ? "long" : "short"; if (!S.picks[format].length && S.picks[other].length) format = other;
  const list = free(format).slice(0, 3), o = S.results.openings[0], tip = o && o.posts >= 5 && o.others >= 5 && o.times >= o.rest * 1.5 ? o : null;
  const now = (t) => t.breakouts ? `${broke(t)} in the last ${plural(S.picks.days, "day")}${t.recent ? `, ${t.recent} of them this week` : ""}.` : "It isn't breaking out on YouTube right now, but your own posts on it do well.";
  const item = (s) => `<button class="item ${s.status === "made" ? "did" : ""}" data-item="${esc(s.id)}"><b>${esc(s.title)}</b><span class="soft small">${NAMES[s.format ?? "short"]}, ${STATUS.find(([k]) => k === s.status)[1].toLowerCase()}</span></button>`;
  const line = (when, items, extra = "") => `<div class="planned"><div class="when">${when}</div><div class="what">${items.map(item).join("") || `<span class="soft">Nothing planned</span>`}</div>${extra}</div>`;
  const late = S.saved.filter((s) => s.day && s.day < dayKey(0) && s.status !== "made"), loose = S.saved.filter((s) => !s.day && s.status !== "made");
  $("#main").innerHTML = `<div class="bar"><h1 class="grow">This week</h1>${S.picks.short.length && S.picks.long.length ? toggle([["short", "Short form"], ["long", "Long form"]], format) : ""}</div>
    <section class="block"><h2>Make these next</h2><p class="soft small">Chosen from what's breaking out and how your own posts did. Updated ${ago(S.lastRun.at)}.</p><div class="picks">${list.map((t) => `<article class="pick"><div class="name"><h3>${esc(t.name)}</h3>${strength(t)}</div>
      <dl><dt>Why now</dt><dd>${now(t)}</dd>${t.mine ? `<dt>For you</dt><dd>${forYou(t)}</dd>` : ""}${madeIt(t) ? `<dt>Made before</dt><dd>${madeIt(t)}</dd>` : ""}</dl>
      <div class="row"><button class="main" data-pick="${esc(t.name)}">Save for a script</button>${t.breakouts ? `<button data-see="${esc(t.name)}">See videos</button>` : ""}</div></article>`).join("") || `<div class="empty"><b>${S.picks[format].length ? "You've saved every suggestion" : "Nothing stands out yet"}</b>${S.picks[format].length ? "Run research again for new ones." : "Run research with a longer period."}</div>`}</div>
      ${tip ? `<div class="hint"><p><b>Opening tip: ${esc(tip.name.toLowerCase())}.</b> ${versus(tip)} It's a hint, not a rule.</p><button data-tip>See why</button></div>` : ""}</section>
    <section class="block"><h2>Your plan</h2><p class="soft small">Put saved topics on the days you want to make them.</p>${late.length ? line(`<b class="said">Not done yet</b>`, late) : ""}${Array.from({ length: 7 }, (_, n) => dayKey(n)).map((d, n) => line(`<b>${n === 0 ? "Today" : dayName(d, { weekday: "short" })}</b><span class="soft small">${dayName(d, { month: "short", day: "numeric" })}</span>`, S.saved.filter((s) => s.day === d), `<button data-day="${d}" aria-label="Add to ${dayName(d)}">Add</button>`)).join("")}
      ${loose.length ? `<h3>Saved, no day yet</h3><div class="loose">${loose.slice(0, 6).map(item).join("")}</div>${loose.length > 6 ? `<button data-rest>See all ${loose.length}</button>` : ""}` : ""}</section>`;
  $$("[data-t]").forEach((b) => (b.onclick = () => { format = b.dataset.t; render(); }));
  $$("[data-pick]").forEach((b) => (b.onclick = guard(async () => { const y = scrollY; await call("/save", { title: b.dataset.pick, theme: b.dataset.pick, format }); await refresh(); scrollTo(0, y); toast("Saved. You can give it a day in Your plan."); })));
  $$("[data-see]").forEach((b) => (b.onclick = () => seeVideos(b.dataset.see, format)));
  $$("[data-item]").forEach((b) => (b.onclick = () => itemBox(S.saved.find((s) => s.id === b.dataset.item))));
  $$("[data-day]").forEach((b) => (b.onclick = () => dayBox(b.dataset.day)));
  if ($("[data-tip]")) $("[data-tip]").onclick = () => { go("results"); $("#openings").scrollIntoView(); };
  if ($("[data-rest]")) $("[data-rest]").onclick = () => go("saved");
}
const stay = async () => { const y = scrollY; await refresh(); scrollTo(0, y); };
// Picks a saved topic for a day.
function dayBox(day) {
  const d = $("#dialog"), list = S.saved.filter((s) => !s.day && s.status !== "made");
  d.innerHTML = `<div class="bar"><h2 class="grow">${dayName(day)}</h2><button class="quiet" id="d-no">Close</button></div>${list.length ? `<p class="soft">Which saved topic do you want to make?</p><div class="loose">${list.map((s) => `<button class="item" data-put="${esc(s.id)}"><b>${esc(s.title)}</b><span class="soft small">${NAMES[s.format ?? "short"]}</span></button>`).join("")}</div>` : `<p class="soft">You have no saved topics without a day.</p>`}<button id="d-new">Write a new topic</button>`;
  if (!d.open) d.showModal(); d.focus(); d.scrollTop = 0; $("#d-no").onclick = () => d.close(); $("#d-new").onclick = () => { d.close(); add({ format, day }); };
  $$("[data-put]", d).forEach((b) => (b.onclick = guard(async () => { await call("/saved", { id: b.dataset.put, day }); d.close(); await stay(); })));
}
// Moves a planned topic, or says how far it is.
function itemBox(s) {
  const d = $("#dialog");
  d.innerHTML = `<h2>${esc(s.title)}</h2><form><label><span>Day</span><select class="wide" id="t-day">${dayOptions(s.day)}</select></label><label><span>Progress</span><select class="wide" id="t-st">${statusOptions(s.status)}</select></label><button type="button" class="quiet flat" id="t-open">Open in Saved</button><div class="row end"><button type="button" id="t-no">Cancel</button><button class="main">Save</button></div></form>`;
  if (!d.open) d.showModal(); d.focus(); $("#t-no").onclick = () => d.close();
  const show = () => { d.close(); go("saved"); format = s.format ?? "short"; render(); $(`.saved[data-id="${s.id}"]`)?.scrollIntoView(); }; $("#t-open").onclick = show;
  $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); const status = $("#t-st").value, done = status === "made" && s.status !== "made"; await call("/saved", { id: s.id, day: $("#t-day").value, status }); d.close(); await stay(); if (done) { show(); toast("Well done. Choose which post it was, and Slate tells you how it did."); } });
}

function videos() {
  const opt = (o, v) => o.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("");
  $("#main").innerHTML = tabs() + `<div class="bar filters"><input class="grow" type="search" data-f="q" aria-label="Filter by words" placeholder="Filter by title or channel" value="${esc(filter.q)}">
    <select data-f="times" aria-label="Times usual views">${opt([["0", "All videos"], ["3", "3× usual or more"], ["10", "10× usual or more"]], filter.times)}</select>
    <select data-f="theme" aria-label="Topic">${opt([["", "Any topic"], ...[...new Set(inSection().map((v) => v.theme).filter(Boolean))].sort().map((t) => [t, t])], filter.theme)}</select>
    <select data-f="sort" aria-label="Sort">${opt([["score", "Strongest first"], ["times", "Most above usual"], ["perDay", "Fastest"], ["views", "Most views"], ["published", "Newest"]], filter.sort)}</select></div><div id="rows"></div>`;
  $$("[data-f]").forEach((el) => (el.oninput = () => { filter[el.dataset.f] = el.value; rows(); }));
  rows();
}
function rows() {
  const q = filter.q.toLowerCase(), f = inSection().filter((v) => (!q || (v.title + v.channel).toLowerCase().includes(q)) && (filter.times === "0" || (v.times ?? 0) >= +filter.times) && (!filter.theme || v.theme === filter.theme));
  f.sort((a, b) => filter.sort === "published" ? new Date(b.published) - new Date(a.published) : (b[filter.sort] ?? -1) - (a[filter.sort] ?? -1));
  $("#rows").innerHTML = f.length ? `<p class="soft small">${plural(f.length, "video")}${f.length > 100 ? ", showing the first 100" : ""}. "Usual" is what the same channel's recent videos normally get.</p><div class="scroll"><table><thead><tr><th>Video</th><th class="num">Vs usual</th><th class="num">Views</th><th class="num">Per day</th><th class="num">Subscribers</th><th></th></tr></thead><tbody>${f.slice(0, 100).map((v) => `<tr><td><div class="vid"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg"><div>${link(v)}<div class="soft small">${esc(v.channel)}, ${ago(v.published)}, ${v.seconds < 60 ? v.seconds + " sec" : Math.round(v.seconds / 60) + " min"}</div></div></div></td><td class="num">${times(v.times)}</td><td class="num">${short(v.views)}</td><td class="num">${short(v.perDay)}</td><td class="num">${short(v.subs)}</td><td><div class="row" style="flex-wrap:nowrap">${saveBtn(v)}<button class="quiet" data-hide="${esc(v.id)}">Not our niche</button></div></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty"><b>No videos match</b>Loosen the filters above.</div>`;
  $$("#rows [data-save]").forEach((b) => (b.onclick = guard(async () => { await call("/save", { videoId: b.dataset.save }); await load(); rows(); })));
  $$("#rows [data-hide]").forEach((b) => (b.onclick = guard(async () => { const { undo } = await call("/hide", { videoId: b.dataset.hide }); await load(); rows(); toast("Hidden from your results.", undo); })));
}

function keywords() {
  const table = (title, note, list) => `<section><h2>${title}</h2><p class="soft small">${note}</p>${list.length ? `<div class="scroll"><table><thead><tr><th>Words</th><th class="num">Channels</th><th class="num">Typical views</th></tr></thead><tbody>${list.slice(0, 20).map((k) => `<tr><td><button class="quiet" data-look="${esc(k.text)}" title="Look this up">${esc(k.text)}</button></td><td class="num">${k.channels}</td><td class="num">${short(k.views)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="soft">Nothing repeated across channels yet.</p>`}</section>`;
  $("#main").innerHTML = `<div class="bar head"><h1 class="grow">Explore</h1>${exploring()}<div class="light">${toggle([["short", "In short form"], ["long", "In long form"]], format)}</div></div><form class="bar" id="look"><input class="grow" id="q" required maxlength="100" aria-label="Keyword" placeholder="Look up a keyword, such as guy best friend"><button class="main" ${S.hasKey ? "" : "disabled"}>Look up</button><span class="soft small">${Math.max(0, 100 - S.usage.searches)} of about 100 searches left today</span></form>
    ${S.keywords.filter((k) => (k.format ?? "short") === format).slice(0, 8).map((k) => `<article class="report"><h2>${esc(k.q)}</h2><div class="facts"><span><b>${short(k.medianViews)}</b>typical views</span><span><b>${short(k.perDay)}</b>typical views a day</span><span><b>${Math.round(k.smallShare * 100)}%</b>from channels under 10K</span><span><b>${k.videos}</b>videos checked</span></div>
      <p>${k.videos < 10 ? "Very few recent videos. Either it's open, or nobody is looking." : k.medianViews >= 20000 && k.smallShare >= 0.3 ? "Good views, and small channels get in. Worth making." : k.medianViews >= 20000 ? "Good views, but mostly from bigger channels. You need a fresh angle." : k.smallShare >= 0.5 ? "Easy to get into, but views are low." : "Low views for the competition. Probably skip it."}</p>
      ${k.top.slice(0, 3).map((v) => `<div class="small">${link(v)} <span class="soft">${esc(v.channel)}, ${short(v.views)}</span></div>`).join("")}</article>`).join("")}
    <div class="two">${table("Phrases in breakout titles", "Words that several breakout channels use. Tap one to look it up, which uses one search.", S[format].phrases)}${table("Tags on breakout videos", "Tags shared by several breakout channels. Tap one to look it up, which uses one search.", S[format].tags)}</div>`;
  const look = async (q) => { await call("/keyword", { q, format }); await refresh(); scrollTo(0, 0); };
  $$("[data-t]").forEach((b) => (b.onclick = () => { format = b.dataset.t; render(); }));
  $("#look").onsubmit = guard(async (e) => { e.preventDefault(); await look($("#q").value); });
  $$("[data-look]").forEach((b) => (b.onclick = guard(() => look(b.dataset.look))));
}

const SITES = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok" };
const profileUrl = (site, a) => site === "youtube" ? `https://www.youtube.com/channel/${esc(a.id)}` : site === "instagram" ? `https://www.instagram.com/${esc(a.username)}/` : `https://www.tiktok.com/@${esc(a.username)}`;
const out = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
function accounts() {
  const by = Object.fromEntries(S.videos.map((v) => [v.id, v]));
  const ideas = Object.values(S.videos.filter((v) => v.breakout && !S.tracked.some((c) => c.id === v.channelId)).reduce((m, v) => { (m[v.channelId] ??= { id: v.channelId, name: v.channel, subs: v.subs, n: 0 }).n++; return m; }, {})).sort((a, b) => b.n - a.n).slice(0, 12);
  const state = (a) => a.platform === "tiktok" ? "Link only. TikTok doesn't let Slate read accounts." : a.read ? `${a.read} posts read` : S.instagram.length ? "Read on the next run" : "Not connected yet";
  const mine = (site) => { const a = S.own[site]; return `<div class="own"><b>${SITES[site]}</b>${a ? `<span class="grow">${out(profileUrl(site, a), a.username ? "@" + a.username : a.name)} <span class="soft small">${a.followers === null ? "" : short(a.followers) + (site === "youtube" ? " subscribers" : " followers")}${site === "instagram" && !a.read ? state({ ...a, platform: site }) : ""}</span></span><button class="quiet" data-disown="${site}">Remove</button>` : `<form class="row grow" data-own="${site}"><input class="grow" required aria-label="Your ${SITES[site]}" placeholder="@username or link"><button>Add</button></form>`}</div>`; };
  const any = S.tracked.length + S.social.length;
  $("#main").innerHTML = `<section class="block"><h1>What are you looking for?</h1><p class="soft">${S.niche ? "One word is enough. Slate finds the best channels for it, you pick the ones you like, and the research starts." : `Write what else ${esc(S.channel)} should look for. It only shows relationship and manipulation videos, so add a new niche from the profile menu for any other subject.`}</p>
    <form id="describe"><textarea id="about" rows="${S.niche ? 3 : 5}" ${S.niche && linked() ? "" : "required"} maxlength="2000" aria-label="What you're looking for" placeholder="${S.niche ? EXAMPLE : "Example: Why people stay with a partner who lies, and how to spot guilt trips early."}">${esc(S.about)}</textarea><div class="row"><button class="main">${S.niche ? "Find channels" : "Suggest searches"}</button><span class="soft small" id="f-say">${S.niche ? `Uses up to 6 of the day's 100 searches.${linked() ? " Leave it empty to go by the accounts you added." : ""}` : "Uses up to 3 searches. You check the result before anything changes."}</span></div></form></section>
    <section class="block"><h1>Your accounts</h1>${mine("youtube")}${mine("instagram")}${S.instagram.length ? "" : `<div class="hint"><p>To read Instagram accounts, Slate needs a one-time connection to Instagram. It's free and optional.</p><button data-ig>Connect Instagram</button></div>`}</section>
    <section class="block"><h1>Reference accounts</h1><p class="soft">Optional. Accounts in the niche that Slate should learn from and keep checking.</p>
    <form class="bar" id="track"><select id="site" aria-label="Where">${Object.entries(SITES).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select><input class="grow" id="handle" required aria-label="Username" placeholder="@username or link"><button class="main">Add</button></form>
    ${S.tracked.length ? `<div class="scroll"><table class="cards"><thead><tr><th>YouTube</th><th class="num">Subscribers</th><th class="num">Usual Short</th><th class="num">Usual long video</th><th class="num">Breakouts</th><th>Strongest now</th><th></th></tr></thead><tbody>${S.tracked.map((c) => `<tr><td>${out(profileUrl("youtube", c), c.name)}</td><td class="num" data-l="subscribers">${short(c.subs)}</td><td class="num" data-l="usual Short">${short(c.usualShort)}</td><td class="num" data-l="usual long">${short(c.usualLong)}</td><td class="num" data-l="breakouts">${c.breakouts}</td><td class="full">${by[c.best] ? link(by[c.best]) : `<span class="soft">${S.lastRun ? "Nothing standing out" : "After the next run"}</span>`}</td><td class="act"><button class="quiet" data-un="${esc(c.id)}">Remove</button></td></tr>`).join("")}</tbody></table></div>` : ""}
    ${S.social.length ? `<div class="scroll"><table class="cards"><thead><tr><th>Instagram and TikTok</th><th class="num">Followers</th><th></th><th></th></tr></thead><tbody>${S.social.map((a) => `<tr><td>${out(profileUrl(a.platform, a), "@" + a.username)} <span class="soft small">${SITES[a.platform]}</span></td><td class="num" data-l="${a.followers === null ? "" : "followers"}">${short(a.followers)}</td><td class="soft small full">${state(a)}</td><td class="num act"><button class="quiet" data-un="${esc(a.id)}">Remove</button></td></tr>`).join("")}</tbody></table></div>` : ""}
    ${any ? "" : `<div class="empty"><b>No reference accounts yet</b>Three to five accounts give Slate a good picture.</div>`}</section>
    ${S.canLearn && !(S.niche && (S.niche.wide || !hasNiche())) ? `<section class="block teach"><div class="grow"><h2>${hasNiche() ? "Adjust the searches from these accounts" : "Work out the niche"}</h2><p class="soft">${hasNiche() && S.newSources ? "Some of these accounts haven't been used yet. " : ""}Slate reads their recent posts and suggests what to search for. You check it before anything changes.</p></div><button class="main" id="learn">${hasNiche() ? "Suggest searches" : "Work out the niche"}</button></section>` : ""}
    ${S.standouts.length ? `<section class="block"><h2>Standing out on Instagram</h2><p class="soft small">Posts from your reference accounts that got at least twice what the same account usually gets.</p>${S.standouts.map((p, i) => `<div class="post"><div class="grow">${out(p.url, p.text.split("\n")[0].slice(0, 110) || "Post without a caption")}<div class="soft small">@${esc(p.username)}, ${ago(p.published)}</div></div><span class="num">${times(p.times)} <span class="soft">${short(p.count)} ${p.kind}</span></span><button data-post="${i}" ${S.saved.some((x) => x.url === p.url) ? "disabled" : ""}>${S.saved.some((x) => x.url === p.url) ? "Saved" : "Save"}</button></div>`).join("")}</section>` : ""}
    ${ideas.length ? `<section class="block"><h2>YouTube channels with breakouts in your niche</h2><div class="scroll"><table class="cards"><tbody>${ideas.map((c) => `<tr><td>${out(profileUrl("youtube", c), c.name)}</td><td class="num">${short(c.subs)} subscribers</td><td class="num">${plural(c.n, "breakout")}</td><td class="num act"><button data-add="${esc(c.id)}">Add</button></td></tr>`).join("")}</tbody></table></div></section>` : ""}`;
  const act = (path, body) => guard(async (e) => { e.preventDefault(); const { undo } = await call(path, body()), typed = $("#about")?.value; await refresh(); if (typed !== undefined && $("#about")) $("#about").value = typed; if (undo) toast("Removed.", undo); });
  $("#describe").onsubmit = guard(async (e) => { e.preventDefault(); if (S.niche) return find($("#about").value.trim()); const g = await call("/describe", { about: $("#about").value }); await load(); review(g); });
  $("#track").onsubmit = act("/track", () => ({ platform: $("#site").value, handle: $("#handle").value }));
  // The first time someone links their YouTube or a connected Instagram, Slate looks for channels like it straight away.
  $$("[data-own]").forEach((f) => (f.onsubmit = guard(async (e) => { const about = $("#about").value.trim(), site = f.dataset.own; e.preventDefault(); const { clash } = await call("/own", { platform: site, handle: $("input", f).value }); await refresh(); if (clash && hasNiche()) return clashBox(clash, () => runNow({ keep: true })); if ((site === "youtube" || S.instagram.length) && S.niche && !hasNiche()) { $("#about").value = about; $("#describe").requestSubmit(); } })));
  $$("[data-disown]").forEach((b) => (b.onclick = act("/own", () => ({ remove: b.dataset.disown }))));
  $$("[data-add]").forEach((b) => (b.onclick = act("/track", () => ({ platform: "youtube", handle: b.dataset.add }))));
  $$("[data-un]").forEach((b) => (b.onclick = act("/track", () => ({ remove: b.dataset.un }))));
  $$("[data-post]").forEach((b) => (b.onclick = act("/save", () => { const p = S.standouts[b.dataset.post]; return { title: p.text.split("\n")[0].slice(0, 200) || `Post by @${p.username}`, url: p.url, format: "short" }; })));
  $$("[data-ig]").forEach((b) => (b.onclick = instagramBox));
  if ($("#learn")) $("#learn").onclick = guard(async () => review(await call("/learn", {})));
}
async function find(about, how = {}) {
  if (!S.hasKey) return REMOTE && S.me.owner ? go("settings") : keyBox();
  const d = $("#dialog"), b = $("#describe .main"), label = b.innerHTML, start = { text: "Starting", done: 0 }; b.innerHTML = `<b class="spin"></b>Finding channels`;
  const stages = S.instagram.length ? [...FIND, ["Look for Instagram accounts", 0.86]] : FIND; d.innerHTML = working("Finding channels", "This takes up to a minute. The list opens by itself when it's ready.", stages); const box = $(".working", d); advance(box, stages, start);
  if (!d.open) d.showModal(); d.focus();
  let g, over = false;
  (async () => { while (!over) { await new Promise((r) => setTimeout(r, 900)); if (over || !box.isConnected) continue; try { const now = await call("/finding"); if (!over) advance(box, stages, now); } catch { /* the search itself says what went wrong */ } } })();
  try { g = await call("/find", { about, ...how }); } catch (e) { if (box.isConnected) d.close(); throw e; } finally { over = true; if (b.isConnected) b.innerHTML = label; }
  await load(); if (g.clash) return clashBox(g.clash, () => find(about, { keep: true })); pickBox(g, how.mine ? "" : about, how.mine);
}
// What they wrote and what their own account posts about don't match, so Slate asks which one they mean.
function clashBox(c, keep) {
  const d = $("#dialog"), who = c.names.map(esc).join(" and "), many = c.names.length > 1, wrote = c.about.length < 40 ? `“${esc(c.about)}”` : "what you wrote";
  d.innerHTML = `<h2>These don't match</h2><p>You wrote ${wrote}, but ${who} ${many ? "don't" : "doesn't"} seem to post about that.${c.topics.length ? ` ${many ? "They post" : "It posts"} about ${c.topics.map((t) => `<b>${esc(t)}</b>`).join(", ")}.` : ""}</p><p>Which one should Slate research?</p>
    <div class="choices"><button type="button" class="main" id="c-keep">${c.about.length < 40 ? esc(c.about) : "What I wrote"}</button>${c.topics.length ? `<button type="button" class="main" id="c-mine">What ${who} ${many ? "post" : "posts"} about</button>` : ""}<button type="button" id="c-no">Cancel</button></div><p class="soft small">To research both, keep one here and add a new niche from the profile menu for the other.</p>`;
  if (!d.open) d.showModal(); d.focus(); d.scrollTop = 0; $("#c-no").onclick = () => d.close();
  const then = (f) => guard(async () => { d.close(); if (view !== "accounts" && f !== keep) go("accounts"); await f(); });
  $("#c-keep").onclick = then(keep); if ($("#c-mine")) $("#c-mine").onclick = then(() => find(c.about, { mine: true }));
}
// Asks how far back to look before each run.
function runBox() {
  const d = $("#dialog"), uses = S.settings.searches.length + S.settings.longSearches.length * (S.settings.lengths?.length ?? 1), left = Math.max(0, 100 - S.usage.searches);
  d.innerHTML = `<h2>What went viral</h2><p class="soft">Slate looks for videos posted in this period. What it found before stays in your history.</p><form><div class="ranges">${RANGES.map(([k, l]) => `<label><input type="radio" name="r" value="${k}" ${k === S.settings.days ? "checked" : ""}><span>${l}</span></label>`).join("")}</div><p class="${uses > left ? "said" : "soft"} small">Uses ${plural(uses, "search").replace("searchs", "searches")}. You have ${left} of about 100 left today.</p><div class="row end"><button type="button" id="w-no">Cancel</button><button class="main">Run research</button></div></form>`;
  if (!d.open) d.showModal(); d.focus(); $("#w-no").onclick = () => d.close();
  $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); const days = Number($("input:checked", d).value); d.close(); await runNow({ days }); });
}
// Ready-made niches: the searches are already worked out, so there's nothing to describe.
const readyList = () => `<div class="chips">${S.ready.map((r) => `<button type="button" data-ready="${esc(r.id)}">${esc(r.name)}</button>`).join("")}</div>`;
const wireReady = (el = document) => $$("[data-ready]", el).forEach((b) => (b.onclick = guard(async () => { const { id } = await call("/ready", { id: b.dataset.ready }); if ($("#dialog").open) $("#dialog").close(); await open(id, "week"); if (S.hasKey) runBox(); else toast("The niche is ready. Add your YouTube key to fill it."); })));
const runNow = async (how = {}) => { const r = await call("/run", how); if (r.clash) return clashBox(r.clash, () => runNow({ ...how, keep: true })); S.job.running = true; await follow(); };
// The channels that came up, best first, with the first five ticked.
function pickBox(g, about, mine) {
  const d = $("#dialog"), before = S.tracked.length + S.social.filter((a) => a.platform === "instagram").length;
  d.innerHTML = `<div class="bar"><h2 class="grow">${about && about.length < 40 ? `Best channels for ${esc(about.toLowerCase())}` : "Best channels we found"}</h2></div><p class="soft">Tick the ones closest to what you want. Slate follows them and also searches wider, so you'll see other channels too.${hasNiche() ? ` This replaces ${esc(S.channel)}'s current searches.` : ""}</p>${g.problems.length ? `<p class="small">Some of it couldn't be checked: ${esc(g.problems[0])}</p>` : ""}
    <form>${g.channels.map((c, i) => `<div class="found"><input type="checkbox" id="f-${i}" value="${esc(c.id)}" ${i < 5 ? "checked" : ""}><label for="f-${i}"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(c.best.id)}/mqdefault.jpg"><span><b>${esc(c.name)}</b><span class="small">${c.subs === null ? "" : `${short(c.subs)} subscribers, `}usually ${short(c.usual)} views</span><span class="soft small">${c.short ? "Mostly Shorts" : "Mostly long videos"}, ${c.month ? `${plural(c.month, "video")} in the last 30 days` : "none in the last 30 days"}</span><span class="soft small">Top lately: ${esc(c.best.title)} (${short(c.best.views)})</span></span></label>${out(profileUrl("youtube", c), "Open")}</div>`).join("")}${g.instagram.length ? `<h3>Instagram accounts</h3><p class="soft small">Linked by these channels or mentioned by your accounts. Slate checks the ones you tick for posts that stand out.</p>${g.instagram.map((a, i) => `<div class="found gram"><input type="checkbox" id="i-${i}" value="${esc(a.username)}" ${i < 3 ? "checked" : ""}><label for="i-${i}"><span><b>@${esc(a.username)}</b><span class="small">${a.followers === null ? "" : `${short(a.followers)} followers, `}usually ${short(a.usual)} ${a.kind}</span><span class="soft small">${a.channel ? `Linked by ${esc(a.channel)}` : `Mentioned by @${esc(a.mentionedBy)}`}, ${a.month ? `${plural(a.month, "post")} in the last 30 days` : "none in the last 30 days"}</span>${a.best.text ? `<span class="soft small">Top lately: ${esc(a.best.text)} (${short(a.best.count)})</span>` : ""}</span></label>${out(profileUrl("instagram", a), "Open")}</div>`).join("")}` : ""}${mine && before ? `<label class="row"><input type="checkbox" id="f-old" checked> Stop following the ${plural(before, "reference account")} from before</label>` : ""}<div class="row end"><button type="button" id="f-no">Cancel</button><button class="main" id="f-go"></button></div></form>`;
  const ticked = (which) => $$(`.found${which} input`, d).filter((x) => x.checked).map((x) => x.value), count = () => { const n = ticked(":not(.gram)").length; $("#f-go").textContent = n ? `Research with ${plural(n, "channel")}` : "Research without picking"; };
  $$(".found input", d).forEach((x) => (x.onchange = count)); count(); $("#f-no").onclick = () => d.close(); if (!d.open) d.showModal(); d.focus(); d.scrollTop = 0;
  $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); $("#f-go").innerHTML = `<b class="spin"></b>Starting`; let r; try { r = await call("/pick", { ids: ticked(":not(.gram)"), instagram: ticked(".gram"), replace: Boolean($("#f-old")?.checked) }); } catch (x) { count(); throw x; } d.close(); await load(); go(r.view); toast("Research has started. The first run takes a few minutes."); });
}
// Shows what Slate worked out, ready to edit. People Tells keeps its own filter, so there it only adds searches.
function review(g) {
  const d = $("#dialog"), s = S.settings, area = (id, label, list, rows) => `<label><span>${label}</span><textarea id="${id}" rows="${rows}">${esc(list.join("\n"))}</textarea></label>`, lines = (id) => $(id) ? $(id).value.split("\n") : [];
  const fresh = (a, b) => a.filter((x) => !b.some((y) => y.toLowerCase() === x.toLowerCase())), missed = [...g.waiting.map((w) => `${w} isn't read yet`), ...g.problems];
  d.innerHTML = `<h2>${S.niche ? `What ${esc(S.channel)} is about` : "Searches to add"}</h2><p class="soft">${g.described ? g.posts ? `From your description and ${plural(g.posts, "YouTube video")} that match it.` : "From your description alone." : `From ${plural(g.posts, "post")} by ${esc(g.from.join(", "))}.`} Change anything that's off, one per line.</p>${missed.length ? `<p class="small">${g.described ? "YouTube couldn't be checked fully" : "Left out"}: ${esc(missed.join("; "))}</p>` : ""}
    <form>${S.niche ? area("g-w", "Niche words. Put the most telling ones in the first eight lines.", g.words, 8) + area("g-t", "Topics to group videos by", g.topics, 6) : ""}${area("g-q", "Short form searches", S.niche ? g.searches : fresh(g.searches, s.searches), 5)}${area("g-l", "Long form searches", S.niche ? g.longSearches : fresh(g.longSearches, s.longSearches), 5)}${g.skip?.length ? area("g-x", "Also skip titles containing", fresh(g.skip, s.exclude), 3) : ""}
    <p class="soft small">${S.niche ? "These replace this channel's current searches." : "These are added to the searches you have."} Each one uses one of the day's 100 free searches, shared by all your channels.</p><div class="row end"><button type="button" id="g-no">Cancel</button><button class="main">${S.niche ? "Use these" : "Add these"}</button></div></form>`;
  $("#g-no").onclick = () => d.close(); d.showModal(); d.scrollTop = 0;
  $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); const keep = (a) => (S.niche ? [] : a);
    await call("/settings", { ...s, words: lines("#g-w"), topics: lines("#g-t"), searches: [...keep(s.searches), ...lines("#g-q")], longSearches: [...keep(s.longSearches), ...lines("#g-l")], exclude: [...s.exclude, ...lines("#g-x")], learnedFrom: g.sources }); d.close(); await refresh(); toast("Saved. Run research to use these."); });
}

function add(start = {}) {
  const d = $("#dialog");
  d.innerHTML = `<h2>Save a topic</h2><form><label><span>Topic</span><input class="wide" id="a-title" required maxlength="300" value="${esc(start.title)}"></label><label><span>For</span><select id="a-format"><option value="short">Short form</option><option value="long" ${start.format === "long" ? "selected" : ""}>Long form</option></select></label><label><span>Link, if it came from somewhere</span><input class="wide" id="a-url" type="url" placeholder="Instagram, TikTok, Reddit…"></label><label><span>Day to make it</span><select id="a-day">${dayOptions(start.day)}</select></label><label><span>Your angle</span><textarea id="a-note" rows="3"></textarea></label><div class="row end"><button type="button" id="a-no">Cancel</button><button class="main">Save topic</button></div></form>`;
  $("#a-no").onclick = () => d.close(); d.showModal();
  $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); await call("/save", { title: $("#a-title").value, url: $("#a-url").value, note: $("#a-note").value, theme: start.theme, format: $("#a-format").value, day: $("#a-day").value }); d.close(); await refresh(); toast("Saved."); });
}
const middle = (a) => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : null);
const lasts = (n) => (n < 60 ? `${n} sec` : `${Math.round(n / 60)} min`);
const facts = (list) => `<div class="facts">${list.filter(([v]) => v !== null && v !== undefined).map(([v, l]) => `<span><b>${v}</b>${l}</span>`).join("")}</div>`;
const examples = (list) => `<ul class="ex">${list.map((v) => `<li><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg"><div>${link(v)}<div class="soft small">${esc(v.channel)}, ${ago(v.published)}, ${lasts(v.seconds)}</div><div class="small">${times(v.times)} usual, ${short(v.views)} views</div></div></li>`).join("")}</ul>`;
// What the latest research says about a saved topic or video, so the card says why it's worth making.
function why(s) {
  const kind = s.format ?? "short", same = S.videos.filter((v) => v.short === (kind === "short") && v.id !== s.videoId), v = S.videos.find((x) => x.id === s.videoId);
  const words = s.title.toLowerCase().split(/[^\p{L}\p{N}']+/u).filter((w) => w.length > 3);
  const on = s.theme ? same.filter((x) => x.theme === s.theme) : s.videoId || !words.length ? [] : same.filter((x) => words.every((w) => x.title.toLowerCase().includes(w)));
  const hits = on.filter((x) => x.breakout), show = (hits.length ? hits : on).slice(0, v ? 3 : 5), t = s.theme && S[kind].topics.find((x) => x.name === s.theme);
  const first = v ? `<h3>This video now</h3>${facts([[times(v.times), "its channel's usual"], [short(v.views), "views"], [short(v.perDay), "views a day"], [short(v.subs), "subscribers"], [lasts(v.seconds), "long"]])}` : "";
  const second = on.length ? `<h3>${v || s.videoId ? `${s.theme ? esc(s.theme) : "The topic"} as a whole` : "Why it's worth making"}</h3>${facts([[t ? t.score : null, "score out of 100"], [hits.length, hits.length === 1 ? "breakout" : "breakouts"], [new Set(on.map((x) => x.channelId)).size, new Set(on.map((x) => x.channelId)).size === 1 ? "channel covering it" : "channels covering it"], [short(middle(show.map((x) => x.views))), "typical views"], [lasts(middle(show.map((x) => x.seconds))), "typical length"]])}
    ${t ? `<p class="small">${t.made.length ? `You've made ${t.made.slice(0, 3).map((e) => esc(e.title)).join(", ")}${t.made.length > 3 ? ` and ${t.made.length - 3} more` : ""}.` : S.knowsPast ? `<span class="up">None of your past episodes match this.</span>` : ""}</p>` : ""}<h3>${hits.length ? "Breaking out now" : "Videos on this, none breaking out right now"}</h3>${examples(show)}${s.theme ? `<button data-all="${esc(s.theme)}">See all ${plural(on.length, "video")}</button>` : ""}` : "";
  return first + second || `<p class="soft">${S.lastRun ? "The latest research has no videos on this." : "Run research to see videos on this."} <button class="inline" data-key>Look it up in Keywords</button></p>`;
}
// Once a topic is made: which post it became, and how that did.
function didIt(s) {
  const posts = [...S.results.posts].sort((a, b) => new Date(b.published) - new Date(a.published)), taken = new Set(S.saved.filter((x) => x !== s && x.post).map((x) => x.post.id)), list = posts.filter((p) => !taken.has(p.id)).slice(0, 40);
  if (s.post) return `<div class="did-it"><b>${s.post.times === null || s.post.times === undefined ? "Slate can't compare this post yet" : `It got ${than(s.post.times)}`}</b><p class="small">${out(s.post.url, s.post.title || "Post without a caption")} <span class="soft">${short(s.post.views)} views</span></p><button class="quiet flat" data-unlink>Choose another post</button></div>`;
  return `<div class="did-it"><b>Did it work?</b>${list.length ? `<p class="small">Choose the post you made from this, and Slate shows how it did.</p><select class="wide" data-set="post" aria-label="Which post was it?"><option value="">Choose the post</option>${list.map((p) => `<option value="${esc(p.id)}">${esc(`${new Date(p.published).toLocaleDateString("en", { month: "short", day: "numeric" })}: ${(p.title || "Post without a caption").slice(0, 70)}`)}</option>`).join("")}</select><p class="soft small">Not in the list? Press Update now in My posts.</p>` : `<p class="small">Add your own account under Niche and accounts in the profile menu, and Slate can show how the post did.</p>`}</div>`;
}
function saved() {
  const q = (s) => encodeURIComponent(s.theme || s.title);
  $("#main").innerHTML = `<div class="bar"><h1>Saved for scripts</h1><span class="soft grow">Ask Claude to write from this list.</span>${toggle([["short", "Short form"], ["long", "Long form"]], format)}<button id="own">Add a topic</button></div>` + (S.saved.filter((s) => (s.format ?? "short") === format).sort((a, b) => (a.status === "made") - (b.status === "made")).map((s) => `<article class="saved" data-id="${s.id}"><h2>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>` : esc(s.title)}</h2>
    <p class="soft small">${[s.theme !== s.title && s.theme, s.channel, s.views && short(s.views) + " views", s.times && `${s.times.toFixed(1)}× usual when saved`, s.added && `${s.views || s.channel ? "saved" : "Saved"} ${ago(s.added)}`].filter(Boolean).map(esc).join(", ")}</p>
    ${s.videoId ? `<a class="cover" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(s.videoId)}/mqdefault.jpg"></a>` : ""}${s.status === "made" ? didIt(s) : ""}<details><summary>Why it's worth making</summary>${why(s)}</details>
    <h3>Your angle</h3><textarea rows="2" aria-label="Your angle" placeholder="What would you say about this that others haven't?">${esc(s.note)}</textarea>
    <div class="row"><select data-set="status" aria-label="Progress">${statusOptions(s.status)}</select><select data-set="day" aria-label="Day to make it">${dayOptions(s.day)}</select>
    <span class="small soft grow">Look on <a href="https://www.tiktok.com/search?q=${q(s)}" target="_blank" rel="noopener noreferrer">TikTok</a>, <a href="https://www.reddit.com/search/?q=${q(s)}&sort=top&t=month" target="_blank" rel="noopener noreferrer">Reddit</a> or <a href="https://trends.google.com/trends/explore?q=${q(s)}" target="_blank" rel="noopener noreferrer">Google Trends</a></span><button class="quiet" data-rm>Remove</button></div></article>`).join("") || `<div class="empty"><b>Nothing saved for ${NAMES[format].toLowerCase()} yet</b>Save videos and topics you want scripts for.</div>`);
  $("#own").onclick = () => add({ format });
  $$("[data-t]").forEach((b) => (b.onclick = () => { format = b.dataset.t; render(); }));
  $$(".saved").forEach((el) => { const id = el.dataset.id;
    if ($("[data-all]", el)) $("[data-all]", el).onclick = (e) => seeVideos(e.currentTarget.dataset.all, format, "0");
    if ($("[data-key]", el)) $("[data-key]", el).onclick = () => { go("keywords"); $("#q").value = S.saved.find((x) => x.id === id).title.slice(0, 100); $("#q").focus(); };
    $("textarea", el).onchange = guard(async (e) => { await call("/saved", { id, note: e.target.value }); await load(); });
    $$("[data-set]", el).forEach((x) => (x.onchange = guard(async () => { await call("/saved", { id, [x.dataset.set]: x.value }); await stay(); })));
    if ($("[data-unlink]", el)) $("[data-unlink]", el).onclick = guard(async () => { await call("/saved", { id, post: "" }); await stay(); });
    $("[data-rm]", el).onclick = guard(async () => { const { undo } = await call("/saved", { id, remove: true }); await refresh(); toast("Removed.", undo); }); });
}

function settings() {
  const s = S.settings, mine = !REMOTE || !S.me.owner; // the owner's keys can only be changed on the Mac
  $("#main").innerHTML = `<div class="narrow">${mine ? "" : `<p class="soft">Your YouTube key and password can only be changed on your Mac.</p>`}
    ${mine ? `<section><h1>YouTube key</h1>${S.hasKey ? `<p>Your key is saved and encrypted. Used today: ${S.usage.searches} of about 100 searches.</p><button id="drop">Remove key</button>` : `<p>Slate needs a free key to read public YouTube numbers.</p><button class="main" id="add-key">Add the key</button>`}</section>` : ""}
    ${REMOTE ? "" : `<section><h1>Phone access</h1><p>${S.phone ? "On. Log in on your phone with your email and this password. A new password signs your phones out. Turning it off also closes Slate to everyone you've invited." : "Off. Choose a password to turn it on. You'll type it on your phone."}</p><form id="pass" class="row"><input hidden autocomplete="username" value="slate"><input class="grow" type="password" id="p" required minlength="12" maxlength="200" autocomplete="new-password" aria-label="${S.phone ? "New password" : "Password"}" placeholder="At least 12 characters"><button class="main">${S.phone ? "Change password" : "Turn on"}</button>${S.phone ? `<button type="button" id="p-off">Turn off</button>` : ""}</form></section>`}
    <section><h1>Instagram, optional</h1>${S.instagram.length ? `<p>Connected through @${esc(S.instagram[0])}. Slate can read business and creator accounts by username.</p><button id="ig-off">Disconnect</button>` : `<p>This lets Slate read the Instagram accounts you add. You need your own Instagram business or creator account, linked to a Facebook Page.</p><button id="ig">Connect Instagram</button>`}</section>
    <section><h1>Channel name</h1><form id="name" class="row"><input class="grow" id="n-n" required maxlength="60" aria-label="Channel name" value="${esc(S.channel)}"><button>Rename</button></form></section>
    <section><h1>What to research for ${esc(S.channel)}</h1><form id="set"><p class="soft">One search per line. Each one uses one of the day's 100 free searches, shared by all your channels.${s.lengths?.length > 1 ? " Long form searches here use two each, to cover videos over 20 minutes as well." : ""}</p>${S.niche ? `<label><span>${S.niche.wide ? "Niche words. A video counts when its title, tags or channel mention every word on a line." : "Niche words. Put the most telling ones in the first eight lines."}</span><textarea id="s-w" rows="8">${esc(S.niche.words.join("\n"))}</textarea></label><label><span>Topics to group videos by</span><textarea id="s-t" rows="8">${esc(S.niche.topics.join("\n"))}</textarea></label>` : ""}<label><span>Short form searches</span><textarea id="s-q" rows="12">${esc(s.searches.join("\n"))}</textarea></label>
    <label><span>Long form searches</span><textarea id="s-l" rows="12">${esc(s.longSearches.join("\n"))}</textarea></label>
    <label><span>Skip titles containing, one per line</span><textarea id="s-x" rows="6">${esc(s.exclude.join("\n"))}</textarea></label>
    <label><span>Videos from the last</span><select id="s-d">${RANGES.map(([d]) => `<option value="${d}" ${d === s.days ? "selected" : ""}>${plural(d, "day")}</option>`).join("")}</select></label>
    <label class="check"><input type="checkbox" id="s-a" ${s.daily ? "checked" : ""}> Run by itself once a day while Slate is open</label><button class="main">Save settings</button></form></section>${S.hidden ? `<section><h1>Not our niche</h1><p>You have hidden ${plural(S.hidden, "video")}. A second one from the same channel hides the whole channel.</p><button id="back">Bring them back</button></section>` : ""}${S.channels.length > 1 ? `<section><h1>Remove ${esc(S.channel)}</h1><p>This deletes its research, reference accounts and saved topics from Slate.</p><button id="gone">Remove channel</button></section>` : ""}</div>`;
  if ($("#add-key")) $("#add-key").onclick = keyBox;
  $("#name").onsubmit = guard(async (e) => { e.preventDefault(); await call("/channel", { rename: true, name: $("#n-n").value }); await refresh(); toast("Renamed."); });
  if ($("#pass")) $("#pass").onsubmit = guard(async (e) => { e.preventDefault(); await call("/password", { password: $("#p").value }); await refresh(); toast("Password saved."); });
  if ($("#p-off")) $("#p-off").onclick = guard(async () => { if (!confirm("Turn off phone access? It signs out your phones, closes Slate to everyone you've invited, and you'll need to choose a password again.")) return; await call("/password", { off: true }); await refresh(); toast("Phone access is off."); });
  if ($("#drop")) $("#drop").onclick = guard(async () => { if (!confirm("Remove your YouTube key? Research stops until you add one again.")) return; await call("/key", { remove: true }); await refresh(); });
  if ($("#ig")) $("#ig").onclick = instagramBox;
  if ($("#ig-off")) $("#ig-off").onclick = ownerOnPhone() ? disconnectInstagram : guard(async () => { if (!confirm("Disconnect Instagram? To connect again you'll need a new token.")) return; await call("/instagram", { remove: true }); await refresh(); });
  if ($("#gone")) $("#gone").onclick = guard(async () => { if (!confirm(`Remove ${S.channel} and everything saved for it? This can't be undone.`)) return; const { id } = await call("/channel", { remove: true }); await open(id, "week"); });
  if ($("#back")) $("#back").onclick = guard(async () => { await call("/hide", { reset: true }); await refresh(); });
  const lines = (id) => $(id)?.value.split("\n") ?? [];
  $("#set").onsubmit = guard(async (e) => { e.preventDefault(); await call("/settings", { words: lines("#s-w"), topics: lines("#s-t"), searches: lines("#s-q"), longSearches: lines("#s-l"), exclude: lines("#s-x"), days: $("#s-d").value, daily: $("#s-a").checked }); await refresh(); toast("Saved. The next run uses these."); });
}
$("#run").onclick = guard(async () => { if (!S.hasKey) return REMOTE && S.me.owner ? go("settings") : keyBox(); if (!hasNiche()) return go("accounts"); runBox(); });
// The phone's back gesture moves between sections.
addEventListener("hashchange", () => { if (REMOTE && inviteIn(location.hash)) { invite = inviteIn(location.hash); history.replaceState(null, "", location.pathname + location.search); return signIn(); } const v = location.hash.slice(1); if (S && v !== view && VIEWS.includes(v)) go(v); });
// Coming back to a page left open on a phone shows fresh numbers, unless something is being typed.
document.addEventListener("visibilitychange", () => { if (!document.hidden && S && Date.now() - loaded > 60000 && view !== "settings" && !$("#dialog").open && !document.activeElement?.matches("input,textarea,select")) guard(refresh)(); });
if (REMOTE && server && (invite || !localStorage.getItem("slate-login"))) signIn();
else refresh().catch((e) => { if ($(".login")) return; $("#run").hidden = true; $("#main").innerHTML = `<div class="empty"><b>Slate didn't open</b><p>${esc(e.message)}</p><button id="again">Try again</button></div>`; $("#again").onclick = () => location.reload(); });
