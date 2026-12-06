/**
 * WOTAN STREET SERIES // Google Apps Script Web App Backend v2
 * Connects GitHub Pages forms, Pilot Vault (Users + Inventory + Ghost Shop),
 * Community Reactions (Likes/Elo + Comments), Google OAuth & GitHub OAuth
 * directly to Google Sheets in Google Drive.
 *
 * REQUIRED SCRIPT PROPERTIES (Project Settings -> Script properties):
 *   VAULT_SHEET_ID       (auto-created on first run if omitted)
 *   GITHUB_CLIENT_ID     Ov23liyjXPrvlHiBX4vf
 *   GITHUB_CLIENT_SECRET <your GitHub OAuth App client secret>
 *   GOOGLE_CLIENT_ID     <your Google Cloud OAuth 2.0 Web Client ID>
 *   GOOGLE_CLIENT_SECRET <your Google Cloud OAuth 2.0 Web Client Secret>
 */

function getEventSpreadsheet(eventKey) {
  var cfg = SHEETS_CONFIG[eventKey];
  if (!cfg) return null;
  var props = PropertiesService.getScriptProperties();
  var propKey = 'EVENT_SHEET_ID_' + eventKey.toUpperCase();
  var overrideId = props.getProperty(propKey);
  if (overrideId) {
    try { return SpreadsheetApp.openById(overrideId); } catch (e) {}
  }
  try {
    return SpreadsheetApp.openById(cfg.id);
  } catch (e) {
    var ss = SpreadsheetApp.create('Wotan Race - ' + cfg.name);
    var sh = ss.getSheets()[0];
    sh.setName('Entries');
    sh.getRange(6, 2, 1, 6).setValues([['NICKNAME', 'DISCORD USER', 'NATIONALITY', 'PRIMARY CAR', 'BACKUP CAR', 'BEST UTC TIME']]);
    sh.setFrozenRows(6);
    props.setProperty(propKey, ss.getId());
    return ss;
  }
}

function authorizeExternalAccess() {
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo', { muteHttpExceptions: true });
  var vault = getVaultSpreadsheet();
  var sheetsStatus = {};
  for (var k in SHEETS_CONFIG) {
    var s = getEventSpreadsheet(k);
    sheetsStatus[k] = s ? ('OK:' + s.getId()) : 'ERR';
  }
  return 'AUTHORIZED_OK status=' + res.getResponseCode() + ' vault=' + vault.getId() + ' sheets=' + JSON.stringify(sheetsStatus);
}

var SHEETS_CONFIG = {
  bayview: {
    id: '15eE0P9VyzdWFkNXcLu93N47LodClj5-sKzM55B83-2Y',
    name: 'Bayview GOAT Cup'
  },
  mw: {
    id: '19Tk78UrrMGRhMlUWMRQLRLuaJ6g5PsJjg52xlvdyjAE',
    name: 'Rockport GOAT Cup'
  },
  league2027: {
    id: '12PCqj2W3snHRvSRpsGZJKQnHLfI5rQ4Q04AmBYdRens',
    name: 'Khandestine League'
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

var MYSTERY_SHOP_ITEMS = [
  {
    id: 'mystery-01',
    slot: 'MYSTERY DROP #01',
    code: '??? // CIPHER KEY',
    name: 'SHADOW CIPHER KEY',
    tag: 'PHANTOM-01',
    rarity: 'CLANDESTINE',
    priceLabel: 'GHOST DROP // 001',
    desc: 'Encrypted lower-docks garage ignition token. Reveals true street clearance inside an authenticated Vault.'
  },
  {
    id: 'mystery-02',
    slot: 'MYSTERY DROP #02',
    code: '??? // TURBO CORE',
    name: 'PHANTOM NITRO CORE',
    tag: 'APEX-02',
    rarity: 'UNLISTED',
    priceLabel: 'GHOST DROP // 002',
    desc: 'Unlisted twin-scroll spool core recovered after midnight Bayview runs. Boost telemetry: REDACTED.'
  },
  {
    id: 'mystery-03',
    slot: 'MYSTERY DROP #03',
    code: '??? // SIGNAL TAPE',
    name: 'WRAITH MASTER TAPE',
    tag: 'WRAITH-03',
    rarity: 'SECRET',
    priceLabel: 'GHOST DROP // 003',
    desc: 'Analog cassette carrying forbidden Rockport & Khandestine telemetry coordinates.'
  }
];

var TEST_OWNER_EMAIL = 'wotanrace@gmail.com';

var ALLOWED_ORIGINS = [
  'https://www.wotanrace.org',
  'https://wotanrace.github.io',
  'http://127.0.0.1:8844',
  'http://localhost:8844'
];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function safeText(v) {
  var s = String(v || '');
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function nowIso() {
  return new Date().toISOString();
}

function getScriptProp(key, fallback) {
  var val = PropertiesService.getScriptProperties().getProperty(key);
  return val ? String(val).trim() : (fallback || '');
}

function ensureSheetHeaders(ss, tabName, headers) {
  var sh = ss.getSheetByName(tabName);
  if (!sh) {
    sh = ss.insertSheet(tabName);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  } else if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function getVaultSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('VAULT_SHEET_ID');
  var ss = null;
  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('Wotan Race - Vault Auth & Community');
    props.setProperty('VAULT_SHEET_ID', ss.getId());
    var def = ss.getSheets()[0];
    if (def && def.getName() !== 'Users') {
      def.setName('Users');
    }
  }
  ensureSheetHeaders(ss, 'Users', ['Email', 'Provider', 'ExternalId', 'Nickname', 'AvatarUrl', 'CreatedAt', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'Inventory', ['Email', 'ItemId', 'ItemName', 'ItemTag', 'AcquiredAt', 'Status']);
  ensureSheetHeaders(ss, 'Comments', ['CommentId', 'TargetId', 'Email', 'Nickname', 'Provider', 'AvatarUrl', 'Text', 'LikesCount', 'LikedByJson', 'CreatedAt']);
  ensureSheetHeaders(ss, 'PageLikes', ['TargetId', 'Email', 'Nickname', 'CreatedAt']);
  ensureSheetHeaders(ss, 'RaceLinks', ['EventKey', 'DriverNickname', 'AccountEmail', 'LinkedAt']);
  ensureSheetHeaders(ss, 'Sessions', ['SessionToken', 'Email', 'Provider', 'ExpiresAt', 'CreatedAt']);
  ensureSheetHeaders(ss, 'LeagueRounds', ['RoundId', 'Season', 'RoundNum', 'Title', 'KhanLocation', 'TotalParticipants', 'RaceDate', 'Status', 'Format', 'Notes', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'LeagueResults', ['ResultId', 'RoundId', 'Position', 'DriverNick', 'TeamOrClan', 'PrimaryCar', 'Points', 'BonusPoints', 'TotalPoints', 'Status', 'Notes', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'InfamousBooks', ['EntryId', 'BookKey', 'ChapterNum', 'Title', 'DriverNick', 'Vehicle', 'RecordStat', 'Story', 'Season', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'UserAvatars', ['Email', 'Sex', 'Ethnicity', 'Hair', 'CountryName', 'CountryCode', 'Car1', 'Car2', 'ConfigJson', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'ParallaxRig', ['ProfileKey', 'ConfigJson', 'UpdatedAt', 'UpdatedBy']);

  seedTestOwnerAccount(ss);
  return ss;
}

function seedTestOwnerAccount(ss) {
  var usersSh = ss.getSheetByName('Users');
  var invSh = ss.getSheetByName('Inventory');
  var uLast = usersSh.getLastRow();
  var hasOwner = false;
  if (uLast >= 2) {
    var uEmails = usersSh.getRange(2, 1, uLast - 1, 1).getDisplayValues();
    for (var i = 0; i < uEmails.length; i++) {
      if (String(uEmails[i][0] || '').trim().toLowerCase() === TEST_OWNER_EMAIL) {
        hasOwner = true;
        break;
      }
    }
  }
  if (!hasOwner) {
    usersSh.appendRow([TEST_OWNER_EMAIL, 'seed', 'owner-wotanrace', '', '', nowIso(), nowIso()]);
  }

  var ownedMap = {};
  var iLast = invSh.getLastRow();
  if (iLast >= 2) {
    var invRows = invSh.getRange(2, 1, iLast - 1, 2).getDisplayValues();
    for (var j = 0; j < invRows.length; j++) {
      if (String(invRows[j][0] || '').trim().toLowerCase() === TEST_OWNER_EMAIL) {
        ownedMap[String(invRows[j][1] || '').trim()] = true;
      }
    }
  }

  for (var k = 0; k < MYSTERY_SHOP_ITEMS.length; k++) {
    var item = MYSTERY_SHOP_ITEMS[k];
    if (!ownedMap[item.id]) {
      invSh.appendRow([TEST_OWNER_EMAIL, item.id, item.name, item.tag, nowIso(), 'EQUIPPED']);
    }
  }
}

function findUserRow(ss, email) {
  var sh = ss.getSheetByName('Users');
  var last = sh.getLastRow();
  var target = String(email || '').trim().toLowerCase();
  if (!target || last < 2) return null;
  var rows = sh.getRange(2, 1, last - 1, 7).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toLowerCase() === target) {
      return {
        rowNum: 2 + i,
        email: target,
        provider: String(rows[i][1] || '').trim(),
        externalId: String(rows[i][2] || '').trim(),
        nickname: String(rows[i][3] || '').trim(),
        avatarUrl: String(rows[i][4] || '').trim(),
        createdAt: String(rows[i][5] || '').trim(),
        updatedAt: String(rows[i][6] || '').trim()
      };
    }
  }
  return null;
}

function upsertOAuthUser(ss, email, provider, externalId, avatarUrl) {
  var sh = ss.getSheetByName('Users');
  var cleanEmail = String(email || '').trim().toLowerCase();
  var existing = findUserRow(ss, cleanEmail);
  if (existing) {
    if (avatarUrl && !existing.avatarUrl) {
      sh.getRange(existing.rowNum, 5).setValue(avatarUrl);
      existing.avatarUrl = avatarUrl;
    }
    sh.getRange(existing.rowNum, 2).setValue(provider);
    sh.getRange(existing.rowNum, 7).setValue(nowIso());
    existing.provider = provider;
    return existing;
  }
  var ts = nowIso();
  sh.appendRow([cleanEmail, provider, String(externalId || ''), '', String(avatarUrl || ''), ts, ts]);
  return {
    rowNum: sh.getLastRow(),
    email: cleanEmail,
    provider: provider,
    externalId: String(externalId || ''),
    nickname: '',
    avatarUrl: String(avatarUrl || ''),
    createdAt: ts,
    updatedAt: ts
  };
}

function createSessionToken(ss, email, provider) {
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var expiresMs = Date.now() + (14 * 24 * 60 * 60 * 1000);
  var sh = ss.getSheetByName('Sessions');
  sh.appendRow([token, String(email || '').toLowerCase(), provider, String(expiresMs), nowIso()]);
  return token;
}

function resolveSession(ss, token) {
  var clean = String(token || '').trim();
  if (!clean) return null;
  var sh = ss.getSheetByName('Sessions');
  var last = sh.getLastRow();
  if (last < 2) return null;
  var rows = sh.getRange(2, 1, last - 1, 4).getDisplayValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0] || '').trim() === clean) {
      var exp = Number(rows[i][3] || '0');
      if (exp && Date.now() > exp) return null;
      var email = String(rows[i][1] || '').trim().toLowerCase();
      var user = findUserRow(ss, email);
      if (!user) return null;
      return user;
    }
  }
  return null;
}

function getUserInventory(ss, email) {
  var target = String(email || '').trim().toLowerCase();
  if (!target) return [];
  var sh = ss.getSheetByName('Inventory');
  var last = sh.getLastRow();
  if (last < 2) return [];
  var rows = sh.getRange(2, 1, last - 1, 6).getDisplayValues();
  var items = [];
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toLowerCase() === target) {
      var itemId = String(rows[i][1] || '').trim();
      var meta = null;
      for (var k = 0; k < MYSTERY_SHOP_ITEMS.length; k++) {
        if (MYSTERY_SHOP_ITEMS[k].id === itemId) {
          meta = MYSTERY_SHOP_ITEMS[k];
          break;
        }
      }
      items.push({
        itemId: itemId,
        name: String(rows[i][2] || (meta ? meta.name : itemId)).trim(),
        tag: String(rows[i][3] || (meta ? meta.tag : '')).trim(),
        acquiredAt: String(rows[i][4] || '').trim(),
        status: String(rows[i][5] || 'EQUIPPED').trim(),
        meta: meta
      });
    }
  }
  return items;
}

function getAllInventoriesMap(ss) {
  var sh = ss.getSheetByName('Inventory');
  var last = sh.getLastRow();
  var map = {};
  if (last < 2) return map;
  var rows = sh.getRange(2, 1, last - 1, 4).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var em = String(rows[i][0] || '').trim().toLowerCase();
    if (!em) continue;
    if (!map[em]) map[em] = [];
    map[em].push(String(rows[i][3] || rows[i][1] || '').trim());
  }
  return map;
}

function computeEloFromPoints(points) {
  if (points >= 10) return { rank: '#GOAT', points: points };
  if (points >= 6) return { rank: 'BLACKLIST', points: points };
  if (points >= 3) return { rank: 'OUTLAW', points: points };
  if (points >= 1) return { rank: 'STREET', points: points };
  return { rank: 'ROOKIE', points: points };
}

function getAllUserLikePointsMap(ss) {
  var points = {};
  var plSh = ss.getSheetByName('PageLikes');
  var plLast = plSh.getLastRow();
  if (plLast >= 2) {
    var plRows = plSh.getRange(2, 1, plLast - 1, 2).getDisplayValues();
    for (var i = 0; i < plRows.length; i++) {
      var em = String(plRows[i][1] || '').trim().toLowerCase();
      if (em) points[em] = (points[em] || 0) + 1;
    }
  }
  var cSh = ss.getSheetByName('Comments');
  var cLast = cSh.getLastRow();
  if (cLast >= 2) {
    var cRows = cSh.getRange(2, 3, cLast - 1, 7).getDisplayValues();
    for (var j = 0; j < cRows.length; j++) {
      var author = String(cRows[j][0] || '').trim().toLowerCase();
      var likes = Number(cRows[j][5] || '0');
      if (author && likes > 0) points[author] = (points[author] || 0) + likes;
    }
  }
  return points;
}

function isAdminUser(user) {
  return Boolean(user && String(user.email || '').trim().toLowerCase() === TEST_OWNER_EMAIL);
}

function getDefaultAvatarConfig() {
  return {
    sex: 'male',
    ethnicity: 'caucasian',
    hair: 'short',
    skinShift: 0,
    countryName: 'Brazil',
    countryCode: 'br',
    applyFlag: true,
    car1: 'Nissan Skyline GT-R R34',
    car1Tint: '#1652c8',
    car1TintStrength: 85,
    car2: 'Honda Civic Si',
    car2Tint: '#ff6b00',
    car2TintStrength: 85
  };
}

function parseUserAvatarRow_(row) {
  var def = getDefaultAvatarConfig();
  var rawJson = String(row[8] || '').trim();
  if (rawJson) {
    try {
      var parsed = JSON.parse(rawJson);
      for (var k in parsed) {
        if (Object.prototype.hasOwnProperty.call(parsed, k)) def[k] = parsed[k];
      }
      return def;
    } catch (e) {}
  }
  if (row[1]) def.sex = String(row[1]).trim();
  if (row[2]) def.ethnicity = String(row[2]).trim();
  if (row[3]) def.hair = String(row[3]).trim();
  if (row[4]) def.countryName = String(row[4]).trim();
  if (row[5]) def.countryCode = String(row[5]).trim();
  if (row[6]) def.car1 = String(row[6]).trim();
  if (row[7]) def.car2 = String(row[7]).trim();
  return def;
}

function getUserAvatarConfig(ss, email) {
  var target = String(email || '').trim().toLowerCase();
  var def = getDefaultAvatarConfig();
  if (!target) return def;
  var sh = ss.getSheetByName('UserAvatars');
  if (!sh || sh.getLastRow() < 2) return def;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 10).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toLowerCase() === target) {
      return parseUserAvatarRow_(rows[i]);
    }
  }
  return def;
}

function getAllUserAvatarsMap(ss) {
  var map = {};
  var sh = ss.getSheetByName('UserAvatars');
  if (!sh || sh.getLastRow() < 2) return map;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 10).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var em = String(rows[i][0] || '').trim().toLowerCase();
    if (!em) continue;
    map[em] = parseUserAvatarRow_(rows[i]);
  }
  return map;
}

function getAllUsersLookupMaps(ss) {
  var byEmail = {};
  var byNick = {};
  var sh = ss.getSheetByName('Users');
  if (!sh || sh.getLastRow() < 2) return { byEmail: byEmail, byNick: byNick };
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 7).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var em = String(rows[i][0] || '').trim().toLowerCase();
    if (!em) continue;
    var nick = String(rows[i][3] || '').trim();
    var avatarUrl = String(rows[i][4] || '').trim();
    var u = { email: em, nickname: nick, avatarUrl: avatarUrl };
    byEmail[em] = u;
    if (nick && nick.toLowerCase() !== em) {
      byNick[nick.toLowerCase()] = u;
    }
  }
  return { byEmail: byEmail, byNick: byNick };
}

function getAllRaceLinksMaps(vault) {
  var byEvent = {};
  var anyByNick = {};
  var sh = vault.getSheetByName('RaceLinks');
  var last = sh ? sh.getLastRow() : 1;
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 3).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var ev = String(rows[i][0] || '').trim();
      var nickLower = String(rows[i][1] || '').trim().toLowerCase();
      var em = String(rows[i][2] || '').trim().toLowerCase();
      if (!nickLower || !em) continue;
      if (ev) {
        if (!byEvent[ev]) byEvent[ev] = {};
        byEvent[ev][nickLower] = em;
      }
      if (!anyByNick[nickLower]) anyByNick[nickLower] = em;
    }
  }
  return { byEvent: byEvent, anyByNick: anyByNick };
}

function buildPilotVisualMeta_(opts) {
  var nickLower = String(opts.nick || '').trim().toLowerCase();
  var resolvedEmail = String(opts.linkedEmail || '').trim().toLowerCase();
  if (!resolvedEmail && nickLower && opts.usersMaps && opts.usersMaps.byNick[nickLower]) {
    resolvedEmail = opts.usersMaps.byNick[nickLower].email;
  }
  var userObj = (resolvedEmail && opts.usersMaps && opts.usersMaps.byEmail[resolvedEmail]) ? opts.usersMaps.byEmail[resolvedEmail] : null;
  var savedCfg = (resolvedEmail && opts.avatarsMap && opts.avatarsMap[resolvedEmail]) ? opts.avatarsMap[resolvedEmail] : null;
  var avatarCfg;
  if (savedCfg) {
    avatarCfg = JSON.parse(JSON.stringify(savedCfg));
    if (!avatarCfg.car1 && opts.primaryCar && ALLOWED_CARS.indexOf(opts.primaryCar) !== -1) avatarCfg.car1 = opts.primaryCar;
    if (!avatarCfg.car2 && opts.backupCar && ALLOWED_CARS.indexOf(opts.backupCar) !== -1) avatarCfg.car2 = opts.backupCar;
    if (!avatarCfg.countryName && opts.nationality) {
      avatarCfg.countryName = opts.nationality;
      avatarCfg.countryCode = '';
    }
  } else {
    avatarCfg = getDefaultAvatarConfig();
    if (opts.primaryCar && ALLOWED_CARS.indexOf(opts.primaryCar) !== -1) avatarCfg.car1 = opts.primaryCar;
    if (opts.backupCar && ALLOWED_CARS.indexOf(opts.backupCar) !== -1) avatarCfg.car2 = opts.backupCar;
    if (opts.nationality) {
      avatarCfg.countryName = opts.nationality;
      avatarCfg.countryCode = '';
    }
  }
  var elo = resolvedEmail && opts.pointsMap ? computeEloFromPoints(opts.pointsMap[resolvedEmail] || 0) : null;
  return {
    linkedAccount: Boolean(resolvedEmail),
    avatarUrl: userObj ? userObj.avatarUrl : '',
    avatarConfig: avatarCfg,
    hasCustomAvatar: Boolean(savedCfg),
    eloRank: elo ? elo.rank : '',
    itemTags: resolvedEmail && opts.invMap ? (opts.invMap[resolvedEmail] || []) : []
  };
}

function getParallaxRigConfig(ss) {
  var sh = ss.getSheetByName('ParallaxRig');
  if (!sh || sh.getLastRow() < 2) return null;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getDisplayValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0] || '').trim() === 'default') {
      try {
        return JSON.parse(String(rows[i][1] || '{}'));
      } catch (e) {
        return null;
      }
    }
  }
  return null;
}

function buildUserPayload(ss, user) {
  if (!user) return null;
  var pointsMap = getAllUserLikePointsMap(ss);
  var pts = pointsMap[user.email] || 0;
  var elo = computeEloFromPoints(pts);
  var inv = getUserInventory(ss, user.email);
  return {
    email: user.email,
    provider: user.provider,
    nickname: user.nickname,
    needsNickname: !user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase(),
    avatarUrl: user.avatarUrl,
    eloRank: elo.rank,
    eloPoints: elo.points,
    inventory: inv,
    avatarConfig: getUserAvatarConfig(ss, user.email),
    isAdmin: isAdminUser(user)
  };
}

function getCommunityPayload(ss, targetId, currentUser) {
  var target = String(targetId || 'wotan-portal').trim().slice(0, 60);
  var plSh = ss.getSheetByName('PageLikes');
  var plLast = plSh.getLastRow();
  var pageLikes = 0;
  var userLikedPage = false;
  var viewerEmail = currentUser ? currentUser.email : '';

  if (plLast >= 2) {
    var plRows = plSh.getRange(2, 1, plLast - 1, 2).getDisplayValues();
    for (var i = 0; i < plRows.length; i++) {
      if (String(plRows[i][0] || '').trim() === target) {
        pageLikes++;
        if (viewerEmail && String(plRows[i][1] || '').trim().toLowerCase() === viewerEmail) {
          userLikedPage = true;
        }
      }
    }
  }

  var cSh = ss.getSheetByName('Comments');
  var cLast = cSh.getLastRow();
  var comments = [];
  var pointsMap = getAllUserLikePointsMap(ss);
  var invMap = getAllInventoriesMap(ss);

  if (cLast >= 2) {
    var cRows = cSh.getRange(2, 1, cLast - 1, 10).getDisplayValues();
    for (var j = cRows.length - 1; j >= 0; j--) {
      var r = cRows[j];
      if (String(r[1] || '').trim() !== target) continue;
      var authorEmail = String(r[2] || '').trim().toLowerCase();
      var likedBy = [];
      try { likedBy = JSON.parse(String(r[8] || '[]')); } catch (e) { likedBy = []; }
      var userLikedComment = viewerEmail ? likedBy.indexOf(viewerEmail) !== -1 : false;
      var elo = computeEloFromPoints(pointsMap[authorEmail] || 0);
      comments.push({
        id: String(r[0] || '').trim(),
        targetId: target,
        nickname: String(r[3] || '').trim(),
        provider: String(r[4] || '').trim(),
        avatarUrl: String(r[5] || '').trim(),
        text: String(r[6] || '').trim(),
        likesCount: likedBy.length,
        userLiked: userLikedComment,
        eloRank: elo.rank,
        eloPoints: elo.points,
        itemTags: invMap[authorEmail] || [],
        createdAt: String(r[9] || '').trim()
      });
    }
  }

  return {
    ok: true,
    targetId: target,
    pageLikes: pageLikes,
    userLiked: userLikedPage,
    commentsCount: comments.length,
    comments: comments
  };
}

function getEntriesPayload(eventKey) {
  var cfg = SHEETS_CONFIG[eventKey];
  if (!cfg) {
    return { ok: false, error: 'Unknown event: ' + eventKey };
  }
  var ss = getEventSpreadsheet(eventKey);
  var sheet = ss.getSheetByName('Entries');
  if (!sheet) {
    return { ok: false, error: 'Entries tab not found' };
  }

  var vault = getVaultSpreadsheet();
  var linksMaps = getAllRaceLinksMaps(vault);
  var linkedMap = linksMaps.byEvent[eventKey] || {};
  var usersMaps = getAllUsersLookupMaps(vault);
  var avatarsMap = getAllUserAvatarsMap(vault);
  var pointsMap = getAllUserLikePointsMap(vault);
  var invMap = getAllInventoriesMap(vault);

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
      var primaryCar = String(r[3] || '').trim();
      var backupCar = String(r[4] || '').trim();
      var nickLower = nick.toLowerCase();
      var linkedEmail = linkedMap[nickLower] || linksMaps.anyByNick[nickLower] || '';
      var vis = buildPilotVisualMeta_({
        linkedEmail: linkedEmail,
        nick: nick,
        primaryCar: primaryCar,
        backupCar: backupCar,
        nationality: nat,
        usersMaps: usersMaps,
        avatarsMap: avatarsMap,
        pointsMap: pointsMap,
        invMap: invMap
      });
      entries.push({
        nickname: nick,
        discord: String(r[1] || '').trim(),
        nationality: nat,
        primaryCar: primaryCar,
        backupCar: backupCar,
        bestUtc: String(r[5] || '').trim(),
        linkedAccount: vis.linkedAccount,
        eloRank: vis.eloRank,
        avatarUrl: vis.avatarUrl,
        avatarConfig: vis.avatarConfig,
        hasCustomAvatar: vis.hasCustomAvatar,
        itemTags: vis.itemTags
      });
    }
  }

  return {
    ok: true,
    event: eventKey,
    eventName: cfg.name,
    totalDrivers: entries.length,
    uniqueNationalities: Object.keys(nationalities).length,
    parallaxRig: getParallaxRigConfig(vault),
    entries: entries
  };
}

function cacheOAuthPollResult(pollId, payload) {
  if (!pollId) return;
  var serialized = JSON.stringify(payload);
  var cache = CacheService.getScriptCache();
  cache.put('oauth_auth_' + pollId, serialized, 180);
  cache.put('gh_auth_' + pollId, serialized, 180);
}

function issueOAuthSessionPayload(email, provider, externalId, avatarUrl, pollId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(12000);
  var payload;
  try {
    var vault = getVaultSpreadsheet();
    var user = upsertOAuthUser(vault, email, provider, externalId, avatarUrl);
    var sessionToken = createSessionToken(vault, user.email, provider);
    payload = {
      ok: true,
      sessionToken: sessionToken,
      user: buildUserPayload(vault, user)
    };
  } finally {
    lock.releaseLock();
  }
  cacheOAuthPollResult(pollId, payload);
  return payload;
}

function renderOAuthPopupResponse(origin, pollId, payload) {
  if (ALLOWED_ORIGINS.indexOf(origin) === -1) {
    origin = 'https://www.wotanrace.org';
  }
  cacheOAuthPollResult(pollId, payload);
  var safeOrigin = JSON.stringify(origin);
  var safePayload = JSON.stringify(payload);
  var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Wotan Race Auth</title></head>'
    + '<body style="background:#050507;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;">'
    + '<div style="border:1.5px solid #e10600;border-radius:14px;padding:24px;background:#121216;max-width:360px;">'
    + '<h2 style="margin:0 0 10px;color:#ff2430;">WOTAN RACE AUTH</h2>'
    + '<p style="margin:0 0 14px;color:#d4d8e2;font-size:14px;">' + (payload.ok ? 'Authenticated cleanly. Returning to wotanrace.org...' : 'Authentication error: ' + payload.error) + '</p>'
    + '<button onclick="window.close()" style="padding:10px 18px;border-radius:999px;border:1px solid #ff2430;background:#e10600;color:#fff;font-weight:700;cursor:pointer;">CLOSE WINDOW</button>'
    + '</div>'
    + '<script>try{var op=window.opener||(window.top&&window.top.opener);if(op){op.postMessage({type:"wotan_auth_result",payload:' + safePayload + '},' + safeOrigin + ');setTimeout(function(){try{window.top.close();}catch(e){window.close();}},450);}}catch(e){}</script>'
    + '</body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle('Wotan Race Auth')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function exchangeGoogleOAuthCode(code, redirectUri, pollId) {
  try {
    var clientId = getScriptProp('GOOGLE_CLIENT_ID', '');
    var clientSecret = getScriptProp('GOOGLE_CLIENT_SECRET', '');
    if (!clientId || !clientSecret) {
      throw new Error('Google OAuth client not configured in ScriptProperties.');
    }
    var redir = String(redirectUri || '').trim();
    if (!redir) {
      try { redir = ScriptApp.getService().getUrl() || ''; } catch (e) {}
    }

    var tokenRes = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
      method: 'post',
      payload: {
        code: code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redir,
        grant_type: 'authorization_code'
      },
      muteHttpExceptions: true
    });
    var tokenJson = JSON.parse(tokenRes.getContentText() || '{}');
    if (!tokenJson.access_token) {
      throw new Error(tokenJson.error_description || tokenJson.error || 'No access token returned by Google.');
    }

    var userRes = UrlFetchApp.fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: 'Bearer ' + tokenJson.access_token },
      muteHttpExceptions: true
    });
    var gUser = JSON.parse(userRes.getContentText() || '{}');
    var email = String(gUser.email || '').trim().toLowerCase();
    if (!email || gUser.email_verified === false) {
      throw new Error('Google account email missing or unverified.');
    }

    return issueOAuthSessionPayload(email, 'google', String(gUser.sub || ''), gUser.picture || '', pollId);
  } catch (err) {
    var fail = { ok: false, error: String(err) };
    cacheOAuthPollResult(pollId, fail);
    return fail;
  }
}

function exchangeGitHubOAuthCode(code, redirectUri, pollId) {
  try {
    var clientId = getScriptProp('GITHUB_CLIENT_ID', '');
    var clientSecret = getScriptProp('GITHUB_CLIENT_SECRET', '');
    if (!clientId || !clientSecret) {
      throw new Error('GitHub OAuth not configured in ScriptProperties.');
    }

    var redir = String(redirectUri || '').trim();
    if (!redir) {
      try { redir = ScriptApp.getService().getUrl() || ''; } catch (e) {}
    }
    var tokenPayload = {
      client_id: clientId,
      client_secret: clientSecret,
      code: code
    };
    if (redir) {
      tokenPayload.redirect_uri = redir;
    }
    var tokenRes = UrlFetchApp.fetch('https://github.com/login/oauth/access_token', {
      method: 'post',
      headers: { Accept: 'application/json' },
      payload: tokenPayload,
      muteHttpExceptions: true
    });
    var tokenJson = JSON.parse(tokenRes.getContentText() || '{}');
    if (!tokenJson.access_token) {
      throw new Error(tokenJson.error_description || 'No access token from GitHub.');
    }

    var ghHeaders = {
      Authorization: 'Bearer ' + tokenJson.access_token,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'WotanRacePortal'
    };
    var userRes = UrlFetchApp.fetch('https://api.github.com/user', { headers: ghHeaders, muteHttpExceptions: true });
    var ghUser = JSON.parse(userRes.getContentText() || '{}');

    var email = String(ghUser.email || '').trim().toLowerCase();
    if (!email) {
      var emailsRes = UrlFetchApp.fetch('https://api.github.com/user/emails', { headers: ghHeaders, muteHttpExceptions: true });
      var emailList = JSON.parse(emailsRes.getContentText() || '[]');
      if (Array.isArray(emailList)) {
        for (var i = 0; i < emailList.length; i++) {
          if (emailList[i].primary && emailList[i].verified) {
            email = String(emailList[i].email || '').trim().toLowerCase();
            break;
          }
        }
        if (!email) {
          for (var j = 0; j < emailList.length; j++) {
            if (emailList[j].verified) {
              email = String(emailList[j].email || '').trim().toLowerCase();
              break;
            }
          }
        }
      }
    }
    if (!email && ghUser.login) {
      email = String(ghUser.login).toLowerCase() + '@users.noreply.github.com';
    }

    return issueOAuthSessionPayload(email, 'github', String(ghUser.id || ghUser.login || ''), ghUser.avatar_url || '', pollId);
  } catch (err) {
    var fail = { ok: false, error: String(err) };
    cacheOAuthPollResult(pollId, fail);
    return fail;
  }
}

function handleGoogleOAuthCallback(code, rawState) {
  var stateParts = String(rawState || '').split('|');
  var origin = stateParts[0] || 'https://www.wotanrace.org';
  var pollId = stateParts[1] || '';
  var payload = exchangeGoogleOAuthCode(code, '', pollId);
  return renderOAuthPopupResponse(origin, pollId, payload);
}

function handleGitHubOAuthCallback(code, rawState) {
  var stateParts = String(rawState || '').split('|');
  var origin = stateParts[0] || 'https://www.wotanrace.org';
  var pollId = stateParts[1] || '';
  var payload = exchangeGitHubOAuthCode(code, '', pollId);
  return renderOAuthPopupResponse(origin, pollId, payload);
}

function handleOAuthCallbackPost(data) {
  var provider = String(data.provider || '').trim().toLowerCase();
  var code = String(data.code || '').trim();
  var rawState = String(data.state || '');
  var redirectUri = String(data.redirectUri || '').trim();
  if (!code || !rawState) {
    return jsonResponse({ ok: false, error: 'Missing OAuth code or state.' });
  }
  var parts = rawState.split('|');
  var pollId = parts.length >= 3 ? parts[2] : (parts[1] || '');
  if (provider === 'google' || rawState.indexOf('google|') === 0) {
    return jsonResponse(exchangeGoogleOAuthCode(code, redirectUri, pollId));
  }
  return jsonResponse(exchangeGitHubOAuthCode(code, redirectUri, pollId));
}

function getCommunityBatchStats(rawTargets) {
  var vault = getVaultSpreadsheet();
  var targets = String(rawTargets || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var stats = {};
  for (var i = 0; i < targets.length; i++) {
    stats[targets[i]] = { likes: 0, comments: 0 };
  }
  var plSh = vault.getSheetByName('PageLikes');
  var plLast = plSh.getLastRow();
  if (plLast >= 2) {
    var plRows = plSh.getRange(2, 1, plLast - 1, 1).getDisplayValues();
    for (var j = 0; j < plRows.length; j++) {
      var tid = String(plRows[j][0] || '').trim();
      if (stats[tid]) stats[tid].likes++;
    }
  }
  var cSh = vault.getSheetByName('Comments');
  var cLast = cSh.getLastRow();
  if (cLast >= 2) {
    var cRows = cSh.getRange(2, 2, cLast - 1, 1).getDisplayValues();
    for (var k = 0; k < cRows.length; k++) {
      var cid = String(cRows[k][0] || '').trim();
      if (stats[cid]) stats[cid].comments++;
    }
  }
  return { ok: true, stats: stats };
}

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    if (params.code && params.state) {
      var rawState = String(params.state || '');
      if (rawState.indexOf('google|') === 0) {
        return handleGoogleOAuthCallback(params.code, rawState.slice(7));
      }
      return handleGitHubOAuthCallback(params.code, rawState);
    }

    var action = String(params.action || '').trim();
    if (action === 'pollAuth') {
      var pollId = String(params.pollId || '').trim();
      var cache = CacheService.getScriptCache();
      var cached = pollId ? (cache.get('oauth_auth_' + pollId) || cache.get('gh_auth_' + pollId)) : null;
      if (!cached) return jsonResponse({ ok: false, pending: true });
      return jsonResponse(JSON.parse(cached));
    }

    if (action === 'communityStats') {
      return jsonResponse(getCommunityBatchStats(params.targets || ''));
    }

    if (action === 'community') {
      var vault = getVaultSpreadsheet();
      var user = resolveSession(vault, params.session || '');
      return jsonResponse(getCommunityPayload(vault, params.target || 'wotan-portal', user));
    }

    if (action === 'vault') {
      var v = getVaultSpreadsheet();
      var u = resolveSession(v, params.session || '');
      return jsonResponse({
        ok: true,
        user: buildUserPayload(v, u),
        parallaxRig: getParallaxRigConfig(v),
        shopItems: MYSTERY_SHOP_ITEMS,
        googleClientId: getScriptProp('GOOGLE_CLIENT_ID', ''),
        githubClientId: getScriptProp('GITHUB_CLIENT_ID', '')
      });
    }

    if (action === 'parallaxRig') {
      return jsonResponse({
        ok: true,
        parallaxRig: getParallaxRigConfig(getVaultSpreadsheet())
      });
    }

    if (action === 'userAvatar') {
      var uv = getVaultSpreadsheet();
      var targetUser = params.session ? resolveSession(uv, params.session) : null;
      var lookupEmail = targetUser ? targetUser.email : String(params.email || '').trim().toLowerCase();
      return jsonResponse({
        ok: true,
        email: lookupEmail,
        avatarConfig: getUserAvatarConfig(uv, lookupEmail)
      });
    }

    if (action === 'leagueData') {
      return jsonResponse(getLeagueDataPayload(getVaultSpreadsheet()));
    }

    if (action === 'infamousBook') {
      return jsonResponse(getInfamousBooksPayload(getVaultSpreadsheet(), params.book || 'all'));
    }

    var eventKey = String(params.event || 'bayview').trim();
    return jsonResponse(getEntriesPayload(eventKey));
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function handleGoogleLoginPost(data) {
  var idToken = String(data.idToken || '').trim();
  if (!idToken) {
    return jsonResponse({ ok: false, error: 'Missing Google ID token.' });
  }
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  var info = JSON.parse(res.getContentText() || '{}');
  if (!info || !info.email || info.email_verified === 'false') {
    return jsonResponse({ ok: false, error: 'Invalid or unverified Google token.' });
  }
  var expectedAud = getScriptProp('GOOGLE_CLIENT_ID', '');
  if (expectedAud && info.aud !== expectedAud) {
    return jsonResponse({ ok: false, error: 'Google token audience mismatch.' });
  }

  var vault = getVaultSpreadsheet();
  var user = upsertOAuthUser(vault, info.email, 'google', info.sub || '', info.picture || '');
  var sessionToken = createSessionToken(vault, user.email, 'google');
  return jsonResponse({
    ok: true,
    sessionToken: sessionToken,
    user: buildUserPayload(vault, user)
  });
}

function computeSha256Hex(input) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(input || ''), Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < raw.length; i++) {
    var b = raw[i];
    if (b < 0) b += 256;
    var h = b.toString(16);
    if (h.length === 1) h = '0' + h;
    hex += h;
  }
  return hex;
}

function hashPassword(password) {
  var salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  return salt + ':' + computeSha256Hex(salt + ':' + String(password || ''));
}

function verifyPassword(stored, password) {
  var parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  return computeSha256Hex(parts[0] + ':' + String(password || '')) === parts[1];
}

function validateAndCheckNickname(vault, rawNick, ownerEmail) {
  var nick = String(rawNick || '').trim().slice(0, 30);
  if (nick.length < 2) {
    return { ok: false, error: 'Nickname must have at least 2 characters.' };
  }
  if (nick.indexOf('@') !== -1 || nick.toLowerCase() === String(ownerEmail || '').toLowerCase()) {
    return { ok: false, error: 'Nickname must be different from your email (no @ allowed).' };
  }
  var sh = vault.getSheetByName('Users');
  var last = sh.getLastRow();
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 4).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var em = String(rows[i][0] || '').trim().toLowerCase();
      var existingNick = String(rows[i][3] || '').trim().toLowerCase();
      if (existingNick && existingNick === nick.toLowerCase() && em !== String(ownerEmail || '').toLowerCase()) {
        return { ok: false, error: 'Nickname already taken by another driver.' };
      }
    }
  }
  return { ok: true, nickname: nick };
}

function handleEmailRegisterPost(data) {
  var email = String(data.email || '').trim().toLowerCase().slice(0, 100);
  var password = String(data.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ ok: false, error: 'Enter a valid email address.' });
  }
  if (password.length < 6) {
    return jsonResponse({ ok: false, error: 'Password must have at least 6 characters.' });
  }

  var vault = getVaultSpreadsheet();
  var nickCheck = validateAndCheckNickname(vault, data.nickname, email);
  if (!nickCheck.ok) {
    return jsonResponse({ ok: false, error: nickCheck.error });
  }

  var existing = findUserRow(vault, email);
  if (existing && existing.provider !== 'seed') {
    return jsonResponse({ ok: false, error: 'This email is already registered. Switch to SIGN IN or use Google/GitHub.' });
  }

  var sh = vault.getSheetByName('Users');
  var passHash = hashPassword(password);
  var ts = nowIso();
  var user;
  if (existing && existing.provider === 'seed') {
    sh.getRange(existing.rowNum, 2).setValue('email');
    sh.getRange(existing.rowNum, 3).setValue(passHash);
    sh.getRange(existing.rowNum, 4).setValue(safeText(nickCheck.nickname));
    sh.getRange(existing.rowNum, 7).setValue(ts);
    existing.provider = 'email';
    existing.externalId = passHash;
    existing.nickname = nickCheck.nickname;
    user = existing;
  } else {
    sh.appendRow([email, 'email', passHash, safeText(nickCheck.nickname), '', ts, ts]);
    user = findUserRow(vault, email);
  }

  var sessionToken = createSessionToken(vault, user.email, 'email');
  return jsonResponse({
    ok: true,
    sessionToken: sessionToken,
    user: buildUserPayload(vault, user)
  });
}

function handleEmailLoginPost(data) {
  var email = String(data.email || '').trim().toLowerCase().slice(0, 100);
  var password = String(data.password || '');
  if (!email || !password) {
    return jsonResponse({ ok: false, error: 'Enter both email and password.' });
  }

  var vault = getVaultSpreadsheet();
  var user = findUserRow(vault, email);
  if (!user) {
    return jsonResponse({ ok: false, error: 'Account not found. Switch to REGISTER ACCOUNT to create one.' });
  }
  if (user.provider !== 'email') {
    if (user.provider === 'seed') {
      return jsonResponse({ ok: false, error: 'Seeded Vault account has no password yet. Use REGISTER ACCOUNT with this email to set your password & nickname, or log in via Google/GitHub.' });
    }
    return jsonResponse({ ok: false, error: 'This email uses ' + user.provider.toUpperCase() + ' OAuth sign-in.' });
  }
  if (!verifyPassword(user.externalId, password)) {
    return jsonResponse({ ok: false, error: 'Incorrect email or password.' });
  }

  var sessionToken = createSessionToken(vault, user.email, 'email');
  return jsonResponse({
    ok: true,
    sessionToken: sessionToken,
    user: buildUserPayload(vault, user)
  });
}

function handleSetNicknamePost(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, error: 'Please sign in first.' });

  var nickCheck = validateAndCheckNickname(vault, data.nickname, user.email);
  if (!nickCheck.ok) {
    return jsonResponse({ ok: false, error: nickCheck.error });
  }

  var sh = vault.getSheetByName('Users');
  sh.getRange(user.rowNum, 4).setValue(safeText(nickCheck.nickname));
  sh.getRange(user.rowNum, 7).setValue(nowIso());
  user.nickname = nickCheck.nickname;

  return jsonResponse({
    ok: true,
    user: buildUserPayload(vault, user)
  });
}

function handleToggleLikePost(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  }

  var target = String(data.targetId || 'wotan-portal').trim().slice(0, 60);
  var sh = vault.getSheetByName('PageLikes');
  var last = sh.getLastRow();
  var foundRow = -1;
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 2).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === target && String(rows[i][1] || '').trim().toLowerCase() === user.email) {
        foundRow = 2 + i;
        break;
      }
    }
  }
  if (foundRow !== -1) {
    sh.deleteRow(foundRow);
  } else {
    sh.appendRow([target, user.email, safeText(user.nickname), nowIso()]);
  }

  var comm = getCommunityPayload(vault, target, user);
  comm.user = buildUserPayload(vault, user);
  return jsonResponse(comm);
}

function handlePostComment(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  }

  var target = String(data.targetId || 'wotan-portal').trim().slice(0, 60);
  var text = String(data.text || '').trim().slice(0, 500);
  if (!text) return jsonResponse({ ok: false, error: 'Write a comment before clicking SEND.' });

  var cSh = vault.getSheetByName('Comments');
  var cid = 'c_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  cSh.appendRow([
    cid,
    target,
    user.email,
    safeText(user.nickname),
    user.provider,
    user.avatarUrl || '',
    safeText(text),
    '0',
    '[]',
    nowIso()
  ]);

  var comm = getCommunityPayload(vault, target, user);
  comm.user = buildUserPayload(vault, user);
  return jsonResponse(comm);
}

function handleToggleCommentLike(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  }

  var cid = String(data.commentId || '').trim();
  var target = String(data.targetId || 'wotan-portal').trim();
  var cSh = vault.getSheetByName('Comments');
  var last = cSh.getLastRow();
  if (last >= 2) {
    var rows = cSh.getRange(2, 1, last - 1, 9).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === cid) {
        var likedBy = [];
        try { likedBy = JSON.parse(String(rows[i][8] || '[]')); } catch (e) { likedBy = []; }
        var idx = likedBy.indexOf(user.email);
        if (idx === -1) likedBy.push(user.email);
        else likedBy.splice(idx, 1);
        cSh.getRange(2 + i, 8, 1, 2).setValues([[String(likedBy.length), JSON.stringify(likedBy)]]);
        target = String(rows[i][1] || target).trim();
        break;
      }
    }
  }
  var comm = getCommunityPayload(vault, target, user);
  comm.user = buildUserPayload(vault, user);
  return jsonResponse(comm);
}

function handleClaimItemPost(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  }

  var itemId = String(data.itemId || '').trim();
  var meta = null;
  for (var i = 0; i < MYSTERY_SHOP_ITEMS.length; i++) {
    if (MYSTERY_SHOP_ITEMS[i].id === itemId) {
      meta = MYSTERY_SHOP_ITEMS[i];
      break;
    }
  }
  if (!meta) return jsonResponse({ ok: false, error: 'Mystery item not found in Ghost Shop.' });

  var invSh = vault.getSheetByName('Inventory');
  var last = invSh.getLastRow();
  var existingRow = -1;
  if (last >= 2) {
    var rows = invSh.getRange(2, 1, last - 1, 6).getDisplayValues();
    for (var j = 0; j < rows.length; j++) {
      if (String(rows[j][0] || '').trim().toLowerCase() === user.email && String(rows[j][1] || '').trim() === itemId) {
        existingRow = 2 + j;
        break;
      }
    }
  }

  if (existingRow === -1) {
    invSh.appendRow([user.email, meta.id, meta.name, meta.tag, nowIso(), 'EQUIPPED']);
  } else {
    var cur = String(invSh.getRange(existingRow, 6).getDisplayValue() || 'EQUIPPED');
    invSh.getRange(existingRow, 6).setValue(cur === 'EQUIPPED' ? 'STORED' : 'EQUIPPED');
  }

  return jsonResponse({
    ok: true,
    user: buildUserPayload(vault, user),
    shopItems: MYSTERY_SHOP_ITEMS
  });
}

function requireAdminUser(vault, sessionToken) {
  var user = resolveSession(vault, sessionToken);
  if (!user) {
    return { ok: false, response: jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' }) };
  }
  if (!isAdminUser(user)) {
    return {
      ok: false,
      response: jsonResponse({
        ok: false,
        adminRequired: true,
        error: 'Access denied. Only owner account ' + TEST_OWNER_EMAIL + ' can perform race & book administration.'
      })
    };
  }
  return { ok: true, user: user };
}

function getLeagueDataPayload(vault) {
  var rSh = vault.getSheetByName('LeagueRounds');
  var rLast = rSh ? rSh.getLastRow() : 1;
  var rounds = [];
  var roundMap = {};

  if (rLast >= 2) {
    var rRows = rSh.getRange(2, 1, rLast - 1, 12).getDisplayValues();
    for (var i = 0; i < rRows.length; i++) {
      var r = rRows[i];
      var rid = String(r[0] || '').trim();
      if (!rid) continue;
      var roundObj = {
        roundId: rid,
        season: String(r[1] || 'SEASON 2027').trim(),
        roundNum: Number(r[2] || (i + 1)) || (i + 1),
        title: String(r[3] || '').trim(),
        khanLocation: String(r[4] || '').trim(),
        totalParticipants: Number(r[5] || 0) || 0,
        raceDate: String(r[6] || '').trim(),
        status: String(r[7] || 'SCHEDULED').trim().toUpperCase(),
        format: String(r[8] || 'POINTS // KHAN').trim(),
        notes: String(r[9] || '').trim(),
        updatedAt: String(r[10] || '').trim(),
        updatedBy: String(r[11] || '').trim()
      };
      rounds.push(roundObj);
      roundMap[rid] = roundObj;
    }
  }

  rounds.sort(function (a, b) {
    if (a.roundNum !== b.roundNum) return a.roundNum - b.roundNum;
    return String(a.roundId).localeCompare(String(b.roundId));
  });

  var resSh = vault.getSheetByName('LeagueResults');
  var resLast = resSh ? resSh.getLastRow() : 1;
  var results = [];
  var driverMap = {};

  var linksMaps = getAllRaceLinksMaps(vault);
  var khanLinks = linksMaps.byEvent.league2027 || {};
  var usersMaps = getAllUsersLookupMaps(vault);
  var avatarsMap = getAllUserAvatarsMap(vault);
  var pointsMap = getAllUserLikePointsMap(vault);
  var invMap = getAllInventoriesMap(vault);
  var khanEntriesByNick = {};
  try {
    var lss = getEventSpreadsheet('league2027');
    var lEntSh = lss ? lss.getSheetByName('Entries') : null;
    if (lEntSh && lEntSh.getLastRow() >= 7) {
      var eVals = lEntSh.getRange(7, 2, lEntSh.getLastRow() - 6, 5).getDisplayValues();
      for (var ei = 0; ei < eVals.length; ei++) {
        var eNick = String(eVals[ei][0] || '').trim();
        if (!eNick) continue;
        khanEntriesByNick[eNick.toLowerCase()] = {
          nationality: String(eVals[ei][2] || '').trim(),
          primaryCar: String(eVals[ei][3] || '').trim(),
          backupCar: String(eVals[ei][4] || '').trim()
        };
      }
    }
  } catch (e) {}

  function attachLeagueVisuals(nick, primaryCar) {
    var nl = String(nick || '').trim().toLowerCase();
    var regMeta = khanEntriesByNick[nl] || {};
    var linkedEmail = khanLinks[nl] || linksMaps.anyByNick[nl] || '';
    return buildPilotVisualMeta_({
      linkedEmail: linkedEmail,
      nick: nick,
      primaryCar: primaryCar || regMeta.primaryCar || '',
      backupCar: regMeta.backupCar || '',
      nationality: regMeta.nationality || '',
      usersMaps: usersMaps,
      avatarsMap: avatarsMap,
      pointsMap: pointsMap,
      invMap: invMap
    });
  }

  if (resLast >= 2) {
    var resRows = resSh.getRange(2, 1, resLast - 1, 12).getDisplayValues();
    for (var j = 0; j < resRows.length; j++) {
      var rr = resRows[j];
      var resultId = String(rr[0] || '').trim();
      var rId = String(rr[1] || '').trim();
      var driverNick = String(rr[3] || '').trim();
      if (!resultId || !rId || !driverNick) continue;
      var pos = Number(rr[2] || 0) || 0;
      var pts = Number(rr[6] || 0) || 0;
      var bonus = Number(rr[7] || 0) || 0;
      var total = Number(rr[8] || (pts + bonus));
      if (isNaN(total)) total = pts + bonus;
      var st = String(rr[9] || 'FINISHED').trim().toUpperCase();
      var pCar = String(rr[5] || '').trim();
      var vis = attachLeagueVisuals(driverNick, pCar);

      var entry = {
        resultId: resultId,
        roundId: rId,
        position: pos,
        driverNick: driverNick,
        teamOrClan: String(rr[4] || '').trim(),
        primaryCar: pCar,
        points: pts,
        bonusPoints: bonus,
        totalPoints: total,
        status: st,
        notes: String(rr[10] || '').trim(),
        updatedAt: String(rr[11] || '').trim(),
        linkedAccount: vis.linkedAccount,
        eloRank: vis.eloRank,
        avatarUrl: vis.avatarUrl,
        avatarConfig: vis.avatarConfig,
        hasCustomAvatar: vis.hasCustomAvatar,
        itemTags: vis.itemTags
      };
      results.push(entry);

      var key = driverNick.toLowerCase();
      if (!driverMap[key]) {
        driverMap[key] = {
          driverNick: driverNick,
          teamOrClan: entry.teamOrClan,
          primaryCar: entry.primaryCar,
          basePoints: 0,
          bonusPoints: 0,
          totalPoints: 0,
          roundsRaced: 0,
          wins: 0,
          podiums: 0,
          bestFinish: null,
          roundBreakdown: {},
          linkedAccount: vis.linkedAccount,
          eloRank: vis.eloRank,
          avatarUrl: vis.avatarUrl,
          avatarConfig: vis.avatarConfig,
          hasCustomAvatar: vis.hasCustomAvatar,
          itemTags: vis.itemTags
        };
      }
      var agg = driverMap[key];
      if (entry.teamOrClan) agg.teamOrClan = entry.teamOrClan;
      if (entry.primaryCar) {
        agg.primaryCar = entry.primaryCar;
        var updatedVis = attachLeagueVisuals(driverNick, entry.primaryCar);
        agg.avatarConfig = updatedVis.avatarConfig;
      }
      agg.basePoints += pts;
      agg.bonusPoints += bonus;
      agg.totalPoints += total;
      if (st !== 'DNS') agg.roundsRaced++;
      if (st !== 'DNF' && st !== 'DQ' && st !== 'DNS' && pos > 0) {
        if (pos === 1) agg.wins++;
        if (pos <= 3) agg.podiums++;
        if (agg.bestFinish === null || pos < agg.bestFinish) agg.bestFinish = pos;
      }
      var rndMeta = roundMap[rId] || {};
      agg.roundBreakdown[rId] = {
        roundNum: rndMeta.roundNum || 0,
        khanLocation: rndMeta.khanLocation || '',
        position: pos,
        points: pts,
        bonusPoints: bonus,
        totalPoints: total,
        status: st
      };
    }
  }

  results.sort(function (a, b) {
    if (a.roundId !== b.roundId) return String(a.roundId).localeCompare(String(b.roundId));
    if (a.position && b.position && a.position !== b.position) return a.position - b.position;
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return String(a.driverNick).localeCompare(String(b.driverNick));
  });

  var standings = [];
  var keys = Object.keys(driverMap);
  for (var k = 0; k < keys.length; k++) {
    standings.push(driverMap[keys[k]]);
  }
  standings.sort(function (a, b) {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    var af = a.bestFinish === null ? 999 : a.bestFinish;
    var bf = b.bestFinish === null ? 999 : b.bestFinish;
    if (af !== bf) return af - bf;
    return String(a.driverNick).localeCompare(String(b.driverNick));
  });
  for (var sIdx = 0; sIdx < standings.length; sIdx++) {
    standings[sIdx].rank = sIdx + 1;
  }

  var completedCount = 0;
  var liveCount = 0;
  var peakParticipants = 0;
  for (var rIdx = 0; rIdx < rounds.length; rIdx++) {
    if (rounds[rIdx].status === 'COMPLETED') completedCount++;
    if (rounds[rIdx].status === 'LIVE') liveCount++;
    if (rounds[rIdx].totalParticipants > peakParticipants) peakParticipants = rounds[rIdx].totalParticipants;
  }

  return {
    ok: true,
    rounds: rounds,
    results: results,
    standings: standings,
    parallaxRig: getParallaxRigConfig(vault),
    summary: {
      totalRounds: rounds.length,
      completedRounds: completedCount,
      liveRounds: liveCount,
      peakParticipants: peakParticipants,
      rankedDrivers: standings.length
    }
  };
}

function handleSaveLeagueRound(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var title = String(data.title || '').trim().slice(0, 120);
  var khanLocation = String(data.khanLocation || '').trim().slice(0, 100);
  var roundNum = Number(data.roundNum || 1);
  var totalParticipants = Number(data.totalParticipants || 0);
  var season = String(data.season || 'SEASON 2027').trim().slice(0, 40) || 'SEASON 2027';
  var raceDate = String(data.raceDate || '').trim().slice(0, 40);
  var status = String(data.status || 'SCHEDULED').trim().toUpperCase();
  var format = String(data.format || 'POINTS // KHAN').trim().slice(0, 60) || 'POINTS // KHAN';
  var notes = String(data.notes || '').trim().slice(0, 500);

  if (!khanLocation) {
    return jsonResponse({ ok: false, error: 'Khan location is required for the race round.' });
  }
  if (isNaN(roundNum) || roundNum < 1) {
    return jsonResponse({ ok: false, error: 'Round number must be >= 1.' });
  }
  if (isNaN(totalParticipants) || totalParticipants < 0) totalParticipants = 0;
  if (['SCHEDULED', 'LIVE', 'COMPLETED'].indexOf(status) === -1) status = 'SCHEDULED';
  if (!title) title = 'ROUND ' + roundNum + ' // ' + khanLocation.toUpperCase();

  var sh = vault.getSheetByName('LeagueRounds');
  var last = sh.getLastRow();
  var incomingId = String(data.roundId || '').trim();
  var foundRow = -1;
  if (incomingId && last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === incomingId) {
        foundRow = 2 + i;
        break;
      }
    }
  }

  var roundId = foundRow !== -1 ? incomingId : ('rnd_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
  var rowVals = [
    roundId,
    safeText(season),
    roundNum,
    safeText(title),
    safeText(khanLocation),
    totalParticipants,
    safeText(raceDate),
    status,
    safeText(format),
    safeText(notes),
    nowIso(),
    guard.user.email
  ];

  if (foundRow !== -1) {
    sh.getRange(foundRow, 1, 1, 12).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }

  var payload = getLeagueDataPayload(vault);
  payload.savedRoundId = roundId;
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleDeleteLeagueRound(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var roundId = String(data.roundId || '').trim();
  if (!roundId) return jsonResponse({ ok: false, error: 'roundId is required.' });

  var rSh = vault.getSheetByName('LeagueRounds');
  var rLast = rSh.getLastRow();
  if (rLast >= 2) {
    var rIds = rSh.getRange(2, 1, rLast - 1, 1).getDisplayValues();
    for (var i = rIds.length - 1; i >= 0; i--) {
      if (String(rIds[i][0] || '').trim() === roundId) {
        rSh.deleteRow(2 + i);
      }
    }
  }

  var resSh = vault.getSheetByName('LeagueResults');
  var resLast = resSh.getLastRow();
  if (resLast >= 2) {
    var resRows = resSh.getRange(2, 1, resLast - 1, 2).getDisplayValues();
    for (var j = resRows.length - 1; j >= 0; j--) {
      if (String(resRows[j][1] || '').trim() === roundId) {
        resSh.deleteRow(2 + j);
      }
    }
  }

  var payload = getLeagueDataPayload(vault);
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleSaveLeagueRoundResults(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var roundId = String(data.roundId || '').trim();
  if (!roundId) return jsonResponse({ ok: false, error: 'Select a race round first.' });

  var rSh = vault.getSheetByName('LeagueRounds');
  var rLast = rSh.getLastRow();
  var roundRow = -1;
  if (rLast >= 2) {
    var rIds = rSh.getRange(2, 1, rLast - 1, 1).getDisplayValues();
    for (var i = 0; i < rIds.length; i++) {
      if (String(rIds[i][0] || '').trim() === roundId) {
        roundRow = 2 + i;
        break;
      }
    }
  }
  if (roundRow === -1) {
    return jsonResponse({ ok: false, error: 'Race round not found: ' + roundId });
  }

  var incoming = Array.isArray(data.results) ? data.results : [];
  var resSh = vault.getSheetByName('LeagueResults');
  var resLast = resSh.getLastRow();
  if (resLast >= 2) {
    var oldRows = resSh.getRange(2, 1, resLast - 1, 2).getDisplayValues();
    for (var j = oldRows.length - 1; j >= 0; j--) {
      if (String(oldRows[j][1] || '').trim() === roundId) {
        resSh.deleteRow(2 + j);
      }
    }
  }

  var ts = nowIso();
  var toInsert = [];
  for (var k = 0; k < incoming.length; k++) {
    var item = incoming[k] || {};
    var nick = String(item.driverNick || '').trim().slice(0, 60);
    if (!nick) continue;
    var pos = Number(item.position || (toInsert.length + 1)) || (toInsert.length + 1);
    var pts = Number(item.points || 0);
    if (isNaN(pts)) pts = 0;
    var bonus = Number(item.bonusPoints || 0);
    if (isNaN(bonus)) bonus = 0;
    var total = pts + bonus;
    var st = String(item.status || 'FINISHED').trim().toUpperCase();
    if (['FINISHED', 'DNF', 'DQ', 'DNS'].indexOf(st) === -1) st = 'FINISHED';
    toInsert.push([
      'res_' + Date.now() + '_' + k + '_' + Math.floor(Math.random() * 1000),
      roundId,
      pos,
      safeText(nick),
      safeText(String(item.teamOrClan || '').trim().slice(0, 60)),
      safeText(String(item.primaryCar || '').trim().slice(0, 60)),
      pts,
      bonus,
      total,
      st,
      safeText(String(item.notes || '').trim().slice(0, 200)),
      ts
    ]);
  }

  if (toInsert.length > 0) {
    var startRow = resSh.getLastRow() + 1;
    resSh.getRange(startRow, 1, toInsert.length, 12).setValues(toInsert);
  }

  if (data.totalParticipants !== undefined && data.totalParticipants !== null && data.totalParticipants !== '') {
    var tp = Number(data.totalParticipants);
    if (!isNaN(tp) && tp >= 0) {
      rSh.getRange(roundRow, 6).setValue(tp);
      rSh.getRange(roundRow, 11).setValue(ts);
      rSh.getRange(roundRow, 12).setValue(guard.user.email);
    }
  }

  var payload = getLeagueDataPayload(vault);
  payload.savedResultsCount = toInsert.length;
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function getInfamousBooksPayload(vault, rawBookKey) {
  var bookFilter = String(rawBookKey || 'all').trim().toLowerCase();
  var sh = vault.getSheetByName('InfamousBooks');
  var last = sh ? sh.getLastRow() : 1;
  var entries = [];
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 11).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var eid = String(r[0] || '').trim();
      var bk = String(r[1] || '').trim().toLowerCase();
      if (!eid || !bk) continue;
      if (bookFilter !== 'all' && bk !== bookFilter) continue;
      entries.push({
        entryId: eid,
        bookKey: bk,
        chapterNum: Number(r[2] || (i + 1)) || (i + 1),
        title: String(r[3] || '').trim(),
        driverNick: String(r[4] || '').trim(),
        vehicle: String(r[5] || '').trim(),
        recordStat: String(r[6] || '').trim(),
        story: String(r[7] || '').trim(),
        season: String(r[8] || 'SEASON 2027').trim(),
        updatedAt: String(r[9] || '').trim(),
        updatedBy: String(r[10] || '').trim()
      });
    }
  }
  entries.sort(function (a, b) {
    if (a.bookKey !== b.bookKey) return String(a.bookKey).localeCompare(String(b.bookKey));
    if (a.chapterNum !== b.chapterNum) return a.chapterNum - b.chapterNum;
    return String(a.entryId).localeCompare(String(b.entryId));
  });
  return {
    ok: true,
    book: bookFilter,
    entries: entries
  };
}

function handleSaveInfamousEntry(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var bookKey = String(data.bookKey || '').trim().toLowerCase();
  if (bookKey !== 'bayview' && bookKey !== 'rockport') {
    return jsonResponse({ ok: false, error: 'Book key must be "bayview" or "rockport".' });
  }
  var title = String(data.title || '').trim().slice(0, 140);
  var driverNick = String(data.driverNick || '').trim().slice(0, 60);
  var vehicle = String(data.vehicle || '').trim().slice(0, 80);
  var recordStat = String(data.recordStat || '').trim().slice(0, 100);
  var story = String(data.story || '').trim().slice(0, 2000);
  var season = String(data.season || 'SEASON 2027').trim().slice(0, 40) || 'SEASON 2027';
  var chapterNum = Number(data.chapterNum || 1) || 1;
  if (!title || !story) {
    return jsonResponse({ ok: false, error: 'Chapter title and chronicle text are required.' });
  }

  var sh = vault.getSheetByName('InfamousBooks');
  var last = sh.getLastRow();
  var incomingId = String(data.entryId || '').trim();
  var foundRow = -1;
  if (incomingId && last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === incomingId) {
        foundRow = 2 + i;
        break;
      }
    }
  }

  var entryId = foundRow !== -1 ? incomingId : ('book_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
  var rowVals = [
    entryId,
    bookKey,
    chapterNum,
    safeText(title),
    safeText(driverNick),
    safeText(vehicle),
    safeText(recordStat),
    safeText(story),
    safeText(season),
    nowIso(),
    guard.user.email
  ];
  if (foundRow !== -1) {
    sh.getRange(foundRow, 1, 1, 11).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }

  var payload = getInfamousBooksPayload(vault, data.returnAll ? 'all' : bookKey);
  payload.savedEntryId = entryId;
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleDeleteInfamousEntry(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var entryId = String(data.entryId || '').trim();
  if (!entryId) return jsonResponse({ ok: false, error: 'entryId is required.' });

  var sh = vault.getSheetByName('InfamousBooks');
  var last = sh.getLastRow();
  if (last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0] || '').trim() === entryId) {
        sh.deleteRow(2 + i);
      }
    }
  }

  var payload = getInfamousBooksPayload(vault, data.returnAll === false ? String(data.bookKey || 'all') : 'all');
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleSaveUserAvatar(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) {
    return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required to save your pilot avatar.' });
  }
  var raw = data.avatarConfig || {};
  var sex = String(raw.sex || 'male').trim() === 'female' ? 'female' : 'male';
  var allowedEth = ['caucasian', 'afro', 'east_asian', 'latino', 'south_asian'];
  var ethnicity = allowedEth.indexOf(String(raw.ethnicity || '')) !== -1 ? String(raw.ethnicity) : 'caucasian';
  var allowedHair = ['short', 'long', 'bald'];
  var hair = allowedHair.indexOf(String(raw.hair || '')) !== -1 ? String(raw.hair) : 'short';
  var skinShift = Math.max(-55, Math.min(55, Number(raw.skinShift || 0) || 0));
  var countryName = String(raw.countryName || 'Brazil').trim().slice(0, 80);
  var countryCode = String(raw.countryCode || 'br').trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);
  var applyFlag = raw.applyFlag !== false;
  var car1 = ALLOWED_CARS.indexOf(String(raw.car1 || '')) !== -1 ? String(raw.car1) : 'Nissan Skyline GT-R R34';
  var car2 = ALLOWED_CARS.indexOf(String(raw.car2 || '')) !== -1 ? String(raw.car2) : 'Honda Civic Si';
  var hexRe = /^#[0-9a-fA-F]{6}$/;
  var car1Tint = hexRe.test(String(raw.car1Tint || '')) ? String(raw.car1Tint) : '#ffffff';
  var car2Tint = hexRe.test(String(raw.car2Tint || '')) ? String(raw.car2Tint) : '#ffffff';
  var car1TintStrength = Math.max(0, Math.min(100, Number(raw.car1TintStrength !== undefined ? raw.car1TintStrength : 85) || 0));
  var car2TintStrength = Math.max(0, Math.min(100, Number(raw.car2TintStrength !== undefined ? raw.car2TintStrength : 85) || 0));

  var cfgObj = {
    sex: sex,
    ethnicity: ethnicity,
    hair: hair,
    skinShift: skinShift,
    countryName: countryName,
    countryCode: countryCode,
    applyFlag: applyFlag,
    car1: car1,
    car1Tint: car1Tint,
    car1TintStrength: car1TintStrength,
    car2: car2,
    car2Tint: car2Tint,
    car2TintStrength: car2TintStrength
  };

  var sh = vault.getSheetByName('UserAvatars');
  var last = sh.getLastRow();
  var targetRow = -1;
  if (last >= 2) {
    var emails = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < emails.length; i++) {
      if (String(emails[i][0] || '').trim().toLowerCase() === user.email) {
        targetRow = 2 + i;
        break;
      }
    }
  }
  var rowVals = [
    user.email, sex, ethnicity, hair, safeText(countryName), countryCode,
    car1, car2, JSON.stringify(cfgObj), nowIso()
  ];
  if (targetRow !== -1) {
    sh.getRange(targetRow, 1, 1, 10).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }
  return jsonResponse({ ok: true, user: buildUserPayload(vault, user) });
}

function handleSaveParallaxRig(data) {
  var vault = getVaultSpreadsheet();
  var auth = requireAdminUser(vault, data.sessionToken || '');
  if (!auth.ok) return auth.response;
  var rigConfig = data.parallaxRig;
  if (!rigConfig || typeof rigConfig !== 'object') {
    return jsonResponse({ ok: false, error: 'Missing parallaxRig payload.' });
  }
  var jsonStr = JSON.stringify(rigConfig);
  var sh = vault.getSheetByName('ParallaxRig');
  var last = sh.getLastRow();
  var targetRow = -1;
  if (last >= 2) {
    var keys = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0] || '').trim() === 'default') {
        targetRow = 2 + i;
        break;
      }
    }
  }
  var rowVals = ['default', jsonStr, nowIso(), auth.user.email];
  if (targetRow !== -1) {
    sh.getRange(targetRow, 1, 1, 4).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }
  return jsonResponse({ ok: true, parallaxRig: rigConfig });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(12000);
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);
    var action = String(data.action || 'registerRace').trim();

    if (action === 'oauthCallback') return handleOAuthCallbackPost(data);
    if (action === 'googleLogin') return handleGoogleLoginPost(data);
    if (action === 'emailRegister') return handleEmailRegisterPost(data);
    if (action === 'emailLogin') return handleEmailLoginPost(data);
    if (action === 'setNickname') return handleSetNicknamePost(data);
    if (action === 'saveUserAvatar') return handleSaveUserAvatar(data);
    if (action === 'saveParallaxRig') return handleSaveParallaxRig(data);
    if (action === 'toggleLike') return handleToggleLikePost(data);
    if (action === 'postComment') return handlePostComment(data);
    if (action === 'toggleCommentLike') return handleToggleCommentLike(data);
    if (action === 'claimItem') return handleClaimItemPost(data);
    if (action === 'saveLeagueRound') return handleSaveLeagueRound(data);
    if (action === 'deleteLeagueRound') return handleDeleteLeagueRound(data);
    if (action === 'saveLeagueRoundResults') return handleSaveLeagueRoundResults(data);
    if (action === 'saveInfamousEntry') return handleSaveInfamousEntry(data);
    if (action === 'deleteInfamousEntry') return handleDeleteInfamousEntry(data);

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

    var ss = getEventSpreadsheet(eventKey);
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

    sheet.getRange(targetRow, 2, 1, 6).setValues([[
      safeText(nickname),
      safeText(discord),
      safeText(nationality),
      primaryCar,
      backupCar,
      bestUtc
    ]]);

    if (data.sessionToken && data.linkAccount !== false) {
      var vault = getVaultSpreadsheet();
      var authUser = resolveSession(vault, data.sessionToken);
      if (authUser) {
        vault.getSheetByName('RaceLinks').appendRow([eventKey, safeText(nickname), authUser.email, nowIso()]);
      }
    }

    var updated = getEntriesPayload(eventKey);
    updated.insertedRow = targetRow;
    return jsonResponse(updated);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Server error: ' + String(err) });
  } finally {
    lock.releaseLock();
  }
}