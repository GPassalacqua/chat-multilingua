const URL_CHAT_FISSO = "https://ml-chat-it.onrender.com/";

function ottieniUrlChat() {
  if (URL_CHAT_FISSO) return URL_CHAT_FISSO;
  return window.location.origin + window.location.pathname;
}

function scaricaIconaDesktop() {
  const url = ottieniUrlChat();
  const contenuto =
    "[InternetShortcut]\r\n" +
    "URL=" + url + "\r\n";

  const blob = new Blob([contenuto], {
    type: "application/internet-shortcut;charset=utf-8"
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Chat-Alleanza.url";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("btn-icona-desktop");
  if (btn) btn.addEventListener("click", scaricaIconaDesktop);
});
