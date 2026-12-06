const FORM_HTML = "<!doctype html><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><style>body{background:#18231d;color:#f4f0e3;font:17px system-ui;max-width:36rem;margin:3rem auto;padding:1rem}label{display:block;margin:1rem 0}input:not([type=checkbox]),select,textarea,button{display:block;width:100%;box-sizing:border-box;padding:.8rem;margin-top:.4rem;font:inherit}button{background:#ffab90;border:0}</style><h1>Hope you're convinced. Do show up.</h1><form><label>Your name<input required name=\"guest\" maxlength=\"100\"></label><label>Coming on 12 December?<select name=\"attending\"><option>Yes</option><option>Yes please</option><option>Haa zarur</option></select></label><label>Special requests<textarea name=\"requests\" placeholder=\"Eg: RedBull\" maxlength=\"2000\"></textarea></label><label>Venue ID (PDF, up to 5 MB)<input name=\"document\" type=\"file\" accept=\".pdf,application/pdf\"></label><label><input name=\"consent\" type=\"checkbox\"> I agree to store my ID in Harshit’s private Google Drive for venue verification.</label><button>Send RSVP</button></form><p role=\"status\"></p><script>const f=document.querySelector('form'),s=document.querySelector('[role=status]');f.onsubmit=e=>{e.preventDefault();const file=f.elements.document.files[0];if(file&&(file.size>5000000||!f.consent.checked)){s.textContent='Choose a PDF under 5 MB and confirm consent.';return}const b=f.querySelector('button');b.disabled=true;s.textContent='Sending…';google.script.run.withSuccessHandler(m=>{s.textContent=m;f.hidden=true}).withFailureHandler(error=>{const msg=String(error && error.message || '');const reasons=['Naam toh batado yaar.','Consent is important.','Enter your name and attendance.','Choose a PDF under 5 MB and confirm consent.','The host needs to check access to the RSVP Drive folder.','Google Drive could not save the PDF. Please contact Harshit.','Google Drive could not save the RSVP. Please contact Harshit.'];s.textContent=reasons.find(reason=>msg.includes(reason))||'Google could not complete the submission. Please tell Harshit the time of this attempt so he can check the Apps Script execution.';b.disabled=false}).submitRsvp(f)}</script>";

function doGet() {
  return HtmlService.createHtmlOutput(FORM_HTML).setTitle('Birthday RSVP').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function getRsvpFolder_() {
  const props = PropertiesService.getScriptProperties();
  const existing = props.getProperty('FOLDER');
  if (existing) return DriveApp.getFolderById(existing);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const saved = props.getProperty('FOLDER');
    if (saved) return DriveApp.getFolderById(saved);
    const folder = DriveApp.createFolder('Birthday RSVPs');
    props.setProperty('FOLDER', folder.getId());
    return folder;
  } finally {
    lock.releaseLock();
  }
}
function setup() {
  getRsvpFolder_();
  MailApp.getRemainingDailyQuota();
}
function submitRsvp(form) {
  const name = String(form.guest || '').trim().slice(0,100);
  if (!name || !['Yes','Yes please','Haa zarur'].includes(form.attending)) throw Error('Naam toh batado yaar.');
  const id = form.document;
  let folder;
  try { folder = getRsvpFolder_(); } catch (e) {
    console.error('RSVP folder access failed: ' + e.message);
    throw Error('The host needs to check access to the RSVP Drive folder.');
  }
  const ref = Utilities.getUuid();
  let file;
  if (id && typeof id.getBytes === 'function' && id.getName()) {
    const bytes = id.getBytes();
    if (!form.consent || bytes.length > 5000000 || String.fromCharCode.apply(null,bytes.slice(0,5)) !== '%PDF-') throw Error('Consent is important.');
    try { file = folder.createFile(id.setName(ref+'.pdf')); }
    catch (e) { console.error('PDF save failed: ' + e.message); throw Error('Google Drive could not save the PDF. Please contact Harshit.'); }
  }
  let savedRow;
  try {
    savedRow = withListLock_(() => {
      const sheet = guestSheet_();
      const values = [new Date(), sheetText_(name), form.attending, sheetText_(String(form.requests || '').slice(0,2000)), file ? file.getUrl() : '', 'Pending', '', ref];
      sheet.appendRow(values);
      return sheet.getLastRow();
    });
  } catch (error) {
    console.error('Guest list save failed: ' + error.message);
    throw Error('Google Drive could not save the RSVP. Please contact Harshit.');
  }
  try {
    withListLock_(() => {
      const sheet = guestSheet_();
      const row = sheet.getRange(savedRow, 1, 1, 8).getValues()[0];
      if (row[7] === ref && row[5] === 'Pending') notifyGuestRow_(sheet, savedRow, row);
    });
  } catch (error) {
    console.warn('Notification pending: ' + error.message);
  }
  return 'You just signed up for a banger party, see you there.';
}

const RSVP_MAILBOX = 'ezioauditorie29@gmail.com';

function withListLock_(action) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return action(); }
  finally { try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); } }
}

function guestSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('GUEST_LIST');
  if (!id) throw Error('Run configureGuestList_ from the editor first.');
  return SpreadsheetApp.openById(id).getSheets()[0];
}

function configureGuestList_() {
  const folder = getRsvpFolder_();
  withListLock_(() => {
    const props = PropertiesService.getScriptProperties();
    if (!props.getProperty('GUEST_LIST')) {
      const book = SpreadsheetApp.create('Birthday Guest List');
      DriveApp.getFileById(book.getId()).moveTo(folder);
      const sheet = book.getSheets()[0];
      sheet.setName('Guests');
      sheet.appendRow(['Submitted', 'Guest', 'Attendance', 'Special requests', 'Private PDF', 'Email status', 'Last mail error', 'Receipt reference']);
      sheet.setFrozenRows(1);
      props.setProperty('GUEST_LIST', book.getId());
    }
    if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'syncGuestList_')) {
      ScriptApp.newTrigger('syncGuestList_').timeBased().everyHours(1).create();
    }
  });
  syncGuestList_();
  const url = guestSheet_().getParent().getUrl();
  console.log('Guest list: ' + url);
  MailApp.sendEmail(RSVP_MAILBOX, 'Birthday RSVP — guest list ready', 'Your guest list: ' + url);
}

function sheetText_(value) {
  const text = String(value || '');
  return /^\s*[=+\-@']/.test(text) ? "'" + text : text;
}

function importReceipts_(folder, sheet, rows) {
  const known = new Set(rows.map(row => row[7]));
  const tests = new Set(['Website test — exclude from guest count', 'Confirmation text test — exclude from guest count', 'Final confirmation test — exclude from guest count', 'Version 6 wording test — exclude from guest count']);
  const files = folder.getFilesByType(MimeType.PLAIN_TEXT);
  while (files.hasNext()) {
    const file = files.next();
    if (!file.getName().endsWith('.txt') || known.has(file.getId())) continue;
    const note = file.getBlob().getDataAsString();
    const match = /^([\s\S]*?) — (Yes|Yes please|Haa zarur)\nSpecial requests: ([\s\S]*)$/.exec(note);
    if (!match) { console.warn('Unrecognized receipt: ' + file.getId()); continue; }
    if (tests.has(match[1])) continue;
    const pdf = /\nPrivate ID: (https:\/\/drive\.google\.com\/[^\s]+)$/.exec(match[3]);
    const requests = pdf ? match[3].slice(0, pdf.index) : match[3];
    sheet.appendRow([file.getDateCreated(), sheetText_(match[1]), match[2], sheetText_(requests), pdf ? pdf[1] : '', 'Imported', '', file.getId()]);
  }
}

function notifyGuestRow_(sheet, index, row) {
  try {
    if (!MailApp.getRemainingDailyQuota()) throw Error('Daily mail quota exhausted');
    const body = [row[1] + ' — ' + row[2], 'Special requests: ' + row[3], row[4] && 'Private ID: ' + row[4], 'Guest list: ' + sheet.getParent().getUrl()].filter(Boolean).join('\n');
    MailApp.sendEmail(RSVP_MAILBOX, 'Birthday RSVP: ' + row[1], body);
  } catch (error) {
    sheet.getRange(index, 6, 1, 2).setValues([['Pending', sheetText_(error.message)]]);
    return;
  }
  sheet.getRange(index, 6, 1, 2).setValues([['Sent to mail service', '']]);
}

function syncGuestList_() {
  const folder = getRsvpFolder_();
  withListLock_(() => {
    const sheet = guestSheet_();
    const rows = sheet.getDataRange().getValues();
    importReceipts_(folder, sheet, rows);
    rows.forEach((row, i) => {
      if (row[5] === 'Pending') notifyGuestRow_(sheet, i + 1, row);
    });
  });
}
