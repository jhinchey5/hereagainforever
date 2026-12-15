// Here Again Phase 2 — shared Supabase client (publishable/anon key only).
// The secret/service-role key must never appear in frontend code.
window.HA_SUPABASE_URL = "https://wiicjdlfugpizdeugkhk.supabase.co";
window.HA_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_kHFaXR1qnhdkZ_nwImX-yw_bYdUd9WJ";
window.ha = window.supabase.createClient(window.HA_SUPABASE_URL, window.HA_SUPABASE_PUBLISHABLE_KEY);

window.haEsc = function (s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
};

window.haStatus = function (el, msg, kind) {
  el.textContent = msg || "";
  el.className = "status" + (kind ? " " + kind : "");
};

// Ensure a profiles row exists for the signed-in user.
// Schema note: there is no auth trigger creating profiles, and
// memorials.owner_id references profiles(id), so this upsert is required
// before a new user can own a memorial.
window.haEnsureProfile = async function (user) {
  if (!user) return;
  var name = (user.user_metadata && user.user_metadata.display_name) || null;
  var res = await window.ha.from("profiles")
    .upsert({ id: user.id, display_name: name }, { onConflict: "id", ignoreDuplicates: true });
  if (res.error) console.warn("profile upsert:", res.error.message);
};

window.haSignedUrl = async function (path, download) {
  if (!path) return null;
  var opts = download ? { download: true } : undefined;
  var res = await window.ha.storage.from("memorial-media").createSignedUrl(path, 3600, opts);
  if (res.error) { console.warn("signed url:", res.error.message); return null; }
  return res.data.signedUrl;
};

// Join-the-family-circle box. `code` is the memorial invite code;
// `returnTo` is the page (with query) to come back to after sign-in,
// so the invite code survives the login round trip.
window.haRenderJoinCircle = async function (el, code, returnTo) {
  if (!el || !code) return;
  el.hidden = false;
  var s = await window.ha.auth.getSession();
  var user = s.data.session && s.data.session.user;
  if (!user) {
    el.innerHTML = '<h2 class="serif" style="margin-top:0">Join the family circle</h2>' +
      '<p class="hint">Circle members can visit the memorial and see everything the family has shared. ' +
      'Sign in first, then ask to join — the owner approves each request.</p>' +
      '<p><a class="btn btn-ghost" href="login.html?next=' + encodeURIComponent(returnTo) + '">Sign in to join the circle</a></p>';
    return;
  }
  el.innerHTML = '<h2 class="serif" style="margin-top:0">Join the family circle</h2>' +
    '<p class="hint">Ask to join as ' + window.haEsc(user.email) + '. ' +
    'The owner approves each request before the memorial opens to you.</p>' +
    '<p><button class="btn btn-primary" type="button" id="join-circle-btn">Join the family circle</button></p>' +
    '<p class="status" id="join-circle-status" role="status" aria-live="polite"></p>';
  var btn = el.querySelector("#join-circle-btn");
  var st = el.querySelector("#join-circle-status");
  btn.addEventListener("click", async function () {
    btn.disabled = true;
    window.haStatus(st, "Sending your request…");
    var res = await window.ha.rpc("join_circle", { code: code });
    if (res.error) {
      window.haStatus(st, res.error.message || "Something went wrong. Please try again.", "error");
      btn.disabled = false;
      return;
    }
    var status = (res.data && (res.data.status || res.data)) || "pending";
    if (status === "active") {
      window.haStatus(st, "You're in the family circle — welcome. Reload to visit the memorial.", "ok");
    } else if (status === "removed") {
      window.haStatus(st, "Your request couldn't be added. Please check with the family member who sent the invite.", "error");
      btn.disabled = false;
    } else {
      window.haStatus(st, "Request sent. Once the owner approves it, the memorial opens to you — we'll keep your place here.", "ok");
    }
    btn.textContent = status === "active" ? "In the family circle" : "Request sent";
  });
};

window.haHeader = function (active) {
  var links = [
    ["index.html", "Home"],
    ["login.html", "Sign in"],
    ["owner.html", "Owner"],
    ["memorial-live.html", "Memorial"],
    ["circles.html", "Circles"]
  ];
  var nav = links.map(function (l) {
    return '<a href="' + l[0] + '"' + (l[0] === active ? ' aria-current="page"' : "") + ">" + l[1] + "</a>";
  }).join("");
  return '<header class="brand-row"><div class="brand"><div class="brand-mark" aria-hidden="true">✦</div>' +
    '<div><div class="brand-name"><a href="index.html" style="color:inherit;text-decoration:none">Here Again</a></div>' +
    '<div class="brand-tag">A private place to preserve a life, together.</div></div></div>' +
    '<nav class="brand-nav" aria-label="Here Again">' + nav + "</nav></header>" +
    '<div class="boundary" role="note"><strong>Memorial, not replacement.</strong> ' +
    "<span>Here Again preserves memories and contributions. It never claims to be the person being remembered.</span></div>";
};
