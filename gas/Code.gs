/**
 * Kura Personal Finance — Google Apps Script Backend (Code.gs) v3.74.0
 * เชื่อมต่อแบบ 2 ทาง (Read & Write) กับ Google Sheets ของคุณ
 * แท็บมาตรฐาน: Pocket, Bills, Transactions, Debts, Shopping Plan, ประวัติการซื้อ (History), Portfolio, AppConfig
 * ผู้ใช้ใหม่: วางโค้ดนี้ใน Google Sheet เปล่าแล้วกด ▶ Run (setupKuraSheets) 1 ครั้งเพื่อสร้างทุกแท็บอัตโนมัติ
 */

// ตั้งรหัส PIN ส่วนตัวตรงนี้ (ให้ตรงกับที่กรอกในหน้าเว็บ GitHub Pages เพื่อความปลอดภัย)
var API_SECRET = '123456';

// ============================================================
// ONE-CLICK TEMPLATE INITIALIZER FOR NEW USERS (Safe / Non-Destructive)
// ============================================================
/**
 * รันฟังก์ชันนี้ 1 ครั้งใน Google Sheet เปล่า เพื่อสร้างแท็บทั้งหมด หัวตาราง และสูตรอัตโนมัติให้พร้อมใช้งานกับ Kura
 * ปลอดภัย 100%: หากแท็บไหนมีอยู่แล้วจะข้ามไปทันที ไม่เขียนทับข้อมูลเดิม
 */
function setupKuraSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var created = [];
  var skipped = [];

  function ensureSheet(name, builder) {
    var existing = ss.getSheetByName(name);
    if (existing) {
      skipped.push(name);
      return existing;
    }
    var sh = ss.insertSheet(name);
    builder(sh);
    created.push(name);
    return sh;
  }

  // 1. Transactions
  ensureSheet('Transactions', function(sh) {
    sh.getRange('A1:E1').setValues([['Date', 'Description', 'Pocket', 'Amount', 'Note']])
      .setFontWeight('bold').setBackground('#191919').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    sh.getRange('A2:A1000').setNumberFormat('yyyy-mm-dd');
    sh.getRange('D2:D1000').setNumberFormat('#,##0.00');
    sh.setColumnWidths(1, 5, 140);
    sh.setColumnWidth(2, 240);
  });

  // 2a. Pocket (Cols A:D ONLY — never collides with Bills!)
  ensureSheet('Pocket', function(sh) {
    sh.getRange('A1:D1').setValues([['Category', 'Balance (THB)', 'บทบาทกระเป๋า', 'เป้าหมาย / งบต่อเดือน']])
      .setFontWeight('bold').setBackground('#191919').setFontColor('#FFFFFF');
    var starterPockets = [
      ['เงินสำรองฉุกเฉิน', 'เป้าหมายออมเงิน', 0],
      ['ลงทุน', 'เป้าหมายออมเงิน', 0],
      ['เงินเก็บรายเดือน', 'เป้าหมายออมเงิน', 0],
      ['Food', 'งบคุมรายจ่าย', 0],
      ['ค่ารถ', 'งบคุมรายจ่าย', 0],
      ['freedom', 'ทั่วไป', ''],
      ['shopping budget', 'ทั่วไป', '']
    ];
    for (var i = 0; i < starterPockets.length; i++) {
      var r = 2 + i;
      sh.getRange(r, 1).setValue(starterPockets[i][0]);
      sh.getRange(r, 2).setFormula('=SUMIF(Transactions!$C$2:$C, A' + r + ', Transactions!$D$2:$D)');
      sh.getRange(r, 3).setValue(starterPockets[i][1]);
      sh.getRange(r, 4).setValue(starterPockets[i][2]);
    }
    var totRow = 2 + starterPockets.length;
    sh.getRange(totRow, 1).setValue('TOTAL').setFontWeight('bold');
    sh.getRange(totRow, 2).setFormula('=SUM(B2:B' + (totRow - 1) + ')').setFontWeight('bold');
    sh.getRange('B2:B' + totRow).setNumberFormat('#,##0.00');
    sh.getRange('D2:D' + (totRow - 1)).setNumberFormat('#,##0.00');
    sh.setFrozenRows(1);
  });

  // 2b. Bills (Dedicated tab A:H — separated from Pocket!)
  ensureSheet('Bills', function(sh) {
    sh.getRange('A1:H1').setValues([['ประเภท', 'ลำดับ', 'รายการบริการ', 'แพ็กเกจ / รายละเอียด', 'ราคา (บาท)', 'รอบวันที่ตัดเงิน', 'สถานะ / หมายเหตุ', 'จ่ายรอบนี้แล้ว']])
      .setFontWeight('bold').setBackground('#191919').setFontColor('#FFFFFF');
    sh.getRange('A2:H2').setValues([['รายเดือน', 1, 'ตัวอย่างบิล (แก้หรือลบได้)', 'แพ็กเกจรายเดือน', 99, 'วันที่ 1', '✅ ใช้งานอยู่ปกติ', false]]);
    sh.getRange('E2:E50').setNumberFormat('#,##0.00');
    sh.getRange('H2:H50').insertCheckboxes();
    sh.setFrozenRows(1);
  });

  // 3. Debts
  ensureSheet('Debts', function(sh) {
    sh.getRange('A1:F1').merge().setValue('สรุปหนี้สิน & เงินรอโอนคืน (Kura)')
      .setFontWeight('bold').setFontSize(12).setBackground('#191919').setFontColor('#FFFFFF');
    sh.getRange('A2:D2').setValues([['หนี้ที่เราค้าง', 'คนอื่นติดเรา', 'ผ่อนชำระ', 'ยอดสุทธิ']])
      .setFontWeight('bold').setBackground('#F3F4F6');
    sh.getRange('A3:D3').setFormulas([[
      '=SUMIF(B6:B,"หนี้ที่เราค้าง",C6:C)',
      '=SUMIF(B6:B,"คนอื่นติดเรา",C6:C)',
      '=SUMIF(B6:B,"ผ่อนชำระ",C6:C)',
      '=B3-A3'
    ]]).setFontWeight('bold').setNumberFormat('#,##0.00');
    sh.getRange('A5:F5').setValues([['รายการ / เจ้าหนี้-ลูกหนี้', 'ประเภท', 'ยอดคงเหลือ (บาท)', 'บัญชี / ช่องทาง', 'อัปเดตล่าสุด', 'หมายเหตุ']])
      .setFontWeight('bold').setBackground('#191919').setFontColor('#FFFFFF');
    sh.getRange('C6:C200').setNumberFormat('#,##0.00');
    sh.getRange('E6:E200').setNumberFormat('yyyy-mm-dd');
    sh.setFrozenRows(5);
  });

  // 4. Shopping Plan
  ensureSheet('Shopping Plan', function(sh) {
    sh.getRange('A1:F1').merge().setValue('แผนช้อปปิ้ง (Shopping Plan)')
      .setFontWeight('bold').setFontSize(12).setBackground('#191919').setFontColor('#FFFFFF');
    sh.getRange('A8:F8').setValues([['หมวดหมู่', 'Phase', 'รายการสินค้า', 'สเปก / รุ่น', 'ราคา (บาท)', 'ช่วงเวลาซื้อ']])
      .setFontWeight('bold').setBackground('#191919').setFontColor('#FFFFFF');
    sh.getRange('E9:E500').setNumberFormat('#,##0.00');
    sh.setFrozenRows(8);
  });

  // 5. Purchase History
  ensureSheet('ประวัติการซื้อ (History)', function(sh) {
    sh.getRange('A2:E2').merge().setValue('ประวัติการซื้อ & ขายต่อ (Purchase History)')
      .setFontWeight('bold').setFontSize(12).setBackground('#191919').setFontColor('#FFFFFF');
    sh.getRange('A3:D3').setValues([['ยอดซื้อรวม', 'ยอดขายรวม', 'ยอดจ่ายสุทธิ', 'ขายแล้ว (รายการ)']])
      .setFontWeight('bold').setBackground('#F3F4F6');
    sh.getRange('A4:D4').setFormulas([[
      '=SUM(C7:C)',
      '=SUM(D7:D)',
      '=A4-B4',
      '=COUNTIF(D7:D,">0")'
    ]]).setFontWeight('bold').setNumberFormat('#,##0.00');
    sh.getRange('D4').setNumberFormat('0');
    sh.getRange('A6:E6').setValues([['วันที่', 'รายการสินค้า', 'ราคาซื้อ (บาท)', 'ราคาขาย (บาท)', 'สถานะ / หมายเหตุ']])
      .setFontWeight('bold').setBackground('#191919').setFontColor('#FFFFFF');
    sh.getRange('C7:D500').setNumberFormat('#,##0.00');
    sh.setFrozenRows(6);
  });

  // 6. Portfolio
  ensureSheet('Portfolio', function(sh) {
    sh.getRange('A1:J1').merge().setValue('พอร์ตลงทุน (Portfolio)')
      .setFontWeight('bold').setFontSize(12).setBackground('#191919').setFontColor('#FFFFFF');
    sh.getRange('A3:E3').setValues([['ต้นทุนรวม (THB)', 'มูลค่าปัจจุบัน (THB)', 'กำไร/ขาดทุน (THB)', 'ผลตอบแทน (%)', 'เรต USD/THB']])
      .setFontWeight('bold').setBackground('#F3F4F6');
    sh.getRange('A4:E4').setFormulas([[
      '=SUM(E8:E)',
      '=SUM(H8:H)',
      '=B4-A4',
      '=IF(A4>0, C4/A4, 0)',
      '=IFERROR(GOOGLEFINANCE("CURRENCY:USDTHB"), 34)'
    ]]).setFontWeight('bold');
    sh.getRange('A4:C4').setNumberFormat('#,##0.00');
    sh.getRange('D4').setNumberFormat('0.00%');
    sh.getRange('E4').setNumberFormat('0.00');
    sh.getRange('A7:J7').setValues([['วันที่', 'Ticker', 'ประเภท', 'จำนวนหุ้น', 'ต้นทุน (THB)', 'ราคาปัจจุบัน (USD)', 'มูลค่า (USD)', 'มูลค่าปัจจุบัน (THB)', 'กำไร/ขาดทุน (THB)', 'หมายเหตุ']])
      .setFontWeight('bold').setBackground('#191919').setFontColor('#FFFFFF');
    sh.setFrozenRows(7);
  });

  // 7. AppConfig
  ensureSheet('AppConfig', function(sh) {
    sh.getRange('A1').setValue('{}');
    sh.getRange('A2').setValue('การตั้งค่าแอป Kura (ซิงค์อัตโนมัติ ห้ามลบ)');
  });

  // Remove default empty "Sheet1" if we created new tabs and Sheet1 is completely blank
  var defSh = ss.getSheetByName('Sheet1') || ss.getSheetByName('ชีต1');
  if (defSh && created.length > 0 && defSh.getLastRow() === 0 && ss.getSheets().length > 1) {
    ss.deleteSheet(defSh);
  }

  SpreadsheetApp.flush();
  Logger.log('Kura Setup Complete | Created: ' + created.join(', ') + ' | Skipped: ' + skipped.join(', '));
  return { ok: true, created: created, skipped: skipped };
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function checkPin_(pin) {
  if (API_SECRET && String(pin || '') !== String(API_SECRET)) {
    throw new Error('รหัส PIN ไม่ถูกต้อง');
  }
}

function doGet(e) {
  if (e && e.parameter && e.parameter.api === '1') {
    try {
      checkPin_(e.parameter.pin);
      if (e.parameter.mode === 'rev') return jsonOut_({ ok: true, rev: getSyncRev_(SpreadsheetApp.getActiveSpreadsheet()) });
      if (e.parameter.mode === 'state') return jsonOut_({ ok: true, state: getFullState(), rev: getSyncRev_(SpreadsheetApp.getActiveSpreadsheet()) });
      return jsonOut_({ ok: true, data: getDashboardData() });
    } catch (err) {
      return jsonOut_({ ok: false, error: err.message });
    }
  }
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('Kura v3.74.0 — Personal Finance')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    checkPin_(body.pin);
    var action = String(body.action || '');
    var args = body.args || [];
    var allowed = {
      getDashboardData: getDashboardData,
      addTransaction: addTransaction,
      updateTransaction: updateTransaction,
      deleteTransaction: deleteTransaction,
      batchAddTransactions: batchAddTransactions,
      transferBetweenPockets: transferBetweenPockets,
      toggleSubscriptionPaid: toggleSubscriptionPaid,
      resetMonthlySubscriptions: resetMonthlySubscriptions,
      adjustDebtAndSync: adjustDebtAndSync,
      addDebtItem: addDebtItem,
      addShoppingPlanItem: addShoppingPlanItem,
      markShoppingItemOwned: markShoppingItemOwned,
      unmarkShoppingItemOwned: unmarkShoppingItemOwned,
      addPurchaseHistoryItem: addPurchaseHistoryItem,
      updatePurchaseHistoryItem: updatePurchaseHistoryItem,
      deletePurchaseHistoryItem: deletePurchaseHistoryItem,
      addPortfolioEntry: addPortfolioEntry,
      deletePortfolioEntry: deletePortfolioEntry,
      saveAppConfig: saveAppConfig,
      getFullState: getFullState,
      saveFullState: saveFullState,
      applyDeltaSync: applyDeltaSync,
      setBillReminderEnabled: setBillReminderEnabled
    };
    if (!allowed[action]) throw new Error('ไม่พบคำสั่ง: ' + action);
    var result = allowed[action].apply(null, args);
    return jsonOut_({ ok: true, data: result });
  } catch (err) {
    return jsonOut_({ ok: false, error: err.message || String(err) });
  }
}

function categorizeExpense_(desc, pocket) {
  var d = (String(desc || '') + ' ' + String(pocket || '')).toLowerCase();
  var p = String(pocket || '').trim();
  if (d.indexOf('pokemon') !== -1 || d.indexOf('เติมเกม') !== -1 || d.indexOf('steam') !== -1 || d.indexOf('mouse x') !== -1 || d.indexOf('game') !== -1) return 'เติมเกม';
  if (p === 'Food' || d.indexOf('ข้าว') !== -1 || d.indexOf('น้ำ') !== -1 || d.indexOf('อาหาร') !== -1 || d.indexOf('เครป') !== -1 || d.indexOf('ขนม') !== -1 || d.indexOf('ไอติม') !== -1 || d.indexOf('กาแฟ') !== -1) return 'อาหาร & เครื่องดื่ม';
  if (p === 'ค่ารถ' || d.indexOf('bts') !== -1 || d.indexOf('mrt') !== -1 || d.indexOf('grab') !== -1 || d.indexOf('วิน') !== -1 || d.indexOf('muvmi') !== -1 || d.indexOf('gcoo') !== -1 || d.indexOf('ค่ารถ') !== -1) return 'เดินทาง';
  if (p === 'เงินเก็บรายเดือน' || d.indexOf('netflix') !== -1 || d.indexOf('flixer') !== -1 || d.indexOf('apple music') !== -1 || d.indexOf('shopee vip') !== -1 || d.indexOf('yt') !== -1 || d.indexOf('youtube') !== -1 || d.indexOf('icloud') !== -1 || d.indexOf('gemini') !== -1 || d.indexOf('hbo') !== -1 || d.indexOf('disney') !== -1 || d.indexOf('clip studio') !== -1) return 'บิล & สมาชิก';
  if (p === 'shopping budget' || d.indexOf('pre order') !== -1 || d.indexOf('tamarun') !== -1 || d.indexOf('มังงะ') !== -1 || d.indexOf('กันพลา') !== -1 || d.indexOf('หนังสือ') !== -1 || d.indexOf('ฟิกเกอร์') !== -1 || d.indexOf('การ์ตูน') !== -1) return 'ช้อปปิ้ง & ของสะสม';
  if (p === 'spay' || d.indexOf('หนี้') !== -1 || d.indexOf('spay') !== -1 || d.indexOf('ยืม') !== -1 || d.indexOf('ค้าง tmn') !== -1 || d.indexOf('โอนคืน tmn') !== -1) return 'หนี้ & SPayLater';
  return 'จิปาถะ & อื่นๆ';
}

function isInternalTransfer_(desc) {
  var d = String(desc || '').toLowerCase();
  var skip = ['โอนไป', 'รับโอนจาก', 'ย้าย', 'เอา freedom', 'ได้จาก', 'หักค่ารถและค่าอาหาร', 'โอนเข้า shopping', 'โอนออกจาก', 'ปรับบช'];
  for (var i = 0; i < skip.length; i++) if (d.indexOf(skip[i]) !== -1) return true;
  return false;
}

function extractTags_(text) {
  var m = String(text || '').match(/#[^\s,]+/g);
  return m ? m : [];
}

function formatThaiMonthShort_(ym) {
  var months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var p = ym.split('-');
  if (p.length !== 2) return ym;
  return (months[parseInt(p[1], 10) - 1] || p[1]) + ' ' + String((parseInt(p[0], 10) + 543) % 100);
}

function formatEnMonthShort_(ym) {
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var p = ym.split('-');
  if (p.length !== 2) return ym;
  return (months[parseInt(p[1], 10) - 1] || p[1]) + ' ' + p[0];
}

// ============================================================
// DEBTS TWO-WAY UPDATE (Native "Debts" Tab)
// ============================================================
function classifyDebtKind_(typeStr) {
  var s = String(typeStr || '').trim();
  if (s.indexOf('คนอื่น') !== -1 || s.indexOf('ติดเรา') !== -1 || s.indexOf('รอโอน') !== -1 || s.toLowerCase().indexOf('receivable') !== -1) return 'receivable';
  if (s.indexOf('ผ่อน') !== -1 || s.toLowerCase().indexOf('installment') !== -1 || s.indexOf('พัก') !== -1 || s.indexOf('รอจ่าย') !== -1) return 'installment';
  return 'owe';
}

function readDebtsFromSheet_(ss) {
  var sheet = ss.getSheetByName('Debts');
  if (!sheet) {
    return {
      source: 'sheet',
      linked: false,
      items: [],
      summary: { totalOwe: 0, totalReceivable: 0, totalHolding: 0, net: 0 }
    };
  }

  var lastRow = sheet.getLastRow();
  var items = [];
  var totalOwe = 0;
  var totalReceivable = 0;
  var totalHolding = 0;
  var tz = 'Asia/Bangkok';

  if (lastRow >= 6) {
    var numCols = Math.max(6, Math.min(8, sheet.getLastColumn()));
    var vals = sheet.getRange(6, 1, lastRow - 5, numCols).getValues();
    for (var i = 0; i < vals.length; i++) {
      var name = String(vals[i][0] || '').trim();
      if (!name) continue;
      var category = String(vals[i][1] || 'หนี้ที่เราค้าง').trim();
      var amount = Number(vals[i][2]) || 0;
      var account = String(vals[i][3] || '').trim();
      var rawUpd = vals[i][4];
      var updatedAt = (rawUpd instanceof Date) ? Utilities.formatDate(rawUpd, tz, 'yyyy-MM-dd') : String(rawUpd || '').trim();
      var note = String(vals[i][5] || '').trim();
      var rawDue = numCols >= 7 ? vals[i][6] : '';
      var dueText = (rawDue instanceof Date) ? Utilities.formatDate(rawDue, tz, 'yyyy-MM-dd') : String(rawDue || '').trim();
      var statusText = numCols >= 8 ? String(vals[i][7] || '').trim() : '';
      var kind = classifyDebtKind_(category);

      if (kind === 'owe') totalOwe += amount;
      else if (kind === 'receivable') totalReceivable += amount;
      else totalHolding += amount;

      items.push({
        rowIndex: 6 + i,
        name: name,
        category: category,
        kind: kind,
        amount: Math.round(amount * 100) / 100,
        account: account,
        updatedAt: updatedAt,
        note: note,
        dueText: dueText,
        statusText: statusText
      });
    }
  }

  totalOwe = Math.round(totalOwe * 100) / 100;
  totalReceivable = Math.round(totalReceivable * 100) / 100;
  totalHolding = Math.round(totalHolding * 100) / 100;

  return {
    source: 'sheet',
    linked: true,
    items: items,
    summary: {
      totalOwe: totalOwe,
      totalReceivable: totalReceivable,
      totalHolding: totalHolding,
      net: Math.round((totalReceivable - totalOwe) * 100) / 100
    }
  };
}

function addDebtItem(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Debts');
  if (!sheet) {
    setupKuraSheets();
    sheet = ss.getSheetByName('Debts');
  }
  if (!sheet) throw new Error('ไม่พบแท็บ Debts ในสเปรดชีต');
  var name = String(payload.name || '').trim();
  if (!name) throw new Error('กรุณาระบุชื่อรายการหนี้');
  var category = String(payload.category || 'หนี้ที่เราค้าง').trim();
  var amount = Math.max(0, Math.round((Number(payload.amount) || 0) * 100) / 100);
  var account = String(payload.account || '').trim();
  var today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  var note = String(payload.note || '').trim();
  sheet.appendRow([name, category, amount, account, today, note]);
  SpreadsheetApp.flush();
  return getDashboardData();
}

function adjustDebtAndSync(payload) {
  var delta = Number(payload.delta) || 0;
  if (delta === 0) throw new Error('กรุณาระบุจำนวนเงิน');
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');

  // v1.2.0: Primary update path via "Debts" tab using rowIndex
  var rowIdx = Number(payload.rowIndex) || 0;
  var debtSheet = ss.getSheetByName('Debts');
  if (debtSheet && rowIdx >= 6) {
    var rowVals = debtSheet.getRange(rowIdx, 1, 1, 6).getValues()[0];
    var itemName = String(rowVals[0] || '').trim();
    var category = String(rowVals[1] || '').trim();
    var curAmt = Number(rowVals[2]) || 0;
    var nextAmt = Math.max(0, Math.round((curAmt + delta) * 100) / 100);
    debtSheet.getRange(rowIdx, 3).setValue(nextAmt);
    debtSheet.getRange(rowIdx, 5).setValue(today);
    if (payload.note) {
      var prevNote = String(rowVals[5] || '').trim();
      var stamp = (delta > 0 ? '+' : '') + delta + ' (' + today + ')';
      debtSheet.getRange(rowIdx, 6).setValue(prevNote ? (prevNote + ' | ' + stamp) : stamp);
    }
    SpreadsheetApp.flush();

    if (payload.logToSheet) {
      var txSheet = ss.getSheetByName('Transactions');
      var kind = classifyDebtKind_(category);
      var txAmount = (kind === 'receivable') ? -delta : delta;
      var desc = (txAmount < 0 ? 'จ่าย/คืน ' : 'รับคืน ') + (itemName || 'หนี้');
      var pocket = payload.pocket === 'อื่นๆ / หนี้' ? '' : String(payload.pocket || '').trim();
      txSheet.appendRow([today, desc, pocket, txAmount, String(payload.note || 'ซิงค์จากแท็บ Debts')]);
      SpreadsheetApp.flush();
    }
    return getDashboardData();
  }

  throw new Error('ไม่พบรายการหนี้ที่ต้องการอัปเดตในแท็บ Debts');
}

// ============================================================
// APP CONFIG (CLOUD SYNC)
// ============================================================
function getAppConfig_(ss) {
  var cfgSheet = ss.getSheetByName('AppConfig');
  if (!cfgSheet) return null;
  var raw = String(cfgSheet.getRange('A1').getValue() || '').trim();
  if (!raw) return null;
  try { var parsed = JSON.parse(raw); return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : null; } catch (e) { return null; }
}

function saveAppConfig(prefsObj) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var cfgSheet = ss.getSheetByName('AppConfig');
  if (!cfgSheet) {
    cfgSheet = ss.insertSheet('AppConfig');
    cfgSheet.getRange('A2').setValue('การตั้งค่าอัตโนมัติของ Money Web App (อย่าลบ)');
  }
  cfgSheet.getRange('A1').setValue(JSON.stringify(prefsObj));
  SpreadsheetApp.flush();
  return { ok: true };
}

// ============================================================
// MAIN DASHBOARD DATA LOADER
// ============================================================
function getDashboardData() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName('Pocket') || !ss.getSheetByName('Transactions')) {
    setupKuraSheets();
  }
  var pocketSheet = ss.getSheetByName('Pocket');
  var txSheet = ss.getSheetByName('Transactions');
  var planSheet = ss.getSheetByName('Shopping Plan');
  var tz = Session.getScriptTimeZone() || 'Asia/Bangkok';

  // Dynamic Pocket reader: supports any number of pockets (stops cleanly at TOTAL or blank row)
  var maxPocketScan = Math.max(2, Math.min(pocketSheet.getLastRow(), 50));
  var pocketRows = pocketSheet.getRange(2, 1, maxPocketScan - 1, 4).getValues();
  var pockets = [];
  var totalBalance = null;
  for (var i = 0; i < pocketRows.length; i++) {
    var name = String(pocketRows[i][0] || '').trim();
    if (!name) break;
    if (name.toUpperCase() === 'TOTAL') {
      totalBalance = Number(pocketRows[i][1]) || 0;
      break;
    }
    var rTxt = String(pocketRows[i][2] || '').trim();
    var rVal = Number(pocketRows[i][3]) || 0;
    var pRole = (rTxt.indexOf('เป้าหมาย') !== -1 || rTxt === 'goal') ? 'goal'
      : ((rTxt.indexOf('คุม') !== -1 || rTxt.indexOf('งบ') !== -1 || rTxt === 'budget') ? 'budget' : 'normal');
    pockets.push({
      name: name,
      balance: Number(pocketRows[i][1]) || 0,
      role: pRole,
      goalTarget: pRole === 'goal' ? rVal : 0,
      budgetLimit: pRole === 'budget' ? rVal : 0
    });
  }
  if (totalBalance === null) {
    totalBalance = Math.round(pockets.reduce(function(s, p) { return s + (Number(p.balance) || 0); }, 0) * 100) / 100;
  }

  var billsSheet = ss.getSheetByName('Bills');
  var subRows = billsSheet
    ? billsSheet.getRange(2, 1, Math.max(1, Math.min(80, billsSheet.getLastRow() - 1)), 8).getValues()
    : pocketSheet.getRange('E2:L30').getValues();
  var subscriptions = [];
  for (var s = 0; s < subRows.length; s++) {
    var type = String(subRows[s][0] || '').trim();
    var sNameCheck = String(subRows[s][2] || '').trim();
    if (!type || !sNameCheck || type === 'ประเภท' || type.indexOf('รวม') === 0) continue;
    subscriptions.push({
      rowIndex: s + 2, type: type,
      name: sNameCheck,
      detail: String(subRows[s][3] || '').trim(),
      price: Number(subRows[s][4]) || 0,
      dueText: String(subRows[s][5] || '').trim(),
      status: String(subRows[s][6] || '').trim(),
      paid: Boolean(subRows[s][7])
    });
  }

  var lastTxRow = txSheet.getLastRow();
  var allTxValues = lastTxRow >= 2 ? txSheet.getRange(2, 1, lastTxRow - 1, 5).getValues() : [];
  var monthlyMap = {};
  var recentTransactions = [];

  for (var t = allTxValues.length - 1; t >= 0; t--) {
    var rowNum = t + 2;
    var rawDate = allTxValues[t][0];
    var desc = String(allTxValues[t][1] || '').trim();
    var pocket = String(allTxValues[t][2] || '').trim();
    var amt = Number(allTxValues[t][3]);
    var note = String(allTxValues[t][4] || '').trim();
    if (!desc && isNaN(amt)) continue;

    var dateStr = rawDate instanceof Date ? Utilities.formatDate(rawDate, tz, 'yyyy-MM-dd') : String(rawDate || '').slice(0, 10);
    var amountVal = isNaN(amt) ? 0 : amt;
    var cat = amountVal < 0 ? categorizeExpense_(desc, pocket) : 'รายรับ';
    var tags = extractTags_(desc + ' ' + note);

    if (recentTransactions.length < 200) {
      recentTransactions.push({ id: 'tx-' + rowNum, rowIndex: rowNum, date: dateStr, desc: desc, pocket: pocket || 'อื่นๆ / หนี้', category: cat, tags: tags, amount: amountVal, note: note });
    }

    var ym = dateStr.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) {
      if (!monthlyMap[ym]) {
        monthlyMap[ym] = { ym: ym, labelTh: formatThaiMonthShort_(ym), labelEn: formatEnMonthShort_(ym), income: 0, expense: 0, transfers: 0, count: 0, categories: {}, tags: {} };
      }
      if (isInternalTransfer_(desc)) {
        if (amountVal < 0) monthlyMap[ym].transfers = Math.round((monthlyMap[ym].transfers + Math.abs(amountVal)) * 100) / 100;
      } else {
        monthlyMap[ym].count += 1;
        if (amountVal > 0) monthlyMap[ym].income = Math.round((monthlyMap[ym].income + amountVal) * 100) / 100;
        else if (amountVal < 0) {
          var absVal = Math.abs(amountVal);
          monthlyMap[ym].expense = Math.round((monthlyMap[ym].expense + absVal) * 100) / 100;
          monthlyMap[ym].categories[cat] = Math.round(((monthlyMap[ym].categories[cat] || 0) + absVal) * 100) / 100;
          for (var tg = 0; tg < tags.length; tg++) monthlyMap[ym].tags[tags[tg]] = Math.round(((monthlyMap[ym].tags[tags[tg]] || 0) + absVal) * 100) / 100;
        }
      }
    }
  }

  var monthlyHistory = Object.keys(monthlyMap).sort().reverse().map(function(k) { return monthlyMap[k]; });
  if (!monthlyHistory.length) {
    var curYm = Utilities.formatDate(new Date(), tz, 'yyyy-MM');
    monthlyHistory.push({ ym: curYm, labelTh: formatThaiMonthShort_(curYm), labelEn: formatEnMonthShort_(curYm), income: 0, expense: 0, transfers: 0, count: 0, categories: {}, tags: {} });
  }

  // Shopping Plan — อ่านครบทุกแถวจริงจากแท็บ Shopping Plan พร้อม rowIndex สำหรับแก้ไข/ติ๊ก "มีแล้ว"
  var shoppingPlan = [];
  var shoppingTotal = 0;
  if (planSheet) {
    shoppingTotal = Number(planSheet.getRange('A6').getValue()) || 0;
    var lastPlanRow = planSheet.getLastRow();
    if (lastPlanRow >= 9) {
      var planValues = planSheet.getRange(9, 1, lastPlanRow - 8, 6).getValues();
      for (var p = 0; p < planValues.length; p++) {
        var pCat = String(planValues[p][0] || '').trim();
        var item = String(planValues[p][2] || '').trim();
        if (!item || pCat.indexOf('รวมงบประมาณ') !== -1) continue;
        shoppingPlan.push({
          rowIndex: p + 9,
          category: pCat,
          phase: String(planValues[p][1] || '').trim(),
          item: item,
          spec: String(planValues[p][3] || '').trim(),
          price: Number(planValues[p][4]) || 0,
          period: String(planValues[p][5] || '').trim()
        });
      }
    }
  }

  // ประวัติการซื้อ (History) — อ่านครบทุกแถวจริงจากแท็บ ประวัติการซื้อ (History)
  var purchaseHistory = [];
  var purchaseSummary = { totalBuy: 0, totalSell: 0, netTotal: 0, soldCount: 0, totalCount: 0 };
  var histSheet = ss.getSheetByName('ประวัติการซื้อ (History)');
  if (histSheet) {
    purchaseSummary.totalBuy = Number(String(histSheet.getRange('A4').getValue() || '0').replace(/[^0-9.-]/g, '')) || 0;
    purchaseSummary.totalSell = Number(String(histSheet.getRange('B4').getValue() || '0').replace(/[^0-9.-]/g, '')) || 0;
    purchaseSummary.netTotal = Number(String(histSheet.getRange('C4').getValue() || '0').replace(/[^0-9.-]/g, '')) || 0;
    purchaseSummary.soldCount = Number(String(histSheet.getRange('D4').getValue() || '0').replace(/[^0-9]/g, '')) || 0;
    purchaseSummary.totalCount = Number(String(histSheet.getRange('E3').getValue() || '0').replace(/[^0-9]/g, '')) || 0;
    var lastHistRow = histSheet.getLastRow();
    if (lastHistRow >= 7) {
      var hVals = histSheet.getRange(7, 1, lastHistRow - 6, 5).getValues();
      for (var h = hVals.length - 1; h >= 0; h--) {
        var hItem = String(hVals[h][1] || '').trim();
        var hBuy = Number(String(hVals[h][2] || '').replace(/[^0-9.-]/g, '')) || 0;
        var hSellRaw = String(hVals[h][3] || '').trim();
        var hSell = hSellRaw ? (Number(hSellRaw.replace(/[^0-9.-]/g, '')) || 0) : 0;
        if (!hItem && !hBuy && !hSell) continue;
        var hDateRaw = hVals[h][0];
        var hDate = hDateRaw instanceof Date ? Utilities.formatDate(hDateRaw, tz, 'yyyy-MM-dd') : String(hDateRaw || '').trim();
        purchaseHistory.push({
          rowIndex: h + 7,
          date: hDate,
          item: hItem,
          buyPrice: hBuy,
          sellPrice: hSell,
          status: String(hVals[h][4] || '').trim()
        });
      }
    }
    if (!purchaseSummary.totalCount) purchaseSummary.totalCount = purchaseHistory.length;
  }

  // พอร์ตลงทุน (Portfolio) — อ่านข้อมูลและราคาสดจากแท็บ Portfolio (GOOGLEFINANCE)
  var portfolio = [];
  var portfolioSummary = { totalCost: 0, currentValue: 0, profitLoss: 0, returnPct: 0, usdThb: 34.0 };
  var portSheet = ss.getSheetByName('Portfolio');
  if (portSheet) {
    portfolioSummary.totalCost = Number(portSheet.getRange('A4').getValue()) || 0;
    portfolioSummary.currentValue = Number(portSheet.getRange('B4').getValue()) || 0;
    portfolioSummary.profitLoss = Number(portSheet.getRange('C4').getValue()) || 0;
    portfolioSummary.returnPct = Number(portSheet.getRange('D4').getValue()) || 0;
    portfolioSummary.usdThb = Number(portSheet.getRange('E4').getValue()) || 34.0;
    var lastPortRow = portSheet.getLastRow();
    if (lastPortRow >= 8) {
      var pVals = portSheet.getRange(8, 1, lastPortRow - 7, 10).getValues();
      for (var k = pVals.length - 1; k >= 0; k--) {
        var ticker = String(pVals[k][1] || '').trim().toUpperCase();
        if (!ticker) continue;
        var pDateRaw = pVals[k][0];
        var pDate = pDateRaw instanceof Date ? Utilities.formatDate(pDateRaw, tz, 'yyyy-MM-dd') : String(pDateRaw || '').trim();
        portfolio.push({
          rowIndex: k + 8,
          date: pDate,
          ticker: ticker,
          type: String(pVals[k][2] || 'US Stock / ETF').trim(),
          shares: Number(pVals[k][3]) || 0,
          costThb: Number(pVals[k][4]) || 0,
          livePriceUsd: Number(pVals[k][5]) || 0,
          valueUsd: Number(pVals[k][6]) || 0,
          valueThb: Number(pVals[k][7]) || 0,
          pnlThb: Number(pVals[k][8]) || 0,
          note: String(pVals[k][9] || '').trim()
        });
      }
    }
  }

  return {
    mode: 'live',
    updatedAt: Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm'),
    totalBalance: totalBalance,
    pockets: pockets,
    subscriptions: subscriptions,
    transactions: recentTransactions,
    monthlyHistory: monthlyHistory,
    shoppingPlan: shoppingPlan,
    shoppingTotal: shoppingTotal,
    purchaseHistory: purchaseHistory,
    purchaseSummary: purchaseSummary,
    debtsData: readDebtsFromSheet_(ss),
    cloudPrefs: getAppConfig_(ss),
    portfolio: portfolio,
    portfolioSummary: portfolioSummary,
    billReminderEnabled: getBillReminderStatus_()
  };
}

// ============================================================
// SHOPPING PLAN LIVE MUTATIONS (Add / Mark Owned)
// ============================================================
function addShoppingPlanItem(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var planSheet = ss.getSheetByName('Shopping Plan');
  var lastRow = planSheet.getLastRow();
  var insertAt = lastRow; // แทรกก่อนแถวรวมงบประมาณสุดท้าย
  var lastLabel = String(planSheet.getRange(lastRow, 1).getValue() || '');
  if (lastLabel.indexOf('รวมงบประมาณ') !== -1) {
    planSheet.insertRowBefore(lastRow);
    insertAt = lastRow;
  } else {
    insertAt = lastRow + 1;
  }
  planSheet.getRange(insertAt, 1, 1, 6).setValues([[
    String(payload.category || 'อื่นๆ'),
    String(payload.phase || 'อื่นๆ'),
    String(payload.item || '').trim(),
    String(payload.spec || '').trim(),
    Number(payload.price) || 0,
    String(payload.period || 'รอซื้อ')
  ]]);
  SpreadsheetApp.flush();
  return getDashboardData();
}

function markShoppingItemOwned(rowIndex, addToHistory) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var planSheet = ss.getSheetByName('Shopping Plan');
  var r = Number(rowIndex);
  if (r >= 9 && r <= planSheet.getLastRow()) {
    var rowVals = planSheet.getRange(r, 1, 1, 6).getValues()[0];
    planSheet.getRange(r, 2).setValue('มีแล้ว / ไม่ต้องซื้อ');
    planSheet.getRange(r, 6).setValue('มีแล้ว');
    if (addToHistory) {
      var histSheet = ss.getSheetByName('ประวัติการซื้อ (History)');
      if (histSheet) {
        var today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
        var itemName = String(rowVals[2] || '').trim();
        var price = Number(rowVals[4]) || 0;
        histSheet.appendRow([today, itemName, price > 0 ? price : '', '', 'จ่ายครบแล้ว รับของแล้ว']);
      }
    }
    SpreadsheetApp.flush();
  }
  return getDashboardData();
}

function unmarkShoppingItemOwned(rowIndex, prevPhase, prevPeriod) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var planSheet = ss.getSheetByName('Shopping Plan');
  var r = Number(rowIndex);
  if (r >= 9 && r <= planSheet.getLastRow()) {
    planSheet.getRange(r, 2).setValue(String(prevPhase || 'รอซื้อ'));
    planSheet.getRange(r, 6).setValue(String(prevPeriod || 'รอซื้อ'));
    SpreadsheetApp.flush();
  }
  return getDashboardData();
}

// ============================================================
// TRANSACTIONS & SUBSCRIPTIONS MUTATIONS
// ============================================================
function addTransaction(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var txSheet = ss.getSheetByName('Transactions');
  var dateStr = payload.date || Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  var pocket = payload.pocket === 'อื่นๆ / หนี้' ? '' : String(payload.pocket || '').trim();
  txSheet.appendRow([dateStr, String(payload.desc || '').trim(), pocket, Number(payload.amount) || 0, String(payload.note || '').trim()]);
  SpreadsheetApp.flush();
  return getDashboardData();
}

function updateTransaction(rowIndex, payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var txSheet = ss.getSheetByName('Transactions');
  var r = Number(rowIndex);
  if (!r || r < 2 || r > txSheet.getLastRow()) throw new Error('ไม่พบแถวรายการ');
  var pocket = payload.pocket === 'อื่นๆ / หนี้' ? '' : String(payload.pocket || '').trim();
  txSheet.getRange(r, 1, 1, 5).setValues([[payload.date, String(payload.desc || '').trim(), pocket, Number(payload.amount) || 0, String(payload.note || '').trim()]]);
  SpreadsheetApp.flush();
  return getDashboardData();
}

function deleteTransaction(rowIndex) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var txSheet = ss.getSheetByName('Transactions');
  var r = Number(rowIndex);
  if (!r || r < 2 || r > txSheet.getLastRow()) throw new Error('ไม่พบแถวรายการ');
  txSheet.deleteRow(r);
  SpreadsheetApp.flush();
  return getDashboardData();
}

function batchAddTransactions(rows) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var txSheet = ss.getSheetByName('Transactions');
  var values = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], amt = Number(r.amount) || 0;
    if (amt === 0) continue;
    values.push([r.date, String(r.desc || '').trim(), r.pocket === 'อื่นๆ / หนี้' ? '' : String(r.pocket || '').trim(), amt, String(r.note || '').trim()]);
  }
  if (values.length) {
    txSheet.getRange(txSheet.getLastRow() + 1, 1, values.length, 5).setValues(values);
    SpreadsheetApp.flush();
  }
  return getDashboardData();
}

function transferBetweenPockets(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var txSheet = ss.getSheetByName('Transactions');
  var dateStr = payload.date || Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  var amt = Math.abs(Number(payload.amount) || 0);
  txSheet.appendRow([dateStr, 'โอนไป ' + payload.toPocket, payload.fromPocket, -amt, String(payload.note || '').trim()]);
  txSheet.appendRow([dateStr, 'รับโอนจาก ' + payload.fromPocket, payload.toPocket, amt, String(payload.note || '').trim()]);
  SpreadsheetApp.flush();
  return getDashboardData();
}

function toggleSubscriptionPaid(rowIndex, paid) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var bSheet = ss.getSheetByName('Bills');
  if (bSheet) bSheet.getRange(Number(rowIndex), 8).setValue(Boolean(paid));
  else ss.getSheetByName('Pocket').getRange(Number(rowIndex), 12).setValue(Boolean(paid));
  SpreadsheetApp.flush();
  return getDashboardData();
}

// ============================================================
// PURCHASE HISTORY (ประวัติการซื้อ (History)) LIVE MUTATIONS
// ============================================================
function addPurchaseHistoryItem(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var histSheet = ss.getSheetByName('ประวัติการซื้อ (History)');
  if (!histSheet) throw new Error('ไม่พบแท็บ ประวัติการซื้อ (History)');
  var dateStr = String(payload.date || '').trim();
  var item = String(payload.item || '').trim();
  var buyPrice = Number(payload.buyPrice) || 0;
  var sellPrice = Number(payload.sellPrice) || 0;
  var status = String(payload.status || 'จ่ายครบแล้ว รับของแล้ว').trim();
  histSheet.appendRow([dateStr, item, buyPrice > 0 ? buyPrice : '', sellPrice > 0 ? sellPrice : '', status]);
  SpreadsheetApp.flush();
  return getDashboardData();
}

function updatePurchaseHistoryItem(rowIndex, payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var histSheet = ss.getSheetByName('ประวัติการซื้อ (History)');
  if (!histSheet) throw new Error('ไม่พบแท็บ ประวัติการซื้อ (History)');
  var r = Number(rowIndex);
  if (!r || r < 7 || r > histSheet.getLastRow()) throw new Error('ไม่พบแถวประวัติการซื้อ');
  var buyPrice = Number(payload.buyPrice) || 0;
  var sellPrice = Number(payload.sellPrice) || 0;
  histSheet.getRange(r, 1, 1, 5).setValues([[
    String(payload.date || '').trim(),
    String(payload.item || '').trim(),
    buyPrice > 0 ? buyPrice : '',
    sellPrice > 0 ? sellPrice : '',
    String(payload.status || '').trim()
  ]]);
  SpreadsheetApp.flush();
  return getDashboardData();
}

function deletePurchaseHistoryItem(rowIndex) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var histSheet = ss.getSheetByName('ประวัติการซื้อ (History)');
  if (!histSheet) throw new Error('ไม่พบแท็บ ประวัติการซื้อ (History)');
  var r = Number(rowIndex);
  if (!r || r < 7 || r > histSheet.getLastRow()) throw new Error('ไม่พบแถวประวัติการซื้อ');
  histSheet.deleteRow(r);
  SpreadsheetApp.flush();
  return getDashboardData();
}

// ============================================================
// RESET MONTHLY SUBSCRIPTIONS & AUTOMATIC BILL DUE REMINDER (v7)
// ============================================================
function resetMonthlySubscriptions() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var bSheet = ss.getSheetByName('Bills');
  if (bSheet) {
    var bLast = Math.max(2, bSheet.getLastRow());
    var subRows = bSheet.getRange(2, 1, bLast - 1, 8).getValues();
    for (var s = 0; s < subRows.length; s++) {
      if (String(subRows[s][0] || '').trim() === 'รายเดือน') {
        bSheet.getRange(s + 2, 8).setValue(false);
      }
    }
  } else {
    var pocketSheet = ss.getSheetByName('Pocket');
    var subRows2 = pocketSheet.getRange('E2:L30').getValues();
    for (var s2 = 0; s2 < subRows2.length; s2++) {
      if (String(subRows2[s2][0] || '').trim() === 'รายเดือน') {
        pocketSheet.getRange(s2 + 2, 12).setValue(false);
      }
    }
  }
  SpreadsheetApp.flush();
  return getDashboardData();
}

function getBillReminderStatus_() {
  try {
    var triggers = ScriptApp.getProjectTriggers();
    for (var i = 0; i < triggers.length; i++) {
      if (triggers[i].getHandlerFunction() === 'checkUpcomingBillsAndNotify') return true;
    }
  } catch (e) {}
  return false;
}

function setBillReminderEnabled(enable) {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'checkUpcomingBillsAndNotify') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  if (enable) {
    ScriptApp.newTrigger('checkUpcomingBillsAndNotify')
      .timeBased()
      .everyDays(1)
      .atHour(8)
      .create();
  }
  return { enabled: Boolean(enable) };
}

function checkUpcomingBillsAndNotify() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = Session.getScriptTimeZone() || 'Asia/Bangkok';
  var now = new Date();
  var todayDay = Number(Utilities.formatDate(now, tz, 'd'));
  var todayMonth = Number(Utilities.formatDate(now, tz, 'M'));

  var dueSoon = [];
  var sumDue = 0;
  var availableBal = 0;

  // 1) Try Kura v3.18.0 Cloud Snapshot (AppConfig!B1) first
  var cloud = getFullState();
  if (cloud && Array.isArray(cloud.bills)) {
    if (cloud.gmailBillReminder === false) return;
    if (Array.isArray(cloud.pockets)) {
      for (var pi = 0; pi < cloud.pockets.length; pi++) {
        availableBal += Number(cloud.pockets[pi].balance) || 0;
      }
    }
    for (var bi = 0; bi < cloud.bills.length; bi++) {
      var b = cloud.bills[bi];
      if (!b || b.paid) continue;
      var price = Number(b.amount || b.price) || 0;
      var cycle = String(b.cycle || 'monthly');
      var dueDay = parseInt(b.dueDay || b.day || 0, 10);
      if (cycle === 'monthly' && dueDay > 0) {
        var diff = dueDay - todayDay;
        if (diff >= 0 && diff <= 2) {
          dueSoon.push({ name: b.name || 'Bill', type: 'รายเดือน', price: price, dueText: 'วันที่ ' + dueDay, daysLeft: diff });
          sumDue += price;
        }
      } else if (cycle === 'yearly' && dueDay > 0) {
        var dueMonth = parseInt(b.dueMonth || todayMonth, 10);
        if (dueMonth === todayMonth) {
          var diffY = dueDay - todayDay;
          if (diffY >= 0 && diffY <= 7) {
            dueSoon.push({ name: b.name || 'Bill', type: 'รายปี', price: price, dueText: 'วันที่ ' + dueDay + '/' + dueMonth, daysLeft: diffY });
            sumDue += price;
          }
        }
      }
    }
  } else {
    // 2) Legacy fallback: Pocket sheet
    var pocketSheet = ss.getSheetByName('Pocket');
    if (!pocketSheet) return;
    var pocketRows = pocketSheet.getRange('A2:B11').getValues();
    for (var p = 0; p < pocketRows.length; p++) {
      if (String(pocketRows[p][0] || '').trim() === 'เงินเก็บรายเดือน') {
        availableBal = Number(pocketRows[p][1]) || 0;
        break;
      }
    }
    var thMonthMap = { 'ม.ค.':1,'ก.พ.':2,'มี.ค.':3,'เม.ย.':4,'พ.ค.':5,'มิ.ย.':6,'ก.ค.':7,'ส.ค.':8,'ก.ย.':9,'ต.ค.':10,'พ.ย.':11,'ธ.ค.':12,'กรกฎาคม':7,'มิถุนายน':6 };
    var bSheetNotify = ss.getSheetByName('Bills');
    var subRows = bSheetNotify ? bSheetNotify.getRange(2, 1, Math.max(1, bSheetNotify.getLastRow() - 1), 8).getValues() : pocketSheet.getRange('E2:L30').getValues();
    for (var s = 0; s < subRows.length; s++) {
      var type = String(subRows[s][0] || '').trim();
      if (type !== 'รายเดือน' && type !== 'รายปี') continue;
      if (Boolean(subRows[s][7])) continue;
      var name = String(subRows[s][2] || '').trim();
      var sPrice = Number(subRows[s][4]) || 0;
      var dueText = String(subRows[s][5] || '').trim();
      if (type === 'รายเดือน') {
        var m = dueText.match(/(\d{1,2})/);
        if (m) {
          var dDay = parseInt(m[1], 10);
          var dDiff = dDay - todayDay;
          if (dDiff >= 0 && dDiff <= 2) {
            dueSoon.push({ name: name, type: type, price: sPrice, dueText: dueText, daysLeft: dDiff });
            sumDue += sPrice;
          }
        }
      } else if (type === 'รายปี') {
        var mY = dueText.match(/(\d{1,2})\s*([^\s]+)/);
        if (mY) {
          var yDay = parseInt(mY[1], 10);
          var yMonth = thMonthMap[mY[2]] || 0;
          if (yMonth === todayMonth) {
            var diffYr = yDay - todayDay;
            if (diffYr >= 0 && diffYr <= 7) {
              dueSoon.push({ name: name, type: type, price: sPrice, dueText: dueText, daysLeft: diffYr });
              sumDue += sPrice;
            }
          }
        }
      }
    }
  }

  if (!dueSoon.length) return;
  var email = Session.getEffectiveUser().getEmail();
  if (!email) return;

  var lines = ['แจ้งเตือนบิล Kura ใกล้ถึงวันตัดรอบ:', ''];
  for (var i = 0; i < dueSoon.length; i++) {
    var item = dueSoon[i];
    lines.push('- ' + item.name + ' (' + item.type + '): ' + item.price.toFixed(2) + ' · กำหนด ' + item.dueText + ' (อีก ' + item.daysLeft + ' วัน)');
  }
  lines.push('');
  lines.push('ยอดรวมบิลใกล้ตัดรอบ: ' + sumDue.toFixed(2));
  lines.push('ยอดเงินคงเหลือปัจจุบัน: ' + availableBal.toFixed(2));
  if (availableBal < sumDue) {
    lines.push('คำเตือน: ยอดเงินคงเหลือน้อยกว่ายอดบิลที่ใกล้ตัดรอบอีก ' + (sumDue - availableBal).toFixed(2));
  }

  MailApp.sendEmail({
    to: email,
    subject: 'Kura: แจ้งเตือนบิลใกล้ตัดรอบ (' + dueSoon.length + ' รายการ · ' + sumDue.toFixed(2) + ')',
    body: lines.join('\n')
  });
}

// ============================================================
// INVESTMENT PORTFOLIO LIVE MUTATIONS (v1.0)
// ============================================================
function addPortfolioEntry(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var portSheet = ss.getSheetByName('Portfolio');
  if (!portSheet) throw new Error('ไม่พบแท็บ Portfolio ในชีต');
  var dateStr = String(payload.date || Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd')).trim();
  var ticker = String(payload.ticker || '').trim().toUpperCase();
  var type = String(payload.type || 'US Stock / ETF').trim();
  var shares = Number(payload.shares) || 0;
  var costThb = Number(payload.costThb) || 0;
  var note = String(payload.note || '').trim();
  if (!ticker || shares <= 0 || costThb <= 0) throw new Error('กรุณากรอก Ticker, จำนวนหุ้น และต้นทุนให้ครบ');

  // หาแถวว่างแถวแรกตั้งแต่แถวที่ 8 (เช็กคอลัมน์ B)
  var targetRow = 8;
  var maxRow = Math.max(portSheet.getLastRow(), 30);
  var colB = portSheet.getRange(8, 2, maxRow - 7, 1).getValues();
  var found = false;
  for (var i = 0; i < colB.length; i++) {
    if (!String(colB[i][0] || '').trim()) {
      targetRow = i + 8;
      found = true;
      break;
    }
  }
  if (!found) targetRow = maxRow + 1;

  portSheet.getRange(targetRow, 1, 1, 5).setValues([[dateStr, ticker, type, shares, costThb]]);
  portSheet.getRange(targetRow, 6).setFormula('=IF(B' + targetRow + '="","",IFERROR(GOOGLEFINANCE(B' + targetRow + ',"price"),0))');
  portSheet.getRange(targetRow, 7).setFormula('=IF(B' + targetRow + '="","",D' + targetRow + '*F' + targetRow + ')');
  portSheet.getRange(targetRow, 8).setFormula('=IF(B' + targetRow + '="","",IF(C' + targetRow + '="Thai Stock",D' + targetRow + '*F' + targetRow + ',G' + targetRow + '*$E$4))');
  portSheet.getRange(targetRow, 9).setFormula('=IF(B' + targetRow + '="","",H' + targetRow + '-E' + targetRow + ')');
  portSheet.getRange(targetRow, 10).setValue(note);

  if (payload.deductPocket) {
    var txSheet = ss.getSheetByName('Transactions');
    if (txSheet) {
      txSheet.appendRow([dateStr, 'ลงทุน ' + ticker + ' (' + shares + ' หุ้น)', 'ลงทุน', -Math.abs(costThb), note || 'DCA']);
    }
  }
  SpreadsheetApp.flush();
  return getDashboardData();
}

function deletePortfolioEntry(rowIndex) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var portSheet = ss.getSheetByName('Portfolio');
  if (!portSheet) throw new Error('ไม่พบแท็บ Portfolio');
  var r = Number(rowIndex);
  if (r >= 8 && r <= portSheet.getLastRow()) {
    portSheet.getRange(r, 1, 1, 5).clearContent();
    portSheet.getRange(r, 10).clearContent();
    SpreadsheetApp.flush();
  }
  return getDashboardData();
}


// ============================================================
// KURA v3.0.0 FULL STATE CLOUD SYNC (AppConfig!B1)
// ============================================================
function hasFinancialData_(st) {
  if (!st || typeof st !== 'object') return false;
  var keys = ['pockets', 'txs', 'bills', 'shopping', 'purchaseHistory', 'dcas', 'debts', 'goals', 'budgets', 'standalonePlans'];
  for (var i = 0; i < keys.length; i++) {
    if (Array.isArray(st[keys[i]]) && st[keys[i]].length > 0) return true;
  }
  return false;
}

function readAllLegacyTransactions_(ss, pocketNameToId, defaultPocketId) {
  var txSheet = ss.getSheetByName('Transactions');
  if (!txSheet) return [];
  var lastTxRow = txSheet.getLastRow();
  if (lastTxRow < 2) return [];
  var tz = Session.getScriptTimeZone() || 'Asia/Bangkok';
  var vals = txSheet.getRange(2, 1, lastTxRow - 1, 5).getValues();
  var txs = [];
  for (var t = vals.length - 1; t >= 0; t--) {
    var rowNum = t + 2;
    var rawDate = vals[t][0];
    var desc = String(vals[t][1] || '').trim();
    var pocket = String(vals[t][2] || '').trim();
    var amt = Number(vals[t][3]);
    var note = String(vals[t][4] || '').trim();
    if (!desc && isNaN(amt)) continue;
    var dateStr = rawDate instanceof Date ? Utilities.formatDate(rawDate, tz, 'yyyy-MM-dd') : String(rawDate || '').slice(0, 10);
    var amountVal = isNaN(amt) ? 0 : amt;
    var pKey = pocket.toLowerCase();
    var pId = (pocketNameToId && pocketNameToId[pKey]) ? pocketNameToId[pKey] : defaultPocketId;
    var txType = isInternalTransfer_(desc) ? 'transfer' : (amountVal >= 0 ? 'income' : 'expense');
    txs.push({
      id: 'tx-' + rowNum,
      date: dateStr,
      title: desc || (txType === 'income' ? 'รายรับ' : 'รายจ่าย'),
      amount: Math.round(Math.abs(amountVal) * 100) / 100,
      signedAmount: Math.round(amountVal * 100) / 100,
      sheetPocket: pocket,
      sheetRow: rowNum,
      type: txType,
      pocketId: pId,
      note: note
    });
  }
  return txs;
}

function buildV3StateFromLegacySheets_() {
  var dash = getDashboardData();
  if (!dash) return null;

  var palette = ['#10B981', '#EC4899', '#6366F1', '#8B5CF6', '#F59E0B', '#0EA5E9', '#F43F5E', '#14B8A6', '#84CC16', '#F97316'];
  var icons = ['wallet', 'piggy-bank', 'trending-up', 'utensils', 'receipt', 'car', 'sparkles', 'shield', 'shopping-bag', 'heart'];

  var pockets = [];
  var pocketNameToId = {};
  var rawPockets = Array.isArray(dash.pockets) ? dash.pockets : [];
  for (var i = 0; i < rawPockets.length; i++) {
    var rp = rawPockets[i];
    var pid = 'p' + (i + 1);
    var pname = String(rp.name || ('Pocket ' + (i + 1))).trim();
    pocketNameToId[pname.toLowerCase()] = pid;
    pockets.push({
      id: pid,
      name: pname,
      customName: true,
      balance: Math.round((Number(rp.balance) || 0) * 100) / 100,
      color: palette[i % palette.length],
      icon: icons[i % icons.length],
      hidden: false,
      role: rp.role || 'normal',
      goalTarget: Number(rp.goalTarget) || 0,
      budgetLimit: Number(rp.budgetLimit) || 0
    });
  }
  var defaultPocketId = pockets.length ? pockets[0].id : '';

  var txs = readAllLegacyTransactions_(SpreadsheetApp.getActiveSpreadsheet(), pocketNameToId, defaultPocketId);

  var bills = [];
  var rawSubs = Array.isArray(dash.subscriptions) ? dash.subscriptions : [];
  for (var s = 0; s < rawSubs.length; s++) {
    var rs = rawSubs[s];
    var mDay = String(rs.dueText || '').match(/(\d{1,2})/);
    var dayNum = mDay ? Math.min(31, Math.max(1, parseInt(mDay[1], 10))) : 1;
    var tStr = String(rs.type || '').trim();
    var bCycle = 'monthly', bCycleMonths = 1;
    if (tStr === 'รายสัปดาห์' || tStr === 'weekly') bCycle = 'weekly';
    else if (tStr === 'รายปี' || tStr === 'yearly') bCycle = 'yearly';
    else if (tStr.indexOf('3 เดือน') !== -1 || tStr === 'รายไตรมาส' || tStr === 'quarterly') bCycle = 'quarterly';
    else if (tStr.indexOf('6 เดือน') !== -1 || tStr === 'semiannual') bCycle = 'semiannual';
    else {
      var cm = tStr.match(/ทุก\s*(\d+)\s*เดือน/);
      if (cm) { bCycle = 'custom'; bCycleMonths = Math.max(1, parseInt(cm[1], 10) || 2); }
    }
    bills.push({
      id: 'b' + (s + 1),
      name: String(rs.name || 'Bill ' + (s + 1)),
      amount: Math.round((Number(rs.price) || 0) * 100) / 100,
      day: dayNum,
      dueText: String(rs.dueText || ''),
      cycle: bCycle,
      cycleMonths: bCycleMonths,
      pocketId: defaultPocketId,
      paid: Boolean(rs.paid),
      detail: String(rs.detail || ''),
      statusNote: String(rs.status || '')
    });
  }

  var shopping = [];
  var rawShop = Array.isArray(dash.shoppingPlan) ? dash.shoppingPlan : [];
  for (var sh = 0; sh < rawShop.length; sh++) {
    var rsh = rawShop[sh];
    var shName = String(rsh.item || '').trim();
    if (!shName || /รวมทั้งหมด|grand total/i.test(shName)) continue;
    shopping.push({
      id: 's' + (shopping.length + 1),
      name: shName,
      price: Math.round((Number(rsh.price) || 0) * 100) / 100,
      saved: 0,
      priority: String(rsh.phase || 'กลาง') || 'กลาง',
      category: String(rsh.category || ''),
      spec: String(rsh.spec || ''),
      when: String(rsh.period || rsh.timeline || rsh.when || '')
    });
  }

  var purchaseHistory = [];
  var rawHist = Array.isArray(dash.purchaseHistory) ? dash.purchaseHistory : [];
  for (var h = 0; h < rawHist.length; h++) {
    var rh = rawHist[h];
    var hName = String(rh.item || '').trim();
    var hDate = String(rh.date || '').trim();
    if (!hName || /รวมทั้งหมด|grand total|ยอดสุทธิ|^total$/i.test(hName) || /รวมทั้งหมด|grand total|ยอดสุทธิ|^total$/i.test(hDate)) continue;
    purchaseHistory.push({
      id: 'ph' + (purchaseHistory.length + 1),
      name: hName,
      price: Math.round((Number(rh.buyPrice) || 0) * 100) / 100,
      sellPrice: rh.sellPrice ? Math.round((Number(rh.sellPrice) || 0) * 100) / 100 : 0,
      date: hDate,
      note: String(rh.status || rh.note || ''),
      pocketId: defaultPocketId
    });
  }

  var dcas = [];
  var rawPort = Array.isArray(dash.portfolio) ? dash.portfolio : [];
  for (var k = 0; k < rawPort.length; k++) {
    var rk = rawPort[k];
    var costVal = Math.round((Number(rk.costThb) || 0) * 100) / 100;
    var curVal = Math.round((Number(rk.valueThb) || costVal) * 100) / 100;
    dcas.push({
      id: 'd' + (k + 1),
      ticker: String(rk.ticker || 'ASSET'),
      assetType: String(rk.type || 'US Stock / ETF'),
      shares: Number(rk.shares) || 0,
      date: String(rk.date || ''),
      cost: costVal,
      value: curVal,
      note: String(rk.note || '')
    });
  }

  var debts = [];
  var rawDebts = (dash.debtsData && Array.isArray(dash.debtsData.items)) ? dash.debtsData.items : [];
  for (var d = 0; d < rawDebts.length; d++) {
    var rd = rawDebts[d];
    var dName = String(rd.name || '').trim();
    if (!dName || /รวมทั้งหมด|grand total/i.test(dName)) continue;
    var rawKind = String(rd.category || rd.type || '').trim();
    var dType = 'owed';
    var debtHintStr = (dName + ' ' + rawKind + ' ' + String(rd.account || '') + ' ' + String(rd.note || '')).toLowerCase();
    if (rd.kind === 'receivable' || rawKind === 'คนอื่นติดเรา') dType = 'receivable';
    else if (rawKind === 'ผ่อนชำระ' || rawKind === 'เงินพักรอจ่าย' || rd.kind === 'installment' || /spay|ผ่อน|งวด/.test(debtHintStr)) dType = 'installment';
    var sheetType = rawKind || (dType === 'receivable' ? 'คนอื่นติดเรา' : (dType === 'installment' ? 'ผ่อนชำระ' : (dType === 'installment' ? 'ผ่อนชำระ' : 'หนี้ที่เราค้าง')));
    var dNote = String(rd.note || '');
    var instPaid = 0, instTotal = 0, instMonthly = 0;
    var instSrc = dNote + ' ' + dName;
    var im = instSrc.match(/(?:งวด|inst(?:allment)?)\s*(\d+)\s*\/\s*(\d+)/i);
    if (im) { instPaid = parseInt(im[1], 10) || 0; instTotal = parseInt(im[2], 10) || 0; }
    else {
      var tm = instSrc.match(/ผ่อน\s*(\d+)\s*งวด/i);
      if (tm) instTotal = parseInt(tm[1], 10) || 0;
    }
    var rm = instSrc.match(/เหลือ\s*(\d+)\s*งวด/i);
    if (rm && instTotal > 0 && !instPaid) {
      instPaid = Math.max(0, instTotal - (parseInt(rm[1], 10) || 0));
    }
    var mm = instSrc.match(/งวดละ\s*([\d,]+(?:\.\d+)?)/i);
    if (mm) { instMonthly = parseFloat(mm[1].replace(/,/g, '')) || 0; }
    var rawDueStr = String(rd.dueText || '').trim();
    var parsedDueDate = '', parsedDueDay = 0, parsedNoDue = true;
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDueStr)) {
      parsedDueDate = rawDueStr; parsedNoDue = false;
    } else {
      var dm = rawDueStr.match(/ทุกวันที่\s*(\d{1,2})/);
      if (dm) { parsedDueDay = Math.min(31, Math.max(1, parseInt(dm[1], 10) || 10)); parsedNoDue = false; }
    }
    debts.push({
      id: 'db' + (debts.length + 1),
      title: dName,
      type: dType,
      sheetType: sheetType,
      category: dType === 'installment' ? 'installment' : 'personal',
      party: String(rd.account || ''),
      total: Math.round((Number(rd.amount) || 0) * 100) / 100,
      paid: 0,
      instPaid: instPaid,
      instTotal: instTotal,
      instMonthly: instMonthly,
      dueDate: parsedDueDate,
      dueDay: parsedDueDay,
      updated: String(rd.updatedAt || rd.updated || ''),
      noDue: parsedNoDue,
      includeInNet: dType !== 'holding',
      note: dNote
    });
  }

  var legacyPrefs = (dash.cloudPrefs && typeof dash.cloudPrefs === 'object') ? dash.cloudPrefs : {};
  var goals = Array.isArray(legacyPrefs.goals) ? legacyPrefs.goals : [];
  var budgets = Array.isArray(legacyPrefs.budgets) ? legacyPrefs.budgets : [];
  var presets = Array.isArray(legacyPrefs.presets) ? legacyPrefs.presets : [];
  var splitRules = Array.isArray(legacyPrefs.splitRules) ? legacyPrefs.splitRules : [];

  var migrated = {
    pockets: pockets,
    txs: txs,
    bills: bills,
    shopping: shopping,
    purchaseHistory: purchaseHistory,
    dcas: dcas,
    debts: debts,
    goals: goals,
    budgets: budgets,
    standalonePlans: readStandalonePlansSheet_(SpreadsheetApp.getActiveSpreadsheet()),
    presets: presets,
    splitRules: splitRules,
    safePocketIds: pockets.map(function(p) { return p.id; }),
    gmailBillReminder: Boolean(dash.billReminderEnabled),
    _migratedFromSheets: true,
    _fullTxMigrated: true,
    _sheetPrimary: true
  };
  return hasFinancialData_(migrated) ? migrated : null;
}

var KURA_CHUNK_SIZE_ = 45000;

function readChunkedState_(cfgSheet) {
  if (!cfgSheet) return null;
  var chunkCount = Number(cfgSheet.getRange('C1').getValue()) || 1;
  var parts = [String(cfgSheet.getRange('B1').getValue() || '')];
  if (chunkCount > 1) {
    var extra = cfgSheet.getRange(3, 2, chunkCount - 1, 1).getValues();
    for (var i = 0; i < extra.length; i++) {
      parts.push(String(extra[i][0] || ''));
    }
  }
  var raw = parts.join('').trim();
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function writeChunkedState_(cfgSheet, stateObj) {
  var jsonStr = JSON.stringify(stateObj);
  var chunks = [];
  for (var i = 0; i < jsonStr.length; i += KURA_CHUNK_SIZE_) {
    chunks.push(jsonStr.slice(i, i + KURA_CHUNK_SIZE_));
  }
  if (!chunks.length) chunks.push('{}');

  var prevCount = Number(cfgSheet.getRange('C1').getValue()) || 1;
  cfgSheet.getRange('B1').setValue(chunks[0]);
  cfgSheet.getRange('C1').setValue(chunks.length);
  cfgSheet.getRange('B2').setValue('Kura v3.0.0 Cloud Snapshot — Updated ' + new Date().toISOString() + ' (' + chunks.length + ' chunks)');

  if (chunks.length > 1) {
    var rows = [];
    for (var c = 1; c < chunks.length; c++) rows.push([chunks[c]]);
    cfgSheet.getRange(3, 2, rows.length, 1).setValues(rows);
  }
  if (prevCount > chunks.length) {
    var clearStart = Math.max(3, chunks.length + 2);
    var clearNum = prevCount - chunks.length;
    if (clearNum > 0) cfgSheet.getRange(clearStart, 2, clearNum, 1).clearContent();
  }
  return chunks.length;
}

function isSummaryRowText_(str) {
  return /รวมทั้งหมด|grand total|ยอดสุทธิ|^total$/i.test(String(str || '').trim());
}


// =========================================================================
// v3.18.0: Human-Editable 'Settings' Tab (2-Way Sheet-First Sync)
// =========================================================================

// =========================================================================
// v3.74.0: Unified 'Goals' Tab (Linked Pockets + Standalone Plans in 1 Sheet)
// =========================================================================
function getStandaloneGoalsHeaders_() {
  return [
    'ชื่อแผน (Name)',
    'เชื่อมกับ Pocket (Linked Pocket)',
    'ประเภท (Role)',
    'เป้าหมาย / งบต่อรอบ (Target/Limit)',
    'ยอดปัจจุบัน / ใช้ไป (Current/Spent)',
    'คีย์เวิร์ดติดตามอัตโนมัติ (Keywords)',
    'รอบคุมงบ (Cycle)',
    'จำนวนวันต่อรอบ (CycleDays)',
    'โหมดแสดงผล (DisplayMode)',
    'สี (Color)',
    'หมายเหตุ (Note)'
  ];
}

function parseGoalsRole_(roleRaw) {
  var r = String(roleRaw || '').trim().toLowerCase();
  if (!r || r === 'ทั่วไป' || r === 'normal' || r === 'ปกติ' || r === 'ปิด' || r === 'off') return 'normal';
  if (r.indexOf('งบ') >= 0 || r === 'budget') return 'budget';
  return 'goal';
}

function isUnlinkedPocketToken_(tok) {
  var s = String(tok || '').trim().toLowerCase();
  return (!s || s === 'อิสระ' || s === '-' || s === 'none' || s === 'unlinked' || s === 'ไม่เชื่อม');
}

function readUnifiedGoalsSheet_(ss) {
  var out = { linkedOverrides: {}, standalonePlans: [] };
  if (!ss) return out;
  var sh = ss.getSheetByName('Goals');
  if (!sh) return out;
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return out;
  var lastCol = Math.min(11, Math.max(1, sh.getLastColumn()));
  var headerRow = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  var h1 = String(headerRow[1] || '').trim().toLowerCase();
  // Detect 11-col unified schema (Col B = Linked Pocket) vs legacy 10-col schema (Col B = Role)
  var hasLinkedCol = (lastCol >= 11) || (h1.indexOf('pocket') >= 0 || h1.indexOf('เชื่อม') >= 0);

  var vals = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
  for (var r = 0; r < vals.length; r++) {
    var row = vals[r];
    var name = String(row[0] || '').trim();
    if (!name || isSummaryRowText_(name)) continue;

    var linkedPocket = hasLinkedCol ? String(row[1] || '').trim() : '';
    var offset = hasLinkedCol ? 1 : 0;
    var role = parseGoalsRole_(row[1 + offset]);
    var target = Math.round((Number(row[2 + offset]) || 0) * 100) / 100;
    var current = Math.round((Number(row[3 + offset]) || 0) * 100) / 100;
    var keywords = String(row[4 + offset] || '').trim();
    var cycRaw = String(row[5 + offset] || 'monthly').trim().toLowerCase();
    var cyc = (cycRaw === 'daily' || cycRaw === 'weekly' || cycRaw === 'monthly' || cycRaw === 'yearly' || cycRaw === 'custom') ? cycRaw : 'monthly';
    var cycDays = Number(row[6 + offset]) || 30;
    var dmRaw = String(row[7 + offset] || 'spent').trim().toLowerCase();
    var displayMode = (dmRaw === 'remaining' || dmRaw === 'คงเหลือ') ? 'remaining' : 'spent';
    var color = String(row[8 + offset] || '').trim();
    var note = String(row[9 + offset] || '').trim();

    if (!isUnlinkedPocketToken_(linkedPocket)) {
      out.linkedOverrides[linkedPocket.toLowerCase()] = {
        name: name,
        linkedPocket: linkedPocket,
        role: role,
        target: target,
        keywords: keywords,
        budgetCycle: cyc,
        budgetCycleDays: cycDays,
        displayMode: displayMode,
        color: /^#[0-9a-f]{6}$/i.test(color) ? color : '',
        note: note
      };
    } else if (role !== 'normal') {
      out.standalonePlans.push({
        id: 'sp' + (r + 1),
        name: name,
        role: role,
        target: target,
        current: current,
        keywords: keywords,
        budgetCycle: cyc,
        budgetCycleDays: cycDays,
        displayMode: displayMode,
        color: /^#[0-9a-f]{6}$/i.test(color) ? color : (role === 'budget' ? '#EC4899' : '#10B981'),
        note: note
      });
    }
  }
  return out;
}

function readStandalonePlansSheet_(ss) {
  return readUnifiedGoalsSheet_(ss).standalonePlans;
}

function applyGoalsTabToState_(ss, stateObj) {
  if (!ss || !stateObj) return;
  var parsed = readUnifiedGoalsSheet_(ss);
  stateObj.standalonePlans = parsed.standalonePlans;

  // Apply unified Goals tab role/target/cycle/displayMode/color overrides to linked pockets!
  if (Array.isArray(stateObj.pockets)) {
    for (var i = 0; i < stateObj.pockets.length; i++) {
      var pk = stateObj.pockets[i];
      if (!pk || !pk.name) continue;
      var ov = parsed.linkedOverrides[String(pk.name).trim().toLowerCase()];
      if (!ov) continue;
      pk.role = ov.role;
      if (ov.role === 'goal') {
        pk.goalTarget = ov.target;
        pk.budgetLimit = 0;
      } else if (ov.role === 'budget') {
        pk.budgetLimit = ov.target;
        pk.goalTarget = 0;
        pk.budgetCycle = ov.budgetCycle;
        pk.budgetCycleDays = ov.budgetCycleDays;
        pk.displayMode = ov.displayMode;
      } else {
        pk.goalTarget = 0;
        pk.budgetLimit = 0;
      }
      if (ov.color) pk.color = ov.color;
      if (ov.keywords !== undefined) pk.keywords = String(ov.keywords || '').trim();
    }
  }
}

function writeUnifiedGoalsSheet_(ss, stateObj) {
  if (!ss || !stateObj) return 0;
  var sh = ss.getSheetByName('Goals');
  var headers = getStandaloneGoalsHeaders_();
  var existingNotes = {};
  if (!sh) {
    sh = ss.insertSheet('Goals');
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    try {
      sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sh.setFrozenRows(1);
    } catch (_) {}
  } else {
    // Preserve notes from existing Goals rows keyed by lowercase name
    var prevR = sh.getLastRow();
    var prevC = sh.getLastColumn();
    if (prevR >= 2 && prevC >= 10) {
      var prevVals = sh.getRange(2, 1, prevR - 1, Math.min(11, prevC)).getValues();
      var noteCol = prevC >= 11 ? 10 : 9;
      for (var pr = 0; pr < prevVals.length; pr++) {
        var pn = String(prevVals[pr][0] || '').trim().toLowerCase();
        var pnote = String(prevVals[pr][noteCol] || '').trim();
        if (pn && pnote) existingNotes[pn] = pnote;
      }
    }
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  var rows = [];
  // 1. All Pocket-linked Goals & Budgets
  if (Array.isArray(stateObj.pockets)) {
    for (var i = 0; i < stateObj.pockets.length; i++) {
      var pk = stateObj.pockets[i];
      if (!pk || !String(pk.name || '').trim()) continue;
      if (pk.role !== 'goal' && pk.role !== 'budget') continue;
      var pkName = String(pk.name).trim();
      var isBud = pk.role === 'budget';
      var roleText = isBud ? 'งบคุมรายจ่าย' : 'เป้าหมายออมเงิน';
      var tgt = isBud ? (Number(pk.budgetLimit) || 0) : (Number(pk.goalTarget) || 0);
      var cur = Math.round((Number(pk.balance) || 0) * 100) / 100;
      rows.push([
        pkName,
        pkName,
        roleText,
        Math.round(tgt * 100) / 100,
        cur,
        String(pk.keywords || '').trim(),
        isBud ? String(pk.budgetCycle || 'monthly') : '',
        isBud ? (Number(pk.budgetCycleDays) || 30) : '',
        isBud ? String(pk.displayMode || 'spent') : '',
        String(pk.color || (isBud ? '#38BDF8' : '#10B981')),
        existingNotes[pkName.toLowerCase()] || ''
      ]);
    }
  }

  // 2. All Standalone / Unlinked Goals & Budgets
  if (Array.isArray(stateObj.standalonePlans)) {
    for (var j = 0; j < stateObj.standalonePlans.length; j++) {
      var sp = stateObj.standalonePlans[j];
      if (!sp || !String(sp.name || '').trim()) continue;
      var spName = String(sp.name).trim();
      var spBud = sp.role === 'budget';
      rows.push([
        spName,
        'อิสระ',
        spBud ? 'งบคุมรายจ่าย' : 'เป้าหมายออมเงิน',
        Math.round((Number(sp.target) || 0) * 100) / 100,
        Math.round((Number(sp.current) || 0) * 100) / 100,
        String(sp.keywords || '').trim(),
        spBud ? String(sp.budgetCycle || 'monthly').trim() : '',
        spBud ? (Number(sp.budgetCycleDays) || 30) : '',
        spBud ? String(sp.displayMode || 'spent').trim() : '',
        String(sp.color || (spBud ? '#EC4899' : '#10B981')).trim(),
        String(sp.note || existingNotes[spName.toLowerCase()] || '').trim()
      ]);
    }
  }

  var prevLast = sh.getLastRow();
  if (rows.length > 0) {
    sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
  if (prevLast > rows.length + 1) {
    sh.getRange(rows.length + 2, 1, prevLast - (rows.length + 1), headers.length).clearContent();
  }
  return rows.length;
}

function writeStandalonePlansSheet_(ss, plans) {
  return writeUnifiedGoalsSheet_(ss, { standalonePlans: plans });
}

function getSyncRev_(ss) {
  try {
    var cfg = ss.getSheetByName('AppConfig');
    if (!cfg) return 0;
    return Number(cfg.getRange('D1').getValue()) || 0;
  } catch (e) { return 0; }
}

function bumpSyncRev_(ss) {
  var rev = Date.now();
  try {
    var cfg = ss.getSheetByName('AppConfig') || ss.insertSheet('AppConfig');
    cfg.getRange('D1').setValue(rev);
  } catch (e) {}
  return rev;
}

function parseSettingValue_(key, rawVal) {
  if (rawVal === null || rawVal === undefined) return '';
  var s = String(rawVal).trim();
  var boolKeys = {
    hideDecimals: 1, dark: 1, glassEffects: 1, auroraGlow: 1,
    startHidden: 1, privacy: 1, emailLinked: 1, gmailBillReminder: 1, safeDeductBills: 1
  };
  var numKeys = {
    backdropIntensity: 1, glassBlur: 1, safeDaysLeft: 1, safeDays: 1,
    safePayday: 1, safeBuffer: 1, splitDays: 1
  };
  var jsonKeys = {
    splitRules: 1, quickChips: 1, presets: 1
  };
  if (boolKeys[key]) {
    if (typeof rawVal === 'boolean') return rawVal;
    return (s.toLowerCase() === 'true' || s === '1' || s === 'ใช่' || s === 'เปิด');
  }
  if (numKeys[key]) {
    var n = Number(s);
    return isNaN(n) ? 0 : n;
  }
  if (key === 'savedColors') {
    if (!s) return [];
    if (s.charAt(0) === '[') { try { var arr = JSON.parse(s); return Array.isArray(arr) ? arr : []; } catch (_) {} }
    return s.split(',').map(function(x) { return String(x || '').trim().toUpperCase(); }).filter(function(x) { return /^#[0-9A-F]{6}$/.test(x); });
  }
  if (jsonKeys[key]) {
    if (!s) return [];
    try { var parsed = JSON.parse(s); return Array.isArray(parsed) ? parsed : []; } catch (_) { return []; }
  }
  if (key === 'primaryColor' || key === 'secondaryColor' || key === 'pinCode') {
    return s ? s : null;
  }
  return s;
}

function getAllSettingDefs_() {
  return [
    ['ทั่วไป', 'lang', 'ภาษา (th / en / ja / zh)'],
    ['ทั่วไป', 'era', 'ปีศักราช (BE = พ.ศ. / AD = ค.ศ.)'],
    ['ทั่วไป', 'timeFmt', 'รูปแบบเวลา (24 / 12)'],
    ['ทั่วไป', 'hideDecimals', 'ซ่อนทศนิยม (true / false)'],
    ['หน้าตา & ธีม', 'dark', 'โหมดมืด (true / false)'],
    ['หน้าตา & ธีม', 'pack', 'แพ็กธีม (glass / y2k / fairy / cyber / cosmic / minimal)'],
    ['หน้าตา & ธีม', 'accent', 'ธีมสีหลัก (mono / emerald / sky / violet / rose / amber / custom)'],
    ['หน้าตา & ธีม', 'primaryColor', 'สีหลักกำหนดเอง (#RRGGBB หรือเว้นว่าง)'],
    ['หน้าตา & ธีม', 'secondaryColor', 'สีรองกำหนดเอง (#RRGGBB หรือเว้นว่าง)'],
    ['หน้าตา & ธีม', 'savedColors', 'ชุดสีที่บันทึกไว้ (คั่นด้วย , เช่น #10B981,#38BDF8)'],
    ['หน้าตา & ธีม', 'backdrop', 'ฉากหลัง (grid / dots / solid / mesh / stardust)'],
    ['หน้าตา & ธีม', 'backdropIntensity', 'ความเข้มฉากหลัง (0–100)'],
    ['หน้าตา & ธีม', 'glassEffects', 'เปิดเอฟเฟกต์ Liquid Glass (true / false)'],
    ['หน้าตา & ธีม', 'glassBlur', 'ความเบลอ Liquid Glass (0–40)'],
    ['หน้าตา & ธีม', 'auroraGlow', 'แสง Aurora (true / false)'],
    ['หน้าตา & ธีม', 'fontSize', 'ขนาดตัวอักษร (normal / large)'],
    ['หน้าตา & ธีม', 'pocketView', 'มุมมองกระเป๋า (fluid / grid)'],
    ['ความปลอดภัย & แจ้งเตือน', 'startHidden', 'ซ่อนยอดเงินตอนเปิดแอป (true / false)'],
    ['ความปลอดภัย & แจ้งเตือน', 'privacy', 'ซ่อนยอดเงินปัจจุบัน (true / false)'],
    ['ความปลอดภัย & แจ้งเตือน', 'pinCode', 'รหัส PIN 4 หลัก (เว้นว่าง = ไม่ตั้ง)'],
    ['ความปลอดภัย & แจ้งเตือน', 'emailLinked', 'สถานะเชื่อมอีเมล (true / false)'],
    ['ความปลอดภัย & แจ้งเตือน', 'gmailBillReminder', 'แจ้งเตือนบิลทาง Gmail (true / false)'],
    ['Safe-to-Spend', 'safeMode', 'โหมดคำนวณใช้ได้ต่อวัน (auto / manual / custom)'],
    ['Safe-to-Spend', 'safeCycle', 'รอบเงินออก (weekly / monthly / custom)'],
    ['Safe-to-Spend', 'safeDaysLeft', 'จำนวนวันที่เหลือในรอบ'],
    ['Safe-to-Spend', 'safePayday', 'วันที่เงินออก (1–31)'],
    ['Safe-to-Spend', 'safeTargetDate', 'วันเป้าหมาย (YYYY-MM-DD)'],
    ['Safe-to-Spend', 'safeBuffer', 'เงินกันชนขั้นต่ำ'],
    ['Safe-to-Spend', 'safeDeductBills', 'หักบิลรอตัดออกจาก Safe-to-Spend (true / false)'],
    ['Safe-to-Spend', 'safeDisplayUnit', 'หน่วยแสดงผล (day / week)'],
    ['Safe-to-Spend', 'safePocketIds', 'กระเป๋าที่นับรวมใน Safe-to-Spend (ชื่อกระเป๋าคั่นด้วย ,)'],
    ['สูตรแบ่งเงิน & จดด่วน', 'splitCycle', 'รอบแบ่งเงินอัตโนมัติ (weekly / monthly)'],
    ['สูตรแบ่งเงิน & จดด่วน', 'splitDays', 'จำนวนวันในรอบแบ่งเงิน'],
    ['สูตรแบ่งเงิน & จดด่วน', 'splitRemainderId', 'กระเป๋ารับเงินส่วนที่เหลือ (ชื่อกระเป๋า)'],
    ['สูตรแบ่งเงิน & จดด่วน', 'splitRules', 'สูตรแบ่งเงินอัตโนมัติ (JSON)'],
    ['สูตรแบ่งเงิน & จดด่วน', 'quickChips', 'ปุ่มจดด่วน (JSON)'],
    ['สูตรแบ่งเงิน & จดด่วน', 'presets', 'รายการจดด่วนที่ตั้งไว้ (JSON)'],
    ['มุมมองเริ่มต้น', 'txViewMode', 'มุมมองรายการเริ่มต้น (list / calendar)'],
    ['มุมมองเริ่มต้น', 'sumMode', 'โหมดหน้าสรุปเริ่มต้น (expense / income)']
  ];
}

function serializeSettingForSheet_(key, val, pocketIdToName) {
  if (val === null || val === undefined) return '';
  if (key === 'savedColors') return Array.isArray(val) ? val.join(',') : '';
  if (key === 'safePocketIds') {
    if (!Array.isArray(val)) return '';
    return val.map(function(pid) { return pocketIdToName[pid] || pid; }).join(', ');
  }
  if (key === 'splitRemainderId') {
    return pocketIdToName[val] || String(val || '');
  }
  if (key === 'splitRules' || key === 'quickChips' || key === 'presets') {
    try { return JSON.stringify(val || []); } catch (_) { return '[]'; }
  }
  return val;
}

function readSettingsTabIntoState_(ss, stateObj) {
  if (!ss || !stateObj) return;
  var sh = ss.getSheetByName('Settings');
  if (!sh) return;
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return;
  var vals = sh.getRange(2, 1, lastRow - 1, 4).getValues();
  var pocketMap = {};
  var pocketIdSet = {};
  if (Array.isArray(stateObj.pockets)) {
    for (var i = 0; i < stateObj.pockets.length; i++) {
      var pk = stateObj.pockets[i];
      if (pk && pk.name) {
        pocketMap[String(pk.name).trim().toLowerCase()] = pk;
      }
      if (pk && pk.id) pocketIdSet[pk.id] = pk;
    }
  }
  for (var r = 0; r < vals.length; r++) {
    var key = String(vals[r][1] || '').trim();
    if (!key) continue;
    var rawVal = vals[r][2];
    if (key.indexOf('budgetCycle:') === 0) {
      var pName = key.slice('budgetCycle:'.length).trim().toLowerCase();
      var cyc = String(rawVal || '').trim().toLowerCase();
      if (pocketMap[pName] && (cyc === 'weekly' || cyc === 'monthly' || cyc === 'custom')) {
        pocketMap[pName].budgetCycle = cyc;
      }
      continue;
    }
    if (key.indexOf('budgetCycleDays:') === 0) {
      var pNameD = key.slice('budgetCycleDays:'.length).trim().toLowerCase();
      var daysN = Number(rawVal);
      if (pocketMap[pNameD] && !isNaN(daysN) && daysN > 0) {
        pocketMap[pNameD].budgetCycleDays = daysN;
      }
      continue;
    }
    if (key.indexOf('budgetDisplayMode:') === 0) {
      var pNameM = key.slice('budgetDisplayMode:'.length).trim().toLowerCase();
      var dMode = String(rawVal || '').trim().toLowerCase();
      if (pocketMap[pNameM] && (dMode === 'spent' || dMode === 'remaining')) {
        pocketMap[pNameM].displayMode = dMode;
        if (Array.isArray(stateObj.budgets)) {
          for (var bi = 0; bi < stateObj.budgets.length; bi++) {
            var bItem = stateObj.budgets[bi];
            if (bItem && (bItem.linkedPocketId === pocketMap[pNameM].id || String(bItem.name || '').trim().toLowerCase() === pNameM)) {
              bItem.displayMode = dMode;
            }
          }
        }
      }
      continue;
    }
    if (key === 'safePocketIds') {
      var sRaw = String(rawVal || '').trim();
      if (!sRaw) {
        stateObj.safePocketIds = [];
      } else {
        var parts = sRaw.split(',');
        var resolved = [];
        for (var sp = 0; sp < parts.length; sp++) {
          var tok = String(parts[sp] || '').trim();
          if (!tok) continue;
          if (pocketIdSet[tok]) resolved.push(tok);
          else if (pocketMap[tok.toLowerCase()]) resolved.push(pocketMap[tok.toLowerCase()].id);
        }
        if (resolved.length > 0) stateObj.safePocketIds = resolved;
      }
      continue;
    }
    if (key === 'splitRemainderId') {
      var remTok = String(rawVal || '').trim();
      if (!remTok) stateObj.splitRemainderId = '';
      else if (pocketIdSet[remTok]) stateObj.splitRemainderId = remTok;
      else if (pocketMap[remTok.toLowerCase()]) stateObj.splitRemainderId = pocketMap[remTok.toLowerCase()].id;
      else stateObj.splitRemainderId = remTok;
      continue;
    }
    // Skip empty JSON cells so we don't wipe existing rules if user left them blank
    if ((key === 'splitRules' || key === 'quickChips' || key === 'presets') && String(rawVal || '').trim() === '') {
      continue;
    }
    stateObj[key] = parseSettingValue_(key, rawVal);
  }
}

function writeStateToSettingsTab_(ss, stateObj, onlyKeysMap) {
  if (!ss || !stateObj || typeof stateObj !== 'object') return 0;
  var sh = ss.getSheetByName('Settings');
  if (!sh) {
    sh = ss.insertSheet('Settings');
    sh.getRange(1, 1, 1, 4).setValues([['หมวด (Group)', 'รหัสการตั้งค่า (Key)', 'ค่าปัจจุบัน (Value)', 'คำอธิบาย / ตัวเลือกที่รองรับ (Description)']]);
    sh.getRange('A1:D1').setFontWeight('bold').setBackground('#191919').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
  }
  var pocketIdToName = {};
  if (Array.isArray(stateObj.pockets)) {
    for (var pi = 0; pi < stateObj.pockets.length; pi++) {
      var p = stateObj.pockets[pi];
      if (p && p.id && p.name) pocketIdToName[p.id] = String(p.name).trim();
    }
  }
  var lastRow = sh.getLastRow();
  var existing = lastRow >= 2 ? sh.getRange(2, 1, lastRow - 1, 4).getValues() : [];
  var rowIndexByKey = {};
  for (var i = 0; i < existing.length; i++) {
    var k = String(existing[i][1] || '').trim();
    if (k) rowIndexByKey[k] = i; // 0-based index in existing
  }
  var keysToSync = getAllSettingDefs_();
  var toAppend = [];
  var dirtyExisting = false;
  var updatedCount = 0;

  for (var j = 0; j < keysToSync.length; j++) {
    var grp = keysToSync[j][0], key = keysToSync[j][1], desc = keysToSync[j][2];
    if (onlyKeysMap && !onlyKeysMap[key]) continue;
    if (stateObj[key] === undefined) continue;
    var val = serializeSettingForSheet_(key, stateObj[key], pocketIdToName);
    if (rowIndexByKey[key] !== undefined) {
      var idx = rowIndexByKey[key];
      if (String(existing[idx][2]) !== String(val) || existing[idx][3] !== desc) {
        existing[idx][2] = val;
        existing[idx][3] = desc;
        dirtyExisting = true;
        updatedCount++;
      }
    } else {
      toAppend.push([grp, key, val, desc]);
      updatedCount++;
    }
  }
  if (Array.isArray(stateObj.pockets)) {
    for (var pIdx = 0; pIdx < stateObj.pockets.length; pIdx++) {
      var pk = stateObj.pockets[pIdx];
      if (!pk || !pk.name || pk.role !== 'budget') continue;
      var ck = 'budgetCycle:' + String(pk.name).trim();
      if (!onlyKeysMap || onlyKeysMap[ck]) {
        var cv = pk.budgetCycle || 'monthly';
        var cdesc = 'รอบคุมงบของกระเป๋า ' + pk.name + ' (weekly / monthly / custom)';
        if (rowIndexByKey[ck] !== undefined) {
          var cidx = rowIndexByKey[ck];
          if (String(existing[cidx][2]) !== String(cv)) {
            existing[cidx][2] = cv;
            dirtyExisting = true;
            updatedCount++;
          }
        } else {
          toAppend.push(['รอบงบกระเป๋า', ck, cv, cdesc]);
          updatedCount++;
        }
        if (cv === 'custom' && pk.budgetCycleDays) {
          var dk = 'budgetCycleDays:' + String(pk.name).trim();
          var dv = Number(pk.budgetCycleDays) || 30;
          var ddesc = 'จำนวนวันต่อรอบของกระเป๋า ' + pk.name;
          if (rowIndexByKey[dk] !== undefined) {
            var didx = rowIndexByKey[dk];
            if (String(existing[didx][2]) !== String(dv)) {
              existing[didx][2] = dv;
              dirtyExisting = true;
              updatedCount++;
            }
          } else {
            toAppend.push(['รอบงบกระเป๋า', dk, dv, ddesc]);
            updatedCount++;
          }
        }
      }
      var mk = 'budgetDisplayMode:' + String(pk.name).trim();
      if (!onlyKeysMap || onlyKeysMap[mk]) {
        var mv = pk.displayMode === 'remaining' ? 'remaining' : 'spent';
        var mdesc = 'วิธีแสดงผลการ์ดคุมงบ ' + pk.name + ' (spent = ดูยอดที่ใช้ไป / remaining = ดูยอดคงเหลือจริง)';
        if (rowIndexByKey[mk] !== undefined) {
          var midx = rowIndexByKey[mk];
          if (String(existing[midx][2]) !== String(mv)) {
            existing[midx][2] = mv;
            dirtyExisting = true;
            updatedCount++;
          }
        } else {
          toAppend.push(['รอบงบกระเป๋า', mk, mv, mdesc]);
          updatedCount++;
        }
      }
    }
  }
  // Batch write existing rows in ONE API call (10x faster than per-cell setValue!)
  if (dirtyExisting && existing.length > 0) {
    sh.getRange(2, 1, existing.length, 4).setValues(existing);
  }
  if (toAppend.length > 0) {
    sh.getRange(Math.max(2, lastRow + 1), 1, toAppend.length, 4).setValues(toAppend);
  }
  return updatedCount;
}

function syncV3StateToSheets_(ss, stateObj, force) {
  if (!ss || !stateObj || typeof stateObj !== 'object') return;
  var pocketIdToName = {};
  var pockets = Array.isArray(stateObj.pockets) ? stateObj.pockets : [];
  for (var pi = 0; pi < pockets.length; pi++) {
    if (pockets[pi] && pockets[pi].id) {
      pocketIdToName[pockets[pi].id] = String(pockets[pi].name || '').trim();
    }
  }

  // 1. Transactions tab (Cols A:E, chronological oldest -> newest; Pocket SUMIF & Monthly Summary recalculate automatically!)
  if (Array.isArray(stateObj.txs) && (stateObj.txs.length > 0 || force)) {
    var txSheet = ss.getSheetByName('Transactions');
    var legacyTxCount = 0, metaTxCount = 0;
    for (var g = 0; g < stateObj.txs.length; g++) {
      var gx = stateObj.txs[g];
      if (gx && String(gx.id || '').indexOf('tx-') === 0) {
        legacyTxCount++;
        if (typeof gx.signedAmount === 'number' && !isNaN(gx.signedAmount) && gx.sheetPocket !== undefined) metaTxCount++;
      }
    }
    var staleTxCache = (legacyTxCount > 10 && metaTxCount === 0);
    if (txSheet && !staleTxCache) {
      var txCopy = stateObj.txs.slice().sort(function(a, b) {
        var dc = String(a.date || '').localeCompare(String(b.date || ''));
        if (dc !== 0) return dc;
        return (Number(a.sheetRow) || 999999) - (Number(b.sheetRow) || 999999);
      });
      var txRows = [];
      for (var t = 0; t < txCopy.length; t++) {
        var tx = txCopy[t];
        if (!tx) continue;
        var pName = (tx.sheetPocket !== undefined && tx.sheetPocket !== null)
          ? String(tx.sheetPocket)
          : (pocketIdToName[tx.pocketId] || String(tx.pocketName || 'freedom'));
        var amt = Math.abs(Number(tx.amount) || 0);
        var signedAmt;
        if (typeof tx.signedAmount === 'number' && !isNaN(tx.signedAmount)) {
          signedAmt = tx.signedAmount >= 0 ? amt : -amt;
        } else {
          signedAmt = tx.type === 'income' ? amt : -amt;
        }
        txRows.push([
          String(tx.date || '').slice(0, 10),
          String(tx.title || tx.cat || 'รายการ'),
          pName,
          Math.round(signedAmt * 100) / 100,
          String(tx.note || '')
        ]);
      }
      // Relax strict Reject DataValidation on Col C (keep dropdown list intact, allow retired pocket names like 'Airpod + SSD')
      try {
        var maxVRow = Math.max(txSheet.getLastRow(), txRows.length + 1);
        if (maxVRow >= 2) {
          var dvRange = txSheet.getRange(2, 3, maxVRow - 1, 1);
          var dvs = dvRange.getDataValidations();
          var dvChanged = false;
          for (var vi = 0; vi < dvs.length; vi++) {
            var rule = dvs[vi][0];
            if (rule && typeof rule.getAllowInvalid === 'function' && !rule.getAllowInvalid()) {
              dvs[vi][0] = rule.copy().setAllowInvalid(true).build();
              dvChanged = true;
            }
          }
          if (dvChanged) dvRange.setDataValidations(dvs);
        }
      } catch (dvErr) {}

      // Diff-based write: only write rows that actually changed or were newly added (faster & avoids touching untouched legacy rows)
      var oldTxLast = txSheet.getLastRow();
      if (!force && (oldTxLast - 1) > txRows.length) {
        return { staleClientSkipped: true, sheetTxCount: oldTxLast - 1, clientTxCount: txRows.length };
      }
      var existingTx = oldTxLast >= 2 ? txSheet.getRange(2, 1, oldTxLast - 1, 5).getValues() : [];
      var tzTx = Session.getScriptTimeZone() || 'Asia/Bangkok';
      var batchStart = -1;
      var batchRows = [];
      for (var ri = 0; ri < txRows.length; ri++) {
        var nr = txRows[ri];
        var same = false;
        if (ri < existingTx.length) {
          var er = existingTx[ri];
          var eDate = er[0] instanceof Date ? Utilities.formatDate(er[0], tzTx, 'yyyy-MM-dd') : String(er[0] || '').slice(0, 10);
          var eTitle = String(er[1] || '');
          var ePk = String(er[2] || '');
          var eAmt = Math.round((Number(er[3]) || 0) * 100) / 100;
          var eNote = String(er[4] || '');
          same = (eDate === nr[0] && eTitle === nr[1] && ePk === nr[2] && eAmt === nr[3] && eNote === nr[4]);
        }
        if (!same) {
          if (batchStart === -1) batchStart = ri;
          batchRows.push(nr);
        } else if (batchRows.length > 0) {
          txSheet.getRange(2 + batchStart, 1, batchRows.length, 5).setValues(batchRows);
          batchStart = -1;
          batchRows = [];
        }
      }
      if (batchRows.length > 0) {
        txSheet.getRange(2 + batchStart, 1, batchRows.length, 5).setValues(batchRows);
      }
      var newTxLast = txRows.length + 1;
      if (oldTxLast > newTxLast && (force || (oldTxLast - newTxLast) <= 2)) {
        txSheet.getRange(newTxLast + 1, 1, oldTxLast - newTxLast, 5).clearContent();
      }
    }
  }

  // 2. Shopping Plan tab (Cols A:F from Row 9+, preserve Row 6 formulas)
  if (Array.isArray(stateObj.shopping) && (stateObj.shopping.length > 0 || force)) {
    var spSheet = ss.getSheetByName('Shopping Plan');
    if (spSheet) {
      var spRows = [];
      for (var s = 0; s < stateObj.shopping.length; s++) {
        var it = stateObj.shopping[s];
        if (!it || !String(it.name || '').trim() || isSummaryRowText_(it.name)) continue;
        spRows.push([
          String(it.category || 'อื่นๆ'),
          String(it.priority || 'Phase 2'),
          String(it.name || '').trim(),
          String(it.spec || ''),
          Math.round((Number(it.price) || 0) * 100) / 100,
          String(it.when || '')
        ]);
      }
      var oldSpLast = Math.max(9, spSheet.getLastRow());
      if (spRows.length > 0) {
        spSheet.getRange(9, 1, spRows.length, 6).setValues(spRows);
      }
      var newSpLast = Math.max(8, 8 + spRows.length);
      if (oldSpLast > newSpLast) {
        spSheet.getRange(newSpLast + 1, 1, oldSpLast - newSpLast, 6).clearContent();
      }
      var sumEnd = Math.max(9, newSpLast);
      spSheet.getRange('A6').setFormula('=SUM(E9:E' + sumEnd + ')');
      spSheet.getRange('D6').setFormula('=COUNTA(C9:C' + sumEnd + ')&" รายการ"');
    }
  }

  // 3. Purchase History tab (Cols A:E from Row 7+, keep Grand Total row with live =SUM formulas)
  if (Array.isArray(stateObj.purchaseHistory) && (stateObj.purchaseHistory.length > 0 || force)) {
    var hSheet = ss.getSheetByName('ประวัติการซื้อ (History)');
    if (hSheet) {
      var hRows = [];
      for (var h = 0; h < stateObj.purchaseHistory.length; h++) {
        var ph = stateObj.purchaseHistory[h];
        if (!ph || !String(ph.name || '').trim() || isSummaryRowText_(ph.name) || isSummaryRowText_(ph.date)) continue;
        hRows.push([
          String(ph.date || '').slice(0, 10),
          String(ph.name || '').trim(),
          (Number(ph.price) > 0 ? Math.round(Number(ph.price) * 100) / 100 : (Number(ph.sellPrice) > 0 ? '' : 0)),
          ph.sellPrice ? Math.round((Number(ph.sellPrice) || 0) * 100) / 100 : '',
          String(ph.note || 'จ่ายครบแล้ว')
        ]);
      }
      var oldHLast = Math.max(7, hSheet.getLastRow());
      if (hRows.length > 0) {
        hSheet.getRange(7, 1, hRows.length, 5).setValues(hRows);
      }
      var dataEnd = 6 + hRows.length;
      var totRow = dataEnd + 1;
      hSheet.getRange(totRow, 1, 1, 5).setValues([['รวมทั้งหมด (Grand Total)', '', '', '', '']]);
      if (hRows.length > 0) {
        hSheet.getRange(totRow, 3).setFormula('=SUM(C7:C' + dataEnd + ')');
        hSheet.getRange(totRow, 4).setFormula('=SUM(D7:D' + dataEnd + ')');
        hSheet.getRange(totRow, 5).setFormula('="ยอดสุทธิ (Net): " & TEXT(C' + totRow + '-D' + totRow + ', "#,##0.00")');
        hSheet.getRange('E3').setFormula('=COUNTA(B7:B' + dataEnd + ')');
        hSheet.getRange('A4').setFormula('=C' + totRow);
        hSheet.getRange('B4').setFormula('=D' + totRow);
        hSheet.getRange('D4').setFormula('=COUNT(D7:D' + dataEnd + ')');
      }
      if (oldHLast > totRow) {
        hSheet.getRange(totRow + 1, 1, oldHLast - totRow, 5).clearContent();
      }
    }
  }

  // 4. Debts tab (Cols A:H from Row 6+, preserve Row 3 =SUMIF formulas)
  if (Array.isArray(stateObj.debts) && (stateObj.debts.length > 0 || force)) {
    var dSheet = ss.getSheetByName('Debts');
    if (dSheet) {
      var dRows = [];
      var statusFormulas = [];
      var todayIso = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Bangkok', 'yyyy-MM-dd');
      for (var d = 0; d < stateObj.debts.length; d++) {
        var db = stateObj.debts[d];
        if (!db || !String(db.title || '').trim()) continue;
        var remain = Math.max(0, Math.round(((Number(db.total) || 0) - (Number(db.paid) || 0)) * 100) / 100);
        var sType = (db.type === 'holding' || db.category === 'holding' || db.type === 'installment' || db.category === 'installment')
          ? 'ผ่อนชำระ'
          : (db.type === 'receivable' ? 'คนอื่นติดเรา' : (db.sheetType || 'หนี้ที่เราค้าง'));
        var isMultiInst = sType === 'ผ่อนชำระ' && (Number(db.instTotal) || 0) > 1;
        var dueCol = 'ไม่มีกำหนด';
        if (!db.noDue) {
          if (isMultiInst && Number(db.dueDay) >= 1) dueCol = 'ทุกวันที่ ' + Number(db.dueDay) + ' ของเดือน';
          else if (db.dueDate) dueCol = String(db.dueDate).slice(0, 10);
        }
        var rowNumD = 6 + dRows.length;
        dRows.push([
          String(db.title || '').trim(),
          sType,
          remain,
          String(db.party || ''),
          String(db.updated || todayIso).slice(0, 10),
          String(db.note || ''),
          dueCol
        ]);
        statusFormulas.push(['=IF(C' + rowNumD + '<=0, "คืนครบแล้ว", "ค้างชำระ")']);
      }
      var oldDLast = Math.max(6, dSheet.getLastRow());
      var newDLast = Math.max(5, 5 + dRows.length);
      if (!force && oldDLast > newDLast) {
        return { staleClientSkipped: true, sheetDebtLast: oldDLast, clientDebtLast: newDLast };
      }
      if (dRows.length > 0) {
        dSheet.getRange(6, 1, dRows.length, 7).setValues(dRows);
        dSheet.getRange(6, 8, statusFormulas.length, 1).setFormulas(statusFormulas);
      }
      if (oldDLast > newDLast && force) {
        dSheet.getRange(newDLast + 1, 1, oldDLast - newDLast, 8).clearContent();
      }
    }
  }

  // 5. Pocket tab: Full Two-Way Sync for Pockets (A:D, preserving B =SUMIF) + Bills (E:L)
  var pSheet = ss.getSheetByName('Pocket');
  if (pSheet) {
    // 5a. Pockets A:D (insert new pockets above TOTAL with =SUMIF, and sync C: Role & D: Target/Limit)
    if (Array.isArray(stateObj.pockets) && stateObj.pockets.length > 0) {
      try {
        var maxScan = Math.max(2, Math.min(pSheet.getLastRow() + 1, 50));
        var colAVals = pSheet.getRange(2, 1, maxScan - 1, 1).getValues();
        var existingRowByName = {};
        var totalRowIdx = -1;
        var lastNameRow = 1;
        for (var pi2 = 0; pi2 < colAVals.length; pi2++) {
          var nm = String(colAVals[pi2][0] || '').trim();
          if (!nm) continue;
          if (nm.toUpperCase() === 'TOTAL') {
            totalRowIdx = pi2 + 2;
            break;
          }
          existingRowByName[nm.toLowerCase()] = pi2 + 2;
          lastNameRow = pi2 + 2;
        }
        for (var pi3 = 0; pi3 < stateObj.pockets.length; pi3++) {
          var pObj = stateObj.pockets[pi3];
          var pNm = String((pObj && pObj.name) || '').trim();
          if (!pNm || pNm.toUpperCase() === 'TOTAL') continue;
          var key = pNm.toLowerCase();
          var targetRow = existingRowByName[key];
          if (!targetRow) {
            targetRow = totalRowIdx > 0 ? totalRowIdx : (lastNameRow + 1);
            if (totalRowIdx > 0) {
              pSheet.getRange(totalRowIdx, 1, 1, 4).insertCells(SpreadsheetApp.Dimension.ROWS);
              totalRowIdx++;
              pSheet.getRange(totalRowIdx, 2).setFormula('=SUM(B2:B' + (totalRowIdx - 1) + ')');
            }
            pSheet.getRange(targetRow, 1).setValue(pNm);
            pSheet.getRange(targetRow, 2).setFormula('=SUMIF(Transactions!$C:$C, A' + targetRow + ', Transactions!$D:$D)');
            existingRowByName[key] = targetRow;
            lastNameRow = Math.max(lastNameRow, targetRow);
          }
          var roleLabel = pObj.role === 'goal' ? 'เป้าหมายออมเงิน' : (pObj.role === 'budget' ? 'งบคุมรายจ่าย' : 'ทั่วไป');
          var roleNum = pObj.role === 'goal' ? (Number(pObj.goalTarget) || 0) : (pObj.role === 'budget' ? (Number(pObj.budgetLimit) || 0) : '');
          pSheet.getRange(targetRow, 3, 1, 2).setValues([[roleLabel, roleNum]]);
        }
      } catch (pkSyncErr) {}
    }

    // 5b. Bills full two-way sync -> Dedicated Bills tab (A:H), fallback Pocket!E:L
    if (Array.isArray(stateObj.bills) && stateObj.bills.length > 0) {
      try {
        var bTargetSheet = ss.getSheetByName('Bills') || pSheet;
        var bColOff = ss.getSheetByName('Bills') ? 1 : 5; // Bills!A=1, Pocket!E=5
        var billCycleToTh_ = function(b) {
          var c = b.cycle || 'monthly';
          if (c === 'weekly') return 'รายสัปดาห์';
          if (c === 'yearly') return 'รายปี';
          if (c === 'quarterly') return 'ทุก 3 เดือน';
          if (c === 'semiannual') return 'ทุก 6 เดือน';
          if (c === 'custom') return 'ทุก ' + (Math.max(1, Number(b.cycleMonths) || 2)) + ' เดือน';
          return 'รายเดือน';
        };
        var bLast = Math.max(20, Math.min(80, bTargetSheet.getLastRow() + 5));
        var subGrid = bTargetSheet.getRange(2, bColOff, bLast - 1, 8).getValues();
        var sheetRowsByKey = {};
        var nameOcc = {};
        var lastBillRow = 1;
        for (var r = 0; r < subGrid.length; r++) {
          var sType = String(subGrid[r][0] || '').trim();
          var sName = String(subGrid[r][2] || '').trim();
          if (sType && sName && sType !== 'ประเภท' && sType.indexOf('รวม') !== 0) {
            var kBase = sName.toLowerCase();
            nameOcc[kBase] = (nameOcc[kBase] || 0) + 1;
            sheetRowsByKey[kBase + '#' + nameOcc[kBase]] = r + 2;
            lastBillRow = r + 2;
          }
        }
        var appOcc = {};
        for (var b = 0; b < stateObj.bills.length; b++) {
          var bl = stateObj.bills[b];
          if (!bl || !String(bl.name || '').trim()) continue;
          var bKeyBase = String(bl.name).trim().toLowerCase();
          appOcc[bKeyBase] = (appOcc[bKeyBase] || 0) + 1;
          var matchRow = sheetRowsByKey[bKeyBase + '#' + appOcc[bKeyBase]];
          var thCycle = billCycleToTh_(bl);
          var bPrice = Math.round((Number(bl.amount) || 0) * 100) / 100;
          var bPaid = Boolean(bl.paid);
          if (matchRow) {
            var gridIdx = matchRow - 2;
            var curDueText = String(subGrid[gridIdx][5] || '').trim();
            var nextDueText = curDueText;
            // v3.18.0: NEVER overwrite valid sheet dueText unless user explicitly edited dueText in App!
            if (bl._dueEdited && bl.dueText && String(bl.dueText).trim()) {
              nextDueText = String(bl.dueText).trim();
            } else if (!curDueText || curDueText === 'TRUE' || curDueText === 'FALSE') {
              nextDueText = (bl.dueText && String(bl.dueText).trim()) || (bl.cycle === 'weekly' ? 'ทุกสัปดาห์' : ('วันที่ ' + (bl.day || 1)));
            }
            bTargetSheet.getRange(matchRow, bColOff + 0).setValue(thCycle);
            if (bl.detail !== undefined) bTargetSheet.getRange(matchRow, bColOff + 3).setValue(String(bl.detail || ''));
            bTargetSheet.getRange(matchRow, bColOff + 4).setValue(bPrice);
            if (nextDueText !== curDueText) bTargetSheet.getRange(matchRow, bColOff + 5).setValue(nextDueText);
            if (bl.statusNote !== undefined && String(bl.statusNote).trim() !== '') bTargetSheet.getRange(matchRow, bColOff + 6).setValue(String(bl.statusNote));
            bTargetSheet.getRange(matchRow, bColOff + 7).setValue(bPaid);
          } else {
            var newRow = lastBillRow + 1;
            while (newRow <= bLast && String(bTargetSheet.getRange(newRow, bColOff).getValue() || '').trim() !== '') newRow++;
            var newDueText = (bl.dueText && String(bl.dueText).trim()) || (bl.cycle === 'weekly' ? 'ทุกสัปดาห์' : ('วันที่ ' + (bl.day || 1)));
            bTargetSheet.getRange(newRow, bColOff, 1, 8).setValues([[thCycle, '', String(bl.name).trim(), String(bl.detail || ''), bPrice, newDueText, String(bl.statusNote || '✅ ใช้งานอยู่ปกติ'), bPaid]]);
            bTargetSheet.getRange(newRow, bColOff + 7).insertCheckboxes();
            lastBillRow = newRow;
          }
        }
      } catch (billSyncErr) {}
    }
  }

  // 6. Portfolio tab: append any new DCA purchases created in App (preserve F:I GOOGLEFINANCE formulas)
  if (Array.isArray(stateObj.dcas) && stateObj.dcas.length > 0) {
    try {
      var pfSheet = ss.getSheetByName('Portfolio');
      if (pfSheet) {
        var pfLast = Math.max(7, pfSheet.getLastRow());
        var existingDca = {};
        if (pfLast >= 8) {
          var pfVals = pfSheet.getRange(8, 1, pfLast - 7, 5).getValues();
          var tzPf = Session.getScriptTimeZone() || 'Asia/Bangkok';
          for (var pfi = 0; pfi < pfVals.length; pfi++) {
            var dt = pfVals[pfi][0] instanceof Date ? Utilities.formatDate(pfVals[pfi][0], tzPf, 'yyyy-MM-dd') : String(pfVals[pfi][0] || '').slice(0, 10);
            var tk = String(pfVals[pfi][1] || '').trim().toUpperCase();
            var cs = Math.round((Number(pfVals[pfi][4]) || 0) * 100);
            if (tk) existingDca[dt + '|' + tk + '|' + cs] = true;
          }
        }
        var nextPfRow = pfLast + 1;
        for (var di = 0; di < stateObj.dcas.length; di++) {
          var dca = stateObj.dcas[di];
          if (!dca || !String(dca.ticker || dca.symbol || '').trim()) continue;
          var dDt = String(dca.date || '').slice(0, 10);
          var dTk = String(dca.ticker || dca.symbol || '').trim().toUpperCase();
          var dCs = Math.round((Number(dca.cost) || 0) * 100);
          var dKey = dDt + '|' + dTk + '|' + dCs;
          if (!existingDca[dKey]) {
            pfSheet.getRange(nextPfRow, 1, 1, 5).setValues([[dDt, dTk, String(dca.type || 'US Stock / ETF'), Number(dca.shares) || 0, Math.round((Number(dca.cost) || 0) * 100) / 100]]);
            if (dca.note) pfSheet.getRange(nextPfRow, 10).setValue(String(dca.note));
            existingDca[dKey] = true;
            nextPfRow++;
          }
        }
      }
    } catch (pfSyncErr) {}
  }

  // 7. v3.74.0: Unified Goals tab (syncs ALL linked Pocket plans + standalone plans in 1 tab!)
  if (Array.isArray(stateObj.pockets) || Array.isArray(stateObj.standalonePlans)) {
    try {
      // If partial sync only passed one array, hydrate the other from saved AppConfig if needed
      var goalsPayload = {
        pockets: Array.isArray(stateObj.pockets) ? stateObj.pockets : null,
        standalonePlans: Array.isArray(stateObj.standalonePlans) ? stateObj.standalonePlans : null
      };
      var emptyStandaloneGuard = (!force && !stateObj._explicitStandaloneSync && Array.isArray(goalsPayload.standalonePlans) && goalsPayload.standalonePlans.length === 0);
      if (!goalsPayload.pockets || !goalsPayload.standalonePlans || emptyStandaloneGuard) {
        var curGoals = readUnifiedGoalsSheet_(ss);
        if (!goalsPayload.standalonePlans || (emptyStandaloneGuard && Array.isArray(curGoals.standalonePlans) && curGoals.standalonePlans.length > 0)) {
          goalsPayload.standalonePlans = curGoals.standalonePlans;
        }
        if (!goalsPayload.pockets) {
          var liveForGoals = buildV3StateFromLegacySheets_();
          goalsPayload.pockets = (liveForGoals && Array.isArray(liveForGoals.pockets)) ? liveForGoals.pockets : [];
        }
      }
      writeUnifiedGoalsSheet_(ss, goalsPayload);
    } catch (spSyncErr) {}
  }
}

function getFullState() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var cfgSheet = ss.getSheetByName('AppConfig');
  var saved = readChunkedState_(cfgSheet);

  // SHEET-FIRST SOURCE OF TRUTH: always read fresh financial tables from native Sheet tabs!
  var live = buildV3StateFromLegacySheets_();
  if (live) {
    if (saved && typeof saved === 'object') {
      // Preserve v3 UI preferences & v3-only collections (themes, colors, PIN, goals, budgets, splitRules, presets)
      var uiKeys = [
        'lang', 'era', 'timeFmt', 'hideDecimals', 'dark', 'pack', 'accent',
        'primaryColor', 'secondaryColor', 'savedColors', 'backdrop', 'backdropIntensity',
        'auroraGlow', 'glassBlur', 'glassEffects', 'fontSize', 'startHidden', 'pinCode',
        'pocketView', 'safeMode', 'safeCycle', 'safeDaysLeft', 'safePayday',
        'safeTargetDate', 'safeBuffer', 'safeDeductBills', 'safeDisplayUnit',
        'gmailBillReminder', 'splitCycle', 'splitDays', 'splitRemainderId',
        'splitRules', 'presets', 'quickChips', 'safePocketIds', 'privacy', 'emailLinked', 'txViewMode', 'sumMode'
      ];
      for (var u = 0; u < uiKeys.length; u++) {
        var uk = uiKeys[u];
        if (saved[uk] !== undefined) live[uk] = saved[uk];
      }
      // Preserve per-pocket visual preferences (color/icon/hidden) matched by pocket name
      if (Array.isArray(saved.pockets) && Array.isArray(live.pockets)) {
        var prefByName = {};
        for (var sp = 0; sp < saved.pockets.length; sp++) {
          if (saved.pockets[sp] && saved.pockets[sp].name) {
            prefByName[String(saved.pockets[sp].name).trim().toLowerCase()] = saved.pockets[sp];
          }
        }
        for (var lp = 0; lp < live.pockets.length; lp++) {
          var match = prefByName[String(live.pockets[lp].name || '').trim().toLowerCase()];
          if (match) {
            if (match.color) live.pockets[lp].color = match.color;
            if (match.icon) live.pockets[lp].icon = match.icon;
            if (typeof match.hidden === 'boolean') live.pockets[lp].hidden = match.hidden;
            // v3.4.1: Pocket!C:D in Sheet is authoritative for role/goalTarget/budgetLimit (never overwritten by AppConfig!)
            if (match.goalDate) live.pockets[lp].goalDate = match.goalDate;
            if (match.displayMode) live.pockets[lp].displayMode = match.displayMode;
            if (match.budgetCycle) live.pockets[lp].budgetCycle = match.budgetCycle;
            if (match.budgetCycleDays) live.pockets[lp].budgetCycleDays = Number(match.budgetCycleDays) || 30;
            if (match.keywords) live.pockets[lp].keywords = String(match.keywords).trim();
          }
        }
      }
      // v3.4.1: Build live.goals and live.budgets strictly 1-to-1 from Pocket!A:D
      var savedGoalByName = {};
      if (Array.isArray(saved.goals)) {
        for (var sg = 0; sg < saved.goals.length; sg++) {
          if (saved.goals[sg] && saved.goals[sg].name) savedGoalByName[String(saved.goals[sg].name).trim().toLowerCase()] = saved.goals[sg];
        }
      }
      var savedBudgetByName = {};
      if (Array.isArray(saved.budgets)) {
        for (var sb = 0; sb < saved.budgets.length; sb++) {
          if (saved.budgets[sb] && saved.budgets[sb].name) savedBudgetByName[String(saved.budgets[sb].name).trim().toLowerCase()] = saved.budgets[sb];
        }
      }
      // v3.74.0: Settings, Goals tab & goals/budgets rebuild run unconditionally below (both saved & empty AppConfig)
      // v3.4.1: Preserve debt metadata (dueDate, noDue, paid/total progress, settledDate, installment info) matched by title
      if (Array.isArray(saved.debts) && Array.isArray(live.debts)) {
        var debtByTitle = {};
        for (var sd = 0; sd < saved.debts.length; sd++) {
          if (saved.debts[sd] && saved.debts[sd].title) {
            debtByTitle[String(saved.debts[sd].title).trim().toLowerCase()] = saved.debts[sd];
          }
        }
        for (var ld = 0; ld < live.debts.length; ld++) {
          var liveD = live.debts[ld];
          var dMatch = debtByTitle[String(liveD.title || '').trim().toLowerCase()];
          if (dMatch) {
            if (typeof dMatch.noDue === 'boolean') liveD.noDue = dMatch.noDue;
            if (dMatch.dueDate) liveD.dueDate = String(dMatch.dueDate);
            if (dMatch.dueDay) liveD.dueDay = Number(dMatch.dueDay) || 0;
            if (typeof dMatch.includeInNet === 'boolean') liveD.includeInNet = dMatch.includeInNet;
            if (dMatch.settledDate) liveD.settledDate = String(dMatch.settledDate);
            if (Array.isArray(dMatch.history)) liveD.history = dMatch.history;
            if (dMatch.category && dMatch.category !== 'holding') liveD.category = dMatch.category;
            if (dMatch.instTotal > 0 && !liveD.instTotal) liveD.instTotal = dMatch.instTotal;
            if (dMatch.instPaid > 0 && !liveD.instPaid) liveD.instPaid = dMatch.instPaid;
            if (dMatch.instMonthly > 0 && !liveD.instMonthly) liveD.instMonthly = dMatch.instMonthly;
            if (typeof dMatch.unequalInst === 'boolean') liveD.unequalInst = dMatch.unequalInst;
            if (Array.isArray(dMatch.instSchedule) && dMatch.instSchedule.length) liveD.instSchedule = dMatch.instSchedule;
            var mTotal = Number(dMatch.total) || 0;
            var mPaid = Number(dMatch.paid) || 0;
            var mRem = Math.max(0, mTotal - mPaid);
            var lTotal = Number(liveD.total) || 0;
            if (mTotal > 0 && Math.abs(mRem - lTotal) < 0.02) {
              liveD.total = mTotal;
              liveD.paid = mPaid;
            } else if (lTotal === 0 && mTotal > 0) {
              liveD.total = mTotal;
              liveD.paid = mTotal;
            }
          }
        }
      }
      // v3.4.1: Preserve custom bill cycles (weekly/quarterly/semiannual/custom/cycleMonths/day) matched by name
      if (Array.isArray(saved.bills) && Array.isArray(live.bills)) {
        var billByName = {};
        for (var sb = 0; sb < saved.bills.length; sb++) {
          if (saved.bills[sb] && saved.bills[sb].name) {
            billByName[String(saved.bills[sb].name).trim().toLowerCase()] = saved.bills[sb];
          }
        }
        for (var lb = 0; lb < live.bills.length; lb++) {
          var bMatch = billByName[String(live.bills[lb].name || '').trim().toLowerCase()];
          if (bMatch) {
            if (bMatch.cycle && live.bills[lb].cycle === 'monthly') live.bills[lb].cycle = bMatch.cycle;
            if (bMatch.cycleMonths) live.bills[lb].cycleMonths = Number(bMatch.cycleMonths) || 1;
          }
        }
      }
    }
    // v3.74.0: ALWAYS read authoritative Settings & Goals tabs into live state (even if AppConfig!B1 was empty/reset)
    try { readSettingsTabIntoState_(ss, live); } catch (setReadErr2) {}
    try { applyGoalsTabToState_(ss, live); } catch (goalsReadErr2) {}

    // v3.74.0: Preserve v3.74.0 Safe Reset metadata (resetAt / resetSkipIds) on standalonePlans matched by name
    if (saved && Array.isArray(saved.standalonePlans) && Array.isArray(live.standalonePlans)) {
      var savedSpByName = {};
      for (var ssp = 0; ssp < saved.standalonePlans.length; ssp++) {
        var spItem = saved.standalonePlans[ssp];
        if (spItem && spItem.name) savedSpByName[String(spItem.name).trim().toLowerCase()] = spItem;
      }
      for (var lsp = 0; lsp < live.standalonePlans.length; lsp++) {
        var lSp = live.standalonePlans[lsp];
        var spMatch = savedSpByName[String(lSp.name || '').trim().toLowerCase()];
        if (spMatch) {
          if (spMatch.resetAt) lSp.resetAt = spMatch.resetAt;
          if (Array.isArray(spMatch.resetSkipIds) && spMatch.resetSkipIds.length) lSp.resetSkipIds = spMatch.resetSkipIds;
        }
      }
    }

    // v3.74.0: Rebuild live.goals & live.budgets unconditionally from authoritative Pocket + Goals tabs
    var _sgByName = {};
    var _sbByName = {};
    if (saved && Array.isArray(saved.goals)) {
      for (var _sg = 0; _sg < saved.goals.length; _sg++) {
        if (saved.goals[_sg] && saved.goals[_sg].name) _sgByName[String(saved.goals[_sg].name).trim().toLowerCase()] = saved.goals[_sg];
      }
    }
    if (saved && Array.isArray(saved.budgets)) {
      for (var _sb = 0; _sb < saved.budgets.length; _sb++) {
        if (saved.budgets[_sb] && saved.budgets[_sb].name) _sbByName[String(saved.budgets[_sb].name).trim().toLowerCase()] = saved.budgets[_sb];
      }
    }
    live.goals = [];
    live.budgets = [];
    if (Array.isArray(live.pockets)) {
      for (var lp2 = 0; lp2 < live.pockets.length; lp2++) {
        var pk2 = live.pockets[lp2];
        var k2 = String(pk2.name || '').trim().toLowerCase();
        if (pk2.role === 'goal') {
          var sgM = _sgByName[k2] || {};
          live.goals.push({
            id: 'g_' + pk2.id,
            name: pk2.name,
            target: Number(pk2.goalTarget) || 0,
            current: Math.max(0, Number(pk2.balance) || 0),
            targetDate: pk2.goalDate || sgM.targetDate || '',
            linkedPocketId: pk2.id,
            color: pk2.color || sgM.color || '#10B981'
          });
        } else if (pk2.role === 'budget') {
          var sbM = _sbByName[k2] || {};
          live.budgets.push({
            id: 'bg_' + pk2.id,
            name: pk2.name,
            limit: Number(pk2.budgetLimit) || 0,
            spent: 0,
            displayMode: pk2.displayMode || sbM.displayMode || 'spent',
            budgetCycle: pk2.budgetCycle || sbM.budgetCycle || 'monthly',
            budgetCycleDays: Number(pk2.budgetCycleDays || sbM.budgetCycleDays) || 30,
            linkedPocketId: pk2.id,
            color: pk2.color || sbM.color || '#38BDF8'
          });
        }
      }
    }
    if (cfgSheet) writeChunkedState_(cfgSheet, live);
    return live;
  }

  return saved || null;
}

function saveFullState(stateObj, force) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    locked = lock.tryLock(10000);
  } catch (e) {}
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var cfgSheet = ss.getSheetByName('AppConfig');
    if (!cfgSheet) {
      cfgSheet = ss.insertSheet('AppConfig');
      cfgSheet.getRange('A2').setValue('Kura Web App Auto Config (Do Not Delete)');
    }
    if (!force && !hasFinancialData_(stateObj)) {
      var existingObj = readChunkedState_(cfgSheet);
      if (hasFinancialData_(existingObj)) {
        return { ok: true, skippedEmptyOverwrite: true, updatedAt: new Date().toISOString() };
      }
    }
    // v3.74.1: Reject stale automatic saveFullState if clientRev is behind Sheet rev
    if (!force) {
      var sheetRevNow = getSyncRev_(ss);
      var clientRevIn = Number(stateObj && stateObj._clientRev) || 0;
      if (sheetRevNow > 0 && clientRevIn > 0 && clientRevIn < sheetRevNow) {
        return { ok: true, staleClientSkipped: true, sheetSynced: false, rev: sheetRevNow, updatedAt: new Date().toISOString() };
      }
    }
    // Write financial data back to real Google Sheet tabs (Transactions, Shopping Plan, History, Debts, Pocket bills)
    var syncRes = syncV3StateToSheets_(ss, stateObj, Boolean(force));
    if (syncRes && syncRes.staleClientSkipped) {
      return { ok: true, staleClientSkipped: true, sheetSynced: false, updatedAt: new Date().toISOString() };
    }
    try { writeStateToSettingsTab_(ss, stateObj); } catch (setErr) {}
    var numChunks = writeChunkedState_(cfgSheet, stateObj);
    var rev = bumpSyncRev_(ss);
    SpreadsheetApp.flush();
    return { ok: true, chunks: numChunks, sheetSynced: true, rev: rev, updatedAt: new Date().toISOString() };
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (e) {} }
  }
}

// ============================================================
// v3.74.0 OPERATION-BASED DELTA SYNC (Fast, Multi-Device Safe)
// ============================================================
function applyDeltaSync(delta) {
  if (!delta || typeof delta !== 'object') {
    return { ok: false, error: 'Empty delta payload' };
  }
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    locked = lock.tryLock(10000);
  } catch (e) {}

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var cfgSheet = ss.getSheetByName('AppConfig');
    if (!cfgSheet) {
      cfgSheet = ss.insertSheet('AppConfig');
      cfgSheet.getRange('A2').setValue('Kura Web App Auto Config (Do Not Delete)');
    }
    var saved = readChunkedState_(cfgSheet);
    if (!saved || typeof saved !== 'object') saved = buildV3StateFromLegacySheets_() || {};
    var txAdded = 0, txUpdated = 0, txDeleted = 0, settingsUpdated = 0;

    // 1. Settings Patch (tiny O(1) update — never touches financial tabs!)
    var hasSettingsPatch = delta.settingsPatch && typeof delta.settingsPatch === 'object' && Object.keys(delta.settingsPatch).length > 0;
    var hasPocketCycles = delta.pocketCycles && typeof delta.pocketCycles === 'object' && Object.keys(delta.pocketCycles).length > 0;
    if (hasSettingsPatch || hasPocketCycles) {
      var onlyMap = {};
      if (hasSettingsPatch) {
        var sKeys = Object.keys(delta.settingsPatch);
        for (var i = 0; i < sKeys.length; i++) {
          var sk = sKeys[i];
          saved[sk] = delta.settingsPatch[sk];
          onlyMap[sk] = true;
        }
      }
      if (hasPocketCycles && Array.isArray(saved.pockets)) {
        for (var pi = 0; pi < saved.pockets.length; pi++) {
          var pk = saved.pockets[pi];
          if (!pk || !pk.name) continue;
          var pInfo = delta.pocketCycles[pk.name];
          if (pInfo) {
            if (pInfo.budgetCycle) pk.budgetCycle = pInfo.budgetCycle;
            if (pInfo.budgetCycleDays) pk.budgetCycleDays = pInfo.budgetCycleDays;
            if (pInfo.displayMode === 'remaining' || pInfo.displayMode === 'spent') {
              pk.displayMode = pInfo.displayMode;
              if (Array.isArray(saved.budgets)) {
                for (var bi2 = 0; bi2 < saved.budgets.length; bi2++) {
                  var b2 = saved.budgets[bi2];
                  if (b2 && (b2.linkedPocketId === pk.id || String(b2.name || '').trim().toLowerCase() === String(pk.name).trim().toLowerCase())) {
                    b2.displayMode = pInfo.displayMode;
                  }
                }
              }
              onlyMap['budgetDisplayMode:' + String(pk.name).trim()] = true;
            }
            onlyMap['budgetCycle:' + String(pk.name).trim()] = true;
            if (pInfo.budgetCycle === 'custom') onlyMap['budgetCycleDays:' + String(pk.name).trim()] = true;
          }
        }
      }
      try { settingsUpdated = writeStateToSettingsTab_(ss, saved, onlyMap); } catch (e) {}
      if (hasPocketCycles) { try { writeUnifiedGoalsSheet_(ss, saved); } catch (e) {} }
    }

    // 2. Transaction Delta Ops (append / update / delete ONLY changed rows!)
    if (delta.txOps && typeof delta.txOps === 'object') {
      var txSheet = ss.getSheetByName('Transactions');
      if (txSheet) {
        var tz = Session.getScriptTimeZone() || 'Asia/Bangkok';
        var fmtDate_ = function(v) {
          if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
          return String(v || '').slice(0, 10);
        };
        var rowSig_ = function(d, desc, pName, amt) {
          return fmtDate_(d) + '|' + String(desc || '').trim() + '|' + String(pName || '').trim() + '|' + (Math.round((Number(amt) || 0) * 100));
        };

        // 2a. Deletes (scan bottom-up so row indices stay valid)
        if (Array.isArray(delta.txOps.deleted) && delta.txOps.deleted.length > 0) {
          var lastR = txSheet.getLastRow();
          if (lastR >= 2) {
            var vals = txSheet.getRange(2, 1, lastR - 1, 5).getValues();
            for (var di = 0; di < delta.txOps.deleted.length; di++) {
              var del = delta.txOps.deleted[di];
              var targetSig = rowSig_(del.date, del.desc, del.pocketName, del.signedAmount);
              for (var r = vals.length - 1; r >= 0; r--) {
                if (vals[r] && rowSig_(vals[r][0], vals[r][1], vals[r][2], vals[r][3]) === targetSig) {
                  txSheet.deleteRow(r + 2);
                  vals.splice(r, 1);
                  txDeleted++;
                  break;
                }
              }
            }
          }
        }

        // 2b. Updates (scan bottom-up for fastest match on recent items)
        if (Array.isArray(delta.txOps.updated) && delta.txOps.updated.length > 0) {
          var lastR2 = txSheet.getLastRow();
          if (lastR2 >= 2) {
            var vals2 = txSheet.getRange(2, 1, lastR2 - 1, 5).getValues();
            for (var ui = 0; ui < delta.txOps.updated.length; ui++) {
              var upd = delta.txOps.updated[ui];
              var oldSig = rowSig_(upd.old.date, upd.old.desc, upd.old.pocketName, upd.old.signedAmount);
              var matched = false;
              for (var r2 = vals2.length - 1; r2 >= 0; r2--) {
                if (rowSig_(vals2[r2][0], vals2[r2][1], vals2[r2][2], vals2[r2][3]) === oldSig) {
                  var nw = upd.next;
                  txSheet.getRange(r2 + 2, 1, 1, 5).setValues([[
                    String(nw.date || '').slice(0, 10),
                    String(nw.desc || ''),
                    String(nw.pocketName || ''),
                    Math.round((Number(nw.signedAmount) || 0) * 100) / 100,
                    String(nw.note || '')
                  ]]);
                  vals2[r2] = [nw.date, nw.desc, nw.pocketName, nw.signedAmount, nw.note];
                  txUpdated++;
                  matched = true;
                  break;
                }
              }
              if (!matched && upd.next) {
                if (!delta.txOps.added) delta.txOps.added = [];
                delta.txOps.added.push(upd.next);
              }
            }
          }
        }

        // 2c. Adds (single batch append at bottom of Transactions!)
        if (Array.isArray(delta.txOps.added) && delta.txOps.added.length > 0) {
          var appendRows = [];
          for (var ai = 0; ai < delta.txOps.added.length; ai++) {
            var ad = delta.txOps.added[ai];
            appendRows.push([
              String(ad.date || '').slice(0, 10),
              String(ad.desc || ''),
              String(ad.pocketName || ''),
              Math.round((Number(ad.signedAmount) || 0) * 100) / 100,
              String(ad.note || '')
            ]);
          }
          var insertAt = Math.max(2, txSheet.getLastRow() + 1);
          txSheet.getRange(insertAt, 1, appendRows.length, 5).setValues(appendRows);
          txAdded = appendRows.length;
        }
      }
    }

    // 3. Partial Collection Sync (only sync dirty non-tx collections if provided)
    if (delta.collections && typeof delta.collections === 'object') {
      var colKeys = Object.keys(delta.collections);
      if (colKeys.length > 0) {
        var partialState = {};
        for (var ci = 0; ci < colKeys.length; ci++) {
          var ck = colKeys[ci];
          saved[ck] = delta.collections[ck];
          partialState[ck] = delta.collections[ck];
        }
        // Only run syncV3StateToSheets_ on the dirty collections (txs omitted so Transactions is NOT rewritten!)
        if (Object.prototype.hasOwnProperty.call(delta.collections, 'standalonePlans')) {
          partialState._explicitStandaloneSync = true;
        }
        if (partialState.pockets || partialState.bills || partialState.debts || partialState.shopping || partialState.purchaseHistory || partialState.dcas || partialState.standalonePlans) {
          var pSyncRes = syncV3StateToSheets_(ss, partialState, Boolean(delta.force));
          if (pSyncRes && pSyncRes.staleClientSkipped) {
            return { ok: true, staleClientSkipped: true, deltaApplied: false, rev: getSyncRev_(ss), updatedAt: new Date().toISOString() };
          }
          // v3.74.0: Also persist any budgetCycle / displayMode changes carried in pockets collection to Settings tab
          if (Array.isArray(partialState.pockets) && partialState.pockets.length > 0) {
            var pkOnlyMap = {};
            for (var pki = 0; pki < partialState.pockets.length; pki++) {
              var ppk = partialState.pockets[pki];
              if (!ppk || !ppk.name || ppk.role !== 'budget') continue;
              var pTrim = String(ppk.name).trim();
              pkOnlyMap['budgetCycle:' + pTrim] = true;
              pkOnlyMap['budgetDisplayMode:' + pTrim] = true;
              if (ppk.budgetCycle === 'custom') pkOnlyMap['budgetCycleDays:' + pTrim] = true;
            }
            if (Object.keys(pkOnlyMap).length > 0) {
              try { settingsUpdated += writeStateToSettingsTab_(ss, saved, pkOnlyMap); } catch (e) {}
            }
          }
        }
      }
    }

    // Update AppConfig snapshot cleanly (skip rewriting full txs if only settings changed)
    if (delta.fullTxsCount !== undefined && Array.isArray(delta.txSnapshot)) {
      saved.txs = delta.txSnapshot;
    }
    writeChunkedState_(cfgSheet, saved);
    var rev = bumpSyncRev_(ss);
    SpreadsheetApp.flush();
    return {
      ok: true,
      deltaApplied: true,
      txAdded: txAdded,
      txUpdated: txUpdated,
      txDeleted: txDeleted,
      settingsUpdated: settingsUpdated,
      rev: rev,
      updatedAt: new Date().toISOString()
    };
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (e) {} }
  }
}

