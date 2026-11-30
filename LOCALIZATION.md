# Localization and geographic coverage

The registry includes **249 ISO 3166-1 countries/territories** and a standard language-code registry. A registry entry is an architectural capability, not translated content or local source coverage.

| Language                               | Current support                                                                                  | Indexing                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| English                                | Full current catalogue, methods, policies and administration                                     | Eligible only after production configuration |
| Spanish, French, German, Hindi, Arabic | Selected shared navigation/action labels; locale home routes; English content fallback disclosed | Partial locale routes are noindex            |
| Other registered source languages      | Language selection/filter infrastructure only                                                    | No translated landing pages                  |

No claim is made that native-language reviewers approved the five partial dictionaries. Arabic uses RTL, while English fallback main content is explicitly marked as English. Interface language, country edition, display currency, measurement system, source language and time zone are independent preferences. Local storage keeps preferences on the visitor's device. Edge country suggestion does not automatically redirect or determine language.

`Intl` provides supported number, currency, date and country-name formatting. Explicit unit labels remain authoritative; only supported fields are converted between metric/imperial. US and imperial gallons are distinguished in fuel efficiency. Calculator currency choice represents the input denomination; the separate ECB converter performs FX conversion.

## Verified examples and gaps

Browser checks exercised Arabic RTL with Germany selected and JPY formatting simultaneously, then restored English/global/USD. Country comparison was exercised with Brazil/Canada. Unit tests cover preference validation and ISO registry integrity. This is not an exhaustive browser test of all 249 countries, scripts, time zones or screen readers. Regional news mappings and title inference cover a subset; unassigned stories remain global.

## Publishing another language

1. Translate complete tool text, validation errors, methods, examples, policies and shared controls; do not translate formulas or corrupt decimal conventions.
2. Record reviewer identity and revision in translation memory. Native review is still required outside the software.
3. Add a complete locale build and test keyboard flow, numeral formatting, layout and equivalent calculations.
4. Only then index the locale, add reciprocal canonical/hreflang mappings and its sitemap entries. Do not submit English fallback pages as translated content.

Translation memory CRUD is implemented, but a full reviewed-content publishing pipeline remains to be built. The repository currently avoids inaccurate hreflang alternatives for untranslated tool pages.
