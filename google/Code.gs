function doGet() {
  return HtmlService.createHtmlOutputFromFile('Form').setTitle('Birthday RSVP').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function setup() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('FOLDER')) p.setProperty('FOLDER', DriveApp.createFolder('Birthday RSVPs').getId());
  MailApp.getRemainingDailyQuota();
}
function submitRsvp(form) {
  const name = String(form.guest || '').trim().slice(0,100);
  if (!name || !['Yes','Yes please','Haa zarur'].includes(form.attending)) throw Error('Enter your name and attendance.');
  const id = form.document;
  const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER'));
  const ref = Utilities.getUuid();
  let file;
  if (id && typeof id.getBytes === 'function' && id.getName()) {
    const bytes = id.getBytes();
    if (!form.consent || bytes.length > 5000000 || String.fromCharCode.apply(null,bytes.slice(0,5)) !== '%PDF-') throw Error('Choose a PDF under 5 MB and confirm consent.');
    file = folder.createFile(id.setName(ref+'.pdf'));
  }
  let receipt;
  const note = name+' — '+form.attending+'\nSpecial requests: '+String(form.requests||'').slice(0,2000)+(file?'\nPrivate ID: '+file.getUrl():'');
  try { receipt = folder.createFile(ref+'.txt',note); }
  catch(e) { if(file) file.setTrashed(true); throw e; }
  try { MailApp.sendEmail('mba26harshit@iimk.ac.in','Birthday RSVP: '+name,note); } catch(e) { console.warn('Notification unavailable; RSVP saved'); }
  return 'Thanks! Your RSVP has been saved.';
}