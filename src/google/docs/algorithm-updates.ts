export const algorithmUpdatesDocs = `
# Google Algorithm Updates Reference

The \`analytics_drop_attribution\` tool correlates traffic drops with major known Google Algorithm Updates and Search policy changes. The following updates are currently tracked.

Primary source: [Google Search Status Dashboard - Ranking history](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history). Secondary sources: [Google Search Central Blog](https://developers.google.com/search/blog), [Search Engine Land](https://searchengineland.com/), and [Search Engine Journal](https://www.searchenginejournal.com/google-algorithm-history/).

Last verified: **2026-12-20**. Dates are rollout start dates as reported by Google. Some updates roll out over days or weeks, so ranking effects can extend beyond the start date.

## 2026

| Date | Update Name | Impact Area |
|------|-------------|-------------|
| 2026-12-08 | December 2026 Spam Update | Spam / Content Quality |
| 2026-12-02 | December 2026 Core Update | General Ranking / Personalization |
| 2026-11-10 | November 2026 Core Update | General Ranking |
| 2026-09-24 | September 2026 Spam Update | Spam / Content Quality |
| 2026-08-30 | Site Reputation Policy Update (EEA Enforcement) | Site Reputation / Manual Actions |
| 2026-08-18 | August 2026 Spam Update | Spam / Content Quality |
| 2026-06-24 | June 2026 Spam Update | Spam / Content Quality |
| 2026-06-15 | Back Button Hijacking Spam Policy (Enforcement) | UX / Deceptive Redirects |
| 2026-05-21 | May 2026 Core Update | General Ranking |
| 2026-05-15 | Spam Policies Extended to Generative AI Responses | AI Search / Spam |
| 2026-03-27 | March 2026 Core Update | General Ranking |
| 2026-03-24 | March 2026 Spam Update | Spam / Content Quality |
| 2026-02-05 | February 2026 Discover Core Update | Discover Feed |

> Note: Google preannounced the December 2026 core update on 2026-11-24, but the rollout began on 2026-12-02. The attribution tool uses the rollout start date.

## 2025

| Date | Update Name | Impact Area |
|------|-------------|-------------|
| 2025-12-11 | December 2025 Core Update | General Ranking |
| 2025-08-26 | August 2025 Spam Update | Spam / Content Quality |
| 2025-06-30 | June 2025 Core Update | General Ranking |
| 2025-03-13 | March 2025 Core Update | General Ranking |

## 2024

| Date | Update Name | Impact Area |
|------|-------------|-------------|
| 2024-12-19 | December 2024 Spam Update | Spam / Content Quality |
| 2024-12-12 | December 2024 Core Update | General Ranking |
| 2024-11-11 | November 2024 Core Update | General Ranking |
| 2024-08-15 | August 2024 Core Update | General Ranking / Quality |
| 2024-06-20 | June 2024 Spam Update | Content Quality / Spam |
| 2024-05-14 | AI Overviews Rollout | Search Features / SERP |
| 2024-05-06 | Site Reputation Abuse (Manual Actions) | Parasite SEO / Spam |
| 2024-03-05 | March 2024 Core Update | General Ranking / Quality |
| 2024-03-05 | March 2024 Spam Update | Spam / Content Quality |

## 2023

| Date | Update Name | Impact Area |
|------|-------------|-------------|
| 2023-11-08 | November 2023 Reviews Update | Review Content |
| 2023-11-02 | November 2023 Core Update | General Ranking |
| 2023-10-05 | October 2023 Core Update | General Ranking |
| 2023-10-04 | October 2023 Spam Update | Spam / Multi-language |
| 2023-09-14 | September 2023 Helpful Content Update | Quality / Value |
| 2023-08-22 | August 2023 Core Update | General Ranking |
| 2023-04-12 | April 2023 Reviews Update | Review Content |
| 2023-03-15 | March 2023 Core Update | General Ranking |
| 2023-02-21 | February 2023 Product Reviews Update | Product Reviews |

## 2022

| Date | Update Name | Impact Area |
|------|-------------|-------------|
| 2022-12-14 | December 2022 Link Spam Update | Link Spam / SpamBrain |
| 2022-12-05 | December 2022 Helpful Content Update | Quality / Value |
| 2022-10-19 | October 2022 Spam Update | Spam |
| 2022-09-20 | September 2022 Product Review Update | Product Reviews |
| 2022-09-12 | September 2022 Core Update | General Ranking |
| 2022-08-25 | August 2022 Helpful Content Update | Quality / Value |
| 2022-07-27 | July 2022 Product Reviews Update | Product Reviews |
| 2022-05-25 | May 2022 Core Update | General Ranking |
| 2022-03-23 | March 2022 Product Reviews Update | Product Reviews |
| 2022-02-22 | Page Experience Update for Desktop | Page Experience / UX |

## Upcoming

Google preannounced the **January 2027 Core Update** on 2026-12-16. It is scheduled to roll out in January 2027 and focuses on freshness and longer, more complex queries. It is not yet included in the attribution timeline.

## How Attribution Works
When a traffic drop is detected, the system checks if it occurred within **+/- 2 days** of any tracked rollout start date. If it matches, the update is flagged as a potential primary cause of the drop. Because updates can roll out over days or weeks, a drop later in a rollout may not be flagged automatically; use this timeline as context.
`;

export default algorithmUpdatesDocs;
