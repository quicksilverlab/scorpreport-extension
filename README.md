# ScorpReport 2026 — Offline S-Corp vs. LLC & 1099 Chrome Extension

> **No estimate for New Hampshire.** A New Hampshire business tax comparison needs gross receipts and other business details that this calculator does not collect. Saved New Hampshire scenarios show “Not available” and disable the CPA brief.

100% offline Chrome Manifest V3 toolbar calculator for **2026 US S-Corporation vs. Sole Proprietor / LLC** breakeven modeling — built with **zero browser permissions**, **zero network calls**, and **zero tracking**.

- **Web Calculator & 1-Page CPA PDF:** [scorpreport.com](https://scorpreport.com)
- **Standalone Node CLI / Library:** [`quicksilverlab/scorp-2026-calc`](https://github.com/quicksilverlab/scorp-2026-calc)
- **Privacy Policy:** [quicksilverlab.com/privacy](https://quicksilverlab.com/privacy)

## What It Models Locally

- **2026 Federal Rules:** IRS Rev. Proc. 2025-32 brackets, Social Security wage base, Medicare/Additional Medicare, and permanent IRC §199A QBI rules under OBBBA (P.L. 119-21).
- **51 US Jurisdictions:** 49 states plus DC and New York City S-Corp entity surtaxes and annual minimums (including CA 1.5% / $800 minimum, NYC 8.85% GCT, IL 1.5% PPRT, TN Franchise & Excise, and DC).
- **May 2025 BLS OEWS Wage Sensitivity:** Side-by-side P25 (Lower Market), P50 (Median), and P75 (Experienced) reasonable-salary table across common solo-founder & agency SOC codes.
- **Honest Verdicts & Trap Flags:** Explicitly surfaces when staying an LLC saves money over electing S-Corp, plus §199A QBI wage-drag and Solo 401(k) ceiling impacts.
- **1-Click CPA Brief (.md):** Copies a clean Markdown summary of all 2026 inputs, line items, and state traps for CPA planning calls.

## Zero-Permission Privacy Guarantee

- `"permissions": []` and no `host_permissions` in [`manifest.json`](./manifest.json).
- Automated CI tests enforce zero network APIs (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`) anywhere in extension JavaScript.
- Only remembers your last calculator inputs inside extension-scoped `localStorage`.

## Load Unpacked in Chrome

1. Clone or download this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this directory.

## Run Tests

```bash
npm test
```

> Educational tax estimate only — confirm elections, Form 2553 timing, and reasonable compensation with a licensed CPA.
