const socket = io();

window.onload = () => cambiaStanza();

function cambiaStanza() {
  const stanza = document.getElementById("stanza").value;
  document.getElementById("chatBox").innerHTML = "";
  socket.emit("entra_stanza", stanza);
  aggiungiRiga("Sistema", "Sei entrato in: " + stanza);
}

async function inviaMessaggio() {
  const input = document.getElementById("msgInput");
  const miaLingua = document.getElementById("miaLingua").value;
  const stanza = document.getElementById("stanza").value;
  const nick = document.getElementById("nickname").value.trim() || "Anonimo";
  const testoOriginale = input.value.trim();
  
  if (!testoOriginale) return;
  input.value = "";

  aggiungiRiga(nick + " (Tu)", testoOriginale);

  const { mascherato, mappa } = nascondiSlang(testoOriginale);
  const testoUniversale = await traduciTesto(mascherato, miaLingua, "en");

  socket.emit("messaggio_universale", {
    mittente: nick,
    stanza: stanza,
    testoUniversale: testoUniversale,
    mappa: mappa
  });
}

socket.on("nuovo_messaggio", async (pacchetto) => {
  const miaLingua = document.getElementById("miaLingua").value;
  const tradotto = await traduciTesto(pacchetto.testoUniversale, "en", miaLingua);
  const testoFinale = ripristinaSlang(tradotto, pacchetto.mappa);
  const universaleLeggibile = ripristinaSlang(pacchetto.testoUniversale, pacchetto.mappa);

  aggiungiRiga(pacchetto.mittente, testoFinale, universaleLeggibile);
});

function aggiungiRiga(chi, messaggio, originaleEN = null) {
  const box = document.getElementById("chatBox");
  const lente = String.fromCodePoint(0x1F50D);
  const extra = originaleEN 
    ? ` <span title="Originale (EN): ${originaleEN}" style="cursor:pointer;" onclick="alert('Testo universale (EN):\\n${originaleEN.replace(/'/g, "\\'")}')">${lente}</span>` 
    : "";
    
  box.innerHTML += `<p><b>${chi}:</b> ${messaggio}${extra}</p>`;
  box.scrollTop = box.scrollHeight;
}

document.getElementById("msgInput").addEventListener("keypress", (e) => {
  if (e.key === "Enter") inviaMessaggio();
});
