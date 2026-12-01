# Cost model

Planning model dated **1 December 2026**, in USD before taxes. This is not a bill or a capacity benchmark. The project has not incurred a configured paid deployment.

## Infrastructure assumptions

**This numeric scenario was modeled for v0.1. It is not a v0.2 capacity estimate.** Consented page/event/Web Vitals requests, configuration fetches, FTS searches, translation triggers and additional provider ingestion increase requests and D1 writes. Measure opt-in rate, events per session, indexed rows and CPU on staging before using any budget estimate below. A one-million-write assumption may be exceeded substantially.


Use a 30-day month, four billable Worker invocations per pageview, average five CPU milliseconds per invocation, and at most 2,880 scheduled invocations, modeled at 50 ms each in this historical Paid-plan scenario. Count assets because this implementation runs the Worker first. Assume D1 stays below 5 GB, 50 indexed rows read per pageview on average and one million writes/month including index/maintenance work. Those usage assumptions must be replaced with measurements.

Cloudflare Workers Paid has a $5 account minimum, including 10 million requests and 30 million CPU milliseconds monthly; excess costs $0.30/million requests and $0.02/million CPU milliseconds. Free has daily request and per-invocation CPU limits and is not assumed sufficient for the ingestion workload. [Official Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).

| Monthly pageviews | Assumed Worker requests | CPU ms, excluding cron | Modeled Workers Paid cost |
| ----------------- | ----------------------- | ---------------------- | ------------------------- |
| 10,000            | 40,000                  | 200,000                | $5.00                     |
| 100,000           | 400,000                 | 2,000,000              | $5.00                     |
| 1,000,000         | 4,000,000               | 20,000,000             | $5.00                     |
| 10,000,000        | 40,000,000              | 200,000,000            | About $17.40              |

Formula: `5 + max(requests − 10m, 0)/1m × 0.30 + max(CPU_ms − 30m, 0)/1m × 0.02`. At the largest scenario, adding the bounded cron allowance changes the estimate by less than one cent. Bots, repeated API requests and additional assets can change these totals materially. At 50 ms instead of 5 ms average, the 10-million-pageview estimate becomes about $53.40. Do not promise the smaller estimate without measuring.

D1 Paid includes 25 billion reads, 50 million writes and 5 GB storage monthly. Under the assumptions above, even 10 million pageviews produces 500 million reads, so modeled additional D1 charges are $0. Excess rates are $0.001/million reads, $1/million writes and $0.75/GB-month. D1 counts scanned/indexed rows, not just API calls. [Official D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).

Logging changed to GB-based Observability pricing on 1 December 2026. Paid includes 50 GB ingestion and 10 GB-month storage; excess is $0.25/GB and $0.10/GB-month respectively. At 10% sampling, 40 million invocations and an assumed 1 KB log/event, approximately 4 GB ingestion and 0.93 GB-month at seven-day retention remain within those allowances. Actual enriched event sizes and other account usage matter. [Official Observability pricing](https://developers.cloudflare.com/observability/pricing/).

## Other costs and controls

There are no required paid news, AI or translation API subscriptions in this implementation. R2, paid email, analytics and queues are not used. Domain registration, Access seat eligibility, future publisher agreements, consent tooling, taxes and existing account consumption are excluded and need owner quotes/review.

Editing is not free simply because feeds are free. As an illustrative planning allowance only, 8–20 hours/week over four weeks at an owner-chosen $15/hour costs $480–1,200/month. That is not a market salary quote and does not staff global 24/7 news. Translation/native review, accessibility review and support add unpriced work.

The owner's current deployment targets Workers Free. The Wrangler configuration omits custom CPU limits because Cloudflare rejects that setting on Free (API error 100328). The platform's plan limits apply; removing the override does not increase the Free allowance. Actual cron CPU and live source refresh still require verification. [Official Worker limits](https://developers.cloudflare.com/workers/platform/limits/).

Current engineering controls: ingestion enabled for the approved production target, 96 runs/day, 60 changed stories/run, source intervals and backoff, response-size/time limits, bounded result sets, retention cleanup and 10% log sampling. Owner controls still required: account spending limit/email alerts, billing review and abuse rules. A platform spending limit can interrupt service; test the intended failure mode. Optimize Worker-first asset routing and repeated D1 reads only after measuring a staging workload.

No traffic or revenue forecast is included. Shared-account included allowances cannot be counted twice across the owner's other applications.
