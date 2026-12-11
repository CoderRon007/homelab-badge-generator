// Homelab Badge Generator: live canvas badge (1080x1620, 2:3 portrait like a 4x6 conference badge)
(() => {
  const W = 1080, H = 1620;
  const C = {
    black: "#090B0B", cinder: "#18171A", smoke: "#2F2D33", white: "#FFFFFF",
    ember: "#FF8067", sunset: "#A13000", muted: "#8D8A93", purple: "#BC7CFF",
  };
  const SANS = '"Geist", "Inter", system-ui, sans-serif';
  const MONO = '"Geist Mono", ui-monospace, Menlo, monospace';

  const $ = (id) => document.getElementById(id);
  const canvas = $("badge");
  const ctx = canvas.getContext("2d");
  const inputs = { name: $("name"), github: $("github"), infra: $("infra"), hardware: $("hardware") };
  const chips = [...document.querySelectorAll(".chip")];
  const photoInput = $("photoInput"), photoDrop = $("photoDrop"), photoPreview = $("photoPreview"), photoEmpty = $("photoEmpty");

  let photo = null; // HTMLImageElement
  const logo = new Image();
  logo.src = "homelab-logo-vertical-white.svg"; // official Coder HomeLab logo (vertical lockup)
  logo.onload = () => render();

  // ---------- helpers ----------
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const font = (weight, size, fam = SANS) => `${weight} ${size}px ${fam}`;

  function fitText(text, maxW, weight, start, min, fam = SANS) {
    let size = start;
    ctx.font = font(weight, size, fam);
    while (size > min && ctx.measureText(text).width > maxW) { size -= 2; ctx.font = font(weight, size, fam); }
    return size;
  }

  function wrap(text, maxW, maxLines) {
    const words = text.split(/\s+/).filter(Boolean);
    const lines = []; let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width <= maxW) line = test;
      else { if (line) lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      let last = kept[maxLines - 1];
      while (ctx.measureText(last + "…").width > maxW && last.length) last = last.slice(0, -1);
      kept[maxLines - 1] = last + "…";
      return kept;
    }
    return lines;
  }

  function hash(str) {
    let h = 2166136261;
    for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function initials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  }

  const flagged = new Set();
  const safe = (k) => (flagged.has(k) ? "" : inputs[k].value.trim());
  function state() {
    return {
      name: safe("name"),
      github: safe("github"),
      infra: safe("infra"),
      hardware: safe("hardware"),
      why: chips.filter((c) => c.getAttribute("aria-pressed") === "true").map((c) => c.textContent.trim()),
    };
  }

  // ---------- render ----------
  function render() {
    const s = state();
    const pad = 84;
    ctx.clearRect(0, 0, W, H);

    // card base
    ctx.save();
    rr(0, 0, W, H, 56); ctx.clip();
    ctx.fillStyle = C.cinder; ctx.fillRect(0, 0, W, H);

    // ambient glow (environmental, not on the logo)
    let g = ctx.createRadialGradient(W * 0.9, -60, 40, W * 0.9, -60, 900);
    g.addColorStop(0, "rgba(255,128,103,0.55)"); g.addColorStop(0.45, "rgba(161,48,0,0.25)"); g.addColorStop(1, "rgba(161,48,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createRadialGradient(-80, H * 0.62, 20, -80, H * 0.62, 700);
    g.addColorStop(0, "rgba(188,124,255,0.22)"); g.addColorStop(1, "rgba(188,124,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // subtle grid texture
    ctx.strokeStyle = "rgba(255,255,255,0.025)"; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }

    // lanyard slot
    ctx.fillStyle = C.black; rr(W / 2 - 90, 44, 180, 30, 15); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 2; ctx.stroke();

    // header: official Coder HomeLab logo (vertical lockup) + HOMELAB COMMUNITY
    const logoW = 447, logoH = 152, logoY = 112;
    if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, pad, logoY, logoW, logoH);
    ctx.fillStyle = C.muted; ctx.font = font(500, 26, MONO); ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillText("HOMELAB COMMUNITY", W - pad, logoY + 4);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";

    // photo
    const ps = 400, px = pad, py = 318;
    ctx.save(); rr(px, py, ps, ps, 40); ctx.clip();
    if (photo) {
      const r = Math.max(ps / photo.naturalWidth, ps / photo.naturalHeight);
      const w = photo.naturalWidth * r, h = photo.naturalHeight * r;
      ctx.drawImage(photo, px + (ps - w) / 2, py + (ps - h) / 2, w, h);
    } else {
      const pg = ctx.createLinearGradient(px, py, px + ps, py + ps);
      pg.addColorStop(0, "#2a2730"); pg.addColorStop(1, "#1f1d22");
      ctx.fillStyle = pg; ctx.fillRect(px, py, ps, ps);
      ctx.fillStyle = "#55525b"; ctx.font = font(800, 150); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(initials(s.name), px + ps / 2, py + ps / 2 + 6);
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    }
    ctx.restore();
    ctx.strokeStyle = C.ember; ctx.lineWidth = 6; rr(px, py, ps, ps, 40); ctx.stroke();

    // side column next to photo: license id + barcode
    const id = "HL-" + String(hash((s.name || "homelab") + s.github) % 100000).padStart(5, "0");
    const sx = px + ps + 48, sw = W - pad - sx;
    ctx.fillStyle = C.ember; ctx.font = font(500, 24, MONO); ctx.fillText("BADGE NO.", sx, py + 30);
    ctx.fillStyle = C.white; ctx.font = font(600, 46, MONO); ctx.fillText(id, sx, py + 86);
    ctx.fillStyle = C.ember; ctx.font = font(500, 24, MONO); ctx.fillText("ISSUED", sx, py + 156);
    ctx.fillStyle = C.white; ctx.font = font(600, 36, MONO);
    ctx.fillText(new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }).toUpperCase(), sx, py + 202);
    // barcode
    let seed = hash(id + s.name);
    const rand = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0), (seed % 1000) / 1000);
    let bx = sx; const by = py + 250, bh = ps - 250;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    while (bx < sx + sw - 6) { const bw = 3 + Math.floor(rand() * 9); if (rand() > 0.38) ctx.fillRect(bx, by, Math.min(bw, sx + sw - bx), bh); bx += bw + 3 + Math.floor(rand() * 5); }

    // name
    const nameText = s.name || "Your Name";
    const nameY = py + ps + 140;
    const nsize = fitText(nameText, W - pad * 2, 800, 108, 56);
    ctx.fillStyle = s.name ? C.white : "#55525b"; ctx.font = font(800, nsize);
    ctx.fillText(nameText, pad - 2, nameY);

    // github
    let y = nameY + 62;
    if (s.github) {
      ctx.fillStyle = C.ember; ctx.font = font(500, 38, MONO);
      ctx.fillText("@" + s.github, pad, y);
      y += 40;
    }

    // divider
    y += 34;
    ctx.strokeStyle = C.smoke; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke();

    // fields
    const field = (label, value, yy) => {
      ctx.fillStyle = C.ember; ctx.font = font(500, 24, MONO); ctx.fillText(label, pad, yy);
      ctx.font = font(600, 38); ctx.fillStyle = value ? C.white : "#55525b";
      const lines = wrap(value || "—", W - pad * 2, 2);
      lines.forEach((l, i) => ctx.fillText(l, pad, yy + 50 + i * 46));
      return yy + 50 + (lines.length - 1) * 46;
    };
    y = field("INFRASTRUCTURE", s.infra, y + 56);
    y = field("HARDWARE", s.hardware, y + 64);

    // why chips
    const footerH = 150, footerY = H - footerH;
    if (s.why.length) {
      y += 56;
      ctx.fillStyle = C.ember; ctx.font = font(500, 24, MONO); ctx.fillText("WHY I HOMELAB", pad, y);
      y += 22;
      ctx.font = font(700, 30);
      let cx = pad, cy = y; const ch = 62, gap = 14;
      for (const w of s.why) {
        const cw = ctx.measureText(w).width + 56;
        if (cx + cw > W - pad) { cx = pad; cy += ch + gap; }
        if (cy + ch > footerY - 24) break;
        ctx.fillStyle = C.sunset; rr(cx, cy, cw, ch, ch / 2); ctx.fill();
        ctx.fillStyle = C.white; ctx.textBaseline = "middle"; ctx.fillText(w, cx + 28, cy + ch / 2 + 1); ctx.textBaseline = "alphabetic";
        cx += cw + gap;
      }
    }

    // footer band (role strip, like a conference badge)
    ctx.fillStyle = C.sunset; ctx.fillRect(0, footerY, W, footerH);
    const fg = ctx.createLinearGradient(0, footerY, W, footerY);
    fg.addColorStop(0, "rgba(255,128,103,0.0)"); fg.addColorStop(1, "rgba(255,128,103,0.35)");
    ctx.fillStyle = fg; ctx.fillRect(0, footerY, W, footerH);
    ctx.fillStyle = C.white; ctx.font = font(800, 64); ctx.textBaseline = "middle";
    const tink = "Tinkering…";
    ctx.fillText(tink, pad, footerY + footerH / 2 + 2);
    const tw = ctx.measureText(tink).width;
    ctx.fillRect(pad + tw + 14, footerY + footerH / 2 - 30, 30, 60); // Blink cursor
    ctx.font = font(600, 30, MONO); ctx.textAlign = "right"; ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillText("HOMELABBER", W - pad, footerY + footerH / 2 + 2);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";

    ctx.restore();
    // inner border
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 2; rr(1, 1, W - 2, H - 2, 56); ctx.stroke();
  }

  // ---------- events ----------
  // ---------- content filter (emojis, symbols, inappropriate words) ----------
  const M = window.BadgeModeration;
  const statusEl = $("status");
  const PRIVACY = (window.BADGE_CONFIG && window.BADGE_CONFIG.api && !/[.]github[.]io$/i.test(location.hostname)) ? "Your photo never leaves your browser. When you download, Coder saves the badge text (not the photo) with your sign-up." : "Your photo and details never leave your browser. Nothing is uploaded or stored.";
  const downloadBtn = $("download");
  function setStatus(msg, isError) { statusEl.textContent = msg || PRIVACY; statusEl.classList.toggle("error", !!isError); }
  function checkField(k, { fromTyping = false } = {}) {
    const el = inputs[k];
    const { value, stripped } = M.sanitize(el.value, { github: k === "github" });
    if (value !== el.value) {
      const pos = Math.max(0, (el.selectionStart || value.length) - (el.value.length - value.length));
      el.value = value;
      if (fromTyping && document.activeElement === el) el.setSelectionRange(pos, pos);
    }
    const bad = M.isInappropriate(value);
    if (bad) flagged.add(k); else flagged.delete(k);
    el.closest(".field").classList.toggle("invalid", bad);
    el.setAttribute("aria-invalid", bad ? "true" : "false");
    return { stripped, bad };
  }
  function refresh(result) {
    downloadBtn.disabled = flagged.size > 0;
    if (flagged.size) setStatus("Let's keep it friendly: please remove the word that isn't allowed. Highlighted fields stay off the badge until then.", true);
    else if (result && result.stripped) setStatus("Emojis and special symbols aren't allowed on badges, so they were removed.", true);
    else setStatus();
    render();
  }
  Object.keys(inputs).forEach((k) => inputs[k].addEventListener("input", () => refresh(checkField(k, { fromTyping: true }))));
  chips.forEach((c) => c.addEventListener("click", () => {
    c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") === "true" ? "false" : "true");
    render();
  }));

  function loadPhoto(file) {
    const status = statusEl;
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif|avif|heic|heif)$/i.test(file.type)) { status.textContent = "Please choose a PNG, JPG, WebP or GIF image."; status.classList.add("error"); return; }
    if (file.size > 15 * 1024 * 1024) { status.textContent = "That photo is over 15 MB. Please pick a smaller one."; status.classList.add("error"); return; }
    setStatus();
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      photo = img;
      photoPreview.src = url; photoPreview.hidden = false; photoEmpty.hidden = true;
      photoDrop.classList.add("has-photo");
      render();
    };
    img.onerror = () => { URL.revokeObjectURL(url); status.textContent = "Your browser can't read that image. Try a PNG or JPG."; status.classList.add("error"); };
    img.src = url;
  }
  photoInput.addEventListener("change", (e) => loadPhoto(e.target.files[0]));
  photoDrop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); photoInput.click(); } });
  ["dragenter", "dragover"].forEach((t) => photoDrop.addEventListener(t, (e) => { e.preventDefault(); photoDrop.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((t) => photoDrop.addEventListener(t, (e) => { e.preventDefault(); photoDrop.classList.remove("drag"); }));
  photoDrop.addEventListener("drop", (e) => loadPhoto(e.dataTransfer.files[0]));

  downloadBtn.addEventListener("click", () => {
    if (flagged.size) return;
    const s = state();
    // Save the badge details (never the photo) with the sign-up, when the site runs on Vercel.
    const cfg = window.BADGE_CONFIG || {};
    if (cfg.api && !/\.github\.io$/i.test(location.hostname)) {
      let signupId = null;
      try { signupId = localStorage.getItem("coder-homelab-signup-id"); } catch (_) {}
      const badgeNo = "HL-" + String(hash((s.name || "homelab") + s.github) % 100000).padStart(5, "0");
      fetch(`${cfg.api}/badge`, {
        method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signupId, name: s.name, github: s.github, infrastructure: s.infra, hardware: s.hardware, why: s.why, badgeNo, hadPhoto: Boolean(photo) }),
      }).catch(() => {});
    }
    const slug = (s.name || "homelab").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    canvas.toBlob((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `coder-homelab-badge-${slug}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, "image/png");
  });

  $("reset").addEventListener("click", () => {
    Object.values(inputs).forEach((el) => (el.value = ""));
    Object.keys(inputs).forEach((k) => checkField(k));
    setStatus(); downloadBtn.disabled = false;
    chips.forEach((c) => c.setAttribute("aria-pressed", "false"));
    photo = null; photoInput.value = ""; photoPreview.hidden = true; photoEmpty.hidden = false;
    photoDrop.classList.remove("has-photo");
    render();
  });

  // Optional prefill from URL (?name=&github=&infra=&hardware=&why=Learning,Privacy), handy for sharing/testing
  const qp = new URLSearchParams(location.search);
  let preStripped = false;
  for (const k of Object.keys(inputs)) if (qp.get(k)) { inputs[k].value = qp.get(k); preStripped = checkField(k).stripped || preStripped; }
  const preWhy = (qp.get("why") || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  chips.forEach((c) => { if (preWhy.includes(c.textContent.trim().toLowerCase())) c.setAttribute("aria-pressed", "true"); });

  refresh({ stripped: preStripped });
  if (document.fonts) Promise.all([document.fonts.load(`800 40px "Geist"`), document.fonts.load(`500 20px "Geist Mono"`)]).catch(() => {}).finally(render);
})();
