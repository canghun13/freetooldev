/* Opens a .pptx/.docx/.xlsx with JSZip, turning low-level ZIP errors into plain advice.
   Old binary files (.ppt/.doc/.xls) and password-encrypted files are OLE containers, not ZIPs. */
(function () {
  var NAMES = {
    pptx: { app: 'PowerPoint', now: '.pptx', old: '.ppt' },
    docx: { app: 'Word', now: '.docx', old: '.doc' },
    xlsx: { app: 'Excel', now: '.xlsx', old: '.xls' },
    office: { app: 'PowerPoint, Word or Excel', now: '.pptx, .docx or .xlsx', old: '.ppt, .doc or .xls' }
  };
  function names(kind, fileName) {
    if (kind === 'office' && fileName) {
      if (/\.(ppt|pps|pot)[xm]?$/i.test(fileName)) kind = 'pptx';
      else if (/\.(doc|dot)[xm]?$/i.test(fileName)) kind = 'docx';
      else if (/\.(xls|xlt)[xmb]?$/i.test(fileName)) kind = 'xlsx';
    }
    return NAMES[kind] || NAMES.office;
  }
  function oldFormatMessage(kind, fileName) {
    var n = names(kind, fileName);
    return 'This is an older ' + n.old + ' file, or a file protected with a password to open, so it can\'t be read here. ' +
      'Open it in ' + n.app + ', remove the password if it has one (File → Info → Protect), then use File → Save As and choose ' + n.now + '. Add the new file.';
  }
  async function open(file, kind) {
    var n = names(kind, file && file.name);
    var buf = await file.arrayBuffer();
    var u = new Uint8Array(buf, 0, Math.min(8, buf.byteLength));
    if (u.length >= 4 && u[0] === 0xD0 && u[1] === 0xCF && u[2] === 0x11 && u[3] === 0xE0) throw new Error(oldFormatMessage(kind, file.name));
    if (u.length < 4 || u[0] !== 0x50 || u[1] !== 0x4B) {
      throw new Error('This isn\'t a ' + n.now + ' file, even if its name says so (it may have been renamed from another format). Open it in ' + n.app + ' and use File → Save As → ' + n.now + '.');
    }
    try { return await JSZip.loadAsync(buf); }
    catch (e) { throw new Error('This file looks damaged or incomplete, so it can\'t be opened. If it opens in ' + n.app + ', save a fresh copy with File → Save As and try that.'); }
  }
  window.OfficeFile = { open: open, oldFormatMessage: oldFormatMessage };
})();
