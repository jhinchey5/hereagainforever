/* Here Again — Stage 1 memorial page.
   Renders one memorial entirely from memorials.json (see DATA.md).
   Stage 1 is view/share-first: family adding their own material arrives in
   Stage 2, and every field shown here is carried forward from the data file. */
(function () {
  "use strict";

  function loadData() {
    return fetch("memorials.json", { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("memorials.json: " + r.status);
        return r.json();
      })
      .catch(function () {
        if (window.HERE_AGAIN_DATA) return window.HERE_AGAIN_DATA;
        throw new Error("No memorial data available");
      });
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function firstName(name) {
    return String(name || "").split(" ")[0] || "them";
  }

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { done(true); },
        function () { done(false); }
      );
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }
  }

  function flash(msg) {
    var el = document.getElementById("share-status");
    if (el) el.textContent = msg;
  }

  function render(m) {
    document.title = m.name + " — Here Again";
    document.getElementById("m-initials").textContent = m.initials || "";
    document.getElementById("m-name").textContent = m.name;
    document.getElementById("m-relationship").textContent = m.relationship || "";
    var line = document.getElementById("m-line");
    if (m.line) {
      line.textContent = m.line;
      line.hidden = false;
    }
    var status = document.getElementById("m-status");
    if (m.status === "still_here") {
      status.textContent = "Here with us · weekly questions";
      status.classList.add("here");
      document.getElementById("sayings-heading").textContent = "The things they say";
      document.getElementById("voice-heading").textContent = "Their voice";
    }

    /* Photographs — graceful until Jim adds Linda's photos. */
    var photos = (m.media && m.media.photos) || [];
    var photoHost = document.getElementById("m-photos");
    if (photos.length) {
      photoHost.innerHTML =
        '<div class="photo-grid">' +
        photos
          .map(function (p) {
            return '<figure style="margin:0"><img src="' + esc(p.src) + '" alt="' + esc(p.alt || m.name) + '" loading="lazy" />' +
              (p.caption ? '<figcaption style="color:var(--muted); font-size:.9rem; margin-top:.3rem">' + esc(p.caption) + "</figcaption>" : "") +
              "</figure>";
          })
          .join("") +
        "</div>";
    } else {
      photoHost.innerHTML =
        '<div class="empty-note">Photographs are on their way — the family is gathering them. When they arrive, they will live here, beside her sayings and her voice.</div>';
    }

    /* Voice recordings — graceful until the voicemail is added. */
    var audio = (m.media && m.media.audio) || [];
    var audioHost = document.getElementById("m-audio");
    if (audio.length) {
      audioHost.innerHTML = audio
        .map(function (a) {
          return '<div style="margin-bottom:1rem"><strong>' + esc(a.title || "A recording") + "</strong>" +
            (a.note ? '<p style="margin:.2rem 0 0; color:var(--ink-soft)">' + esc(a.note) + "</p>" : "") +
            '<audio controls preload="metadata" src="' + esc(a.src) + '"></audio></div>';
        })
        .join("");
    } else {
      audioHost.innerHTML =
        '<div class="empty-note">Her voice is coming to this page — a saved voicemail is being prepared for upload. Hearing her here is the heart of Here Again, and it arrives as soon as the recording does.</div>';
    }

    /* Sayings */
    var sayings = m.sayings || [];
    document.getElementById("m-sayings").innerHTML = sayings.length
      ? sayings
          .map(function (s) {
            return "<li>“" + esc(s.text) + "”" +
              (s.context ? '<span class="context">' + esc(s.context) + "</span>" : "") +
              "</li>";
          })
          .join("")
      : '<li style="font-family:inherit; font-size:1rem; color:var(--ink-soft)">No sayings gathered yet.</li>';

    /* Stories */
    var stories = m.stories || [];
    document.getElementById("m-stories").innerHTML = stories.length
      ? stories
          .map(function (s) {
            return '<article class="story">' +
              (s.title ? "<h3>" + esc(s.title) + "</h3>" : "") +
              "<p>" + esc(s.body) + "</p>" +
              (s.author ? '<p class="byline">— ' + esc(s.author) + "</p>" : "") +
              "</article>";
          })
          .join("")
      : '<div class="empty-note">No stories gathered yet.</div>';

    /* Testimonial */
    if (m.testimonial && m.testimonial.quote) {
      document.getElementById("m-testimonial").textContent = "“" + m.testimonial.quote + "”";
      document.getElementById("m-testimonial-by").textContent = "— " + (m.testimonial.attribution || "");
    }

    renderInvite(m);
  }

  function renderInvite(m) {
    var fn = firstName(m.name);
    var inviteUrl = m.inviteUrl;
    var inviteText =
      "I'm gathering memories of " + m.name + " on Here Again — stories, photographs, and recordings of " +
      fn + "'s voice, so we can keep " + fn + " close. I'd love yours to be part of it: " + inviteUrl;

    document.getElementById("m-invite-text").textContent =
      fn + "’s memorial has its own QR code. Send it to family, or print it for a card or frame — everyone who loved " +
      fn + " can be part of keeping " + fn + " close.";
    document.getElementById("m-invite-url").value = inviteUrl;
    document.getElementById("sms-btn").href = "sms:?&body=" + encodeURIComponent(inviteText);
    document.getElementById("email-btn").href =
      "mailto:?subject=" + encodeURIComponent("Memories of " + m.name) + "&body=" + encodeURIComponent(inviteText);

    /* QR code for the memorial's invite address. */
    var qrHost = document.getElementById("m-qr");
    var fallback = document.getElementById("m-qr-fallback");
    var saveBtn = document.getElementById("save-qr-btn");
    function qrFallback() {
      if (fallback) {
        fallback.hidden = false;
        fallback.textContent = inviteUrl;
      }
      if (saveBtn) saveBtn.style.display = "none";
    }
    if (window.QRCode) {
      try {
        new window.QRCode(qrHost, {
          text: inviteUrl,
          width: 176,
          height: 176,
          correctLevel: window.QRCode.CorrectLevel.M,
        });
        setTimeout(function () {
          var img = qrHost.querySelector("img");
          var canvas = qrHost.querySelector("canvas");
          if (img && img.src) {
            saveBtn.href = img.src;
          } else if (canvas) {
            saveBtn.href = canvas.toDataURL("image/png");
          }
          saveBtn.setAttribute("download", "here-again-" + m.slug + "-qr.png");
        }, 60);
      } catch (e) {
        qrFallback();
      }
    } else {
      qrFallback();
    }

    /* Share buttons */
    document.getElementById("share-btn").addEventListener("click", function () {
      var shareData = { title: m.name + " — Here Again", text: inviteText, url: inviteUrl };
      if (navigator.share) {
        navigator.share(shareData).catch(function () { /* dismissed */ });
      } else {
        copyText(inviteText, function (ok) {
          flash(ok ? "Invite copied — paste it into a text, email, or Messenger." : "Copy didn't work here — use the Text or Email buttons instead.");
        });
      }
    });
    document.getElementById("copy-link-btn").addEventListener("click", function () {
      copyText(inviteUrl, function (ok) {
        flash(ok ? "Invite link copied." : "Copy didn't work here — the link is in the box below.");
      });
    });
  }

  function showMissing() {
    document.getElementById("memorial-root").hidden = true;
    document.getElementById("memorial-missing").hidden = false;
  }

  var id = new URLSearchParams(window.location.search).get("id");
  loadData()
    .then(function (data) {
      var m = (data.memorials || []).filter(function (x) {
        return x.id === id || x.slug === id;
      })[0];
      if (!m) {
        showMissing();
        return;
      }
      render(m);
    })
    .catch(showMissing);
})();
