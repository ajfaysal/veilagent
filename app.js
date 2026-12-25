// VeilAgent policy engine — pure logic, shared by demo UI and tests.
// Settlement is simulated in this demo and labelled as such; the
// AnomaPayAdapter mirrors the @anomaorg/anoma-app-sdk TransferBuilder flow
// (mint -> shielded transfer -> burn) for the live swap-in.
(function (root) {
  'use strict';

  function isPlausiblePayAddress(addr) {
    // Demo-level format check only. Live build replaces this with the SDK's
    // isValidPayAddress (Base64URL, 135 bytes, CRC32 checksum).
    return typeof addr === 'string' && /^[A-Za-z0-9_-]{40,220}$/.test(addr.trim());
  }

  function createPolicy({ perPaymentCap, dailyCap, approvalThreshold, allowlist }) {
    return {
      perPaymentCap, dailyCap, approvalThreshold,
      allowlist: new Set(allowlist || []),
      spentToday: 0, log: [],
    };
  }

  // Returns {verdict: 'allow'|'needs-approval'|'deny', reasons: []}
  function evaluatePayment(policy, req) {
    const reasons = [];
    if (!isPlausiblePayAddress(req.payAddress)) reasons.push('invalid pay address format');
    if (!policy.allowlist.has(req.payAddress)) reasons.push('payee not on allowlist');
    if (!(req.amount > 0)) reasons.push('amount must be positive');
    if (req.amount > policy.perPaymentCap) reasons.push('exceeds per-payment cap');
    if (policy.spentToday + req.amount > policy.dailyCap) reasons.push('exceeds daily cap');
    if (reasons.length) return { verdict: 'deny', reasons };
    if (req.amount > policy.approvalThreshold)
      return { verdict: 'needs-approval', reasons: ['above human-approval threshold'] };
    return { verdict: 'allow', reasons: [] };
  }

  function hashEntry(s) { // demo audit fingerprint (not cryptographic)
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(16).padStart(8, '0');
  }

  // Simulated shielded settlement. Live: adapter.submitTransfer(parameters).
  function settle(policy, req, approvedByHuman) {
    const ev = evaluatePayment(policy, req);
    if (ev.verdict === 'deny') return { status: 'denied', ...ev };
    if (ev.verdict === 'needs-approval' && !approvedByHuman)
      return { status: 'pending-approval', ...ev };
    policy.spentToday += req.amount;
    const entry = {
      payee: req.label || 'payee', amount: req.amount, token: req.token || 'USDT',
      memo: req.memo || '', simulated: true,
      fingerprint: hashEntry(req.payAddress + req.amount + policy.log.length),
    };
    policy.log.push(entry);
    return { status: 'settled-simulated', entry };
  }

  const AnomaPayAdapter = {
    // Live swap-in points (docs.anoma.net): initWasm(), createUserKeyring(),
    // encodePayAddress(extractUserPublicKeys(keyring)), isValidPayAddress(),
    // TransferBuilder mint/transfer/burn parameters -> TransferBackendClient.
    // Backend/indexer submission requires Heliax-issued credentials.
    mode: 'simulated-until-backend-credentials',
  };

  const api = { isPlausiblePayAddress, createPolicy, evaluatePayment, settle, AnomaPayAdapter };
  if (typeof module !== 'undefined') module.exports = api;
  root.VeilAgent = api;
})(typeof window !== 'undefined' ? window : globalThis);
