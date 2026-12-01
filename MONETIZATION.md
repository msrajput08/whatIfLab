# Monetization and advertising

AdSense and Google Privacy & Messaging integration code is present, but no live advertising account is configured or verified. No advertisement or revenue is claimed. The public service must be deployed and independently approved by the provider before activation.

## Activation sequence

1. Obtain real publisher approval and configure Google Privacy & Messaging for the actual domain and intended regions. The first-party privacy dialog is not itself a certified CMP.
2. Set Worker vars `ADSENSE_PUBLISHER_ID=ca-pub-` followed by the real 16-digit ID, `ADSENSE_APPROVED=true`, and `CMP_PROVIDER=google`. These settings permit the deployment path; they do not verify external approval.
3. In protected admin, add valid numeric ad slot IDs for `content-end` and/or `article-end`, then enable `ads_enabled`. Slots are outside calculator controls. No home-sidebar slot is offered.
4. Verify the generated `/ads.txt`, real publisher/CMP configuration, CSP, mobile layout and vendor behavior on the owner domain. Without valid deployment settings, ads.txt returns 404 and admin activation is rejected.
5. Test denial, consent, Global Privacy Control and withdrawal with the real account. The loader requires the visitor’s advertising choice plus Google vendor 755 and TCF purposes 1, 3 and 4 consent. If signals are unavailable, it stays off. Global Privacy Control disables activation. Withdrawal reloads the page to stop loaded vendor code.

Slots are labeled, reserve space and load near the viewport. Embeds disable optional measurement and advertising. No third-party behavioral analytics is installed. First-party analytics is separate and opt-in. The automated integration suite tests the unconfigured gate; real Google CMP/ad delivery is still an external verification requirement.

No paid subscription, paid placement purchase, affiliate campaign or email campaign is activated. Revenue reporting is not fabricated. Estimate revenue only after measuring viewable impressions, fill rate, geography and net page RPM: `pageviews / 1000 × observed page RPM`. Infrastructure, editing, rights, translation and support all affect commercial viability.
