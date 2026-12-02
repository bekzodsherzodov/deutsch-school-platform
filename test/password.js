'use strict';
/* Sinov: node test/password.js — o'qituvchi, o'quvchi va ota-ona o'z parolini almashtiradi */
const os = require('os'), path = require('path'), fs = require('fs');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-pw-'));
process.env.PORT = '3915';
process.env.ADMIN_USER = 'boss';
process.env.ADMIN_PASSWORD = 'secret123';
delete process.env.DATABASE_URL;
const { init, server } = require('../server.js');

const base = 'http://localhost:3915';
let pass = 0, failN = 0;
const ok = (c, m) => { if (c) pass++; else { failN++; console.log('XATO:', m); } };

class Client {
  constructor() { this.cookie = ''; }
  async call(method, url, body) {
    const r = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie: this.cookie, Origin: base },
      body: body ? JSON.stringify(body) : undefined
    });
    const sc = r.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0];
    let j = null; try { j = await r.json(); } catch (e) {}
    return { s: r.status, j };
  }
}

(async () => {
  await init();
  const admin = new Client();
  await admin.call('POST', '/api/auth/login', { user: 'boss', password: 'secret123' });
  await admin.call('POST', '/api/data', { ops: [
    { p: ['groups'], v: [{ id: 'g1', name: '5-A' }] },
    { p: ['teachers'], v: [{ id: 't1', name: 'Anna', login: 'anna' }] },
    { p: ['students'], v: [{ id: 'st1', first: 'Ali', last: 'Vali', groupId: 'g1' }] }
  ] });
  await admin.call('POST', '/api/credentials', { teacherId: 't1', login: 'anna', password: 'abcd' });
  await admin.call('POST', '/api/credentials', { studentId: 'st1', login: 'ali', password: 'stud1' });
  await admin.call('POST', '/api/credentials', { parentOf: 'st1', login: 'ali', password: 'par11' });

  // o'qituvchi
  const t = new Client(), t2 = new Client();
  await t.call('POST', '/api/auth/login', { user: 'anna', password: 'abcd' });
  await t2.call('POST', '/api/auth/login', { user: 'anna', password: 'abcd' });
  let r = await t.call('POST', '/api/auth/password', { old: 'xato', new: 'newpass' }); ok(r.s === 400, 'noto‘g‘ri joriy parol');
  r = await t.call('POST', '/api/auth/password', { old: 'abcd', new: 'abc' }); ok(r.s === 400, 'qisqa yangi parol');
  r = await t.call('POST', '/api/auth/password', { old: 'abcd', new: 'abcd' }); ok(r.s === 400, 'bir xil parol');
  r = await t.call('POST', '/api/auth/password', { old: 'abcd', new: 'newpass' }); ok(r.s === 200, 'o‘qituvchi parolni almashtirdi');
  r = await t.call('GET', '/api/session'); ok(r.s === 200 && r.j.role === 'teacher', 'almashtirgan qurilma kirgan holda qoladi');
  r = await t2.call('GET', '/api/session'); ok(r.s === 401, 'boshqa qurilmalar chiqarib yuboriladi');
  const x = new Client();
  r = await x.call('POST', '/api/auth/login', { user: 'anna', password: 'abcd' }); ok(r.s === 401, 'eski parol ishlamaydi');
  r = await x.call('POST', '/api/auth/login', { user: 'anna', password: 'newpass' }); ok(r.s === 200 && r.j.role === 'teacher', 'yangi parol ishlaydi');

  // o'quvchi va ota-ona bir xil login
  const s = new Client(), p = new Client();
  await s.call('POST', '/api/auth/login', { user: 'ali', password: 'stud1' });
  await p.call('POST', '/api/auth/login', { user: 'ali', password: 'par11' });
  r = await s.call('POST', '/api/auth/password', { old: 'stud1', new: 'par11' }); ok(r.s === 400, 'o‘quvchi ota-ona parolini tanlay olmaydi');
  r = await s.call('POST', '/api/auth/password', { old: 'stud1', new: 'stud2' }); ok(r.s === 200, 'o‘quvchi parolni almashtirdi');
  r = await p.call('GET', '/api/session'); ok(r.s === 200 && r.j.role === 'parent', 'ota-ona sessiyasi buzilmadi');
  r = await p.call('POST', '/api/auth/password', { old: 'par11', new: 'stud2' }); ok(r.s === 400, 'ota-ona o‘quvchi parolini tanlay olmaydi');
  r = await p.call('POST', '/api/auth/password', { old: 'par11', new: 'par22' }); ok(r.s === 200, 'ota-ona parolni almashtirdi');
  const y = new Client(), z = new Client();
  r = await y.call('POST', '/api/auth/login', { user: 'ali', password: 'stud2' }); ok(r.s === 200 && r.j.role === 'student', 'o‘quvchi yangi paroli');
  r = await z.call('POST', '/api/auth/login', { user: 'ali', password: 'par22' }); ok(r.s === 200 && r.j.role === 'parent', 'ota-ona yangi paroli');

  // kirmagan foydalanuvchi
  r = await new Client().call('POST', '/api/auth/password', { old: 'a', new: 'bbbb' }); ok(r.s === 401, 'kirishsiz taqiqlangan');
  // administrator avvalgidek ishlaydi
  r = await admin.call('POST', '/api/auth/password', { old: 'secret123', new: 'secret456' }); ok(r.s === 200, 'admin parolni almashtirdi');
  r = await new Client().call('POST', '/api/auth/login', { user: 'boss', password: 'secret456' }); ok(r.s === 200, 'admin yangi paroli');

  console.log(`password.js: ${pass} ta o‘tdi, ${failN} ta xato`);
  server.close();
  process.exit(failN ? 1 : 0);
})();
