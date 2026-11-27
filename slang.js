let terminiIntraducibili = [];

socket.on("aggiorna_slang", (nuovaLista) => {
  terminiIntraducibili = nuovaLista;
  document.getElementById("listaSlang").innerText = nuovaLista.join(", ");
});

function aggiungiSlang() {
  const input = document.getElementById("slangInput");
  if (input.value.trim()) {
    socket.emit("nuovo_slang", input.value);
    input.value = "";
  }
}

function nascondiSlang(testo) {
  let mappa = {};
  let i = 0;

  // Array.from legge ogni emoji intera senza mai spezzarla a metà!
  let mascherato = Array.from(testo).map((carattere) => {
    if (carattere.codePointAt(0) > 0x2000) {
      const tag = `__T${i++}__`;
      mappa[tag] = carattere;
      return tag;
    }
    return carattere;
  }).join("");

  if (terminiIntraducibili.length > 0) {
    const regex = new RegExp("\\b(" + terminiIntraducibili.join("|") + ")\\b", "gi");
    mascherato = mascherato.replace(regex, (parola) => {
      const tag = `__T${i++}__`;
      mappa[tag] = parola;
      return tag;
    });
  }

  return { mascherato, mappa };
}

function ripristinaSlang(testo, mappa) {
  for (const [tag, parola] of Object.entries(mappa)) {
    testo = testo.replace(tag, parola);
  }
  return testo;
}


