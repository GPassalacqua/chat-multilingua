const express = require("express");
const http = require("http");
const fs = require("fs");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

function leggiSlang() {
  return JSON.parse(fs.readFileSync("slang.json", "utf8"));
}

io.on("connection", (socket) => {
  let ultimoInvio = 0; // Anti-spam temporale
  socket.emit("aggiorna_slang", leggiSlang());

  socket.on("entra_stanza", (nomeStanza) => {
    socket.rooms.forEach((r) => { if (r !== socket.id) socket.leave(r); });
    socket.join(nomeStanza);
  });

  socket.on("nuovo_slang", (parola) => {
    const lista = leggiSlang();
    const pulita = parola.trim().toLowerCase();
    // Limite max 20 caratteri per parola e max 200 termini totali
    if (pulita && pulita.length <= 20 && lista.length < 200 && !lista.includes(pulita)) {
      lista.push(pulita);
      fs.writeFileSync("slang.json", JSON.stringify(lista));
      io.emit("aggiorna_slang", lista);
    }
  });

  socket.on("messaggio_universale", (pacchetto) => {
    const adesso = Date.now();
    // Blocca se manda più di 1 messaggio al secondo o testi oltre 250 caratteri
    if (adesso - ultimoInvio < 1000) return;
    if (!pacchetto.testoUniversale || pacchetto.testoUniversale.length > 250) return;
    
    ultimoInvio = adesso;
    pacchetto.mittente = (pacchetto.mittente || "Anonimo").slice(0, 15); // Max 15 lettere per il nick
    socket.to(pacchetto.stanza).emit("nuovo_messaggio", pacchetto);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Server attivo sulla porta " + PORT));
