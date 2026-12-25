# VeilAgent — private payments for AI agents

Give your AI agent a spending policy — per-payment cap, daily cap, a payee
allowlist, and human approval above a threshold — and let it pay people
privately. Every agent payment request is checked against the policy first,
then settled as a shielded AnomaPay transfer, so the public chain sees
neither who was paid nor how much. The owner keeps a private audit log.

Built by DevFaysal.

## What is real in this demo

- **Policy engine** (`app.js`): allowlist, per-payment and daily caps,
  approval threshold, pay-address format check — every verdict explained.
- **Approval flow**: payments above the threshold pause for the human.
- **Private audit log**: each settled payment is fingerprinted and logged
  for the owner only.
- **Tests** (`test/policy.test.js`): `node --test test/policy.test.js`.

## Honest integration boundary

Settlement in this demo is **simulated and labelled as simulated** — it is
never presented as a live shielded transfer. The `AnomaPayAdapter` in
`app.js` mirrors the `@anomaorg/anoma-app-sdk` flow
(`initWasm` → `createUserKeyring` → `encodePayAddress` /
`isValidPayAddress` → TransferBuilder mint / shielded transfer / burn).
Live submission of mint/transfer/burn parameters goes through the AnomaPay
backend/indexer, which requires Heliax-issued credentials; once issued,
the adapter's simulated settle is replaced by the SDK call and nothing
else in the policy layer changes.

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
```

Try: pay Alice 20 (allowed), Bob 80 (human approval), a stranger 10
(denied — not on the allowlist), Alice 150 (denied — over the cap).
