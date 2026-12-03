const RESULT_SHEET = 'Hasil';
const SHEET_ID_PROPERTY = 'QUTBI_SPREADSHEET_ID';
const BANKS = {
  "bahasa-indonesia": { subject: "Bahasa Indonesia", key: "AACBBACCBBAABCBCCABBCCABBAABCACACCBAABAC", shortLimit: 60,
    shortKeys: [["ide pokok", "gagasan pokok", "gagasan utama", "pikiran pokok", "pikiran utama", "pokok pikiran", "ide utama"], ["narasumber", "nara sumber"], ["mencair", "meleleh"], ["keterangan tempat", "tempat", "keterangan lokasi", "lokasi"], ["tidak sombong", "rendah hati artinya tidak sombong", "tidak angkuh", "tidak tinggi hati", "tidak membanggakan diri", "tetap tidak sombong", "tidak menyombongkan diri"]] },
  ipas: { subject: "IPAS", key: "CCBACBABCBAACCABAABCBCAACCBAACABBCBABBAC", shortLimit: 60,
    shortKeys: [["hidung", "indra penciuman adalah hidung"], ["kulit", "indra peraba", "indera peraba", "peraba"], ["insang"], ["pertumbuhan", "tumbuh", "bertumbuh", "mengalami pertumbuhan"], ["berkembang biak", "perkembangbiakan", "reproduksi", "perkembang biakan", "berkembangbiak"], ["berudu", "kecebong", "berudu atau kecebong", "kecebong atau berudu"], ["pupa", "kepompong", "pupa atau kepompong", "kepompong atau pupa", "pupa kepompong", "kepompong pupa", "tahap pupa", "tahap kepompong"], ["in situ", "insitu", "pelestarian in situ", "pelestarian insitu", "konservasi in situ", "konservasi insitu"], ["reboisasi", "penghutanan kembali", "penghijauan kembali", "penanaman kembali", "penghijauan"], ["lateks", "latex", "getah karet", "getah pohon karet"]] },
  "matematika-paket-2": { subject: "Matematika · Paket 2", key: "BACCABCABACBACABABCACBABCACBCB",
    shortKeys: ["7.064", "90", "Rp6.500", "2.533", "39", "30", "12", "8/14", "12", "9/15"] },
  matematika: { subject: 'Matematika', key: 'ACBABCBCABCAABCBACBACABCABACCB' },
  pjok: { subject: 'PJOK', key: 'BACBCABABCBACABCCABBACCBAABACABCBCACBCAABBABABCACC' },

  "bahasa-inggris": { subject: "Bahasa Inggris · Paket 1", key: "ABABABBAABABBAAAABAAABACAAABAB", shortLimit: 80,
    shortKeys: [["is"],["grandmother","grandma","granny"],["from"],["kitchen","the kitchen"],["reading","read","read a book","reading a book","read books","reading books","drawing","draw","draw pictures","draw a picture","drawing pictures","cooking","cook","cooking dinner","cook dinner","make food","making food","cleaning","clean","clean the house","cleaning the house","tidying","tidy","tidy up","tidying up","sweeping","sweep","sweep the floor","sweeping the floor","washing dishes","wash dishes","washing the dishes","wash the dishes","doing the dishes","do the dishes","watering plants","water plants","watering the plants","water the plants","playing","play","play games","playing games","play football","playing football","play with toys","playing with toys","play with my family","playing with my family","studying","study","doing homework","do homework","watching tv","watch tv","watching television","watch television","singing","sing","dancing","dance","helping","help","helping my family","help my family","helping my parents","help my parents","gardening","garden","praying","pray","eating together","eat together","talking","talk","exercising","exercise","listening to music","listen to music"]] },
  "bahasa-inggris-paket-2": { subject: "Bahasa Inggris · Paket 2", key: "ABAABAAAAAAABACAABAAAAAAAAAABC", shortLimit: 80,
    shortKeys: [["is"],["grandfather","grandpa","granddad","grandad"],["from"],["dining room","the dining room","diningroom","dining area","the dining area"],["cleaning","clean the house","cleaning the house","tidying","tidy up","cooking","cook","cooking dinner","cook dinner","wash dishes","washing dishes","wash the dishes","washing the dishes","do the dishes","doing the dishes","sweeping","sweep the floor","watering plants","water the plants","watering the plants","reading","read a book","reading a book","reading books","read books","playing","play games","playing games","play football","playing football","play with toys","playing with toys","play with family","playing with family","play with my family","playing with my family","watching television","watch television","watching tv","watch tv","study","studying","do homework","doing homework","eating together","eat together","singing","sing","dancing","dance","gardening","garden","praying together","pray together","helping parents","help parents","helping my parents","help my parents","helping my family","help my family","talking together","talk together","exercising together","exercise together","washing the car","wash the car","making the bed","make the bed","feeding pets","feed pets","walking the dog","walk the dog"]] },
  "seni-budaya": { subject: "Seni Budaya", key: "AAAAAAAABAABAAAAAACACAAAABACAA", shortLimit: 80,
    shortKeys: [["proporsi"], ["interval"], ["wantah"], ["pantomim", "pantomime"], ["tas sekolah", "tas", "ransel", "buku", "buku pelajaran"]] }
};
const HEADERS = [
  'Waktu (WIB)', 'Mata pelajaran', 'Nama siswa', 'Benar', 'Salah', 'Jumlah soal',
  'Skor (0–100)', 'Jawaban siswa (urut nomor)', 'Kunci (urut nomor)', 'ID percobaan'
];

function setupQutbi() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('Buka editor dari spreadsheet rekap Qutbi.');
  spreadsheet.setSpreadsheetTimeZone('Asia/Jakarta');
  let sheet = spreadsheet.getSheetByName(RESULT_SHEET);
  if (!sheet) sheet = spreadsheet.insertSheet(RESULT_SHEET);
  const header = sheet.getRange(1, 1, 1, HEADERS.length);
  if (sheet.getLastRow() === 0) {
    header.setValues([HEADERS]).setFontWeight('bold').setBackground('#143e34').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, 2, 160);
    sheet.setColumnWidth(3, 230);
    sheet.setColumnWidths(4, 4, 108);
    sheet.setColumnWidths(8, 2, 370);
    sheet.setColumnWidth(10, 280);
    sheet.getRange('A2:A').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sheet.getRange('G2:G').setNumberFormat('0.##');
  } else if (JSON.stringify(header.getValues()[0]) !== JSON.stringify(HEADERS)) {
    throw new Error('Nama tab Hasil sudah dipakai dengan susunan kolom yang berbeda.');
  }
  SpreadsheetApp.flush();
  PropertiesService.getScriptProperties().setProperty(SHEET_ID_PROPERTY, spreadsheet.getId());
}

function doGet() {
  return json_({ service: 'qutbi-results', version: 5 });
}

function doPost(event) {
  const body = event && event.postData && event.postData.contents;
  if (typeof body !== 'string' || !body || body.length > 5000) return json_({ ok: false, error: 'invalid' });

  let data;
  try {
    data = JSON.parse(body);
  } catch (error) {
    return json_({ ok: false, error: 'invalid' });
  }

  if (!data || typeof data !== 'object' || !Object.prototype.hasOwnProperty.call(BANKS, data.bank)) {
    return json_({ ok: false, error: 'invalid' });
  }
  const bank = BANKS[data.bank];
  const id = data.id;
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const result = gradeAnswers_(bank, data.answers);
  if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
      || !name || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name)
      || !result) {
    return json_({ ok: false, error: 'invalid' });
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const spreadsheetId = PropertiesService.getScriptProperties().getProperty(SHEET_ID_PROPERTY);
    if (!spreadsheetId) return json_({ ok: false, error: 'setup' });
    const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(RESULT_SHEET);
    if (!sheet) return json_({ ok: false, error: 'setup' });

    const existingRows = sheet.getLastRow() - 1;
    if (existingRows > 0) {
      const match = sheet.getRange(2, HEADERS.length, existingRows, 1)
        .createTextFinder(id).matchEntireCell(true).findNext();
      if (match) return json_({ ok: true, id: id });
    }

    const { correct, total, answers, key } = result;
    const score = Math.round(correct * 10000 / total) / 100;
    sheet.appendRow([
      new Date(), bank.subject, "'" + name, correct, total - correct, total, score,
      answers, key, id
    ]);
    SpreadsheetApp.flush();
    return json_({ ok: true, id: id });
  } catch (error) {
    console.error(String(error));
    return json_({ ok: false, error: 'write' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function json_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function gradeAnswers_(bank, submitted) {
  const pgKeys = Array.from(bank.key);
  if (!bank.shortKeys) {
    if (typeof submitted !== 'string' || submitted.length !== pgKeys.length || /[^ABC]/.test(submitted)) return null;
    return {
      total: pgKeys.length,
      correct: Array.from(submitted).filter((answer, i) => answer === pgKeys[i]).length,
      answers: Array.from(submitted).join(' '),
      key: pgKeys.join(' ')
    };
  }

  const key = pgKeys.concat(bank.shortKeys);
  if (!Array.isArray(submitted) || submitted.length !== key.length) return null;
  const pgAnswers = submitted.slice(0, pgKeys.length);
  const shortAnswers = submitted.slice(pgKeys.length);
  const shortLimit = bank.shortLimit || 24;
  if (!pgAnswers.every(answer => typeof answer === 'string' && /^[ABC]$/.test(answer))
      || !shortAnswers.every(answer => typeof answer === 'string' && answer.trim() && answer.length <= shortLimit
        && !/[\u0000-\u001f\u007f]/.test(answer))) return null;
  const pgCorrect = pgAnswers.filter((answer, i) => answer === pgKeys[i]).length;
  const shortCorrect = shortAnswers.filter((answer, i) => {
    const keys = bank.shortKeys[i];
    return Array.isArray(keys) ? isIpasAnswerCorrect(answer, keys) : isMathAnswerCorrect(answer, keys);
  }).length;
  return {
    total: key.length,
    correct: pgCorrect + shortCorrect,
    answers: JSON.stringify(submitted),
    key: JSON.stringify(key.map(item => Array.isArray(item) ? item[0] : item))
  };
}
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

function isIpasAnswerCorrect(answer, accepted) {
  const normalize = value => String(value).normalize("NFKC").toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ").trim().replace(/\s+/g, " ");
  const submitted = normalize(answer);
  return submitted !== "" && accepted.some(key => normalize(key) === submitted);
}
