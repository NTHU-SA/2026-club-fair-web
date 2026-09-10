const REDEMPTION_HEADERS = ["studentId", "redeemedAt"];

function settings_() {
  const properties = PropertiesService.getScriptProperties();
  const settings = {};
  ["LEDGER_ID", "QR_KEY", "STAFF_PASSWORD"].forEach(name => {
    settings[name] = properties.getProperty(name);
    if (!settings[name]) throw new Error("核銷系統尚未設定完成，請洽管理員。");
  });
  if (settings.QR_KEY.length > 128 || settings.QR_KEY === settings.STAFF_PASSWORD)
    throw new Error("公開 QR key 不可超過 128 字元，且不可與核銷密碼相同。");
  return settings;
}

function setup_() {
  const settings = settings_();
  const spreadsheet = SpreadsheetApp.openById(settings.LEDGER_ID);
  let sheet = spreadsheet.getSheetByName("Redemptions");
  if (!sheet) sheet = spreadsheet.insertSheet("Redemptions");
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, 2).setValues([REDEMPTION_HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange("A:B").setNumberFormat("@");
  }
  sheet_(settings);
}

function sheet_(settings) {
  const sheet = SpreadsheetApp.openById(settings.LEDGER_ID).getSheetByName("Redemptions");
  if (!sheet) throw new Error("請先由管理員執行 setup_。");
  const headers = sheet.getRange(1, 1, 1, 2).getValues()[0];
  if (headers[0] !== REDEMPTION_HEADERS[0] || headers[1] !== REDEMPTION_HEADERS[1])
    throw new Error("核銷工作表欄位不正確，請洽管理員。");
  return sheet;
}

function authenticate_(password, settings) {
  if (typeof password !== "string")
    throw new Error("工作人員密碼不正確。");
  const digest = value => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8);
  const actual = digest(password);
  const expected = digest(settings.STAFF_PASSWORD);
  let difference = actual.length ^ expected.length;
  for (let index = 0; index < expected.length; index++)
    difference |= actual[index] ^ expected[index];
  if (difference !== 0) throw new Error("工作人員密碼不正確。");
}

function validateRequest_(studentId, key, settings) {
  if (typeof studentId !== "string" || !/^\d{9}$/.test(studentId))
    throw new Error("學號格式不正確，請重新掃碼。");
  if (typeof key !== "string" || key !== settings.QR_KEY)
    throw new Error("QR Code 活動 key 不正確，請確認使用本次活動的 QR Code。");
}

function findRedemption_(sheet, studentId) {
  if (sheet.getLastRow() < 2) return null;
  const match = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
    .createTextFinder(studentId).matchEntireCell(true).useRegularExpression(false).findNext();
  if (!match) return null;
  const values = sheet.getRange(match.getRow(), 1, 1, 2).getDisplayValues()[0];
  return { studentId, status: "redeemed", redeemedAt: values[1] };
}

function previewRedemption(studentId, key, password) {
  const settings = settings_();
  authenticate_(password, settings);
  validateRequest_(studentId, key, settings);
  return findRedemption_(sheet_(settings), studentId) || { studentId, status: "available" };
}

function redeemTicket(studentId, key, password) {
  const settings = settings_();
  authenticate_(password, settings);
  validateRequest_(studentId, key, settings);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = sheet_(settings);
    const existing = findRedemption_(sheet, studentId);
    if (existing) return { ...existing, alreadyRedeemed: true };
    const timestamp = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy/MM/dd HH:mm:ss");
    const row = sheet.getLastRow() + 1;
    try {
      sheet.getRange(row, 1, 1, 2).setNumberFormat("@").setValues([[studentId, timestamp]]);
      SpreadsheetApp.flush();
    } catch (error) {
      throw new Error("寫入結果尚未確認，請重新輸入密碼查詢 Sheet，確認前勿重複兌換。");
    }
    return { studentId, status: "redeemed", redeemedAt: timestamp, alreadyRedeemed: false };
  } finally {
    lock.releaseLock();
  }
}

function doGet(event) {
  const parameters = event && event.parameter || {};
  const template = HtmlService.createTemplateFromFile("Staff");
  template.studentId = typeof parameters.studentId === "string" && parameters.studentId.length <= 32 ? parameters.studentId : "";
  template.key = typeof parameters.key === "string" && parameters.key.length <= 128 ? parameters.key : "";
  return template.evaluate().setTitle("清大社博｜工作人員核銷")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}