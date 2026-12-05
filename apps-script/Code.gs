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
    inventory: inv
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
  var linkSh = vault.getSheetByName('RaceLinks');
  var linkedMap = {};
  var lLast = linkSh.getLastRow();
  if (lLast >= 2) {
    var lRows = linkSh.getRange(2, 1, lLast - 1, 3).getDisplayValues();
    for (var k = 0; k < lRows.length; k++) {
      if (String(lRows[k][0] || '').trim() === eventKey) {
        linkedMap[String(lRows[k][1] || '').trim().toLowerCase()] = String(lRows[k][2] || '').trim().toLowerCase();
      }
    }
  }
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
      var linkedEmail = linkedMap[nick.toLowerCase()] || '';
      entries.push({
        nickname: nick,
        discord: String(r[1] || '').trim(),
        nationality: nat,
        primaryCar: String(r[3] || '').trim(),
        backupCar: String(r[4] || '').trim(),
        bestUtc: String(r[5] || '').trim(),
        linkedAccount: Boolean(linkedEmail),
        itemTags: linkedEmail ? (invMap[linkedEmail] || []) : []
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
        shopItems: MYSTERY_SHOP_ITEMS,
        googleClientId: getScriptProp('GOOGLE_CLIENT_ID', ''),
        githubClientId: getScriptProp('GITHUB_CLIENT_ID', '')
      });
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
    if (action === 'toggleLike') return handleToggleLikePost(data);
    if (action === 'postComment') return handlePostComment(data);
    if (action === 'toggleCommentLike') return handleToggleCommentLike(data);
    if (action === 'claimItem') return handleClaimItemPost(data);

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
