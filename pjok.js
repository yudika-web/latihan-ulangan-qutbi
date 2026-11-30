"use strict";

function startPjok(chapters, questions, figures) {
  const alphabet = "ABC";
  const storageKey = "pjok-kelas3-bab1-4-paket-50-word-20261130";
  const byId = id => document.getElementById(id);
  const html = value => String(value).replace(/[&<>"']/g, char =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const group = question => Number(question.level[1]) <= 3 ? "LOTS" : "HOTS";
  const cleanName = value => typeof value === "string" ? value.trim().slice(0, 100) : "";
  const blank = () => ({name:"", active:0, answers:Array(questions.length).fill(null), graded:false, submission:null});
  let state = load();
  const delivery = window.QutbiResults.connect({bank:'pjok', alphabet, getState:() => state, save});

  function load() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      if (!Array.isArray(stored?.answers) || stored.answers.length !== questions.length) return blank();
      const answers = stored.answers.map(value => Number.isInteger(value) && value >= 0 && value < alphabet.length ? value : null);
      const active = Number.isInteger(stored.active) && questions[stored.active] ? stored.active : 0;
      const graded = stored.graded === true && answers.every(value => value !== null);
      const submission = graded ? window.QutbiResults.restore(stored.submission) : null;
      return {name:submission ? submission.name : cleanName(stored.name), active, answers, graded, submission};
    } catch {
      return blank();
    }
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // The current attempt still works in browsers with storage disabled.
    }
  }

  function imageFor(question, printable = false) {
    if (!question.figure) return "";
    const figure = figures[question.figure];
    const picture = `<img src="${figure.src}" alt="${html(figure.alt)}" width="${figure.width}" height="${figure.height}">`;
    if (printable) return picture;
    return `<figure class="stimulus">${picture}</figure>`;
  }

  function stimulusFor(question, printable = false) {
    const intro = question.intro ? `<p class="image-instruction">${html(question.intro)}</p>` : "";
    const situation = question.case ? `<div class="situation"><strong>Situasi latihan</strong><p>${html(question.case)}</p></div>` : "";
    return intro + situation + imageFor(question, printable);
  }

  function renderQuestion(focus = false) {
    const question = questions[state.active];
    const chapter = chapters[question.chapter - 1];
    const answer = state.answers[state.active];
    const options = question.options.map((option, index) => {
      const correct = state.graded && index === question.key;
      const wrong = state.graded && index === answer && !correct;
      const suffix = correct ? " · Kunci" : wrong ? " · Jawabanmu" : "";
      return `<label class="option ${correct ? "correct" : ""} ${wrong ? "wrong" : ""}">
        <input type="radio" name="answer" value="${index}" ${index === answer ? "checked" : ""} ${state.graded ? "disabled" : ""}>
        <span class="letter">${alphabet[index]}</span><span>${html(option)}${suffix ? `<strong>${suffix}</strong>` : ""}</span>
      </label>`;
    });
    const feedback = state.graded
      ? `<p class="answer-note"><strong>${answer === question.key ? "Jawaban benar" : `Kunci ${alphabet[question.key]}`}</strong>${html(question.explanation)}</p>`
      : "";
    byId("question").innerHTML = `
      <div class="section-intro"><h2 id="question-title" tabindex="-1">${html(chapter.name)}</h2><span>Soal ${question.number} dari ${questions.length}</span></div>
      ${stimulusFor(question)}<fieldset><legend>${html(question.prompt)}</legend><div class="options">${options.join("")}</div></fieldset>
      ${feedback}
      <div class="card-bottom">
        <button type="button" class="btn" data-move="-1" ${state.active === 0 ? "disabled" : ""}>Sebelumnya</button>
        ${state.active === questions.length - 1 && !state.graded
          ? '<button type="button" class="btn btn-primary" data-check>Periksa hasil</button>'
          : `<button type="button" class="btn btn-primary" data-move="1" ${state.active === questions.length - 1 ? "disabled" : ""}>Berikutnya</button>`}
      </div>`;
    if (focus) byId("question-title").focus();
  }

  function renderNavigation() {
    const activeChapter = questions[state.active].chapter;
    for (const button of byId("chapters").querySelectorAll("button")) {
      button.setAttribute("aria-current", String(Number(button.dataset.chapter) === activeChapter));
    }
    for (const button of byId("numbers").querySelectorAll("button")) {
      const index = Number(button.dataset.question);
      const answer = state.answers[index];
      const done = answer !== null;
      const wrong = state.graded && answer !== questions[index].key;
      const description = state.graded ? (wrong ? "perlu ditinjau" : "benar") : (done ? "sudah dijawab" : "belum dijawab");
      button.classList.toggle("done", done);
      button.classList.toggle("wrong", wrong);
      button.setAttribute("aria-current", String(index === state.active));
      button.setAttribute("aria-label", `Soal ${index + 1}, ${description}`);
    }
    const answered = state.answers.filter(value => value !== null).length;
    byId("progress").value = answered;
    byId("progress-text").textContent = `${answered} / ${questions.length}`;
    byId("submit").hidden = state.graded;
  }

  function renderResult() {
    const result = byId("result");
    result.hidden = !state.graded;
    if (!state.graded) return;
    const correct = questions.filter((question, index) => state.answers[index] === question.key);
    const stats = chapters.map(chapter => {
      const total = questions.filter(question => question.chapter === chapter.number).length;
      const count = correct.filter(question => question.chapter === chapter.number).length;
      return `<div>${html(chapter.short)}<strong>${count} dari ${total} benar</strong></div>`;
    });
    result.innerHTML = `
      <div class="result-top">
        <div><h2 id="result-title" tabindex="-1">Hasil latihan</h2>
        <p><strong>Nama siswa</strong> <span id="result-student-name">${html(state.name || "Belum diisi")}</span></p>
        <p>${correct.length} benar · ${questions.length - correct.length} salah</p></div>
        <div><strong>Skor akhir</strong><div class="score">${correct.length * 2} <span>/ 100</span></div></div>
      </div>
      <div class="stats">${stats.join("")}</div>
      <div class="send-result" id="send-result" aria-live="polite"></div>
      <div class="card-bottom">
        <button type="button" class="btn btn-primary" id="review-open" aria-controls="review" aria-expanded="false">Tinjau jawaban</button>
        <button type="button" class="btn" id="restart">Ulangi latihan</button>
      </div>`;
    delivery.render();
  }

  function renderReview(filter) {
    const reviewed = questions.map((question, index) => ({
      question,
      answer:state.answers[index],
      status:state.answers[index] === question.key ? "correct" : "wrong",
    }));
    const correct = reviewed.filter(item => item.status === "correct").length;
    const labels = {all:`Semua (${reviewed.length})`, correct:`Benar (${correct})`, wrong:`Salah (${reviewed.length - correct})`};
    for (const button of byId("review-filters").querySelectorAll("button")) {
      const type = button.dataset.reviewFilter;
      button.textContent = labels[type];
      button.setAttribute("aria-pressed", String(type === filter));
    }
    const items = filter === "all" ? reviewed : reviewed.filter(item => item.status === filter);
    byId("review-list").innerHTML = items.map(({question, answer, status}) => `
      <details class="review-item ${status === "wrong" ? "is-wrong" : ""}">
        <summary>Soal ${question.number} <span class="review-mark">${status === "correct" ? "Benar" : "Salah"}</span> ${html(chapters[question.chapter - 1].short)}</summary>
        <div class="review-body">
          ${stimulusFor(question)}<p><strong>${html(question.prompt)}</strong></p>
          <p><strong>Jawabanmu</strong> ${alphabet[answer]}. ${html(question.options[answer])}</p>
          <p><strong>Jawaban benar</strong> ${alphabet[question.key]}. ${html(question.options[question.key])}</p>
          <p><strong>Pembahasan</strong> ${html(question.explanation)}</p>
        </div>
      </details>`).join("") || `<p class="empty-review">${filter === "wrong" ? "Semua jawaban benar." : "Belum ada jawaban benar pada percobaan ini."}</p>`;
  }

  function setNameError(message) {
    byId("name-error").textContent = message;
    byId("name-error").hidden = !message;
    byId("student-name").setAttribute("aria-invalid", String(Boolean(message)));
  }

  function setStatus(message) {
    byId("status").hidden = !message;
    byId("status").textContent = message;
  }

  function goTo(index) {
    if (!questions[index]) return;
    state.active = index;
    save();
    renderQuestion(true);
    renderNavigation();
  }

  byId("chapters").innerHTML = chapters.map(chapter => `<button class="chapter" type="button" data-chapter="${chapter.number}"><small>Bab ${chapter.number}</small>${html(chapter.short)}</button>`).join("");
  byId("numbers").innerHTML = questions.map((question, index) => `<button type="button" class="jump" data-question="${index}">${question.number}</button>`).join("");
  byId("illustrated-count").textContent = questions.filter(question => question.figure).length;
  byId("student-name").value = state.name;
  byId("student-name").readOnly = Boolean(state.submission);
  byId("student-name").addEventListener("input", event => {
    state.name = cleanName(event.target.value);
    if (state.name) setNameError("");
    if (state.graded) {
      byId("result-student-name").textContent = state.name || "Belum diisi";
      delivery.render();
    }
    save();
  });

  byId("chapters").addEventListener("click", event => {
    const chapter = event.target.closest("[data-chapter]");
    if (chapter) goTo(questions.findIndex(question => question.chapter === Number(chapter.dataset.chapter)));
  });
  byId("numbers").addEventListener("click", event => {
    const button = event.target.closest("[data-question]");
    if (button) goTo(Number(button.dataset.question));
  });
  byId("question").addEventListener("click", event => {
    const button = event.target.closest("[data-move]");
    if (button) goTo(state.active + Number(button.dataset.move));
    if (event.target.closest("[data-check]")) checkAnswers();
  });
  byId("question").addEventListener("change", event => {
    if (state.graded || event.target.name !== "answer") return;
    state.answers[state.active] = Number(event.target.value);
    save();
    renderNavigation();
    setStatus("");
  });
  byId("submit").addEventListener("click", checkAnswers);
  function checkAnswers() {
    const firstBlank = state.answers.indexOf(null);
    if (firstBlank !== -1) {
      goTo(firstBlank);
      setStatus(`Masih ada ${state.answers.filter(answer => answer === null).length} soal kosong. Lanjutkan dari soal ${firstBlank + 1}.`);
      return;
    }
    state.name = cleanName(byId("student-name").value);
    if (!state.name) {
      setStatus("");
      setNameError("Isi nama siswa untuk melihat hasil latihan.");
      byId("student-name").focus();
      return;
    }
    byId("student-name").value = state.name;
    setNameError("");
    state.graded = true;
    save();
    setStatus("");
    renderQuestion();
    renderNavigation();
    renderResult();
    byId("result-title").focus();
    delivery.send();
  }
  byId("result").addEventListener("click", event => {
    if (event.target.id === "review-open") {
      byId("review").hidden = false;
      byId("review-open").setAttribute("aria-expanded", "true");
      renderReview("all");
      byId("review-title").focus();
      return;
    }
    if (event.target.id !== "restart" || !window.confirm("Mulai ulang dan hapus nama serta jawaban latihan ini?")) return;
    state = blank();
    byId("student-name").value = "";
    byId("student-name").readOnly = false;
    byId("review").hidden = true;
    byId("review-list").innerHTML = "";
    setNameError("");
    save();
    renderResult();
    goTo(0);
    byId("student-name").focus();
  });
  byId("review-filters").addEventListener("click", event => {
    const button = event.target.closest("[data-review-filter]");
    if (button) renderReview(button.dataset.reviewFilter);
  });
  byId("review-close").addEventListener("click", () => {
    byId("review").hidden = true;
    byId("review-open").setAttribute("aria-expanded", "false");
    byId("review-open").focus();
  });
  byId("teacher-open").addEventListener("click", () => byId("teacher").showModal());
  byId("teacher-close").addEventListener("click", () => byId("teacher").close());
  byId("print").addEventListener("click", () => window.print());

  const blueprintRows = chapters.map(chapter => {
    const inChapter = questions.filter(question => question.chapter === chapter.number);
    const lots = inChapter.filter(question => group(question) === "LOTS").length;
    return `<tr><td>Bab ${chapter.number} · ${html(chapter.short)}</td><td>${inChapter[0].number}–${inChapter.at(-1).number}</td><td>${lots}</td><td>${inChapter.length - lots}</td></tr>`;
  });
  byId("blueprint").innerHTML = `<table><thead><tr><th scope="col">Materi</th><th scope="col">Nomor</th><th scope="col">LOTS</th><th scope="col">HOTS</th></tr></thead><tbody>${blueprintRows.join("")}</tbody><tfoot><tr><th scope="row">Total</th><td>50 soal</td><td>43 (86%)</td><td>7 (14%)</td></tr></tfoot></table>`;
  byId("teacher-key").innerHTML = `<table><thead><tr><th scope="col">No.</th><th scope="col">Level</th><th scope="col">Kunci</th><th scope="col">Pembahasan dan rujukan</th></tr></thead><tbody>${questions.map(question =>
    `<tr><td>${question.number}</td><td>${group(question)} ${question.level}</td><td>${alphabet[question.key]}</td><td>${html(question.explanation)}<br><small>${html(question.source)}</small></td></tr>`).join("")}</tbody></table>`;
  byId("print-sheet").innerHTML = `
    <h1>Latihan PJOK Kelas III SD · Bab 1–4</h1>
    <p>Nama ........................................................... &nbsp; Kelas .................... &nbsp; Tanggal ....................</p>
    <p>Pilih satu jawaban yang paling tepat untuk setiap soal.</p>
    ${chapters.map(chapter => `<section><h2>${html(chapter.name)}</h2>${questions.filter(question => question.chapter === chapter.number).map(question =>
      `<div class="print-question"><strong>Soal ${question.number}</strong>${stimulusFor(question, true)}<p>${html(question.prompt)}</p>
      <ol type="A">${question.options.map(option => `<li>${html(option)}</li>`).join("")}</ol></div>`).join("")}</section>`).join("")}`;
  renderQuestion();
  renderNavigation();
  renderResult();
}

async function loadPjok() {
  const response = await fetch("pjok-bank.html");
  if (!response.ok) throw new Error("Bank soal tidak tersedia");
  const source = await response.text();
  function readBankData(name) {
    const prefix = "const " + name + " = ";
    const line = source.split("\n").find(value => value.startsWith(prefix));
    if (!line || !line.endsWith(";")) throw new Error("Bank soal tidak lengkap");
    return JSON.parse(line.slice(prefix.length, -1));
  }
  startPjok(readBankData("chapters"), readBankData("questions"), readBankData("figures"));
  document.querySelector("main").hidden = false;
  document.getElementById("bank-loading").hidden = true;
}

loadPjok().catch(() => {
  document.getElementById("bank-loading").textContent =
    "Soal PJOK belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.";
});
