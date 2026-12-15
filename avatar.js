/* avatar.js - Elenco avatar disponibili (modificabile e ampliabile) */
const AVATAR_DEFAULT = String.fromCodePoint(0x1F91D);
const ICONA_SCARICA = String.fromCodePoint(0x1F4E5);

const AVATAR_DISPONIBILI = new Array(
  { id: "un", label: String.fromCodePoint(0x1F91D), nome: "Alleanza" },
  { id: "af", label: String.fromCodePoint(0x1F9D1, 0x1F3FF), nome: "Africa" },
  { id: "as", label: String.fromCodePoint(0x1F9D1, 0x1F3FB), nome: "Asia" },
  { id: "eu", label: String.fromCodePoint(0x1F9D1, 0x1F3FD), nome: "Europa" },
  { id: "gu", label: String.fromCodePoint(0x1F9D9), nome: "Mago" },
  { id: "ca", label: String.fromCodePoint(0x1F9B8), nome: "Eroe" },
  { id: "ro", label: String.fromCodePoint(0x1F916), nome: "Robot" },
  { id: "al", label: String.fromCodePoint(0x1F47D), nome: "Alieno" },
  { id: "dr", label: String.fromCodePoint(0x1F409), nome: "Drago" },
  { id: "le", label: String.fromCodePoint(0x1F981), nome: "Leone" },
  { id: "lu", label: String.fromCodePoint(0x1F43A), nome: "Lupo" },
  { id: "aq", label: String.fromCodePoint(0x1F985), nome: "Aquila" },
  { id: "sc", label: String.fromCodePoint(0x1F3F0), nome: "Castello" },
  { id: "sp", label: String.fromCodePoint(0x1F525), nome: "Fuoco" },
  { id: "co", label: String.fromCodePoint(0x1F451), nome: "Corona" },
  { id: "st", label: String.fromCodePoint(0x1F31F), nome: "Stella" }
);
