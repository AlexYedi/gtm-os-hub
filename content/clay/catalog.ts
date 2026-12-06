// Clay University catalog — REFERENCES ONLY (G-04, GTM-35).
// Clay University is the curriculum; this Hub never authors or mirrors coursework (CLAUDE.md).
// Stored here: titles, Clay's slugs, level, order and stated minutes. Nothing from the lessons.
// Source: docs/specs/gtm/clay-university-catalog-2026-12-05.md (public, logged-out pages, 5 Dec 2026).
//
// unit_ids are DERIVED in lib/clay-catalog.ts (clay-course-<slug>, clay-lesson-<slug>, …) and are
// immutable once work is logged. If Clay renames a slug, keep the old slug here as `slug` and put
// the new one in `sourceSlug`, so the unit_id stays put and only the link changes.

export const CATALOG_VERIFIED_ON = '2026-12-05'
export const CLAY_UNIVERSITY_URL = 'https://university.clay.com'

export type ClayLevel = 'beginner' | 'intermediate'

export interface ClayLesson {
  /** Clay's lesson slug at first sync — the unit_id key. */
  slug: string
  /** Set only if Clay later renames the page; the URL follows this, the unit_id does not. */
  sourceSlug?: string
  title: string
  /** As printed by Clay. */
  minutes: number | null
  /** false when Clay printed "(n)" with no unit; we read it as minutes and flag it. */
  minutesUnitStated: boolean
}

export interface ClayCourse {
  slug: string
  sourceSlug?: string
  title: string
  level: ClayLevel
  /** Short catalog note (prerequisite or format), not lesson content. */
  note?: string
  lessons: ClayLesson[]
}

export type ClayCertTrackId = 'inbound' | 'outbound' | 'ads'
/** Step ids are unit_id parts: never rename. `brief` was added 5 Dec (GTM-37); the others shipped in G-04. */
export type ClayCertStepId = 'brief' | 'build' | 'submit' | 'interview'

export interface ClayCertTrack {
  id: ClayCertTrackId
  title: string
  steps: { id: ClayCertStepId; title: string }[]
}

/**
 * Pass bars, the same for all three tracks (Alex, from the logged-in portal, 5 Dec 2026; GTM-35).
 * Only the content differs by track: the scenario brief, the table, the test rows.
 * Not yet known: cost, prerequisites, retake rules.
 */
export const CERT_CRITERIA = {
  build: { pass: 23, outOf: 25, scoredOn: 'how well the Clay table and test rows solve the brief' },
  interview: { pass: 22.5, outOf: 25, scoredOn: 'how you explain your choices' },
  verifiedOn: '2026-12-05',
} as const

const CERT_STEPS: ClayCertTrack['steps'] = [
  { id: 'brief', title: 'Receive the brief' },
  { id: 'build', title: `Build (pass ${CERT_CRITERIA.build.pass}/${CERT_CRITERIA.build.outOf})` },
  { id: 'submit', title: 'Submit' },
  { id: 'interview', title: `Interview (pass ${CERT_CRITERIA.interview.pass}/${CERT_CRITERIA.interview.outOf})` },
]

/**
 * Array order IS the sequence (synced as sort_order): Outbound → Inbound → Ads, by relevance to the
 * target commercial roles (Alex, 5 Dec). Not alphabetical, not Clay's order.
 */
export const CLAY_CERT_TRACKS: ClayCertTrack[] = [
  { id: 'outbound', title: 'Outbound certification', steps: CERT_STEPS },
  { id: 'inbound', title: 'Inbound certification', steps: CERT_STEPS },
  { id: 'ads', title: 'Ads certification', steps: CERT_STEPS },
]

/** The 17 courses, in Clay's site order. Course-page slugs where the index and course page disagree. */
export const CLAY_COURSES: ClayCourse[] = [
  {
    slug: 'clay-101',
    title: 'Clay 101',
    level: 'beginner',
    note: 'A 1-week, instructor-led sprint, built by prompting an AI agent through the Clay CLI.',
    lessons: [
      { slug: 'welcome-to-the-new-clay', title: 'Welcome to the New Clay', minutes: 5, minutesUnitStated: false },
      { slug: 'find-companies-and-people-with-search', title: 'Find Companies and People with Search', minutes: 8, minutesUnitStated: false },
      { slug: 'organize-your-data-with-audiences', title: 'Organize Your Data with Audiences', minutes: 8, minutesUnitStated: false },
      { slug: 'enrich-and-transform-with-workflows', title: 'Enrich and Transform with Workflows', minutes: 16, minutesUnitStated: false },
      { slug: 'act-sequencer-ads-crm-send', title: 'Act: Sequencer, Ads, CRM Send', minutes: 6, minutesUnitStated: false },
      { slug: 'find-local-businesses-and-lookalikes', title: 'Find Local Businesses and Lookalikes', minutes: 3, minutesUnitStated: false },
      { slug: 'add-signals-to-a-segment', title: 'Add Signals to a Segment', minutes: 3, minutesUnitStated: false },
      { slug: 'ai-knowledge-hub', title: 'AI Knowledge Hub', minutes: 1, minutesUnitStated: false },
      { slug: 'reuse-logic-with-functions', title: 'Reuse Logic with Functions', minutes: 3, minutesUnitStated: false },
      { slug: 'use-clay-through-mcp', title: 'Use Clay Through MCP', minutes: 4, minutesUnitStated: false },
      { slug: 'build-a-claygent', title: 'Build a Claygent', minutes: 7, minutesUnitStated: false },
    ],
  },
  {
    slug: 'limitless-research',
    title: 'Limitless Research',
    level: 'intermediate',
    lessons: [
      { slug: 'intro-to-web-scraping-limitless-research', title: 'Intro to Web Scraping', minutes: 3, minutesUnitStated: true },
      { slug: 'prompt-engineering-crash-course-limitless-research', title: 'Prompt Engineering Crash Course', minutes: 8, minutesUnitStated: true },
      { slug: 'claygent-ai-web-scraper-limitless-research', title: 'Claygent: AI Web Scraper', minutes: 7, minutesUnitStated: true },
      { slug: 'deep-dive-clay-chrome-extension-limitless-research', title: 'Deep Dive: Clay Chrome Extension', minutes: 4, minutesUnitStated: true },
      { slug: 'deep-dive-apify-actors-limitless-research', title: 'Deep Dive: Apify Actors', minutes: 5, minutesUnitStated: true },
      { slug: 'deep-dive-zenrows-scraping-limitless-research', title: 'Deep Dive: Zenrows Scraping', minutes: 6, minutesUnitStated: true },
      { slug: 'deep-dive-clay-scrapers-limitless-research', title: 'Deep Dive: Clay Scrapers', minutes: 2, minutesUnitStated: true },
    ],
  },
  {
    slug: 'ai',
    title: 'AI-Powered GTM Automation',
    level: 'intermediate',
    lessons: [
      { slug: 'how-ai-is-reshaping-go-to-market-strategy', title: 'How AI is Reshaping Go-to-Market Strategy', minutes: 7, minutesUnitStated: true },
      { slug: 'gtms-ai-toolbox-the-fetc-framework', title: 'GTM\'s AI Toolbox: The FETC Framework', minutes: 7, minutesUnitStated: true },
      { slug: 'best-practices-to-maximize-your-credits', title: 'Best Practices To Maximize Your Credits', minutes: 6, minutesUnitStated: true },
      { slug: 'find-ai-driven-lead-discovery', title: 'Find: AI-Driven Lead Discovery', minutes: 1, minutesUnitStated: true },
      { slug: 'find-your-icp-with-ai', title: 'Find Your ICP with AI', minutes: 3, minutesUnitStated: true },
      { slug: 'find-your-next-customer-with-company-lookalikes', title: 'Find Your Next Customer with Company Lookalikes', minutes: 4, minutesUnitStated: true },
      { slug: 'enrich-build-complete-prospect-profiles-with-ai', title: 'Enrich: Build Complete Prospect Profiles with AI', minutes: 2, minutesUnitStated: true },
      { slug: 'enrich-with-claygent-for-last-mile-data-discovery', title: 'Enrich with Claygent for Last-Mile Data Discovery', minutes: 5, minutesUnitStated: true },
      { slug: 'enrich-with-perplexity', title: 'Enrich with Perplexity', minutes: 4, minutesUnitStated: true },
      { slug: 'enrich-from-images-and-screenshots', title: 'Enrich Images and Screenshots', minutes: 5, minutesUnitStated: true },
      { slug: 'enrich-from-financial-filings', title: 'Enrich from Financial Filings', minutes: 4, minutesUnitStated: true },
      { slug: 'transform-clean-structure-and-segment-data-with-ai', title: 'Transform: Clean, Structure, and Segment Data with AI', minutes: 4, minutesUnitStated: true },
      { slug: 'transform-with-ai-formulas-and-optimize-credits', title: 'Transform with AI Formulas (and Optimize Credits)', minutes: 4, minutesUnitStated: true },
      { slug: 'transform-data-into-clear-classifications', title: 'Transform Data Into Clear Classifications', minutes: 4, minutesUnitStated: true },
      { slug: 'create-ai-driven-effortless-output', title: 'Create: AI-Driven Effortless Output', minutes: 6, minutesUnitStated: true },
      { slug: 'create-personalized-content-at-scale', title: 'Create Personalized Content at Scale', minutes: 5, minutesUnitStated: true },
      { slug: 'create-multi-step-sequence-messaging-with-twain', title: 'Create Multi-Step Sequence Messaging with Twain', minutes: 3, minutesUnitStated: true },
      { slug: 'ai-powered-gtm-is-constantly-evolving', title: 'AI-Powered GTM is Constantly Evolving', minutes: 2, minutesUnitStated: true },
      { slug: 'build-scale-and-deploy-claygents-with-claygent-builder', title: 'Build, Scale, and Deploy Claygents with Claygent Builder', minutes: 9, minutesUnitStated: true },
    ],
  },
  {
    slug: 'automated-outbound',
    title: 'Automated Outbound',
    level: 'beginner',
    lessons: [
      { slug: 'intro-to-personalized-outreach-at-scale-automated-outbound', title: 'Intro to Personalized Outreach at Scale', minutes: 4, minutesUnitStated: true },
      { slug: 'enrich-companies-waterfalls-automated-outbound', title: 'Enrich Companies (Waterfalls)', minutes: 4, minutesUnitStated: true },
      { slug: 'enrich-people-waterfalls-automated-outbound', title: 'Enrich People (Waterfalls)', minutes: 5, minutesUnitStated: true },
      { slug: 'ai-formulas-conditional-runs-automated-outbound', title: 'AI Formulas + Conditional Runs', minutes: 8, minutesUnitStated: true },
      { slug: 'data-cleaning-normalization-automated-outbound', title: 'Data Cleaning + Normalization', minutes: 3, minutesUnitStated: true },
      { slug: 'claygent-ai-web-scraper-automated-outbound', title: 'Claygent: AI Web Scraper', minutes: 7, minutesUnitStated: true },
      { slug: '11-ai-prompts-to-automate-prospect-research-with-claygent-automated-outbound', title: '11 AI Prompts to Automate Prospect Research with Claygent', minutes: 20, minutesUnitStated: true },
      { slug: 'intro-to-ai-snippets-copywriting-automated-outbound', title: 'Intro to AI Snippets (Copywriting)', minutes: 4, minutesUnitStated: true },
      { slug: 'we-made-24-prompts-so-you-dont-have-to-automated-outbound', title: 'We Made 24 Prompts So You Don\'t Have To', minutes: 3, minutesUnitStated: true },
      { slug: 'push-data-to-your-email-sequencer-automated-outbound', title: 'Push Data To Your Email Sequencer', minutes: 4, minutesUnitStated: true },
      { slug: 'personalized-direct-email-campaigns-step-by-step-walkthrough-with-smartlead-automated-outbound', title: 'Personalized Direct Email Campaigns Step-By-Step Walkthrough with SmartLead', minutes: 6, minutesUnitStated: true },
      { slug: 'automated-omnichannel-outreach-via-social-media-and-emails-with-la-growth-machine-automated-outbound', title: 'Automated Omnichannel with La Growth Machine', minutes: 7, minutesUnitStated: true },
      { slug: 'deep-dive-sendspark-ai-video-generation-automated-outbound', title: 'Deep Dive: SendSpark AI Video Generation', minutes: 4, minutesUnitStated: true },
      { slug: 'deep-dive-tavus-ai-video-generation-automated-outbound', title: 'Deep Dive: Tavus AI Video Generation', minutes: 3, minutesUnitStated: true },
    ],
  },
  {
    slug: 'signals-abm',
    title: 'Signals & ABM',
    level: 'intermediate',
    lessons: [
      { slug: 'intro-to-signals-in-clay-signals-abm', title: 'Intro to Signals in Clay', minutes: 7, minutesUnitStated: true },
      { slug: 'types-of-signals-in-clay-signals-abm', title: 'Types of Signals in Clay', minutes: 5, minutesUnitStated: true },
      { slug: 'setting-up-signals-in-clay', title: 'Setting Up Signals in Clay', minutes: 5, minutesUnitStated: true },
      { slug: 'building-custom-signals-in-clay', title: 'Building Custom Signals in Clay', minutes: 6, minutesUnitStated: true },
      { slug: 'advanced-strategies-with-signals-signals-abm', title: 'Advanced Strategies with Signals', minutes: 4, minutesUnitStated: true },
      { slug: 'claybm-abm-in-clay-signals-abm', title: 'ClayBM: ABM in Clay', minutes: 6, minutesUnitStated: true },
      { slug: 'abm-and-ad-intelligence-in-clay', title: 'ABM and Ad Intelligence in Clay', minutes: 6, minutesUnitStated: true },
    ],
  },
  {
    slug: 'crm-enrichment',
    title: 'CRM Enrichment',
    level: 'intermediate',
    note: 'CRM integrations require a Pro plan or above.',
    lessons: [
      { slug: 'intro-to-crm-enrichment', title: 'Intro to CRM Enrichment', minutes: 4, minutesUnitStated: true },
      { slug: 'importing-from-your-crm-crm-enrichment', title: 'Importing from your CRM', minutes: 5, minutesUnitStated: true },
      { slug: 'clay-x-hubspot-actions-crm-enrichment', title: 'Clay x HubSpot Actions', minutes: 5, minutesUnitStated: true },
      { slug: 'clay-x-salesforce-actions-crm-enrichment', title: 'Clay x Salesforce Actions', minutes: 5, minutesUnitStated: true },
      { slug: 'crm-enrichment', title: 'Enriching your CRM Data', minutes: 5, minutesUnitStated: true },
      { slug: 'keeping-your-crm-data-fresh-crm-enrichment', title: 'Keeping your CRM data fresh', minutes: 4, minutesUnitStated: true },
      { slug: 'exporting', title: 'Taking action on enriched CRM data', minutes: 4, minutesUnitStated: true },
    ],
  },
  {
    slug: 'automated-inbound',
    title: 'Automated Inbound',
    level: 'intermediate',
    lessons: [
      { slug: 'intro-to-inbound-automation-inbound-automation', title: 'Intro to Inbound Automation', minutes: 4, minutesUnitStated: true },
      { slug: 'clay-inbound-automation-end-to-end-workflow-inbound-automation', title: 'Clay Inbound Automation: End-to-End Workflow', minutes: 5, minutesUnitStated: true },
      { slug: 'connecting-lead-sources-inbound-automation', title: 'Connecting Inbound Lead Sources', minutes: 4, minutesUnitStated: true },
      { slug: 'your-enrichment-stack-inbound-automation', title: 'Your Inbound Enrichment Stack', minutes: 10, minutesUnitStated: true },
      { slug: 'transforming-data-for-inbound-inbound-automation', title: 'Transforming Data for Inbound', minutes: 4, minutesUnitStated: true },
      { slug: 'lead-scoring-inbound-automation', title: 'Lead Scoring for Inbound', minutes: 7, minutesUnitStated: true },
      { slug: 'lead-routing-inbound-automation', title: 'Lead Routing', minutes: 3, minutesUnitStated: true },
      { slug: 'personalized-messaging-for-inbound-inbound-automation', title: 'Personalized Messaging for Inbound', minutes: 4, minutesUnitStated: true },
      { slug: 'deep-dive-web-intent', title: 'Deep Dive: Web Intent', minutes: 15, minutesUnitStated: true },
      { slug: 'responding-to-inbound-leads-exporting-data-inbound-automation', title: 'Responding to Inbound Leads (Exporting Data)', minutes: 4, minutesUnitStated: true },
    ],
  },
  {
    slug: 'how-to-use-hg-insights-in-clay',
    title: 'How to Use HG Insights in Clay',
    level: 'intermediate',
    lessons: [
      { slug: 'what-is-hg-insights', title: 'What is HG Insights', minutes: 5, minutesUnitStated: true },
      { slug: 'hg-insights-in-action', title: 'HG Insights in Action', minutes: 5, minutesUnitStated: true },
      { slug: 'building-company-lists-based-on-tech-stack', title: 'Building Company Lists Based on Tech Stack', minutes: 9, minutesUnitStated: true },
      { slug: 'mapping-company-relationships-and-ownership', title: 'Mapping Company Relationships and Ownership', minutes: 8, minutesUnitStated: true },
      { slug: 'better-territory-management-with-company-data', title: 'Better Territory Management with Company Data', minutes: 7, minutesUnitStated: true },
      { slug: 'forecasting-with-parent-company-data', title: 'Forecasting with Parent Company Data', minutes: 6, minutesUnitStated: true },
      { slug: 'personalizing-outreach-with-tech-stack-data', title: 'Personalizing Outreach with Tech Stack Data', minutes: 12, minutesUnitStated: true },
      { slug: 'wrapping-up-with-hg-insights', title: 'Wrapping Up with HG Insights', minutes: 5, minutesUnitStated: true },
    ],
  },
  {
    slug: 'tam-sourcing',
    title: 'TAM Sourcing',
    level: 'intermediate',
    lessons: [
      { slug: 'introduction-to-tam-sourcing-tam-sourcing', title: 'Introduction to TAM Sourcing', minutes: 7, minutesUnitStated: true },
      { slug: 'understanding-your-icp-tam-sourcing', title: 'Understanding your ICP', minutes: 4, minutesUnitStated: true },
      { slug: 'tam-sourcing-workflows-in-clay-tam-sourcing', title: 'TAM Sourcing Workflows in Clay', minutes: 5, minutesUnitStated: true },
      { slug: 'advanced-tam-sourcing-techniques-tam-sourcing', title: 'Advanced TAM Sourcing Techniques', minutes: 4, minutesUnitStated: true },
      { slug: 'activating-your-tam-from-intelligence-to-revenue-tam-sourcing', title: 'Activating your TAM: From Intelligence to Revenue', minutes: 8, minutesUnitStated: true },
      { slug: 'smb-tam-sourcing-tam-sourcing', title: 'SMB TAM Sourcing', minutes: 6, minutesUnitStated: true },
      { slug: 'data-collection-with-third-party-scrapers-tam-sourcing', title: 'Data Collection with Third-Party Scrapers', minutes: 7, minutesUnitStated: true },
    ],
  },
  {
    slug: 'clay-in-chatgpt',
    title: 'Clay in ChatGPT',
    level: 'beginner',
    lessons: [
      { slug: 'what-is-clay-in-chatgpt', title: 'What is Clay in ChatGPT?', minutes: 2, minutesUnitStated: false },
      { slug: 'setting-up-clay-in-chatgpt', title: 'Setting up Clay in ChatGPT', minutes: 3, minutesUnitStated: false },
      { slug: 'best-practices-for-clay-in-chatgpt', title: 'Best practices for Clay in ChatGPT', minutes: 2, minutesUnitStated: false },
      { slug: 'finding-enriching-contacts-in-chatgpt', title: 'Finding & Enriching Contacts in ChatGPT', minutes: 3, minutesUnitStated: false },
      { slug: 'company-research-in-chatgpt', title: 'Company Research in ChatGPT', minutes: 5, minutesUnitStated: false },
      { slug: 'outreach-in-chatgpt', title: 'Outreach in ChatGPT', minutes: 4, minutesUnitStated: false },
      { slug: 'an-sdr-workflow-in-chatgpt', title: 'An SDR Workflow in ChatGPT', minutes: 5, minutesUnitStated: false },
      { slug: 'an-account-planning-workflow-in-chatgpt', title: 'An Account Planning Workflow in ChatGPT', minutes: 3, minutesUnitStated: false },
      { slug: 'creating-your-own-use-cases-in-chatgpt-with-ai', title: 'Creating Your Own Use Cases in ChatGPT with AI', minutes: 5, minutesUnitStated: false },
      { slug: 'troubleshooting-clay-in-chatgpt', title: 'Troubleshooting Clay in ChatGPT', minutes: 2, minutesUnitStated: false },
    ],
  },
  {
    slug: 'clay-ads',
    title: 'Clay Ads',
    level: 'intermediate',
    lessons: [
      { slug: 'what-is-clay-ads', title: 'Introduction to Clay Ads', minutes: 5, minutesUnitStated: false },
      { slug: 'setting-up-clay-ads', title: 'Setting Up Clay Ads', minutes: 6, minutesUnitStated: false },
      { slug: 'building-your-first-ad-audience', title: 'Build and Sync Your First Ad Audience', minutes: 10, minutesUnitStated: false },
      { slug: 'match-rate-benchmarks-performance', title: 'How Enhanced Matching Works', minutes: 6, minutesUnitStated: false },
      { slug: 'maximizing-match-rates', title: 'How to Improve Match Rates', minutes: 9, minutesUnitStated: false },
      { slug: 'exclusion-list-strategy', title: 'Building Exclusion Lists', minutes: 4, minutesUnitStated: false },
    ],
  },
  {
    slug: 'clay-audiences',
    title: 'Audiences',
    level: 'beginner',
    lessons: [
      { slug: 'what-is-clay-audiences', title: 'Introduction to Audiences', minutes: 5, minutesUnitStated: false },
      { slug: 'setting-up-audiences', title: 'Setting Up Audiences: Add and Export Data', minutes: 10, minutesUnitStated: false },
      { slug: 'how-audiences-works-import-enrich-action-export', title: 'How Audiences Works', minutes: 7, minutesUnitStated: false },
      { slug: 'managing-credits-in-audiences', title: 'Managing Credits in Audiences', minutes: 7, minutesUnitStated: false },
      { slug: 'use-case-1-crm-enrichment', title: 'Use Case 1: CRM Enrichment', minutes: 8, minutesUnitStated: false },
      { slug: 'use-case-2-tam-sourcing', title: 'Use Case 2: TAM Sourcing', minutes: 9, minutesUnitStated: false },
      { slug: 'use-case-3-signal-based-plays', title: 'Use Case 3: Signal-Based Plays', minutes: 9, minutesUnitStated: false },
      { slug: 'use-case-4-ai-outbound', title: 'Use Case 4: AI Outbound', minutes: 10, minutesUnitStated: false },
      { slug: 'audiences-workbooks-and-tables-explained', title: 'Audiences, Workbooks, and Tables Explained', minutes: 12, minutesUnitStated: false },
      { slug: 'enriching-an-audience-with-workflows', title: 'Enriching An Audience With Workflows', minutes: 9, minutesUnitStated: false },
    ],
  },
  {
    slug: 'functions',
    title: 'Functions',
    level: 'beginner',
    lessons: [
      { slug: 'introduction-to-functions', title: 'Introduction to Functions', minutes: 5, minutesUnitStated: false },
      { slug: 'build-your-first-function', title: 'Build Your First Function', minutes: 4, minutesUnitStated: false },
      { slug: 'roll-functions-out-across-your-team', title: 'Roll Functions Out Across Your Team', minutes: 6, minutesUnitStated: false },
      { slug: 'scale-and-maintain-your-function-library', title: 'Scale and Maintain Your Function Library', minutes: 5, minutesUnitStated: false },
      { slug: 'use-case-contact-account-enrichment', title: 'Use Case: Contact & Account Enrichment', minutes: 9, minutesUnitStated: false },
      { slug: 'use-case-email-copywriting', title: 'Use Case: Email Copywriting', minutes: 5, minutesUnitStated: false },
      { slug: 'use-case-signal-detection-lead-qualification', title: 'Use Case: Signal Detection & Lead Qualification', minutes: 6, minutesUnitStated: false },
      { slug: 'whats-possible-next-functions-beyond-the-table', title: 'What\'s Possible Next: Functions Beyond the Table', minutes: 3, minutesUnitStated: false },
    ],
  },
  {
    slug: 'clay-mcps-for-reps',
    title: 'Clay MCP for Reps',
    level: 'beginner',
    lessons: [
      { slug: 'what-is-clay-mcp', title: 'Introducing Clay MCP for Reps', minutes: 8, minutesUnitStated: false },
      { slug: 'get-company-account-context-before-any-outreach-or-meeting', title: 'Set Up Clay MCP and Account Research', minutes: 10, minutesUnitStated: false },
      { slug: 'find-and-verify-contact-info-for-any-prospect', title: 'Find and Enrich People with Clay MCP', minutes: 7, minutesUnitStated: false },
      { slug: 'calling-functions-for-reps', title: 'Calling Functions for Reps', minutes: 6, minutesUnitStated: false },
      { slug: 'write-personalized-messages-that-land', title: 'Write Personalized Messages That Land', minutes: 6, minutesUnitStated: false },
      { slug: 'book-a-meeting-with-any-target-company-start-to-finish', title: 'Book a Meeting with any Target Company, Start to Finish', minutes: 9, minutesUnitStated: false },
    ],
  },
  {
    slug: 'clay-mcp-for-ops',
    title: 'Clay MCP for Ops',
    level: 'intermediate',
    lessons: [
      { slug: 'why-mcp-for-operators', title: 'Why MCP for Operators', minutes: 4, minutesUnitStated: false },
      { slug: 'how-to-set-up-your-reps-for-mcp', title: 'How to Set Up Your Reps for MCP', minutes: 3, minutesUnitStated: false },
      { slug: 'set-up-clay-audiences-for-mcp', title: 'Set Up Clay Audiences for MCP', minutes: 6, minutesUnitStated: false },
      { slug: 'functions-for-mcp', title: 'Functions for MCP', minutes: 8, minutesUnitStated: false },
      { slug: 'governance-credit-budgets-and-access', title: 'Governance, Credit Budgets, and Access', minutes: 4, minutesUnitStated: false },
      { slug: 'enable-reps-and-iterate-with-your-team', title: 'Enable Reps and Iterate With Your Team', minutes: 4, minutesUnitStated: false },
    ],
  },
  {
    slug: 'email-sequencer',
    title: 'Email Sequencer',
    level: 'intermediate',
    lessons: [
      { slug: 'your-crash-course-on-clays-sequencer', title: 'Your Crash Course on Clay\'s Sequencer', minutes: 7, minutesUnitStated: false },
      { slug: 'how-cold-outbound-email-works', title: 'How Cold Outbound Email Works', minutes: 6, minutesUnitStated: false },
      { slug: 'how-email-deliverability-works', title: 'How Email Deliverability Works', minutes: 9, minutesUnitStated: false },
      { slug: 'buying-domains-and-email-accounts-in-clay', title: 'Buying Domains and Email Accounts in Clay', minutes: 7, minutesUnitStated: false },
      { slug: 'bringing-your-own-inbox-or-domain', title: 'Bringing Your Own Inbox or Domain', minutes: 5, minutesUnitStated: false },
      { slug: 'using-an-audience-in-a-campaign', title: 'Using an Audience in a Campaign', minutes: 6, minutesUnitStated: false },
      { slug: 'ai-context-and-variables', title: 'AI Context and Variables', minutes: 6, minutesUnitStated: false },
      { slug: 'ai-snippets-and-spintax', title: 'AI Snippets and Spintax', minutes: 6, minutesUnitStated: false },
      { slug: 'a-b-testing-your-message', title: 'A/B Testing Your Message', minutes: 4, minutesUnitStated: false },
      { slug: 'building-a-sequence', title: 'Building a Sequence', minutes: 4, minutesUnitStated: false },
      { slug: 'sender-accounts-and-settings', title: 'Sender Accounts and Settings', minutes: 6, minutesUnitStated: false },
      { slug: 'campaign-analytics-and-actions', title: 'Campaign Analytics and Actions', minutes: 5, minutesUnitStated: false },
      { slug: 'replies-and-routing', title: 'Replies and Routing', minutes: 3, minutesUnitStated: false },
      { slug: 'global-analytics', title: 'Global Analytics', minutes: 4, minutesUnitStated: false },
      { slug: 'global-inbox', title: 'Global Inbox', minutes: 3, minutesUnitStated: false },
      { slug: 'automating-campaign-events', title: 'Automating Campaign Events', minutes: 6, minutesUnitStated: false },
      { slug: 'sequencer-in-workflows', title: 'Sequencer in Workflows', minutes: 6, minutesUnitStated: false },
      { slug: 'create-a-campaign-with-the-agent-plugin', title: 'Create a Campaign with the Agent Plugin', minutes: 8, minutesUnitStated: false },
    ],
  },
  {
    slug: 'legacy-clay-001',
    title: 'Legacy Clay 001',
    level: 'beginner',
    lessons: [
      { slug: 'get-started-in-clay', title: 'Get Started in Clay', minutes: 7, minutesUnitStated: false },
      { slug: 'intro-to-clay-101-fete-jigsaw', title: 'Intro to Clay 101: FETE & Jigsaw', minutes: 10, minutesUnitStated: true },
      { slug: 'your-first-gtm-use-case', title: 'Your First GTM Use Case', minutes: 9, minutesUnitStated: true },
      { slug: 'how-to-experiment-inside-of-clay', title: 'How to Experiment Inside of Clay', minutes: 8, minutesUnitStated: true },
      { slug: 'finding-companies-in-clay', title: 'Finding Companies in Clay', minutes: 7, minutesUnitStated: true },
      { slug: 'finding-people-in-clay', title: 'Finding People in Clay', minutes: 7, minutesUnitStated: true },
      { slug: 'find-jobs-source-enrichment-clay-101', title: 'Finding Jobs Source + Enrichment', minutes: 5, minutesUnitStated: true },
      { slug: 'finding-businesses-with-google-maps', title: 'Finding Businesses with Google Maps', minutes: 7, minutesUnitStated: true },
      { slug: 'enrich-add-data-to-your-table', title: '(Enrich) Add Data To Your Table', minutes: 2, minutesUnitStated: true },
      { slug: 'enriching-company-data', title: 'Enriching Company Data', minutes: 8, minutesUnitStated: true },
      { slug: 'enriching-people-data', title: 'Enriching People Data', minutes: 8, minutesUnitStated: true },
      { slug: 'enriching-with-claygent', title: 'Enriching with Claygent', minutes: 8, minutesUnitStated: true },
      { slug: 'transform-clean-normalize-your-data', title: '(Transform) Clean & Normalize Your Data', minutes: 6, minutesUnitStated: true },
      { slug: 'transforming-with-ai-formulas', title: 'Transforming with AI Formulas', minutes: 7, minutesUnitStated: true },
      { slug: 'export-getting-your-lists-out-of-clay', title: '(Export) Getting Your Lists Out of Clay', minutes: 5, minutesUnitStated: true },
      { slug: 'exporting-to-google-sheets', title: 'Exporting to Google Sheets', minutes: 6, minutesUnitStated: true },
      { slug: 'exporting-to-crm', title: 'Exporting to CRM', minutes: 6, minutesUnitStated: true },
      { slug: 'where-to-go-next', title: 'Where to Go Next', minutes: 3, minutesUnitStated: true },
    ],
  },
]
