# £10 paid-ad test research — Azure Banners / 苍岚军纪

**Research date:** 4 December 2026, Europe/London  
**Scope:** research only. No sign-ups, no billing setup, no spend.  
**Budget approved by the user:** a hard total of **£10**, paid in GBP, UK billing.  
**Goal:** buy real players for the free browser game  
https://feizai1204123-alt.github.io/canglan-junji/  
**Attribution:** append `?src=<tag>` (stored in Supabase `canglan_private.canglan_real_events.props->>'src'`).

This note compares official UK-facing docs as of December 2026, then recommends **one** platform to put the whole £10 on.

---

## Recommendation (one platform)

**Use YouTube Studio Promote, on the existing yifei channel, with the Website visits goal and a £10 total budget.**

Why this, and not the others:

1. **Hard total cap is official.** Promote asks for a total budget and an end date. Official help: the Cost metric "will not exceed your set budget." The official Promote creator playbook: "You'll never be charged more than the total budget you set." That matches a hard £10 cap better than a Google Ads *daily* budget (which can spend up to 2× in a day).
2. **£10 is above the official floor.** The same playbook says you can get results "with as little as $5 USD" and generally recommends $100. It does not publish a hard GBP minimum. £10 is accepted as a small test, not as a "proper" test.
3. **It can link to the game.** Official goal: "Promote will optimize your campaign to encourage viewers to click through to your website of choice." Studio reports "Website visits" as clicks on that link.
4. **Lowest friction we actually have.** Five public Shorts already live on yifei. No new TikTok, Instagram, Facebook Page, or Reddit Ads account. Setup is: sign in with the Google account that owns yifei, create/link a Google Ads account, add a UK card, promote one Short.
5. **The alternatives fail the £10 brief or add friction.** TikTok Ads Manager's official minimum is more than $50 at campaign level and more than $20 at ad group level (page uses `$`; a GBP account shows a local equivalent, still well above £10). Reddit's Get Started flow requires a daily budget of $5 or more and may overspend a budget by up to 20% (a campaign spend cap can still hard-cap lifetime spend). Meta can theoretically take a small lifetime budget plus a campaign spending limit, but needs a Facebook/Instagram presence we do not already use for this game. itch.io sponsorship is sales-led, not a £10 self-serve buy. CrazyGames and Poki sell in-game ads to developers, not a self-serve user-acquisition buy; CrazyGames is already in review.

**Honest expectation:** £10 is a cost-per-real-player probe, not a launch. Official sources do not publish a UK gaming CPC. Third-party 2026 UK ranges (not official) put YouTube often in the region of tens of pence to about £1.50 per click, and Shorts/video more often billed per view. Treat whatever we measure in `src=ads_yt_promote` as the only number that matters.

---

## Concrete campaign setup (do not launch until the user confirms)

| Setting | Value |
| --- | --- |
| Tool | YouTube Studio → Content → Promotions (desktop or Android; **not** the iPhone YouTube app) |
| Account | Google account that owns the **yifei** channel; new or linked Google Ads account, billing country United Kingdom, currency **GBP** (currency cannot be changed later) |
| Goal | **Website visits** (not Video views, not Audience growth) |
| Creative | One existing public Short: prefer the "No download. Open and fight." clip (`clip-05-nodownload.mp4`), because the hook matches a click-out. Fallback: "Two armies collide" (`clip-01-clash.mp4`). Pick the Short whose title matches. |
| Destination | `https://feizai1204123-alt.github.io/canglan-junji/?src=ads_yt_promote` |
| Budget | **£10 total**, not a daily budget |
| End date | about **7–10 days** after approval (YouTube suggests a short flight during setup; official docs only require an end date) |
| Targeting | Language: English. Locations: United Kingdom, Ireland, United States, Canada, Australia, New Zealand (enough inventory to spend £10; UK-only may underspend). Age: 18–44. Interests if offered: Video games / Strategy games / Casual games / Mobile games. Do not target under-18s. |
| Headline / description (English) | **No download. Open and fight — Azure Banners.** Free 2D strategy in your phone browser. No app store, no account wall. Open the link and you are already in the first battle. |
| Optional Chinese line in the description | 不用下载，手机浏览器打开就能打。《苍岚军纪》免费横版策略。 |
| AI label | These five clips are gameplay captures of the live build, not generative-AI films. Official Promote/Google Ads AI labels are a **manual self-disclosure**. Leave unlabelled unless a later review asks. If any asset was generated or substantially edited with AI, use the Promote AI-label toggle at the Video step (shown to viewers in the EU, India and New York when the video runs as an ad). |
| Success metric | Count distinct real `device_id`s in `canglan_real_events` with `props->>'src' = 'ads_yt_promote'`, plus session length and whether they finished the tutorial or a stage. Ignore 0-second crawler hits, as with organic `yt_shorts`. |

Pause or set the end date to today if anything looks wrong. Official help: pausing, or setting the end date to today, stops the promotion.

**Alternative in the same account (only if Promote's website field will not accept the GitHub Pages URL):** a Google Ads Video or Demand Gen campaign with a **campaign total budget of £10**, start/end dates (official minimum duration **3 days**), and the same destination. Official: "you will never be charged more than your total budget." Do **not** use an average daily budget of £10 — the daily spending limit is 2× the daily budget.

---

## What the user would need to do (account / sign-in)

Research only — none of this has been started.

1. On a **computer or Android phone**, sign in to [YouTube Studio](https://studio.youtube.com/) with the **Google account that owns the yifei channel**. Promote is officially available on computer and Android, not on the iPhone YouTube app.
2. Open **Content → Promotions → New promotion** (first time: Get started). Or use the three-dot menu on the chosen Short → Promote.
3. First time: **Create a new Google Ads account** (or link an existing one). Only one Google Ads account can be linked to the Promotions tab at a time. Manager accounts and Google Ad Grants are not supported.
4. Billing: country **United Kingdom**, currency **GBP**, account type **Individual** (unless the user has a registered business). Official UK payment methods include Visa / Mastercard / UnionPay credit or debit cards. A card on file is required. PayPal is officially "temporarily unavailable for new accounts on the postpay payment setting."
5. Must be **18 or older** (Google Ads terms).
6. Google may ask for a **phone number** during billing or later. **Advertiser verification** is being rolled out to all advertisers; when asked, a UK individual must submit a UK government-issued photo ID (driving licence, passport, or permanent residence card). This can take up to **five working days** and sometimes pauses ads. It may not be required on day one.
7. If the UK sign-up page shows a **new-advertiser credit**, pick the smallest tier if one appears, then ignore it for this test (see Credits below). The account must be under 14 days old at redemption, so this is the moment to claim it, even though £10 will not unlock it.
8. Set the campaign as in the table above, then submit. Official Promote troubleshooting: policy review is usually **1–2 days** (Pending, no spend). Broader Google Ads review: most ads within **one working day**.
9. Official UK tax page: accounts are served by Google Ireland Ltd., and "Google can't charge VAT if your billing address is in a country that's not part of the European Union." So Google typically does **not** add 20% VAT on top of a UK-billed budget. A VAT-registered person may need to self-assess; Google will not advise. Check the first invoice anyway.

The box browser has previously been signed in to yifei. The user still has to approve adding a card (via the vault/card form) before anyone launches the promotion. **Do not spend until the user says to launch this exact setup.**

---

## Platform findings (official unless marked otherwise)

### 1. Google Ads / YouTube (recommended path: Studio Promote)

| Question | Finding | Source |
| --- | --- | --- |
| Min daily / total | No official hard GBP minimum. Promote: total budget + end date. Playbook: results from $5, recommend $100. Full Google Ads video campaigns can use a **campaign total budget** (min duration 3 days) or an average daily budget. | [Promote setup](https://support.google.com/youtube/answer/16869935?hl=en-GB), [Promote playbook (PDF)](https://services.google.com/fh/files/misc/youtube_promote_creator_playbook_us.pdf), [Campaign total budgets](https://support.google.com/google-ads/answer/10486938?hl=en-GB), [Budgets overview](https://support.google.com/google-ads/answer/10486536?hl=en-GB) |
| Hard £10 cap? | **Yes, if you use Promote's total budget or a Google Ads campaign total budget.** Do not use a £10 *daily* budget: official daily spending limit is 2× daily budget; monthly cap is 30.4×. | Same as above |
| External website URL? | **Yes.** Website visits goal; "website of choice"; Studio reports clicks on that link. Videos can serve as Shorts, in-feed, and skippable in-stream ads, labelled Sponsored. | [Website visits goal](https://support.google.com/google-ads/answer/15107395?hl=en-GB), [Get started with Promote](https://support.google.com/youtube/answer/12199105?hl=en-GB) |
| Account type | Google account that owns the channel; a Google Ads account is created or linked. Individual or organisation payments profile. 18+. | Promote setup; [Advertiser verification](https://support.google.com/adspolicy/answer/9703665?hl=en-GB) |
| Card / phone / ID | Card on file required. Phone may be requested. Advertiser verification (rolling out to all advertisers) can later require a UK photo ID. | [Payment methods](https://support.google.com/google-ads/answer/2375433?hl=en-GB), [UK verification documents](https://support.google.com/adspolicy/answer/9872280?co=GENIE.CountryCode%3DGB&hl=en-GB) |
| Approval time | Promote: usually 1–2 days. Google Ads: most ads within one working day. | [Promote troubleshoot](https://support.google.com/youtube/answer/16869853?hl=en-GB), [Ad review](https://support.google.com/google-ads/answer/1722120?hl=en-GB) |
| Game / AI policy | A free skill-based strategy game with no stake of value is **online non-casino / ordinary video game**, not gambling, and does not need a gambling certificate. Social-casino and real-money games do. AI: optional self-disclosure; required overlays in some regions if you label the asset as AI-made. Gameplay capture of this game should be fine unlabelled. | [Gambling and games](https://support.google.com/adspolicy/answer/15132179?hl=en-GB), [AI labels (July 2026)](https://support.google.com/adspolicy/answer/17257106?hl=en-GB), [Use AI content labels](https://support.google.com/google-ads/answer/17140115?hl=en-GB) |
| Typical UK CPC (gaming) | **Not published by Google.** Third-party 2026 UK articles quote wide ranges (often ~£0.50–£1.50 CPC or a few pence–£0.12 CPV). Use our own `src` data. | Unofficial only |

Shorts buying in full Google Ads: [Video view campaigns for Shorts](https://support.google.com/google-ads/answer/16041302?hl=en).

### 2. Reddit Ads

| Question | Finding | Source |
| --- | --- | --- |
| Min daily / total | Get Started: daily budget **must be $5 or greater** (page shows `$`; confirm the GBP floor in Ads Manager). Lifetime budgets exist. Optional **campaign spend cap**: "Campaigns are never billed more than this amount." Current Budgets and Bidding article does not restate a $5 floor. Max campaigns (beta): spend cap at least $20 daily or $620 lifetime. | [Get Started](https://business.reddithelp.com/articles/Knowledge/get-started), [Budgets and Bidding](https://business.reddithelp.com/articles/Knowledge/How-much-do-Reddit-Ads-cost), [Max Campaigns](https://business.reddithelp.com/s/article/max-campaigns) |
| Hard £10 cap? | **Risky as a daily budget** (overspend "up to 20%"). A **lifetime budget plus campaign spend cap of £10** is the official way to hard-cap. Get Started's $5/day floor may still block a one-day £10 plan if the UI forces a daily budget in USD. | Same |
| External URL? | **Yes.** Destination URL can be updated; landing pages are reviewed (functional, no email gate, HTTPS if collecting data). | Get Started; [Ad review](https://business.reddithelp.com/articles/Knowledge/About-Reddits-ad-review-process) |
| Account | Reddit account (existing or new) + Reddit Ads account. Legal first/last name and business legal name; country and currency **cannot be changed later**. Email verification recommended. Phone is optional. NSFW accounts cannot run ads. | [Set up your Ads account](https://business.reddithelp.com/articles/Knowledge/Create-and-manage-your-Reddit-Ads-account) |
| Card / ID | Credit/debit card required. Official: no prepaid cards, PayPal, bitcoin, cheques, or wires. ID verification exists as a help article but is not described as required for every new account. | [Payment](https://business.reddithelp.com/articles/Knowledge/Reddit-Ads-billing-Add-update-or-remove-a-card-on-file) |
| Approval time | Typically **within one day**, may take longer. Get Started: normally up to **48 business hours**; weekend submissions reviewed Monday. Submit at least 48 hours before the planned start. | Ad review; Get Started |
| Game policy | Free games with **no money or items of value at stake** are an explicit **exception**. Real-money or value-at-stake gambling/gaming must be pre-approved and sales-managed. | [Gambling and Gaming Related Services](https://business.reddithelp.com/articles/Knowledge/gambling-and-gaming-related-services-policy) |
| Why not for this £10 | More account work than YouTube, possible 20% overspend if mis-set, no existing ads account, and we already have live YouTube creatives. | — |

### 3. TikTok Ads Manager and TikTok Promote

| Question | Finding | Source |
| --- | --- | --- |
| Ads Manager min | Official (updated July 2026): campaign budget must **exceed $50** (daily or lifetime); ad group daily must **exceed $20**; lifetime ad group = days × $20. The page uses a dollar sign and does not state a GBP figure. A UK account will show its own floor — still far above a £10 total. | [About budgets](https://ads.tiktok.com/help/article/budget?redirected=1) |
| Hard £10 cap? | **No, not in Ads Manager** — official minima are higher than £10. | Same |
| TikTok Promote (in-app) | Official support describes Promote as an in-app tool to boost a **public TikTok post**, with goals that (in product) can include website visits. TikTok does **not** publish a hard minimum budget on the help pages checked. You still need the user's TikTok account, a phone, and the clips posted organically first. We do not have that. | [Use Promote](https://support.tiktok.com/en/using-tiktok/growing-your-audience/use-promote-to-grow-your-tiktok-audience) |
| External URL? | Ads Manager Traffic objective: yes. Promote: yes if the Website visits goal is offered and a URL is entered. | TikTok for Business UK landing: [getstarted.tiktok.com/grow-your-business-gb](https://getstarted.tiktok.com/grow-your-business-gb) |
| Account / verification | Ads Manager: Business Center + ad account, payment method, often identity verification (individual: government photo ID; business: registration docs). UK personal advertisers can be asked for ID. | TikTok Ads Manager User Guide (March 2026); TikTok help on identity documents |
| Why not for this £10 | Ads Manager floor is too high. Promote needs a TikTok login and phone the user does not want us to invent. | — |

### 4. Meta (Facebook / Instagram boost or Ads Manager)

| Question | Finding | Source |
| --- | --- | --- |
| Min budget | Marketing page: "there is no minimum budget," and it recommends running at least 7 days. Ads Manager help: a minimum **is** required and depends on vertical, budget type, bid strategy, optimisation, currency and schedule; the UI alerts if you are below it. The help article illustrates figures in USD. Developer docs historically use higher floors in the UK (a higher-cost country). Confirm the exact GBP floor in Ads Manager; a click- or video-view billed ad set may sit around several pounds a day. | [Meta Ads marketing](https://www.facebook.com/business/ads), [Best practices for minimum budgets](https://en-gb.facebook.com/business/help/203183363050448) |
| Hard £10 cap? | **Possible** with a lifetime budget and/or a **campaign spending limit**. Official: once the limit is hit, all ad sets stop. Advantage+ campaign budget replaces the spending-limit control. Daily budgets can vary day to day. | [Campaign spending limits](https://en-gb.facebook.com/business/help/481733105308636), [How Meta charges](https://en-gb.facebook.com/business/help/716180208457684) |
| External URL? | **Yes** (traffic / landing-page views). | Standard Ads Manager / Boost flow |
| Account | Facebook account, usually a Page (and Instagram account if boosting there). Card on file. Identity or business verification can be requested. | Meta Business Help |
| Game policy | **Entirely free-to-play games** that do not simulate gambling and offer no prize of monetary value **do not need** gambling authorisation. Still do not target under-18s for anything that looks like a game of chance. AI-generated/significant AI edits are labelled in "About this ad." | [Online gambling and games](https://en-gb.facebook.com/business/help/345214789920228), [Transparency Centre](https://transparency.meta.com/en-gb/policies/ad-standards/restricted-goods-services/gambling-games/) |
| Why not for this £10 | Possible on paper, but we have no Facebook Page / Instagram presence ready for this game, and more policy/targeting setup than Promote. | — |

### 5. Web-game-specific (itch.io, CrazyGames, Poki)

| Channel | Finding | Source |
| --- | --- | --- |
| itch.io | No self-serve £10 ads product. **Paid sponsorships** only, by email to support@itch.io (subject "itch.io Sponsorship Program"), with budget and placement. Static image/text only — no video, no JS/iframes. Links may go to any browser URL. Pricing is not published. Unsuitable for a £10 self-serve test. | [Become a Sponsor](https://itch.io/docs/general/sponsors) |
| CrazyGames / Poki | Public docs cover **monetising a hosted game with mid-roll/banner ads**, not buying users for £10. Featured placement is editorial after review. CrazyGames is already awaiting review (Game ID 191804). No official self-serve UA product found for this budget. | [CrazyGames ad monetization](https://docs.crazygames.com/resources/ad-monetization-guide/), [Poki monetization](https://developers.poki.com/guide/how-monetization-works) |

---

## New-account ad credits in the UK (as of this research)

**None of these unlock on a £10 spend.** Most need you to spend a much larger amount first. Credits are not cash.

| Platform | What is current | Useful for this £10? | Source |
| --- | --- | --- | --- |
| **Google Ads** | Official: new-advertiser promotional credits exist; offers vary and are shown at UK sign-up when you enter billing. Account must be <14 days old, have a payment method, and the same business must not have advertised before. Credit is applied after you meet the spend requirement (eligibility check can take up to 42 days on the help page; some UK offer terms say ~35). Credit cannot pay the qualifying spend itself. **Third-party snapshot (12 Nov 2026)** of [business.google.com/uk/google-ads](https://business.google.com/uk/google-ads/): £400 credit after £400 spend, £800 after £1,200, or £1,200 after £2,400, in 60 days. Confirm the offer on screen — Google changes it and does not show everyone the same tiers. | **No for the £10 test.** If creating the Ads account now, still **claim the smallest shown offer** so a later scale-up can unlock it. | [About promotional offers](https://support.google.com/google-ads/answer/6388096?hl=en-GB), [UK Google Ads page](https://business.google.com/uk/google-ads/), third-party record: [SEO Pages, 12 Nov 2026](https://www.seopages.co.uk/blog/google-ads-promo-code-uk) |
| **TikTok** | Official marketing: new-advertiser incentives exist and are region-specific. UK is widely listed as eligible. Amounts are shown in Ads Manager at sign-up / Payments → Promotions, not as one public GBP figure. Usually spend-X-get-Y or a first-period discount. The specific help article URL was not fetchable (404) during this research. | **No** — Ads Manager minimum already exceeds £10. | [TikTok UK get started](https://getstarted.tiktok.com/grow-your-business-gb); check Ads Manager Promotions |
| **Meta** | Official help describes ad credits when Meta issues one. **No public new-advertiser coupon** confirmed. | Not a planned £10 boost. | [About Meta ad credits](https://en-gb.facebook.com/business/help/131439120265224) |
| **Reddit** | Official "Ads Credits" help exists (page blocked by a CSS error when fetched). Trade press (10 Nov 2026) reported Q4 new-advertiser credits in the UK (**£500 for £1,000 spend**, or £2,000 for £2,000) **if a campaign was live before 20 November 2026**. That window is closed. | **No** for a test starting December 2026. | Press only, window expired; confirm inside Reddit Ads if a new offer appears |
| **Microsoft Advertising / ChatGPT ads** | Not in the original shortlist. Third-party UK round-ups (Nov 2026) still list Microsoft small-business credits and a ChatGPT ads £500-for-£500 offer until 31 Dec 2026. Both need ~£500+ spend. Out of scope for this £10 game test. | No | Third-party: [Brightpace, updated 12 Nov 2026](https://brightpace.co.uk/blog/free-ad-credits-uk/) |

---

## Decision recap

Put the **whole £10** on **YouTube Studio Promote → Website visits**, promoting one existing yifei Short (prefer `clip-05-nodownload`) to  
`https://feizai1204123-alt.github.io/canglan-junji/?src=ads_yt_promote`  
with a **£10 total budget** and a 7–10 day end date.

Do not split the £10. Do not use a Google Ads daily budget. Do not open TikTok Ads Manager for this test. Reddit and Meta can wait until this probe says what a real player costs.

**Next step (needs the user's yes, then a card in the vault):** sign in as yifei on desktop, create the UK Google Ads billing profile, and launch the promotion above. This research file is not permission to spend.
