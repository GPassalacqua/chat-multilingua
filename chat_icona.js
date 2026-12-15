/* chat_icona.js - Collegamento pulsante Icona Desktop al file di accesso personale */
const URL_CHAT_FISSO = "https://ml-chat-it.onrender.com/";

function ottieniUrlChat() {
  if (URL_CHAT_FISSO) return URL_CHAT_FISSO;
  return window.location.origin + window.location.pathname;
}

function gestisciClickIconaDesktop() {
  const salvato = typeof caricaProfiloSalvato === "function" ? caricaProfiloSalvato() : null;
  const nomeAttuale = (mioProfilo && mioProfilo.nome) || (salvato && salvato.nome) || "";
  const linguaAttuale = (mioProfilo && mioProfilo.lingua) || (salvato && salvato.lingua) || "it";
  const avatarAttuale = (mioProfilo && mioProfilo.avatar) || (salvato && salvato.avatar) || "";

  if (!nomeAttuale) {
    alert("Prima inserisci il tuo Nickname e la tua Lingua per creare la tua icona personale!");
    const btnProfilo = document.getElementById("btn-profilo");
    if (btnProfilo) btnProfilo.click();
    return;
  }

  if (typeof scaricaFileAccesso === "function") {
    scaricaFileAccesso(nomeAttuale, "", linguaAttuale, avatarAttuale, "Generale", "");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("btn-icona-desktop");
  if (btn) btn.addEventListener("click", gestisciClickIconaDesktop);
});
