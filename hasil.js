"use strict";

window.QutbiResults = {
  restore(submission) {
    if (!submission || typeof submission.id !== "string"
        || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(submission.id)
        || typeof submission.name !== "string" || !submission.name.trim() || submission.name.length > 100) {
      return null;
    }
    return {id: submission.id, name: submission.name, sent: submission.sent === true};
  },

  connect({bank, alphabet, getState, save, encodeAnswers = answers => answers.map(index => alphabet[index]).join("")}) {
    const endpoint = "https://script.google.com/macros/s/AKfycby02YJB3xdIVi_1MoMJNs1i_E3DM4ygo0UtbBqD6o7TcPTxeHEGTgRRTjM57y0SFERP/exec";
    let inFlight = null;
    let failed = null;

    function render() {
      const panel = document.getElementById("send-result");
      if (!panel) return;
      const state = getState();
      const submission = state.submission;
      const message = document.createElement("p");

      if (submission?.sent) {
        message.textContent = "Hasil tersimpan di rekap guru.";
      } else if (submission && inFlight === submission.id) {
        message.textContent = "Mengirim hasil ke rekap guru…";
      } else {
        const name = state.name.trim();
        const hadError = submission && failed === submission.id;
        message.textContent = hadError
          ? "Pengiriman belum terkonfirmasi. Skor tetap tersedia. Coba kirim lagi."
          : name ? "Hasil belum dikirim ke rekap guru." : "Isi nama siswa untuk mengirim hasil ke rekap guru.";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn";
        button.textContent = submission ? "Kirim ulang hasil" : "Kirim hasil";
        button.disabled = !name;
        button.addEventListener("click", send);
        panel.replaceChildren(message, button);
        return;
      }
      panel.replaceChildren(message);
    }

    async function send() {
      const state = getState();
      if (!state.graded || !state.name.trim() || state.submission?.sent) return;
      if (state.submission && inFlight === state.submission.id) return;
      if (!state.submission) {
        state.submission = {id: crypto.randomUUID(), name: state.name.trim(), sent: false};
        document.getElementById("student-name").readOnly = true;
        save();
      }

      const submission = state.submission;
      const body = {
        bank,
        id: submission.id,
        name: submission.name,
        answers: encodeAnswers(state.answers),
      };
      inFlight = submission.id;
      failed = null;
      render();

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {"Content-Type": "text/plain;charset=utf-8"},
          credentials: "omit",
          redirect: "follow",
          keepalive: true,
          signal: controller.signal,
          body: JSON.stringify(body),
        });
        if (!response.ok) throw new Error("Pengiriman gagal");
        const receipt = await response.json();
        if (receipt.ok !== true || receipt.id !== submission.id) throw new Error("Konfirmasi kiriman gagal");
        if (getState() === state) {
          submission.sent = true;
          save();
        }
      } catch {
        if (getState() === state) failed = submission.id;
      } finally {
        clearTimeout(timeout);
        if (inFlight === submission.id) inFlight = null;
        if (getState() === state) render();
      }
    }

    return {render, send};
  },
};
