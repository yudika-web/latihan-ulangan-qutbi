const RESULT_SHEET = 'Hasil';
const SHEET_ID_PROPERTY = 'QUTBI_SPREADSHEET_ID';
const BANKS = {
  matematika: { subject: 'Matematika', key: 'ACBABCBCABCAABCBACBACABCABACCB' },
  pjok: { subject: 'PJOK', key: 'BACBCABABCBACABCCABBACCBAABACABCBCACBCAABBABABCACC' }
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
  return json_({ service: 'qutbi-results', version: 1 });
}

function doPost(event) {
  const body = event && event.postData && event.postData.contents;
  if (typeof body !== 'string' || !body || body.length > 1300) return json_({ ok: false, error: 'invalid' });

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
  const answers = data.answers;
  if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
      || !name || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name)
      || typeof answers !== 'string' || answers.length !== bank.key.length || /[^ABC]/.test(answers)) {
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

    const correct = Array.from(answers).filter((answer, index) => answer === bank.key[index]).length;
    const total = bank.key.length;
    const score = Math.round(correct * 10000 / total) / 100;
    sheet.appendRow([
      new Date(), bank.subject, "'" + name, correct, total - correct, total, score,
      Array.from(answers).join(' '), Array.from(bank.key).join(' '), id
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
