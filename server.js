/* server.js - Server principale, stanze, controllo browser, avatar e messaggi */
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { utentiRegistrati, salvaUtentiDB } = require("./server_db");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const AVATAR_DEFAULT = String.fromCodePoint(0x1F91D);
app.use(express.static(__dirname));

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  next();
});

/* API per far verificare l'utente alla Sala Giochi su Altervista */
app.get("/api/verifica-utente", (req, res) => {
  const nick = (req.query.nick || "").trim().toLowerCase();
  const browserId = (req.query.browserId || "").trim();
  if (!nick || !utentiRegistrati.has(nick)) {
    return res.json({ registrato: false });
  }
  const u = utentiRegistrati.get(nick);
  if (u.browserId && browserId && u.browserId !== browserId) {
    return res.json({ registrato: false, errore: "Browser diverso" });
  }
  return res.json({
    registrato: true,
    nome: u.nome,
    lingua: u.lingua || "it",
    avatar: u.avatar || AVATAR_DEFAULT
  });
});

const utentiConnessi = new Map();
const stanzeAttive = new Map();
stanzeAttive.set("Generale", { password: null, ordine: null });

function inviaListaStanze(target = io) {
  const elenco = Array.from(stanzeAttive.entries()).map(([nome, info]) => ({
    nome,
    protetta: Boolean(info.password)
  }));
  target.emit("lista_stanze", elenco);
}

function aggiornaUtentiStanza(stanza) {
  if (!stanza) return;
  const presenti = new Array();
  for (const u of utentiConnessi.values()) {
    if (u.stanza === stanza) {
      presenti.push({ id: u.id, nome: u.nome, lingua: u.lingua, avatar: u.avatar || AVATAR_DEFAULT });
    }
  }
  io.to(stanza).emit("utenti_stanza", presenti);
  if (presenti.length === 0 && stanza !== "Generale") {
    stanzeAttive.delete(stanza);
    inviaListaStanze();
  }
}

function inviaStatoAmici(socket, listaNomiAmici) {
  if (!Array.isArray(listaNomiAmici)) return;
  const onlineSet = new Map();
  for (const u of utentiConnessi.values()) {
    onlineSet.set(u.nome.toLowerCase(), { id: u.id, nome: u.nome, avatar: u.avatar, stanza: u.stanza });
  }
  const stato = listaNomiAmici.map((n) => {
    const info = onlineSet.get(n.toLowerCase());
    return info ? { nome: info.nome, online: true, id: info.id, avatar: info.avatar, stanza: info.stanza } : { nome: n, online: false };
  });
  socket.emit("stato_amici", stato);
}

io.on("connection", (socket) => {
  let ultimoInvio = 0;
  inviaListaStanze(socket);

  socket.on("registra_e_entra", ({ nome, browserId, lingua, avatar, cambiaAvatar, stanza, password, creaNuova }) => {
    const nomeOk = (nome || "").trim().slice(0, 15);
    if (!nomeOk) { socket.emit("errore_stanza", "Inserisci un nickname valido."); return; }

    const chiaveUtente = nomeOk.toLowerCase();
    const browserOk = (browserId || "").trim().slice(0, 64);
    const linguaOk = (lingua || "it").trim().toLowerCase();
    let avatarFinale = (avatar || AVATAR_DEFAULT).slice(0, 8);

    if (utentiRegistrati.has(chiaveUtente)) {
      const salvato = utentiRegistrati.get(chiaveUtente);
      if (salvato.browserId && browserOk && salvato.browserId !== browserOk) {
        socket.emit("errore_stanza", "Questo nickname &egrave; gi&agrave; registrato su un altro browser.");
        return;
      }
      let aggiornato = false;
      if (!salvato.browserId && browserOk) { salvato.browserId = browserOk; aggiornato = true; }
      if (salvato.lingua !== linguaOk) { salvato.lingua = linguaOk; aggiornato = true; }
      if (salvato.avatar && !cambiaAvatar) {
        avatarFinale = salvato.avatar;
      } else if (cambiaAvatar && avatarFinale !== salvato.avatar) {
        salvato.avatar = avatarFinale;
        aggiornato = true;
      }
      if (aggiornato) salvaUtentiDB();
    } else {
      utentiRegistrati.set(chiaveUtente, { nome: nomeOk, browserId: browserOk, lingua: linguaOk, avatar: avatarFinale });
      salvaUtentiDB();
    }
/* seconda parte */
    const stanzaOk = (stanza || "Generale").trim().slice(0, 25) || "Generale";
    const passStanzaOk = (password || "").trim();

    if (creaNuova) {
      if (stanzeAttive.has(stanzaOk)) { socket.emit("errore_stanza", "Esiste gi&agrave; una stanza con questo nome."); return; }
      stanzeAttive.set(stanzaOk, { password: passStanzaOk || null, ordine: null });
      inviaListaStanze();
    } else {
      const info = stanzeAttive.get(stanzaOk);
      if (!info) { socket.emit("errore_stanza", "La stanza selezionata non esiste più."); return; }
      if (info.password && info.password !== passStanzaOk) { socket.emit("errore_stanza", "Password errata per questa stanza."); return; }
    }

    for (const [oldId, u] of utentiConnessi.entries()) {
      if (oldId !== socket.id && u.nome.toLowerCase() === chiaveUtente) {
        const oldSocket = io.sockets.sockets.get(oldId);
        if (oldSocket) { oldSocket.emit("errore_chat", "Connessione chiusa: hai aperto la chat altrove."); oldSocket.disconnect(true); }
        utentiConnessi.delete(oldId);
      }
    }

    const vecchia = utentiConnessi.get(socket.id)?.stanza;
    socket.rooms.forEach((r) => { if (r !== socket.id) socket.leave(r); });
    utentiConnessi.set(socket.id, { id: socket.id, nome: nomeOk, lingua: linguaOk, avatar: avatarFinale, stanza: stanzaOk });
    socket.join(stanzaOk);

    socket.emit("ingresso_confermato", { nome: nomeOk, userPass: "", lingua: linguaOk, avatar: avatarFinale, stanza: stanzaOk });
    const infoStanza = stanzeAttive.get(stanzaOk);
    socket.emit("aggiorna_ordine", infoStanza ? infoStanza.ordine : null);

    const reg = utentiRegistrati.get(chiaveUtente);
    if (reg && reg.ultimoMessaggio) {
      socket.emit("nuovo_sussurro", reg.ultimoMessaggio);
      reg.ultimoMessaggio = null;
      salvaUtentiDB();
    }

    if (vecchia && vecchia !== stanzaOk) {
      aggiornaUtentiStanza(vecchia);
      socket.to(vecchia).emit("avviso_stanza", `${avatarFinale} ${nomeOk} ha lasciato la stanza.`);
    }
    aggiornaUtentiStanza(stanzaOk);
    socket.to(stanzaOk).emit("avviso_stanza", `${avatarFinale} ${nomeOk} (${linguaOk.toUpperCase()}) &egrave; entrato nella stanza.`);
  });

  socket.on("controlla_amici", (listaNomi) => inviaStatoAmici(socket, listaNomi));

  socket.on("cambia_lingua", (nuovaLingua) => {
    const u = utentiConnessi.get(socket.id);
    if (!u) return;
    u.lingua = nuovaLingua;
    const reg = utentiRegistrati.get(u.nome.toLowerCase());
    if (reg) { reg.lingua = nuovaLingua; salvaUtentiDB(); }
    aggiornaUtentiStanza(u.stanza);
    socket.to(u.stanza).emit("avviso_stanza", `${u.avatar} ${u.nome} ora parla ${nuovaLingua.toUpperCase()}.`);
  });

  socket.on("messaggio_universale", (pacchetto) => {
    const u = utentiConnessi.get(socket.id);
    if (!u) return;
    let presenti = 0;
    for (const item of utentiConnessi.values()) { if (item.stanza === u.stanza) presenti++; }
    if (presenti < 2) { socket.emit("errore_chat", "Nessun altro nella stanza: messaggio non inviato."); return; }
    const adesso = Date.now();
    if (adesso - ultimoInvio < 1000 || !pacchetto.testoUniversale || pacchetto.testoUniversale.length > 250) return;
    ultimoInvio = adesso;
    pacchetto.mittente = `${u.avatar} ${u.nome}`;
    pacchetto.linguaOrigine = u.lingua;
    pacchetto.stanza = u.stanza;
    socket.to(u.stanza).emit("nuovo_messaggio", pacchetto);
  });

  socket.on("messaggio_privato", (pacchetto) => {
    const mittente = utentiConnessi.get(socket.id);
    if (!mittente) return;
    const adesso = Date.now();
    if (adesso - ultimoInvio < 1000 || !pacchetto.testoUniversale || pacchetto.testoUniversale.length > 250) return;
    ultimoInvio = adesso;

    pacchetto.mittenteId = mittente.id;
    pacchetto.mittente = `${mittente.avatar} ${mittente.nome}`;
    pacchetto.linguaOrigine = mittente.lingua;

    let destinatario = pacchetto.destinatarioId ? utentiConnessi.get(pacchetto.destinatarioId) : null;
    if (!destinatario && pacchetto.destinatarioNome) {
      const targetLower = pacchetto.destinatarioNome.toLowerCase();
      for (const u of utentiConnessi.values()) {
        if (u.nome.toLowerCase() === targetLower) { destinatario = u; break; }
      }
    }

    if (destinatario) {
      io.to(destinatario.id).emit("nuovo_sussurro", pacchetto);
    } else if (pacchetto.destinatarioNome) {
      const reg = utentiRegistrati.get(pacchetto.destinatarioNome.toLowerCase());
      if (reg) {
        reg.ultimoMessaggio = pacchetto;
        salvaUtentiDB();
        socket.emit("avviso_stanza", `${pacchetto.destinatarioNome} non \u00E8 collegato: ultimo messaggio salvato per il suo rientro.`);
      } else {
        socket.emit("errore_chat", "Utente non trovato o mai registrato.");
      }
    }
  });

  socket.on("imposta_ordine", (pacchetto) => {
    const u = utentiConnessi.get(socket.id);
    if (!u) return;
    const info = stanzeAttive.get(u.stanza);
    if (!info) return;
    if (!pacchetto || !pacchetto.testoUniversale) {
      info.ordine = null;
      io.to(u.stanza).emit("aggiorna_ordine", null);
      socket.to(u.stanza).emit("avviso_stanza", `${u.nome} ha rimosso l'ordine fissato.`);
      return;
    }
    info.ordine = { autore: u.nome, testoUniversale: pacchetto.testoUniversale.slice(0, 200), terminiProtetti: pacchetto.terminiProtetti || new Array() };
    io.to(u.stanza).emit("aggiorna_ordine", info.ordine);
    socket.to(u.stanza).emit("avviso_stanza", `${u.nome} ha aggiornato gli ordini di alleanza.`);
  });

  socket.on("disconnect", () => {
    const u = utentiConnessi.get(socket.id);
    if (u) {
      const stanza = u.stanza;
      const nome = `${u.avatar || AVATAR_DEFAULT} ${u.nome}`;
      utentiConnessi.delete(socket.id);
      aggiornaUtentiStanza(stanza);
      socket.to(stanza).emit("avviso_stanza", `${nome} &egrave; uscito dalla chat.`);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Server attivo porta " + PORT));
