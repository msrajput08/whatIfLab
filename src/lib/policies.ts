export const policies: Record<
  string,
  { title: string; intro: string; sections: { heading: string; text: string }[] }
> = {
  about: {
    title: 'About WhatIf Lab',
    intro:
      'WhatIf Lab connects everyday questions with transparent calculations and source-attributed information.',
    sections: [
      {
        heading: 'What we publish',
        text: 'The initial collection covers money, science, space, time, education, travel and cricket arithmetic. Tools run deterministic formulas in your browser. Source discovery links to official information; it is not a substitute for an independently staffed global newsroom.',
      },
      {
        heading: 'A clear boundary between facts and scenarios',
        text: 'A source observation describes what a provider reported. A scenario describes what follows from chosen assumptions. We display those separately and do not present illustrative rates, lifespans or budgets as predictions.',
      },
      {
        heading: 'Who operates this project',
        text: 'WhatIf Lab is an independently developed project. No university, government agency, publisher or data provider endorses this service. We do not claim a newsroom staff, professional accreditation or an institutional affiliation.',
      },
    ],
  },
  privacy: {
    title: 'Privacy & cookies',
    intro:
      'Core tools work without an account. Personal calculator inputs are processed on your device.',
    sections: [
      {
        heading: 'Calculator inputs and sharing',
        text: 'Calculator inputs are not submitted to our server. If you explicitly choose to include inputs in a shared scenario, they are encoded in the URL fragment and can be read by anyone you send the link to. The fragment is not sent in an ordinary HTTP request. Downloaded result files contain the inputs or outputs you choose to export.',
      },
      {
        heading: 'Browser storage',
        text: 'We store edition, interface language, source-language preference, display currency, measurement units and time zone in local storage under whatif.preferences. These preferences support requested functionality. You can remove them through browser site-data settings. Optional first-party usage and Web Vitals measurement starts only after you opt in through Privacy choices. It records route, event, selected edition/language, a random session identifier and performance measurements, never calculator inputs or search text. Session hashes are kept for 30 days, event deduplication IDs for 7 days and aggregate counts for 90 days.',
      },
      {
        heading: 'Network and operational records',
        text: 'The hosting provider necessarily processes request information such as IP addresses and user agents. Application audit records are restricted to administrative changes and operational failures. The application does not store visitor IP addresses for profiling. Provider retention is governed by the owner’s Cloudflare account settings and must be confirmed before a public commercial launch.',
      },
      {
        heading: 'Administration and external links',
        text: 'Administrative access uses Cloudflare Access and an explicit allowed-email list. Administrative audit events retain the verified operator email, action and time. External source links, WhatsApp and sharing apps have their own privacy practices; they receive information when you choose to open or use them.',
      },
      {
        heading: 'Advertising and withdrawal',
        text: 'Advertisements stay off unless the operator supplies approved publisher settings and the Google certified consent manager is configured. Opting into advertising opens that consent manager; ads require its consent signals as well. Global Privacy Control prevents advertising activation. Privacy choices in the footer lets you withdraw optional measurement or ads. Server rate limiting uses short-lived hashed network identifiers for abuse prevention; raw IP addresses are not stored in application analytics.',
      },
    ],
  },
  terms: {
    title: 'Terms of use',
    intro:
      'Use WhatIf Lab to explore information and calculations with an understanding of their limits.',
    sections: [
      {
        heading: 'Educational use',
        text: 'Tools provide educational arithmetic and hypothetical scenarios. They are not individualized financial, medical, tax or legal advice. Results do not guarantee investment returns, health outcomes, qualification, travel time or a lender’s actual charges.',
      },
      {
        heading: 'Accuracy and revisions',
        text: 'We show methods and source context to make results inspectable. Software, inputs and upstream datasets can contain errors or change. Confirm consequential decisions against appropriate primary information and relevant professional advice. Report suspected errors through the contact or corrections page.',
      },
      {
        heading: 'Acceptable use',
        text: 'Do not attack the service, attempt unauthorized administrative access, impersonate the project or use embeds to deceive visitors. Automated access must respect capacity limits and source-provider terms. Republishing third-party content requires the rights applicable to that content.',
      },
      {
        heading: 'Availability and launch status',
        text: 'Features and coverage may change. A successful calculation or retrieved source item does not establish fitness for every purpose. The production operator must finalize contact details and jurisdiction-specific terms before a public commercial launch.',
      },
    ],
  },
  editorial: {
    title: 'Editorial & ranking policy',
    intro: 'Sources, assumptions and calculated outcomes should be distinguishable at a glance.',
    sections: [
      {
        heading: 'Initial discovery coverage',
        text: 'The enabled discovery adapters cover NASA announcements, USGS magnitude 4.5+ observations, ECB press releases, Federal Reserve monetary releases, GOV.UK announcements and New Zealand government releases. NASA text is linked to the original source without copying article bodies or images. USGS numeric observations retain provisional or reviewed status. This initial selection does not provide comprehensive politics, business, sports or entertainment reporting.',
      },
      {
        heading: 'Ranking and geography',
        text: 'Ranking combines recency, selected country or region, the source language preference and source diversity. Exact URL and normalized-title duplicates are suppressed. Geography inferred from a source title is explicitly identified as inferred. Global items remain available in the World view; a country filter may return no items. Publisher location is not substituted for event location.',
      },
      {
        heading: 'Review and sensitive content',
        text: 'Approved structured adapters may publish permitted discovery metadata automatically. Broad external discovery, manually authored explainers and translations remain in draft until an authorized editor reviews them. No language model generates factual news claims or quotations in this implementation.',
      },
      {
        heading: 'Interactive explanations',
        text: 'A related calculator provides context, not evidence that a news event caused a particular personal outcome. The user supplies personal inputs. Tool methodology and limitations remain visible, and external facts retain their original source dates.',
      },
      {
        heading: 'Corrections and retractions',
        text: 'Editors can correct metadata with a reason, increment a revision and record an audit event. Retracted stories disappear from feeds; a direct story URL retains a retraction notice. Source updates do not silently overwrite an editor’s correction or re-publish a retracted story.',
      },
    ],
  },
  corrections: {
    title: 'Corrections policy',
    intro: 'A useful correction says what was wrong, why it matters and what changed.',
    sections: [
      {
        heading: 'Report an issue',
        text: 'Use the contact page and include the exact page URL, inputs where relevant, expected result and supporting evidence. Do not send financial account details, passwords or private information. A reproducible example makes calculation issues easier to investigate.',
      },
      {
        heading: 'How changes are recorded',
        text: 'News corrections require an editor-provided reason and retain a revision count. Retractions remove items from public feeds while preserving a direct-page notice. Code and formula corrections are versioned in the repository and update the relevant method date.',
      },
      {
        heading: 'Source revisions',
        text: 'Scientific observations and economic statistics can be revised upstream without implying misconduct. We distinguish the source publication time, source update time and our fetch time. A new fetch time does not make an old observation current.',
      },
    ],
  },
  accessibility: {
    title: 'Accessibility statement',
    intro: 'The implementation targets WCAG 2.2 AA; this is a target, not a certification.',
    sections: [
      {
        heading: 'Implemented support',
        text: 'Pages use semantic headings, visible focus styles, labeled form controls, keyboard-operable dialogs and chart data tables. Calculations include text results. Layouts adapt to narrow screens, and the design respects reduced-motion preferences.',
      },
      {
        heading: 'Known verification limits',
        text: 'Automated and browser checks do not replace a complete accessibility audit. Screen-reader testing with NVDA, VoiceOver and TalkBack, broader assistive technology coverage and independent review remain release checks. Partial-language interfaces still contain English content explicitly marked as English.',
      },
      {
        heading: 'Report a barrier',
        text: 'Use the contact page to describe the page, browser, assistive technology and action that failed. Include enough detail to reproduce the barrier without sharing sensitive information.',
      },
    ],
  },
  advertising: {
    title: 'Advertising policy',
    intro:
      'Free public tools are the intended product. Advertising must remain clearly separate from them.',
    sections: [
      {
        heading: 'Current status',
        text: 'Live advertisements are disabled. No AdSense publisher ID, approved ads.txt entry or certified consent-management configuration is included. AdSense approval and revenue are external outcomes and are not guaranteed.',
      },
      {
        heading: 'Placement rules',
        text: 'Every enabled placement is labeled, reserves its dimensions and avoids calculation inputs, results controls and misleading click targets. We do not require ad interaction, refresh pages for impressions or publish artificial engagement counters.',
      },
      {
        heading: 'Before activation',
        text: 'The operator must obtain the required provider approval, configure the exact publisher information, configure and validate the provided certified-CMP integration and verify the final mobile layout. A site setting alone cannot bypass these deployment gates.',
      },
    ],
  },
  localization: {
    title: 'Language & global coverage',
    intro: 'Country availability, language support and source coverage are different things.',
    sections: [
      {
        heading: 'Countries and preferences',
        text: 'The country selector contains the 249 ISO 3166-1 country and territory codes, plus a neutral Global edition. This is a selection architecture, not a claim that every country has news or comparable data. No precise location is requested and no IP-based redirect is performed.',
      },
      {
        heading: 'Actual language support',
        text: 'English is the complete content language of this release. Spanish, French, German, Hindi and Arabic have partial interface dictionaries. Tool titles, explanatory prose, input labels and most operational messages remain English. Arabic activates right-to-left layout. These translations have not received an independent native-language review and are not indexed as fully translated pages.',
      },
      {
        heading: 'Language registry and review',
        text: 'The central registry supports more than 100 standardized language codes for source filtering and future translation entries. Selecting a source language filters available items; it does not translate them. Article translations have a draft, reviewed and published workflow with recorded reviewer and source revision. Only the unchanged reviewed text can publish to a localized page, search and sitemap. A source edit withdraws the translation for review. Complete tool and interface translations still require separate implementation and native review.',
      },
      {
        heading: 'Number, currency and unit behavior',
        text: 'Number and date display use the selected locale and time zone. Display currency labels your own monetary inputs; it does not apply foreign-exchange conversion. The reference-rate converter performs a separate dated calculation. Imperial preferences convert supported length, mass, volume and speed fields; specialized units such as L/100 km stay explicitly labeled.',
      },
    ],
  },
  contact: {
    title: 'Contact WhatIf Lab',
    intro:
      'Send reproducible questions about calculations, source attribution, accessibility or content corrections.',
    sections: [
      {
        heading: 'What to include',
        text: 'Provide the page URL, a brief explanation and any non-sensitive evidence needed to reproduce the issue. For a calculator, include input values and the result you expected. For a source item, include the original provider link.',
      },
      {
        heading: 'Contact availability',
        text: 'A public support mailbox has not yet been configured by the owner. The project repository is available for non-sensitive issue reports. A monitored contact channel is required before commercial launch.',
      },
    ],
  },
  copyright: {
    title: 'Copyright & licensing',
    intro:
      'Our source registry states the allowed use and limitations of each integrated provider.',
    sections: [
      {
        heading: 'Third-party information',
        text: 'Source availability does not automatically grant republication rights. News adapters retain attribution and link to originals. Publisher article text, images, logos and identifiable people are not imported for reuse. The project does not imply provider endorsement.',
      },
      {
        heading: 'Data and derived results',
        text: 'World Bank indicators use their specified CC BY 4.0 licensing and underlying-source credits. ECB reference rates are attributed and derived cross-rates are identified as calculations. USGS-produced numeric observations are credited to USGS. Each source has separate terms and geographic coverage.',
      },
      {
        heading: 'Embeds and corrections',
        text: 'Use the provided embed mechanism with visible attribution. If you believe content infringes your rights, report the exact location and your supporting claim through the contact channel. The owner must finalize the public rights-request contact before launch.',
      },
    ],
  },
  cookies: {
    title: 'Cookie and browser-storage policy',
    intro: 'Necessary preferences are separate from optional measurement and advertising.',
    sections: [
      {
        heading: 'Necessary preferences',
        text: 'Edition, language, units, currency and time zone are stored locally to remember requested settings. Privacy choices are stored locally so optional features remain off or follow your decision.',
      },
      {
        heading: 'Optional measurement',
        text: 'After opt-in, a random session token in session storage and a last-visit timestamp in local storage help estimate consented sessions and returning visits. No calculator values or search query text are transmitted. Clearing browser site data removes these identifiers; turning measurement off removes optional session storage.',
      },
      {
        heading: 'Advertising providers',
        text: 'Approved advertising uses a separate certified consent manager. Google and its selected vendors may use cookies or local storage under that manager’s notices and choices. No live ad is requested by this implementation before the required consent signals. Use Privacy choices to withdraw; ad withdrawal reloads the page to stop loaded vendor code.',
      },
    ],
  },
};
