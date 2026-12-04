/**
 * WOTAN STREET SERIES // Google Apps Script Web App Backend
 * Connects GitHub Pages forms (Bayview Highway Cup, MW Highway Cup, Clandestine League 2027)
 * directly to the 3 Google Sheets in Google Drive.
 *
 * DEPLOYMENT STEPS (1-time setup by sheet owner):
 * 1. Open script.google.com -> New project (or Extensions -> Apps Script in any of the 3 sheets).
 * 2. Paste this entire file into Code.gs and Save.
 * 3. Click Deploy -> New deployment -> Select type: "Web app".
 *    - Execute as: "Me" (your Google account)
 *    - Who has access: "Anyone"
 * 4. Click Deploy -> Authorize access (1-time prompt) -> Copy the Web App URL (/exec).
 * 5. Paste that URL into js/events.js -> APPS_SCRIPT_URL and push to GitHub Pages.
 */

var SHEETS_CONFIG = {
  bayview: {
    id: '15eE0P9VyzdWFkNXcLu93N47LodClj5-sKzM55B83-2Y',
    name: 'Bayview Highway Cup'
  },
  mw: {
    id: '19Tk78UrrMGRhMlUWMRQLRLuaJ6g5PsJjg52xlvdyjAE',
    name: 'MW Highway Cup'
  },
  league2027: {
    id: '12PCqj2W3snHRvSRpsGZJKQnHLfI5rQ4Q04AmBYdRens',
    name: 'Clandestine League 2027'
  }
};

var ALLOWED_CARS = [
  'Acura RSX Type-S', 'Audi A3', 'Audi TT', 'Cadillac Escalade', 'Ford Focus ZX3',
  'Ford Mustang GT', 'Honda Civic Si', 'Hummer H2', 'Hyundai Tiburon GT',
  'Infiniti G35', 'Lexus IS 300', 'Lincoln Navigator', 'Mazda MX-5 Miata',
  'Mazda RX-7', 'Mazda RX-8', 'Mitsubishi 3000GT VR-4', 'Mitsubishi Eclipse GSX',
  'Mitsubishi Lancer Evolution VIII', 'Nissan 240SX', 'Nissan 350Z',
  'Nissan Sentra SE-R Spec-V', 'Nissan Skyline GT-R R34', 'Peugeot 106',
  'Peugeot 206', 'Pontiac GTO', 'Subaru Impreza WRX STI', 'Toyota Celica GT-S',
  'Toyota Corolla AE86', 'Toyota Supra', 'Vauxhall / Opel Corsa', 'Volkswagen Golf GTI'
];

var ALLOWED_UTC = [
  '12:00 & 15:00 UTC', '15:00 & 18:00 UTC', '18:00 & 21:00 UTC',
  '21:00 & 00:00 UTC', '00:00 & 03:00 UTC', '03:00 & 06:00 UTC',
  'Flexible / All Times'
];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getEntriesPayload(eventKey) {
  var cfg = SHEETS_CONFIG[eventKey];
  if (!cfg) {
    return { ok: false, error: 'Unknown event: ' + eventKey };
  }
  var ss = SpreadsheetApp.openById(cfg.id);
  var sheet = ss.getSheetByName('Entries');
  if (!sheet) {
    return { ok: false, error: 'Entries tab not found' };
  }

  var lastRow = Math.max(sheet.getLastRow(), 7);
  var numRows = Math.max(0, lastRow - 6);
  var entries = [];
  var nationalities = {};

  if (numRows > 0) {
    var values = sheet.getRange(7, 2, numRows, 6).getDisplayValues();
    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      var nick = String(r[0] || '').trim();
      if (!nick) continue;
      var nat = String(r[2] || '').trim();
      if (nat) nationalities[nat.toLowerCase()] = true;
      entries.push({
        nickname: nick,
        discord: String(r[1] || '').trim(),
        nationality: nat,
        primaryCar: String(r[3] || '').trim(),
        backupCar: String(r[4] || '').trim(),
        bestUtc: String(r[5] || '').trim()
      });
    }
  }

  return {
    ok: true,
    event: eventKey,
    eventName: cfg.name,
    totalDrivers: entries.length,
    uniqueNationalities: Object.keys(nationalities).length,
    entries: entries
  };
}

function doGet(e) {
  try {
    var eventKey = (e && e.parameter && e.parameter.event) ? String(e.parameter.event).trim() : 'bayview';
    return jsonResponse(getEntriesPayload(eventKey));
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(12000);
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var eventKey = String(data.event || '').trim();
    var cfg = SHEETS_CONFIG[eventKey];
    if (!cfg) {
      return jsonResponse({ ok: false, error: 'Invalid tournament selected.' });
    }

    var nickname = String(data.nickname || '').trim().slice(0, 60);
    var discord = String(data.discord || '').trim().slice(0, 60);
    var nationality = String(data.nationality || '').trim().slice(0, 60);
    var primaryCar = String(data.primaryCar || '').trim();
    var backupCar = String(data.backupCar || '').trim();
    var bestUtc = String(data.bestUtc || '').trim();

    if (!nickname || !discord || !nationality || !primaryCar || !backupCar || !bestUtc) {
      return jsonResponse({ ok: false, error: 'All 6 fields are required.' });
    }
    if (ALLOWED_CARS.indexOf(primaryCar) === -1 || ALLOWED_CARS.indexOf(backupCar) === -1) {
      return jsonResponse({ ok: false, error: 'Invalid car selection.' });
    }
    if (ALLOWED_UTC.indexOf(bestUtc) === -1) {
      return jsonResponse({ ok: false, error: 'Invalid UTC time window.' });
    }

    var ss = SpreadsheetApp.openById(cfg.id);
    var sheet = ss.getSheetByName('Entries');
    if (!sheet) {
      return jsonResponse({ ok: false, error: 'Entries tab not found.' });
    }

    var maxCheckRows = Math.max(sheet.getMaxRows() - 6, 50);
    var colB = sheet.getRange(7, 2, maxCheckRows, 1).getDisplayValues();
    var targetRow = -1;
    var nickLower = nickname.toLowerCase();

    for (var i = 0; i < colB.length; i++) {
      var existing = String(colB[i][0] || '').trim();
      if (existing.toLowerCase() === nickLower) {
        return jsonResponse({
          ok: false,
          error: 'Driver "' + nickname + '" is already registered in ' + cfg.name + '.'
        });
      }
      if (!existing && targetRow === -1) {
        targetRow = 7 + i;
      }
    }

    if (targetRow === -1) {
      targetRow = sheet.getMaxRows() + 1;
    }

    // Prevent formula injection if user starts input with =, +, -, @
    function safeText(v) {
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    }

    sheet.getRange(targetRow, 2, 1, 6).setValues([[
      safeText(nickname),
      safeText(discord),
      safeText(nationality),
      primaryCar,
      backupCar,
      bestUtc
    ]]);

    var updated = getEntriesPayload(eventKey);
    updated.insertedRow = targetRow;
    return jsonResponse(updated);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Server error: ' + String(err) });
  } finally {
    lock.releaseLock();
  }
}
