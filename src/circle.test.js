const assert = require('assert');
const { seeded } = require('./seed');
const env = seeded(), G = env.ctx, S = env.sheets;
const call = (fn, ...args) => { const r = JSON.parse(G.doPost({ postData: { contents: JSON.stringify({ fn, args }) } }).s); if (!r.ok) throw new Error(r.error); return r.result; };
let pass = 0; const ok = (c, m) => { assert(c, m); pass++; console.log('PASS', m); };
G.setup();
const login = e => { delete env.cache['wait:' + e]; call('requestCode', e); const c = env.mail[env.mail.length - 1].subject.match(/(\d{6})/)[1]; return call('verifyCode', e, c).token; };
const dad = login('setgrowtrain@gmail.com'), kid = login('ileannab24@gmail.com');
// each saves a public summary with the record
const L = call('listAthletes', dad).athletes; const mine = L.find(a => a.owner === 'setgrowtrain@gmail.com');
mine.pub = { name: 'Nicholas', pts: 420, wkN: 3, streak: 2, badges: [{ id: 'first', d: '2026-11-25' }] };
ok(call('saveAthlete', dad, mine).ok, 'dad saves record with pub');
const kr = call('listAthletes', kid).athletes[0]; kr.pub = { name: 'Ileanna', pts: 300, wkN: 4, streak: 3, badges: [] };
ok(call('saveAthlete', kid, kr).ok, 'daughter saves record with pub');
const c = call('circle', kid);
const names = c.people.map(p => p.name + ':' + p.rel);
console.log(names);
ok(c.people.some(p => p.name === 'Nicholas' && p.rel === 'family' && p.pub.pts === 420), 'daughter sees dad in family with his points');
ok(c.people.some(p => p.rel === 'family' && /cynsere/i.test(p.name)), 'daughter sees her brother (sibling through dad)');
ok(c.people.some(p => p.rel === 'me'), 'daughter sees herself');
ok(!JSON.stringify(c).includes('"log"') && !JSON.stringify(c).includes('meals'), 'no workout logs or meals in the circle data');
// friends
S.Users.appendRow(['asa@example.com', 'Asa Friend', 'athlete', true, '']);
const mom = login('asa@example.com');
ok(call('saveAthlete', mom, { id: 'asa1', a: { name: 'Asa Friend' }, updated: Date.now(), pub: { name: 'Asa', pts: 150, wkN: 2, streak: 1, badges: [] } }).ok, 'friend has a profile');
let err = ''; try { call('friendInvite', kid, 'nobody@x.com'); } catch (e) { err = e.message; }
ok(/sign up/i.test(err), 'cannot add someone who is not a member');
ok(call('friendInvite', kid, 'asa@example.com').sent, 'friend request sent');
ok(call('circle', mom).requests.some(r => r.email === 'ileannab24@gmail.com'), 'request shows for the other person');
ok(!call('circle', mom).people.some(p => p.rel === 'friend'), 'not friends until accepted');
call('friendRespond', mom, 'ileannab24@gmail.com', true);
ok(call('circle', mom).people.some(p => p.rel === 'friend' && p.name === 'Ileanna'), 'after accepting, friend appears');
ok(call('circle', kid).people.some(p => p.rel === 'friend' && p.name === 'Asa' && p.pub.pts === 150), 'and the daughter sees her friend too');
ok(!call('circle', dad).people.some(p => p.name === 'Asa'), 'dad does not see his daughter\'s friend');
call('friendRemove', kid, 'asa@example.com');
ok(!call('circle', mom).people.some(p => p.rel === 'friend'), 'removed friend disappears');
console.log(pass, 'passed');
