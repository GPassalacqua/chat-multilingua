/* chat_identita.js - Gestione ID Browser e Profilo Locale */
function ottieniBrowserId() {
  let id = "";
  try { id = localStorage.getItem("chatAlleanzaBrowserId") || ""; } catch (e) {}
  if (!id) {
    const base = new Array(
      navigator.userAgent || "",
      screen.width + "x" + screen.height,
      Intl.DateTimeFormat().resolvedOptions().timeZone || "",
      Math.random().toString(36).slice(2, 10)
    ).join("|");
    let hash = 0;
    for (let i = 0; i < base.length; i++) {
      hash = ((hash << 5) - hash) + base.charCodeAt(i);
      hash |= 0;
    }
    id = "BRW-" + Math.abs(hash).toString(36) + "-" + Date.now().toString(36);
    try { localStorage.setItem("chatAlleanzaBrowserId", id); } catch (e) {}
  }
  return id;
}

function leggiCookieAuth() {
  try {
    const match = document.cookie.match(/(?:^|;\s*)chat_alleanza_auth=([^;]*)/);
    if (match) return JSON.parse(decodeURIComponent(match[1]));
  } catch (e) {}
  return null;
}

function salvaCookieAuth(dati) {
  try {
    const val = encodeURIComponent(JSON.stringify(dati));
    document.cookie = "chat_alleanza_auth=" + val + "; max-age=31536000; path=/; SameSite=Lax";
  } catch (e) {}
}

function caricaProfiloSalvato() {
  try {
    const raw = localStorage.getItem("chatAlleanzaProfilo");
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.nome) return p;
    }
  } catch (e) {}
  return leggiCookieAuth();
}

function salvaProfiloLocale(profilo) {
  const dati = {
    nome: profilo.nome,
    userPass: "",
    lingua: profilo.lingua,
    avatar: profilo.avatar || AVATAR_DEFAULT,
    stanza: profilo.stanza || "Generale",
    browserId: ottieniBrowserId()
  };
  try { localStorage.setItem("chatAlleanzaProfilo", JSON.stringify(dati)); } catch (e) {}
  salvaCookieAuth(dati);
}
