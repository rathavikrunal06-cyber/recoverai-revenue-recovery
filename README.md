# RecoverAI — Revenue Recovery & Smart Dunning Engine



RecoverAI turns a failed-payment signal into a bounded recovery workflow. It classifies the failure, selects a recovery route, applies customer-protection guardrails, and preserves a transaction-level audit trail.

> This is a Buildathon demonstration using synthetic webhook events and simulated recovery actions. It is not connected to a live Razorpay account, does not send customer messages, and must not be used to initiate real payment actions without the appropriate Razorpay integration, consent handling, and compliance review.

## Problem

Payment failures, checkout drop-offs, mandate bounces, and overdue collections are often handled with one-size-fits-all retries. That wastes recovery opportunities and can create unnecessary customer contact, duplicate-charge risk, or margin loss.

## What the demo proves

1. **Detect:** ingest a payment-failure webhook and normalise its reason, method, bank, value, and timing.
2. **Decide:** recommend a channel such as UPI fallback, a payment link, or a salary-window retry.
3. **Bound:** prevent duplicate actions with idempotency, apply retry/contact limits, respect low-confidence paths, and permit human override.
4. **Recover or stop:** simulate a recovery outcome, or stop/escalate safely when confidence or eligibility is insufficient.
5. **Audit:** show the decision, guardrails, action payload, and final status for every event.


## Run locally

Prerequisite: Node.js 20+.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

For a production bundle:

```bash
npm run build
npm start
```

## Project boundaries

- All payment rails, notifications, recovery links, and outcomes are demonstration simulations.
- Store only the minimum required data; mask PII in exported reports.
- Never retry or contact a customer after a stop rule, opt-out, duplicate-action risk, or low-confidence/compliance escalation.
- A production deployment must verify webhook signatures, use Razorpay-supported APIs, persist idempotency keys, obtain required customer consent, and be reviewed for applicable RBI, PCI DSS, and data-protection obligations.

## Repository map

- `server.ts` — simulated webhook ingestion, decision flow, in-memory demo data, and API routes.
- `src/components/` — demo dashboard and audit/guardrail views.
- `src/utils/recoveryPolicyEvaluation.ts` — factual policy-evaluation utility for batch evidence.
- `src/utils/piiMasker.ts` and `src/utils/exportReports.ts` — export and masking helpers.

