// Unlock overlay: name + email + agreement to the Coder community guidelines before using the generator.
(() => {
  const cfg = window.BADGE_CONFIG || {};
  const hs = cfg.hubspot || {};
  const sending = Boolean(hs.portalId && hs.formGuid);
  const KEY = "coder-homelab-badge-unlocked";
  const $ = (id) => document.getElementById(id);
  const gate = $("gate"), main = document.querySelector("main");
  const form = $("gateForm"), nameEl = $("gateName"), emailEl = $("gateEmail");
  const agreeEl = $("gateAgree"), updatesEl = $("gateUpdates"), errEl = $("gateError"), btn = $("gateSubmit");

  $("gateGuidelines").href = cfg.guidelinesUrl;
  $("gatePrivacy").href = cfg.privacyUrl;
  $("gateDataNote").hidden = !sending;
  $("gateLocalNote").hidden = sending;
  const canSubscribe = sending && Number.isInteger(hs.subscriptionTypeId);
  $("gateUpdatesRow").hidden = !canSubscribe;

  function unlock(name) {
    gate.hidden = true;
    main.removeAttribute("inert");
    main.removeAttribute("aria-hidden");
    const badgeName = document.getElementById("name");
    if (name && badgeName && !badgeName.value) {
      badgeName.value = name;
      badgeName.dispatchEvent(new Event("input", { bubbles: true }));
    }
    badgeName && badgeName.focus();
  }

  let remembered = false;
  try { remembered = localStorage.getItem(KEY) === "1"; } catch (_) {}
  if (remembered) { unlock(); return; }

  gate.hidden = false;
  main.setAttribute("inert", "");
  main.setAttribute("aria-hidden", "true");
  nameEl.focus();

  const showError = (msg) => { errEl.textContent = msg; errEl.hidden = !msg; };
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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
    if (!EMAIL.test(email) || email.length > 254) return showError("Please enter a valid email address."), emailEl.focus();
    if (!agreeEl.checked) return showError("Please agree to the Coder community guidelines to continue."), agreeEl.focus();
    showError("");

    if (sending) {
      btn.disabled = true; btn.textContent = "Unlocking…";
      const parts = name.split(" ");
      const lastname = parts.length > 1 ? parts.pop() : "";
      const body = {
        fields: [
          { objectTypeId: "0-1", name: "firstname", value: parts.join(" ") },
          { objectTypeId: "0-1", name: "lastname", value: lastname },
          { objectTypeId: "0-1", name: "email", value: email },
        ],
        context: { pageUri: location.origin + location.pathname, pageName: "Coder HomeLab Badge Generator" },
        legalConsentOptions: {
          consent: {
            consentToProcess: true,
            text: "I agree my badge will follow the Coder community guidelines, and I allow Coder to store my name and email to provide this tool.",
            communications: canSubscribe && updatesEl.checked
              ? [{ value: true, subscriptionTypeId: hs.subscriptionTypeId, text: "Send me Coder HomeLab community updates." }]
              : [],
          },
        },
      };
      try {
        const res = await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${encodeURIComponent(hs.portalId)}/${encodeURIComponent(hs.formGuid)}`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(String(res.status));
      } catch (_) {
        btn.disabled = false; btn.textContent = "Unlock the badge generator";
        return showError("Something went wrong saving your details. Please try again in a moment.");
      }
    }

    try { localStorage.setItem(KEY, "1"); } catch (_) {}
    unlock(name);
  });
})();
