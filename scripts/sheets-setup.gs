const SKEMA = {
  laporan_masalah: ['id','judul','lokasi','ringkasan','kategori','sila','grid_x','grid_z','urgensi','status_penanganan','status_moderasi','pelapor','dukungan_awal','created_at','idempotency_key'],
  dukungan_log: ['id','laporan_id','voter_hash','created_at','idempotency_key'],
  jadwal_kerja_bakti: ['id','laporan_id','judul','tanggal','alat','kuota','status','status_moderasi'],
  relawan_log: ['id','jadwal_id','nama_masked','hp_masked','created_at','idempotency_key'],
  audit_progres_log: ['id','laporan_id','status_penanganan','catatan','alat_material','aktor','created_at','idempotency_key']
};
const PILIHAN = {
  kategori: ['Banjir/Drainase','Sampah','Akses Disabilitas','Penerangan/Jalan','Rumah Ibadah & Fasum'],
  urgensi: ['rendah','sedang','mendesak'],
  status_penanganan: ['menunggu','diproses','selesai'],
  status_moderasi: ['pending','approved','rejected'],
  sila: ['1','2','3','4','5']
};
const WAKTU = '2026-12-20T08:00:00Z';
const CONTOH = {
  laporan_masalah: [
    ['L1','Parit tersumbat','Gang Melati','Air meluap saat hujan deras.','Banjir/Drainase',4,-4,-2,'mendesak','menunggu','approved','W*** S***',24,WAKTU,'seed-L1'],
    ['L2','Sampah dekat musala','Jalan Kenanga','Tumpukan sampah mengganggu jalan.','Rumah Ibadah & Fasum',1,2,-4,'sedang','diproses','approved','A*** R***',17,WAKTU,'seed-L2'],
    ['L3','Trotoar tanpa ramp','Depan Puskesmas','Kursi roda tidak bisa naik.','Akses Disabilitas',2,4,2,'sedang','menunggu','approved','D*** P***',12,WAKTU,'seed-L3']],
  dukungan_log: [1,2,3].map(i => ['D'+i,'L'+i,'seed-hash-'+i,WAKTU,'seed-d'+i]),
  jadwal_kerja_bakti: [
    ['J1','L1','Bersihkan parit Gang Melati','2026-12-27','Cangkul, sarung tangan, karung',20,'buka','approved'],
    ['J2','L2','Angkut sampah Jalan Kenanga','2027-01-03','Sapu lidi, kantong sampah',15,'buka','approved'],
    ['J3','L3','Pasang ramp sementara','2027-01-10','Papan, paku, palu',8,'buka','pending']],
  relawan_log: [1,2,3].map(i => ['R'+i,'J'+(i > 2 ? 2 : 1),'R*** '+i,'0812****00'+i,WAKTU,'seed-r'+i]),
  audit_progres_log: [1,2,3].map(i => ['A'+i,'L'+i,i === 2 ? 'diproses' : 'menunggu','Laporan diverifikasi pengurus.','-','Pengurus RW',WAKTU,'seed-a'+i])
};

function setupDatabase() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SKEMA).forEach(nama => {
    const h = SKEMA[nama];
    const sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#18191B').setFontColor('#D8F23C');
    sh.setFrozenRows(1);
    const n = sh.getMaxRows() - 1;
    h.forEach((k, i) => {
      const r = sh.getRange(2, i + 1, n);
      if (k === 'created_at' || k === 'tanggal') r.setNumberFormat('@');
      if (PILIHAN[k]) r.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(PILIHAN[k], true).setAllowInvalid(false).build());
    });
    if (sh.getLastRow() < 2) sh.getRange(2, 1, CONTOH[nama].length, h.length).setValues(CONTOH[nama]);
    const warna = { menunggu:'#FF8A6B', diproses:'#7CC6FF', selesai:'#8EE08A', pending:'#FFE08A', approved:'#8EE08A', rejected:'#FF8A6B' };
    sh.setConditionalFormatRules(Object.keys(warna).map(v => SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(v).setBackground(warna[v]).setRanges([sh.getRange(2, 1, n, h.length)]).build()));
  });
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'dailyBackupToDrive').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dailyBackupToDrive').timeBased().everyDays(1).atHour(1).create();
}

function dailyBackupToDrive() {
  const nama = 'Backup KAWAL SEKITAR';
  const it = DriveApp.getFoldersByName(nama);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(nama);
  const ss = SpreadsheetApp.getActive();
  DriveApp.getFileById(ss.getId()).makeCopy('kawal-' + new Date().toISOString().slice(0, 10), folder);
}

// Setiap pengurus mengubah status_penanganan di Sheets, catat ke audit
function onEdit(e) {
  const sh = e.range.getSheet(), h = SKEMA.laporan_masalah;
  if (sh.getName() !== 'laporan_masalah' || e.range.getColumn() !== h.indexOf('status_penanganan') + 1 || e.range.getRow() < 2 || e.range.getNumRows() > 1) return;
  const id = sh.getRange(e.range.getRow(), 1).getValue(), t = new Date().toISOString();
  e.source.getSheetByName('audit_progres_log').appendRow([Utilities.getUuid(), id, e.value, 'Status diperbarui', '-', 'Pengurus', t, id + ':' + e.value + ':' + t]);
}
