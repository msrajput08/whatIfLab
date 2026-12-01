# Data sources, rights and provenance

Provider registry: `src/lib/providers.ts`; parser restrictions: `src/server/adapters.ts`; database seed: `migrations/0001_initial.sql` and `0004_news_sources.sql`. Terms were reviewed on 30 November 2026. This is a scoped reuse assessment, not a legal certification or a blanket license to republish news.

| Provider                                                                                      | Implemented use                                       | Conditions and actual coverage                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [NASA RSS](https://www.nasa.gov/feed/)                                                        | Title, canonical link, source/date metadata           | [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) is conditional. No full articles, third-party images, logos as endorsement or unrestricted-media assumption. English NASA announcements, not general world news.                              |
| [USGS earthquakes](https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson) | Numeric magnitude/place/time metadata and event links | [USGS rights guidance](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits). USGS-produced government numeric information with attribution; third-party exceptions still matter. Worldwide M4.5+ feed for the past day; records may be revised. |
| [World Bank API](https://api.worldbank.org/v2/)                                               | Three whitelisted indicators only                     | [Dataset terms](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets), CC BY 4.0 with underlying indicator credits. Excludes regional aggregate codes and missing values.                                                                                       |
| [ECB daily FX](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml)                 | Dated reference rates and derived cross-rates         | [ECB disclaimer](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html). Accurate reproduction and credit; no endorsement. Reference information, not an executable transaction quote.                                                              |
| [GDELT](https://www.gdeltproject.org/about.html)                                              | Optional, disabled discovery adapter                  | Dataset reuse does not confer publisher article/image rights. Discovered items require review. Probe returned HTTP 503; it is not a reliable connected production source in this release.                                                                                     |

## Bundled observations

Snapshots were fetched at **2026-11-30T21:24:01.326Z**. They contain actual retrieved records, not integration-test fixtures.

| Dataset                              | Included scope                                              |
| ------------------------------------ | ----------------------------------------------------------- |
| Six official-source metadata feeds            | 84 selected items combined                                  |
| Population, `SP.POP.TOTL`            | 215 ISO countries/territories with an available observation |
| GDP in current USD, `NY.GDP.MKTP.CD` | 212 countries/territories                                   |
| Life expectancy, `SP.DYN.LE00.IN`    | 215 countries/territories                                   |
| ECB rates                            | 30 currencies including EUR; source date 2026-11-30   |

The World Bank observation year belongs to each row. A 2026 fetch does not make all figures 2026 observations. Population credits include UN/national statistical sources; GDP credits include national agencies, central banks, OECD and World Bank; life expectancy credits include UN/national statistical sources and Eurostat. Those credits are in the registry and public data page.

## Refresh and retention

| Provider   | Minimum fetch interval after deployment and activation                  |
| ---------- | ----------------------------------------------------------------------- |
| NASA, USGS, ECB press, Federal Reserve, GOV.UK, Beehive | 15 minutes                                                              |
| ECB        | 60 minutes; upstream reference publication is normally on business days |
| World Bank | Seven days                                                              |
| GDELT      | 30 minutes if explicitly reviewed and enabled                           |

`INGESTION_ENABLED=false` by default. Cron is not running in production merely because it is configured in source. The scheduler uses ETags/Last-Modified, up to 60 changed/new stories per run, up to 96 admitted runs per UTC day, a 180-second lock and exponential retries capped at 24 hours. A truncated source batch clears validators so remaining records can be retried. Published uncorrected discovery items expire after 30 days; retractions/corrections are retained. Jobs retain 30 days; audit records 90 days.

News older than the refresh target is visibly flagged. Unavailable source refreshes are identified even if another source succeeded. Missing country matches produce an honest empty state. Country alias inference and a complete ISO region mapping must not be described as 249-country local reporting.

## Add a provider

Record endpoint, permitted fields, reuse conditions, geographic/language coverage and review date. Implement a bounded parser and explicit hostname allowlist. Add invalid/empty/oversized-response tests and provenance. Seed disabled; review rights and representative records before enabling. Never accept arbitrary user URLs as ingestion sources. Do not scrape paywalls or copy publisher bodies/images using GDELT discovery rights.

## Additional official news adapters

| Source | Endpoint and terms | Reuse scope |
| --- | --- | --- |
| ECB press | [RSS](https://www.ecb.europa.eu/rss/press.html), [terms](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html) | Headline/link/date metadata from `/press/pr/` only; named-author speeches and papers excluded. Accurate attribution; no logos or images. |
| Federal Reserve | [Monetary RSS](https://www.federalreserve.gov/feeds/press_monetary.xml), [terms](https://www.federalreserve.gov/disclaimer.htm) | Board monetary releases, attributed metadata. US policy jurisdiction is explicit, not inferred from publisher address. Third-party exceptions excluded. |
| GOV.UK | [News Atom](https://www.gov.uk/search/news-and-communications.atom), [reuse guidance](https://www.gov.uk/help/reuse-govuk-content) | Crown headline/link/date metadata under OGL v3; no third-party media. |
| New Zealand government | [Beehive RSS](https://www.beehive.govt.nz/rss.xml), [copyright](https://www.beehive.govt.nz/copyright) | Attributed Crown announcement metadata, accurately reproduced; no photographs or third-party material. |

All four endpoints returned parseable source records during the 30 November source check. Availability on that date is not an uptime guarantee. Source failure creates an admin alert and exponential retry state; recovery resolves the alert. The offline snapshot refresh script preserves the previous valid dataset if an upstream refresh is incomplete.

## Geographic database

The 249-country/territory point and region database derives from `world-countries` / mledoze/countries v5.1.0 under ODbL 1.0. The separate derivative is downloadable at `/data/geography.json` with its license at `/licenses/ODbL.txt`; attribution appears on the geography and data-source pages. Unknown negative source area for SJ is represented as null, never a negative area. This community metadata is separate from World Bank observations and does not draw political borders.
