"use strict";

function isMathAnswerCorrect(answer, key) {
  const text = String(answer).trim();
  if (key.includes("/")) {
    const fraction = /^(\d{1,4})\s*\/\s*(\d{1,4})$/.exec(text);
    if (!fraction || Number(fraction[2]) === 0) return false;
    const [numerator, denominator] = key.split("/").map(Number);
    return Number(fraction[1]) * denominator === Number(fraction[2]) * numerator;
  }

  const rupiah = key.startsWith("Rp");
  const number = rupiah ? text.replace(/^rp\.?\s*/i, "").replace(/,00$/, "") : text;
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(number)) return false;
  return Number(number.replace(/\./g, "")) === Number(key.replace(/^Rp|\./g, ""));
}
