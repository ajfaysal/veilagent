const assert = require('assert');
const { createPolicy, evaluatePayment, settle, isPlausiblePayAddress } = require('../app/app.js');
const alice = 'A'.repeat(60), bob = 'B'.repeat(60), mallory = 'M'.repeat(60);
const p = createPolicy({ perPaymentCap: 100, dailyCap: 250, approvalThreshold: 50, allowlist: [alice, bob] });
assert.strictEqual(isPlausiblePayAddress(alice), true);
assert.strictEqual(isPlausiblePayAddress('0x123'), false);
assert.strictEqual(evaluatePayment(p, { payAddress: alice, amount: 20 }).verdict, 'allow');
assert.strictEqual(evaluatePayment(p, { payAddress: alice, amount: 80 }).verdict, 'needs-approval');
assert.strictEqual(evaluatePayment(p, { payAddress: alice, amount: 150 }).verdict, 'deny');
assert.strictEqual(evaluatePayment(p, { payAddress: mallory, amount: 10 }).verdict, 'deny');
assert.strictEqual(settle(p, { payAddress: alice, amount: 80, label: 'Alice' }, false).status, 'pending-approval');
assert.strictEqual(settle(p, { payAddress: alice, amount: 80, label: 'Alice' }, true).status, 'settled-simulated');
assert.strictEqual(settle(p, { payAddress: bob, amount: 90, label: 'Bob' }, true).status, 'settled-simulated');
assert.strictEqual(evaluatePayment(p, { payAddress: alice, amount: 90 }).verdict, 'deny'); // daily cap
assert.strictEqual(p.log.length, 2);
assert.ok(p.log.every(e => e.simulated && e.fingerprint.length === 8));
console.log('all policy tests passed');
