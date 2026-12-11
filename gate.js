// Unlock overlay: name + email + agreement to the Coder community guidelines before using the generator.
// Saves the sign-up through /api/unlock and remembers the returned id so badge downloads can be linked to it.
(() => {
  const cfg = window.BADGE_CONFIG || {};
  const onPages = /\.github\.io$/i.test(location.hostname);
  if (onPages && cfg.canonicalUrl) { location.replace(cfg.canonicalUrl + location.search); return; }
  const backend = !onPages && Boolean(cfg.api);
  const KEY = "coder-homelab-badge-unlocked", ID_KEY = "coder-homelab-signup-id";
  const $ = (id) => document.getElementById(id);
  const gate = $("gate"), main = document.querySelector("main");
  const form = $("gateForm"), nameEl = $("gateName"), emailEl = $("gateEmail"), hpEl = $("gateWebsite");
  const agreeEl = $("gateAgree"), errEl = $("gateError"), btn = $("gateSubmit");

  $("gateGuidelines").href = cfg.guidelinesUrl;
  $("gatePrivacy").href = cfg.privacyUrl;
  $("gateDataNote").hidden = !backend;
  $("gateLocalNote").hidden = backend;

  function unlock(name) {
    gate.hidden = true;
    main.removeAttribute("inert");
    main.removeAttribute("aria-hidden");
    const badgeName = $("name");
    if (name && badgeName && !badgeName.value) {
      badgeName.value = name;
      badgeName.dispatchEvent(new Event("input", { bubbles: true }));
    }
    badgeName && badgeName.focus();
  }

  let remembered = false;
  try { remembered = localStorage.getItem(KEY) === "1" && (!backend || Boolean(localStorage.getItem(ID_KEY))); } catch (_) {}
  if (remembered) { unlock(); return; }

  gate.hidden = false;
  main.setAttribute("inert", "");
  main.setAttribute("aria-hidden", "true");
  nameEl.focus();

  const showError = (msg) => { errEl.textContent = msg; errEl.hidden = !msg; };
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const MESSAGES = {
    invalid_name: "Please enter your real name.",
    invalid_email: "Please enter a valid email address.",
    must_agree: "Please agree to the Coder community guidelines to continue.",
    too_many: "Too many attempts. Please try again in a little while.",
  };

  nameEl.addEventListener("input", () => {
    const { value } = window.BadgeModeration.sanitize(nameEl.value);
    if (value !== nameEl.value) nameEl.value = value;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = nameEl.value.trim().replace(/\s+/g, " ");
    const email = emailEl.value.trim();
    if (name.length < 2) return showError("Please enter your name."), nameEl.focus();
    if (window.BadgeModeration.isInappropriate(name)) return showError("Let's keep it friendly: please use your real name."), nameEl.focus();
    if (!EMAIL.test(email) || email.length > 254) return showError(MESSAGES.invalid_email), emailEl.focus();
    if (!agreeEl.checked) return showError(MESSAGES.must_agree), agreeEl.focus();
    showError("");

    if (backend) {
      btn.disabled = true; btn.textContent = "Unlocking…";
      const reset = () => { btn.disabled = false; btn.textContent = "Unlock the badge generator"; };
      try {
        const res = await fetch(`${cfg.api}/unlock`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, agree: true, website: hpEl.value, page: location.origin + location.pathname }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.id) { reset(); return showError(MESSAGES[data.error] || "Something went wrong saving your details. Please try again in a moment."); }
        try { localStorage.setItem(ID_KEY, data.id); } catch (_) {}
      } catch (_) {
        reset();
        return showError("Couldn't reach the server. Check your connection and try again.");
      }
    }

    try { localStorage.setItem(KEY, "1"); } catch (_) {}
    unlock(name);
  });
})();
