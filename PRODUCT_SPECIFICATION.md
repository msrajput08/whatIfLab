# Product specification and implementation scope

The first release helps visitors change an assumption, see the numerical consequence, inspect its method and share a reproducible scenario. It also provides dated comparisons and a small, attributed source discovery feed. It makes no prediction, financial-advice, disaster-model, live trading or universal news-coverage claim.

## Implemented tool catalogue

| Group                | Tools                                                                                                                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Money                | Compound interest; constant-rate inflation; loan payment; mortgage payment; interest-rate impact; savings goal; retirement savings                                                              |
| Household costs      | Fuel-price impact; electricity cost                                                                                                                                                             |
| Science              | Weight on planets; constant-speed space travel; light travel time; sound travel time; kinetic energy; Earth rotation surface speed                                                              |
| Time and habits      | Screen time; life in weeks; sleep time; commute time; reading time; study planner; water use                                                                                                    |
| Everyday mathematics | Percentage; percentage change; discount; temperature; length conversion; date difference; age; speed/distance/time; fuel efficiency; rectangle area; cylinder volume; weighted grade; work time |
| Sport                | Cricket net run rate using explicitly competition-adjusted innings inputs                                                                                                                       |

All 36 tools have dedicated URLs, labeled inputs, numerical constraints, defaults, methodology, assumptions and worked examples. Outputs include a visual/table when appropriate, reset, CSV, print, result image, share controls and an attributed embed. Sharing input values requires explicit opt-in; the share fragment is decoded and validated in the browser. Browser support can affect native share/clipboard behavior; a copyable URL remains available.

Two additional data experiences compare country population/GDP/life expectancy and convert between available ECB reference currencies. Country ratios are suppressed for different observation years or a missing/zero denominator. Displaying a currency symbol in a hypothetical calculator does not perform foreign-exchange conversion.

## Public experience

Editorial masthead, compact navigation, search, category browsing, original tool descriptions, accessible chart tables, source attribution, independent edition/language/currency/unit settings, RTL shell, policies, contact route and empty/error states are implemented. The taxonomy defines 24 categories; nine calculator categories are static landing pages, with additional populated editorial categories served by D1. Empty categories are not manufactured for SEO.

## Editorial and administration

Authorized editors can review/correct/retract source stories, manage original articles and categories, inspect provider health and jobs, maintain translation review states, inspect datasets and audit records, and pause news or the site. Revision checks reject conflicting edits. An enabled source is not equivalent to a verified factual article; source status and geography inference remain visible.

## Commercial workflows implemented

Published-content search covers calculators, original articles, reviewed article translations and attributed news. Six sourced original explainers include embedded calculators. The geographic explorer covers 249 ISO countries/territories with approximate positions, region mappings and an accessible table; missing area data is shown as unavailable.

Opt-in first-party measurement records page views, tool completions, share/download/search actions, session starts, return observations and Web Vitals samples. Admin displays aggregate dimensions and arithmetic means with limitations. Coverage trends count connected-source items in two 24-hour windows; popular tools require at least five observed completions. Neither is presented as worldwide popularity or total traffic.

Article translations progress from draft to reviewed to published. The unchanged reviewed version appears at a locale URL, in full-text search, reciprocal hreflang and its sitemap. A source revision withdraws the translation for review. Public source status and admin source-failure/daily-budget alerts are implemented. Ad slots, ads.txt and the Google CMP/AdSense loader remain off until real owner configuration and consent.

## Remaining master-brief requirements

- Production hosting, actual D1/Access identity, monitored contact, deployed cron, recovery and real-user acceptance remain unverified.
- Comprehensive local and multilingual reporting needs additional trustworthy sources, appropriate publisher rights and editorial capacity. Six official feeds are not universal news coverage.
- Full tool/interface translations, native review and cross-language story clustering remain unfinished. The article workflow is implemented; translated production content is not fabricated.
- Advanced physical simulations, historical CPI, local tax/minimum-wage/cost-of-living data, weather and football/tournament engines are not part of the 36-tool catalogue.
- Search Console, billing/revenue integrations, real CMP account validation, AdSense approval, actual revenue and field p75 performance require connected services and observed data.
- Load testing, deployed abuse controls, independent accessibility review, screen readers and real-device acceptance remain release work.

The requested deliverable remains a production service. These gaps are tracked explicitly; the implementation milestone is not a declaration that the full master brief is complete.
