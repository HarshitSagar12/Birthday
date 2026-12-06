const FORM_HTML = "<!doctype html><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><style>body{background:#18231d;color:#f4f0e3;font:17px system-ui;max-width:36rem;margin:3rem auto;padding:1rem}label{display:block;margin:1rem 0}input:not([type=checkbox]),select,textarea,button{display:block;width:100%;box-sizing:border-box;padding:.8rem;margin-top:.4rem;font:inherit}button{background:#ffab90;border:0}</style><h1>Harshit’s birthday RSVP</h1><form><label>Your name<input required name=\"guest\" maxlength=\"100\"></label><label>Coming on 12 December?<select name=\"attending\"><option>Yes</option><option>Yes please</option><option>Haa zarur</option></select></label><label>Special requests<textarea name=\"requests\" placeholder=\"Eg: RedBull\" maxlength=\"2000\"></textarea></label><label>Venue ID (PDF, up to 5 MB)<input name=\"document\" type=\"file\" accept=\".pdf,application/pdf\"></label><label><input name=\"consent\" type=\"checkbox\"> I agree to store my ID in Harshit’s private Google Drive for venue verification.</label><button>Send RSVP</button></form><p role=\"status\"></p><script>const f=document.querySelector('form'),s=document.querySelector('[role=status]');f.onsubmit=e=>{e.preventDefault();const file=f.elements.document.files[0];if(file&&(file.size>5000000||!f.consent.checked)){s.textContent='Choose a PDF under 5 MB and confirm consent.';return}const b=f.querySelector('button');b.disabled=true;s.textContent='Sending…';google.script.run.withSuccessHandler(m=>{s.textContent=m;f.hidden=true}).withFailureHandler(()=>{s.textContent='Could not save your RSVP. Please try again.';b.disabled=false}).submitRsvp(f)}</script>";

function doGet() {
  return HtmlService.createHtmlOutput(FORM_HTML).setTitle('Birthday RSVP').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function setup() {
  if (ScriptApp.getService().getUrl()) console.log('Web app: ' + ScriptApp.getService().getUrl());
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