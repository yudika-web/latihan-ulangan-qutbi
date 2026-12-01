"use strict";

function isIpasAnswerCorrect(answer, accepted) {
  const normalize = value => String(value).normalize("NFKC").toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ").trim().replace(/\s+/g, " ");
  const submitted = normalize(answer);
  return submitted !== "" && accepted.some(key => normalize(key) === submitted);
}
