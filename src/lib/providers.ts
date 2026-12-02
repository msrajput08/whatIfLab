export const providers = [
  {
    id: 'nasa',
    name: 'NASA',
    url: 'https://www.nasa.gov/feed/',
    host: 'www.nasa.gov',
    type: 'rss',
    enabled: true,
    intervalMinutes: 15,
    license:
      'Conditional editorial use; headline and link only. No third-party media or implied endorsement.',
    terms: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    coverage: 'NASA announcements; international relevance, English source text',
    reviewed: '2026-11-30',
  },
  {
    id: 'usgs',
    name: 'U.S. Geological Survey',
    url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson',
    host: 'earthquake.usgs.gov',
    type: 'geojson',
    enabled: true,
    intervalMinutes: 15,
    license:
      'USGS-produced numeric information: U.S. public domain. Credit USGS and underlying contributors; no third-party media.',
    terms: 'https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits',
    coverage: 'Worldwide magnitude 4.5+ events in the past day; observations may be revised',
    reviewed: '2026-11-30',
  },
  {
    id: 'worldbank',
    name: 'World Bank',
    url: 'https://api.worldbank.org/v2/',
    host: 'api.worldbank.org',
    type: 'indicators',
    enabled: true,
    intervalMinutes: 10080,
    license:
      'Whitelisted indicators CC BY 4.0 plus World Bank dataset terms. Retain indicator-level underlying source credits.',
    terms: 'https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets',
    coverage: 'Available economies only; observation years differ and missing data is preserved',
    reviewed: '2026-11-30',
  },
  {
    id: 'ecb',
    name: 'European Central Bank',
    url: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml',
    host: 'www.ecb.europa.eu',
    type: 'fx',
    enabled: true,
    intervalMinutes: 60,
    license:
      'Reuse with accurate reproduction and attribution; no endorsement. Derived cross-rates are calculations by WhatIf Lab.',
    terms: 'https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html',
    coverage:
      'Published currencies; dated reference rates, normally business-day updates, not transaction quotes',
    reviewed: '2026-11-30',
  },
  {
    id: 'gdelt',
    name: 'GDELT',
    url: 'https://api.gdeltproject.org/api/v2/doc/doc?query=climate&mode=artlist&format=json&maxrecords=20&timespan=1d',
    host: 'api.gdeltproject.org',
    type: 'discovery',
    enabled: false,
    intervalMinutes: 30,
    license:
      'GDELT dataset reuse with attribution; publisher text and image rights not included. Metadata discovery only; editorial review required.',
    terms: 'https://www.gdeltproject.org/about.html',
    coverage: 'Optional broad discovery; endpoint returned HTTP 503 during verification',
    reviewed: '2026-11-30',
  },
  {
    id: 'ecb-news',
    name: 'European Central Bank press releases',
    url: 'https://www.ecb.europa.eu/rss/press.html',
    host: 'www.ecb.europa.eu',
    type: 'rss',
    enabled: true,
    intervalMinutes: 15,
    license:
      'Attributed accurate reuse under ECB terms. Only press-release URLs; named-author speeches and papers excluded. No media.',
    terms: 'https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html',
    coverage: 'Euro-area monetary and institutional announcements, English',
    reviewed: '2026-12-01',
  },
  {
    id: 'fed',
    name: 'Federal Reserve Board',
    url: 'https://www.federalreserve.gov/feeds/press_monetary.xml',
    host: 'www.federalreserve.gov',
    type: 'rss',
    enabled: true,
    intervalMinutes: 15,
    license:
      'Board-produced public-domain information with credit; no third-party material, seals or images.',
    terms: 'https://www.federalreserve.gov/disclaimer.htm',
    coverage: 'US monetary-policy announcements; not general national reporting',
    reviewed: '2026-12-01',
  },
  {
    id: 'govuk',
    name: 'UK Government',
    url: 'https://www.gov.uk/search/news-and-communications.atom',
    host: 'www.gov.uk',
    type: 'atom',
    enabled: true,
    intervalMinutes: 15,
    license:
      'Open Government Licence v3 with attribution; official metadata only, no logos or third-party media.',
    terms: 'https://www.gov.uk/help/reuse-govuk-content',
    coverage:
      'UK government announcements, including international statements; official viewpoint, not independent reporting',
    reviewed: '2026-12-01',
  },
  {
    id: 'beehive',
    name: 'New Zealand Government',
    url: 'https://www.beehive.govt.nz/rss.xml',
    host: 'www.beehive.govt.nz',
    type: 'rss',
    enabled: true,
    intervalMinutes: 15,
    license:
      'Crown content may be reproduced accurately with attribution; third-party content, photos and logos excluded.',
    terms: 'https://www.beehive.govt.nz/copyright',
    coverage: 'New Zealand government announcements; official viewpoint, not independent reporting',
    reviewed: '2026-12-01',
  },
] as const;
export const indicators = [
  {
    id: 'SP.POP.TOTL',
    name: 'Population',
    unit: 'people',
    attribution:
      'World Bank WDI; UN Population Division, national statistical offices, Eurostat and UN Statistics Division',
  },
  {
    id: 'NY.GDP.MKTP.CD',
    name: 'GDP (current US$)',
    unit: 'USD',
    attribution:
      'World Bank WDI; national statistical organizations, central banks, OECD and World Bank staff',
  },
  {
    id: 'SP.DYN.LE00.IN',
    name: 'Life expectancy at birth',
    unit: 'years',
    attribution:
      'World Bank WDI; UN Population Division, national statistical offices and Eurostat',
  },
];
