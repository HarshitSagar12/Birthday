function doGet() {
  return HtmlService.createHtmlOutputFromFile('Form').setTitle('Birthday RSVP').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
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
  if (!name || !['Yes','Yes please','Haa zarur'].includes(form.attending)) throw Error('Enter your name and attendance.');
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
    if (!form.consent || bytes.length > 5000000 || String.fromCharCode.apply(null,bytes.slice(0,5)) !== '%PDF-') throw Error('Choose a PDF under 5 MB and confirm consent.');
    try { file = folder.createFile(id.setName(ref+'.pdf')); }
    catch (e) { console.error('PDF save failed: ' + e.message); throw Error('Google Drive could not save the PDF. Please contact Harshit.'); }
  }
  let receipt;
  const note = name+' — '+form.attending+'\nSpecial requests: '+String(form.requests||'').slice(0,2000)+(file?'\nPrivate ID: '+file.getUrl():'');
  try { receipt = folder.createFile(ref+'.txt',note); }
  catch(e) { console.error('Receipt save failed: ' + e.message); if(file) file.setTrashed(true); throw Error('Google Drive could not save the RSVP. Please contact Harshit.'); }
  try { MailApp.sendEmail('mba26harshit@iimk.ac.in','Birthday RSVP: '+name,note); } catch(e) { console.warn('Notification unavailable; RSVP saved'); }
  return 'You just signed up for a banger party, see you there.';
}