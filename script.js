// LittleGuardian landing page scripts: menu, room alert demo, waitlist form.
(function () {
  "use strict";

  // 1. Mobile menu
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  // 2. Footer year
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // 3. Room alert demo
  var slider = document.getElementById("room-temp");
  var limitInput = document.getElementById("limit");
  var out = document.getElementById("temp-out");
  var status = document.getElementById("temp-status");
  var detail = document.getElementById("temp-detail");
  var hubMini = document.getElementById("hub-mini");
  var meterFill = document.getElementById("meter-fill");
  var meterLimit = document.getElementById("meter-limit");

  function pct(value) {
    return Math.max(0, Math.min(100, (value - 16) / (36 - 16) * 100));
  }

  function updateDemo() {
    if (!slider || !limitInput) return;
    var temp = parseFloat(slider.value);
    var limit = parseFloat(limitInput.value);
    if (isNaN(limit)) limit = 24;
    var alert = temp > limit;
    out.textContent = temp.toFixed(1) + " \u00B0C";
    meterFill.style.width = pct(temp) + "%";
    meterLimit.style.left = "calc(" + pct(limit) + "% - 1px)";
    meterFill.classList.toggle("is-alert", alert);
    hubMini.classList.toggle("is-alert", alert);
    if (alert) {
      status.className = "status status--alert";
      status.textContent = "Above your limit";
      detail.textContent = "The hub shows a visual alert and sounds its buzzer, and the app sends you a notification.";
    } else {
      status.className = "status status--ok";
      status.textContent = "Within your limit";
      detail.textContent = "The hub light stays calm and no alert is sent.";
    }
  }
  if (slider && limitInput) {
    slider.addEventListener("input", updateDemo);
    limitInput.addEventListener("input", updateDemo);
    updateDemo();
  }

  // 4. Waitlist form
  // To collect real sign-ups, paste the URL of a form service here (for example a Formspree endpoint).
  // While this is empty the form runs in demo mode and keeps entries only in this browser.
  var FORM_ENDPOINT = "";

  var form = document.getElementById("waitlist-form");
  var msg = document.getElementById("form-msg");

  function setError(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function showMessage(text) {
    msg.textContent = text;
    msg.hidden = false;
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var consent = form.elements.consent.checked;
      var ok = true;

      setError("name-err", "");
      setError("email-err", "");
      setError("consent-err", "");
      msg.hidden = true;

      if (!name) { setError("name-err", "Enter your name."); ok = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("email-err", "Enter an email address like name@example.com."); ok = false; }
      if (!consent) { setError("consent-err", "Tick the box to agree before joining."); ok = false; }
      if (!ok) {
        var firstBad = form.querySelector(".error:not(:empty)");
        if (firstBad) {
          var field = firstBad.parentElement.querySelector("input");
          if (field) field.focus();
        }
        return;
      }

      var entry = {
        name: name,
        email: email,
        role: form.elements.role.value,
        language: form.elements.language.value,
        message: form.elements.message.value.trim(),
        joined: new Date().toISOString()
      };

      if (FORM_ENDPOINT) {
        fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(entry)
        }).then(function (res) {
          if (!res.ok) throw new Error("Request failed");
          form.reset();
          showMessage("Thank you, " + name + ". You are on the waitlist.");
        }).catch(function () {
          showMessage("Something went wrong and your details were not sent. Please try again in a moment.");
        });
      } else {
        try {
          var list = JSON.parse(localStorage.getItem("lg-waitlist") || "[]");
          list.push(entry);
          localStorage.setItem("lg-waitlist", JSON.stringify(list));
        } catch (err) { /* storage may be unavailable */ }
        form.reset();
        showMessage("Demo mode: your sign-up was saved only on this device. The team has not received it yet.");
      }
    });
  }
})();

// 5. Loading screen, sticky header, active section, reveals, sample report
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Loading screen: progress follows real page load, capped at about 2 seconds
  var loader = document.getElementById("loader");
  var fill = document.getElementById("loader-fill");
  var pctEl = document.getElementById("loader-pct");
  var ring = document.getElementById("loader-ring");
  var step = document.getElementById("loader-step");
  var steps = [[0, "Preparing your space"], [35, "Loading care tools"], [70, "Checking the nursery"], [100, "Welcome"]];
  var p = 0, loaded = false, start = Date.now();
  window.addEventListener("load", function () { loaded = true; });
  function tick() {
    var forced = Date.now() - start > 2800;
    var target = (loaded || forced) ? 100 : 90;
    p = Math.min(target, p + (reduce ? 25 : (target - p > 30 ? 1.6 : 0.9)));
    fill.style.width = p + "%";
    pctEl.textContent = Math.round(p);
    ring.style.strokeDashoffset = 502.65 * (1 - p / 100);
    steps.forEach(function (s) { if (p >= s[0]) step.textContent = s[1]; });
    if (p >= 100) {
      setTimeout(function () {
        loader.classList.add("done");
        document.body.classList.remove("is-loading");
        try { sessionStorage.setItem("lg-seen", "1"); } catch (e) {}
        setTimeout(function () { loader.remove(); }, 1400);
      }, 400);
    } else requestAnimationFrame(tick);
  }
  if (loader && loader.isConnected) requestAnimationFrame(tick);

  // Header shadow once the page scrolls
  var bar = document.getElementById("topbar");
  function onScroll() { bar.classList.toggle("scrolled", window.scrollY > 20); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Page transitions: fade out, then go to the next page
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || reduce || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
    var href = a.getAttribute("href");
    if (!/^[\w-]+\.html$/.test(href) || "startViewTransition" in document) return;
    e.preventDefault();
    document.body.classList.add("leaving");
    setTimeout(function () { location.href = href; }, 260);
  });
  window.addEventListener("pageshow", function () { document.body.classList.remove("leaving"); });

  // Fade sections in as they appear
  var rev = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); rev.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) { rev.observe(el); });

  // Sample report data (example baby, not a real record)
  var weeks = [
    { growth: "6.9 kg", feed: "7.4", sleep: "14 h 20 m", room: "96%", hours: [14.5, 13.8, 14.9, 14.2, 13.6, 14.7, 14.6],
      dev: "Holds head steady. Next to watch: babbling with consonant sounds.", cry: "11 episodes, average 6 minutes. Fewer than last week." },
    { growth: "6.7 kg", feed: "7.8", sleep: "13 h 50 m", room: "88%", hours: [13.2, 14.1, 13.5, 13.9, 14.4, 13.6, 14.0],
      dev: "Turns towards sounds. Holding head steady most of the time.", cry: "15 episodes, average 8 minutes." }
  ];
  var days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var barsEl = document.getElementById("bars");
  function showWeek(i) {
    var w = weeks[i];
    document.querySelectorAll("[data-k]").forEach(function (el) { el.textContent = w[el.getAttribute("data-k")]; });
    barsEl.innerHTML = w.hours.map(function (h, d) {
      return '<div style="height:' + ((h - 10) / 6 * 100) + '%" title="' + h + ' hours"><span>' + days[d] + "</span></div>";
    }).join("");
    barsEl.setAttribute("aria-label", "Sleep hours by day: " + w.hours.join(", "));
  }
  var tabs = document.querySelectorAll(".tabs button");
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (o) { o.setAttribute("aria-selected", String(o === t)); });
      showWeek(+t.getAttribute("data-week"));
    });
  });
  if (barsEl) { barsEl.setAttribute("role", "img"); showWeek(0); }
})();
