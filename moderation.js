// Client-side content filter for badge text: blocks emojis/special symbols and inappropriate words.
// Word list: LDNOOBW "en" list (CC BY 4.0, https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words)
// plus a few extra hate/harassment terms. Encoded so the source stays readable for contributors.
// Note: this runs in the browser, so it deters casual misuse; it is not a guarantee.
(typeof window !== "undefined" ? window : globalThis).BadgeModeration = (() => {
  const decode = (b64) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
  const TERMS = decode("WyLwn5aVIiwiMTQ4OCIsIjIgZ2lybHMgMSBjdXAiLCIyZzFjIiwiYWNyb3RvbW9waGlsaWEiLCJhbGFiYW1hIGhvdCBwb2NrZXQiLCJhbGFza2FuIHBpcGVsaW5lIiwiYW5hbCIsImFuaWxpbmd1cyIsImFudXMiLCJhcGVzaGl0IiwiYXJzZWhvbGUiLCJhc3MiLCJhc3Nob2xlIiwiYXNzbXVuY2giLCJhdXRvIGVyb3RpYyIsImF1dG9lcm90aWMiLCJiYWJlbGFuZCIsImJhYnkgYmF0dGVyIiwiYmFieSBqdWljZSIsImJhbGwgZ2FnIiwiYmFsbCBncmF2eSIsImJhbGwga2lja2luZyIsImJhbGwgbGlja2luZyIsImJhbGwgc2FjayIsImJhbGwgc3Vja2luZyIsImJhbmdicm9zIiwiYmFuZ2J1cyIsImJhcmViYWNrIiwiYmFyZWx5IGxlZ2FsIiwiYmFyZW5ha2VkIiwiYmFzdGFyZCIsImJhc3RhcmRvIiwiYmFzdGluYWRvIiwiYmJ3IiwiYmRzbSIsImJlYW5lciIsImJlYW5lcnMiLCJiZWFzdGlhbGl0eSIsImJlYXZlciBjbGVhdmVyIiwiYmVhdmVyIGxpcHMiLCJiZXN0aWFsaXR5IiwiYmlnIGJsYWNrIiwiYmlnIGJyZWFzdHMiLCJiaWcga25vY2tlcnMiLCJiaWcgdGl0cyIsImJpbWJvcyIsImJpcmRsb2NrIiwiYml0Y2giLCJiaXRjaGVzIiwiYmxhY2sgY29jayIsImJsb25kZSBhY3Rpb24iLCJibG9uZGUgb24gYmxvbmRlIGFjdGlvbiIsImJsb3cgam9iIiwiYmxvdyB5b3VyIGxvYWQiLCJibG93am9iIiwiYmx1ZSB3YWZmbGUiLCJibHVtcGtpbiIsImJvbGxvY2tzIiwiYm9uZGFnZSIsImJvbmVyIiwiYm9vYiIsImJvb2JzIiwiYm9vdHkgY2FsbCIsImJyb3duIHNob3dlcnMiLCJicnVuZXR0ZSBhY3Rpb24iLCJidWtrYWtlIiwiYnVsbGR5a2UiLCJidWxsZXQgdmliZSIsImJ1bGxzaGl0IiwiYnVuZyBob2xlIiwiYnVuZ2hvbGUiLCJidXN0eSIsImJ1dHQiLCJidXR0Y2hlZWtzIiwiYnV0dGhvbGUiLCJjYW1lbCB0b2UiLCJjYW1naXJsIiwiY2Ftc2x1dCIsImNhbXdob3JlIiwiY2FycGV0IG11bmNoZXIiLCJjYXJwZXRtdW5jaGVyIiwiY2hvY29sYXRlIHJvc2VidWRzIiwiY2lhbGlzIiwiY2lyY2xlamVyayIsImNsZXZlbGFuZCBzdGVhbWVyIiwiY2xpdCIsImNsaXRvcmlzIiwiY2xvdmVyIGNsYW1wcyIsImNsdXN0ZXJmdWNrIiwiY29jayIsImNvY2tzIiwiY29vbiIsImNvb25zIiwiY29wcm9sYWduaWEiLCJjb3Byb3BoaWxpYSIsImNvcm5ob2xlIiwiY3JlYW1waWUiLCJjdW0iLCJjdW1taW5nIiwiY3Vtc2hvdCIsImN1bXNob3RzIiwiY3VubmlsaW5ndXMiLCJjdW50IiwiZGFya2llIiwiZGF0ZSByYXBlIiwiZGF0ZXJhcGUiLCJkZWVwIHRocm9hdCIsImRlZXB0aHJvYXQiLCJkZW5kcm9waGlsaWEiLCJkaWNrIiwiZGlsZG8iLCJkaW5nbGViZXJyaWVzIiwiZGluZ2xlYmVycnkiLCJkaXJ0eSBwaWxsb3dzIiwiZGlydHkgc2FuY2hleiIsImRvZyBzdHlsZSIsImRvZ2dpZSBzdHlsZSIsImRvZ2dpZXN0eWxlIiwiZG9nZ3kgc3R5bGUiLCJkb2dneXN0eWxlIiwiZG9sY2V0dCIsImRvbWluYXRpb24iLCJkb21pbmF0cml4IiwiZG9tbWVzIiwiZG9ua2V5IHB1bmNoIiwiZG91YmxlIGRvbmciLCJkb3VibGUgcGVuZXRyYXRpb24iLCJkcCBhY3Rpb24iLCJkcnkgaHVtcCIsImR2ZGEiLCJlYXQgbXkgYXNzIiwiZWNjaGkiLCJlamFjdWxhdGlvbiIsImVyb3RpYyIsImVyb3Rpc20iLCJlc2NvcnQiLCJldW51Y2giLCJmYWciLCJmYWdnb3QiLCJmY2siLCJmY2tpbmciLCJmZWNhbCIsImZlbGNoIiwiZmVsbGF0aW8iLCJmZWx0Y2giLCJmZW1hbGUgc3F1aXJ0aW5nIiwiZmVtZG9tIiwiZmlnZ2luZyIsImZpbmdlcmJhbmciLCJmaW5nZXJpbmciLCJmaXN0aW5nIiwiZmtpbmciLCJmb290IGZldGlzaCIsImZvb3Rqb2IiLCJmcm90dGluZyIsImZ1Y2siLCJmdWNrIGJ1dHRvbnMiLCJmdWNraW4iLCJmdWNraW5nIiwiZnVja3RhcmRzIiwiZnVkZ2UgcGFja2VyIiwiZnVkZ2VwYWNrZXIiLCJmdWsiLCJmdXEiLCJmdXRhbmFyaSIsImctc3BvdCIsImdhbmcgYmFuZyIsImdhbmdiYW5nIiwiZ2F5IHNleCIsImdlbml0YWxzIiwiZ2lhbnQgY29jayIsImdpcmwgb24iLCJnaXJsIG9uIHRvcCIsImdpcmxzIGdvbmUgd2lsZCIsImdvIGRpZSIsImdvYXRjeCIsImdvYXRzZSIsImdvZCBkYW1uIiwiZ29ra3VuIiwiZ29sZGVuIHNob3dlciIsImdvbyBnaXJsIiwiZ29vZHBvb3AiLCJnb3JlZ2FzbSIsImdyb3BlIiwiZ3JvdXAgc2V4IiwiZ3VybyIsImhhbmQgam9iIiwiaGFuZGpvYiIsImhhcmQgY29yZSIsImhhcmRjb3JlIiwiaGVpbCIsImhlbnRhaSIsImhpdGxlciIsImhvbW9lcm90aWMiLCJob25rZXkiLCJob29rZXIiLCJob3JueSIsImhvdCBjYXJsIiwiaG90IGNoaWNrIiwiaG93IHRvIGtpbGwiLCJob3cgdG8gbXVyZGVyIiwiaHVnZSBmYXQiLCJodW1waW5nIiwiaW5jZXN0IiwiaW50ZXJjb3Vyc2UiLCJpc2lzIiwiamFjayBvZmYiLCJqYWlsIGJhaXQiLCJqYWlsYmFpdCIsImplbGx5IGRvbnV0IiwiamVyayBvZmYiLCJqaWdhYm9vIiwiamlnZ2Fib28iLCJqaWdnZXJib28iLCJqaXp6IiwianVnZ3MiLCJraWtlIiwia2lsbCB5b3Vyc2VsZiIsImtpbmJha3UiLCJraW5rc3RlciIsImtpbmt5Iiwia2trIiwia25vYmJpbmciLCJreXMiLCJsZWF0aGVyIHJlc3RyYWludCIsImxlYXRoZXIgc3RyYWlnaHQgamFja2V0IiwibGVtb24gcGFydHkiLCJsaXZlc2V4IiwibG9saXRhIiwibG92ZW1ha2luZyIsIm1ha2UgbWUgY29tZSIsIm1hbGUgc3F1aXJ0aW5nIiwibWFzdHVyYmF0ZSIsIm1hc3R1cmJhdGluZyIsIm1hc3R1cmJhdGlvbiIsIm1lbmFnZSBhIHRyb2lzIiwibWlsZiIsIm1pc3Npb25hcnkgcG9zaXRpb24iLCJtb25nIiwibW90aGVyZnVja2VyIiwibW91bmQgb2YgdmVudXMiLCJtciBoYW5kcyIsIm11ZmYgZGl2ZXIiLCJtdWZmZGl2aW5nIiwibmFtYmxhIiwibmF3YXNoaSIsIm5hemkiLCJuYXppcyIsIm5lZ3JvIiwibmVvbmF6aSIsIm5pZyBub2ciLCJuaWdnYSIsIm5pZ2dlciIsIm5pbXBob21hbmlhIiwibmlwcGxlIiwibmlwcGxlcyIsIm5zZnciLCJuc2Z3IGltYWdlcyIsIm51ZGUiLCJudWRpdHkiLCJudXR0ZW4iLCJueW1waG8iLCJueW1waG9tYW5pYSIsIm9jdG9wdXNzeSIsIm9tb3Jhc2hpIiwib25lIGN1cCB0d28gZ2lybHMiLCJvbmUgZ3V5IG9uZSBqYXIiLCJvbmx5ZmFucyIsIm9yZ2FzbSIsIm9yZ3kiLCJwYWVkb3BoaWxlIiwicGFraSIsInBhbnRpZXMiLCJwYW50eSIsInBlZG8iLCJwZWRvYmVhciIsInBlZG9waGlsZSIsInBlZ2dpbmciLCJwZW5pcyIsInBob25lIHNleCIsInBpZWNlIG9mIHNoaXQiLCJwaWtleSIsInBpc3MgcGlnIiwicGlzc2luZyIsInBpc3NwaWciLCJwbGF5Ym95IiwicGxlYXN1cmUgY2hlc3QiLCJwb2xlIHNtb2tlciIsInBvbnlwbGF5IiwicG9vZiIsInBvb24iLCJwb29udGFuZyIsInBvb3AgY2h1dGUiLCJwb29wY2h1dGUiLCJwb3JuIiwicG9ybm8iLCJwb3Jub2dyYXBoeSIsInByaW5jZSBhbGJlcnQgcGllcmNpbmciLCJwdGhjIiwicHViZXMiLCJwdW5hbnkiLCJwdXNzeSIsInF1ZWFmIiwicXVlZWYiLCJxdWltIiwicmFnaGVhZCIsInJhZ2luZyBib25lciIsInJhcGUiLCJyYXBpbmciLCJyYXBpc3QiLCJyZWN0dW0iLCJyZXRhcmQiLCJyZXRhcmRlZCIsInJldmVyc2UgY293Z2lybCIsInJpbWpvYiIsInJpbW1pbmciLCJyb3N5IHBhbG0iLCJyb3N5IHBhbG0gYW5kIGhlciA1IHNpc3RlcnMiLCJydXN0eSB0cm9tYm9uZSIsInMmbSIsInNhZGlzbSIsInNhbnRvcnVtIiwic2NhdCIsInNjaGxvbmciLCJzY2lzc29yaW5nIiwic2VtZW4iLCJzZXgiLCJzZXhjYW0iLCJzZXhvIiwic2V4dWFsIiwic2V4dWFsaXR5Iiwic2V4dWFsbHkiLCJzZXh5Iiwic2hhdmVkIGJlYXZlciIsInNoYXZlZCBwdXNzeSIsInNoZW1hbGUiLCJzaGliYXJpIiwic2hpdCIsInNoaXRibGltcCIsInNoaXR0eSIsInNob3RhIiwic2hyaW1waW5nIiwic2llZyBoZWlsIiwic2tlZXQiLCJzbGFudGV5ZSIsInNsdXQiLCJzbXV0Iiwic25hdGNoIiwic25vd2JhbGxpbmciLCJzb2RvbWl6ZSIsInNvZG9teSIsInNwYXN0aWMiLCJzcGljIiwic3Bsb29nZSIsInNwbG9vZ2UgbW9vc2UiLCJzcG9vZ2UiLCJzcHJlYWQgbGVncyIsInNwdW5rIiwic3RmdSIsInN0cmFwIG9uIiwic3RyYXBvbiIsInN0cmFwcGFkbyIsInN0cmlwIGNsdWIiLCJzdHlsZSBkb2dneSIsInN1Y2siLCJzdWNrcyIsInN1aWNpZGUgZ2lybHMiLCJzdWx0cnkgd29tZW4iLCJzd2FzdGlrYSIsInN3aW5nZXIiLCJ0YWludGVkIGxvdmUiLCJ0YXN0ZSBteSIsInRlYSBiYWdnaW5nIiwidGVycm9yaXN0IiwidGhyZWVzb21lIiwidGhyb2F0aW5nIiwidGh1bWJ6aWxsYSIsInRpZWQgdXAiLCJ0aWdodCB3aGl0ZSIsInRpdCIsInRpdHMiLCJ0aXR0aWVzIiwidGl0dHkiLCJ0b25ndWUgaW4gYSIsInRvcGxlc3MiLCJ0b3NzZXIiLCJ0b3dlbGhlYWQiLCJ0cmFubnkiLCJ0cmliYWRpc20iLCJ0dWIgZ2lybCIsInR1YmdpcmwiLCJ0dXNoeSIsInR3YXQiLCJ0d2luayIsInR3aW5raWUiLCJ0d28gZ2lybHMgb25lIGN1cCIsInVuZHJlc3NpbmciLCJ1cHNraXJ0IiwidXJldGhyYSBwbGF5IiwidXJvcGhpbGlhIiwidmFnaW5hIiwidmVudXMgbW91bmQiLCJ2aWFncmEiLCJ2aWJyYXRvciIsInZpb2xldCB3YW5kIiwidm9yYXJlcGhpbGlhIiwidm95ZXVyIiwidm95ZXVyd2ViIiwidm95dWVyIiwidnVsdmEiLCJ3YW5rIiwid2V0IGRyZWFtIiwid2V0YmFjayIsIndoaXRlIHBvd2VyIiwid2hvcmUiLCJ3b3JsZHNleCIsIndyYXBwaW5nIG1lbiIsIndyaW5rbGVkIHN0YXJmaXNoIiwid3RmIiwieHgiLCJ4eHgiLCJ5YW9pIiwieWVsbG93IHNob3dlcnMiLCJ5aWZmeSIsInpvb3BoaWxpYSJd");
  const SEVERE = decode("WyJuaWdnZXIiLCJuaWdnYSIsImZhZ2dvdCIsImZ1Y2siLCJtb3RoZXJmdWNrIiwia2lrZSJd"); // matched even inside other words / with separators

  const LEET = { 0: "o", 1: "i", 2: "z", 3: "e", 4: "a", 5: "s", 6: "g", 7: "t", 8: "b", 9: "g", "@": "a", "$": "s", "!": "i", "|": "i", "+": "t", "€": "e" };

  // Letters, marks and numbers in any language, spaces, and a few safe punctuation marks.
  const DISALLOWED = /[^\p{L}\p{M}\p{N} .,'’&+\/·()#:_@!?\-]/gu;

  function sanitize(value, { github = false } = {}) {
    const raw = String(value || "");
    const cleaned = github
      ? raw.replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 39)
      : raw.normalize("NFC").replace(DISALLOWED, "").replace(/\s{2,}/g, " ");
    return { value: cleaned, stripped: cleaned !== raw && !(github && raw.replace(/^@/, "") === cleaned) };
  }

  const baseNorm = (s) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const leet = (s) => s.replace(/[0-9@$!|+€]/g, (c) => LEET[c] || c);
  const tokens = (s) => s.replace(/[^a-z0-9]+/g, " ").trim();
  const squeeze = (s) => s.replace(/(.)\1+/g, "$1");
  // join runs of single letters: "f u c k" / "f.u.c.k" -> "fuck"
  const joinSingles = (s) => s.replace(/\b(?:[a-z] ){2,}[a-z]\b/g, (m) => m.replace(/ /g, ""));

  // leetspeak only for chunks that contain a letter, so model numbers like "455" stay numbers
  const prep = (s) => joinSingles(tokens(baseNorm(s).split(/[\s.,'’&\/·()#:_?\-]+/).map((c) => (/[a-z]/.test(c) ? leet(c) : c)).join(" ")));
  const TERM_N = TERMS.map((t) => tokens(baseNorm(t))).filter(Boolean);
  const TERM_SQ = TERM_N.map(squeeze).filter((t) => t.replace(/ /g, "").length >= 4);
  const SEVERE_N = SEVERE.map((t) => baseNorm(t).replace(/[^a-z]/g, ""));

  function isInappropriate(text) {
    if (!text) return false;
    const n = " " + prep(text) + " ";
    const sq = " " + squeeze(n.trim()) + " ";
    if (TERM_N.some((t) => n.includes(" " + t + " "))) return true;
    if (TERM_SQ.some((t) => sq.includes(" " + t + " "))) return true;
    const flat = leet(baseNorm(text)).replace(/[^a-z]/g, "");
    const flatSq = squeeze(flat);
    return SEVERE_N.some((t) => flat.includes(t) || flatSq.includes(squeeze(t)));
  }

  return { sanitize, isInappropriate };
})();

if (typeof module !== "undefined" && module.exports) module.exports = globalThis.BadgeModeration;
