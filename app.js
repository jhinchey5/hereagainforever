/* Here Again — Stage 1 home page.
   All memorial content comes from memorials.json (the canonical data file —
   see DATA.md). If the JSON can't be fetched (e.g. previewing from a local
   file), the identical copy in data-fallback.js is used instead. */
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

  function statusPill(m) {
    if (m.status === "still_here") {
      return '<span class="status-pill here">Still here · weekly questions</span>';
    }
    return '<span class="status-pill">Being remembered</span>';
  }

  function renderMemorialCards(data) {
    var host = document.getElementById("memorial-cards");
    if (!host || !data.memorials) return;
    host.innerHTML = data.memorials
      .filter(function (m) { return m.listed !== false; })
      .map(function (m) {
        return (
          '<a class="memorial-card" href="memorial.html?id=' + encodeURIComponent(m.id) + '">' +
          '<div class="testimonial-avatar" aria-hidden="true">' + esc(m.initials || "") + "</div>" +
          "<h3>" + esc(m.name) + "</h3>" +
          "<p>" + esc(m.relationship) + "</p>" +
          statusPill(m) +
          "</a>"
        );
      })
      .join("");
  }

  function renderFeatured(data) {
    var linda = (data.memorials || [])[0];
    if (!linda || !linda.testimonial) return;
    var quote = document.getElementById("linda-quote");
    var by = document.getElementById("linda-attribution");
    var initials = document.getElementById("linda-initials");
    var heading = document.getElementById("linda-heading");
    if (initials) initials.textContent = linda.initials || "";
    if (heading) heading.textContent = linda.name;
    if (quote) {
      // Keep the highlighted first saying styled, as in the earlier versions.
      var q = linda.testimonial.quote;
      var first = linda.sayings && linda.sayings[0] ? "‘" + linda.sayings[0].text + "’" : null;
      if (first && q.indexOf(first) !== -1) {
        var parts = q.split(first);
        quote.innerHTML =
          "“" + esc(parts[0]) + '<span class="saying">' + esc(first) + "</span>" + esc(parts.slice(1).join(first)) + "”";
      } else {
        quote.textContent = "“" + q + "”";
      }
    }
    if (by) by.textContent = "— " + linda.testimonial.attribution;
  }

  /* Weekly question band (questions live in memorials.json -> site.weeklyQuestions) */
  var questions = [];
  var qIndex = 0;

  function currentQuestion() {
    return questions[qIndex] || "";
  }

  function paintQuestion() {
    var el = document.getElementById("weekly-question");
    if (el) el.textContent = "“" + currentQuestion() + "”";
    var mail = document.getElementById("email-question");
    if (mail) {
      mail.href =
        "mailto:?subject=" +
        encodeURIComponent("A question for you — from Here Again") +
        "&body=" +
        encodeURIComponent(
          currentQuestion() +
            "\n\nTake your time — answer in your own words, whenever you're ready.\n\n— sent with Here Again (hereagainforever.com)"
        );
    }
  }

  function flash(msg) {
    var el = document.getElementById("question-status");
    if (el) el.textContent = msg;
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

  function wireQuestionBand(data) {
    questions = (data.site && data.site.weeklyQuestions) || [];
    if (!questions.length) return;
    // Rotate gently: a different starting question each week of the year.
    var week = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
    qIndex = week % questions.length;
    paintQuestion();

    var next = document.getElementById("next-question");
    if (next) {
      next.addEventListener("click", function () {
        var n = qIndex;
        if (questions.length > 1) {
          do { n = Math.floor(Math.random() * questions.length); } while (n === qIndex);
        }
        qIndex = n;
        paintQuestion();
        flash("");
      });
    }
    var copy = document.getElementById("copy-question");
    if (copy) {
      copy.addEventListener("click", function () {
        copyText(currentQuestion(), function (ok) {
          flash(ok ? "Question copied — paste it anywhere." : "Copy didn't work here — long-press the question to copy it.");
        });
      });
    }
  }

  loadData()
    .then(function (data) {
      renderMemorialCards(data);
      renderFeatured(data);
      wireQuestionBand(data);
    })
    .catch(function () {
      /* Static fallback content in index.html stays visible. */
    });
})();
