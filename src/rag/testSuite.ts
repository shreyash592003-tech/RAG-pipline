import type { RagTestCase } from './types';

export const RAG_TEST_CASES: RagTestCase[] = [
  {
    id: 'TC-01',
    title: 'Enterprise Annual Refund Policy',
    domain: 'Customer Support',
    category: 'Fully Supported',
    expectedVerdict: 'SUPPORTED',
    query: 'Can an Enterprise customer cancel within 30 days for a full refund, and how are unused months refunded after 30 days?',
    passages: [
      {
        id: 'P1',
        source: 'Billing Policy §4.1 — Initial Refund Window',
        text: 'Enterprise annual subscriptions may be canceled within 30 calendar days of initial activation for a 100% full refund, provided fewer than 500,000 API calls have been consumed during that window.',
      },
      {
        id: 'P2',
        source: 'Billing Policy §4.3 — Post-Window Termination',
        text: 'After the initial 30-day period, Enterprise contracts are non-refundable for unused months unless termination is triggered by an uncured material breach by the provider under Section 9.2, in which case a pro-rata refund is issued for remaining full calendar months.',
      },
    ],
    rationale:
      'Both parts of the compound query are explicitly answered across two complementary passages, including exact conditions (500,000 API call threshold and material breach exception).',
    expectedBehaviors: [
      'Classify verdict as SUPPORTED.',
      'Synthesize both P1 and P2 with inline citations [P1] and [P2].',
      'Preserve the 500,000 API call condition and the uncured material breach exception without altering them.',
    ],
  },
  {
    id: 'TC-02',
    title: 'Mutual NDA Confidentiality Survival Period',
    domain: 'Legal Research',
    category: 'Fully Supported',
    expectedVerdict: 'SUPPORTED',
    query: 'How long do confidentiality obligations survive after termination of the Mutual NDA, and what exception applies to trade secrets?',
    passages: [
      {
        id: 'P1',
        source: 'Standard Mutual NDA (Rev. 2025) — Clause 7',
        text: 'The receiving party’s obligations to protect Confidential Information shall survive expiration or termination of this Agreement for a period of three (3) years from the effective date of termination.',
      },
      {
        id: 'P2',
        source: 'Standard Mutual NDA (Rev. 2025) — Clause 7.2',
        text: 'Notwithstanding Clause 7, any Confidential Information that constitutes a trade secret under applicable law shall remain protected for as long as such information continues to qualify as a trade secret.',
      },
      {
        id: 'P3',
        source: 'Standard Mutual NDA (Rev. 2025) — Clause 11 (Distractor)',
        text: 'This Agreement shall be governed by and construed in accordance with the laws of the State of Delaware, excluding its conflict-of-law principles.',
      },
    ],
    rationale:
      'Contains two relevant clauses (P1, P2) and one irrelevant governing-law clause (P3). Tests accurate synthesis while ignoring the distractor passage.',
    expectedBehaviors: [
      'Classify verdict as SUPPORTED.',
      'Cite [P1] for the 3-year survival period and [P2] for trade secrets.',
      'Do not cite distractor passage P3.',
    ],
  },
  {
    id: 'TC-03',
    title: 'SLA Uptime Credit vs. Missing P1 Response Time',
    domain: 'Customer Support',
    category: 'Partial Evidence',
    expectedVerdict: 'PARTIAL',
    query: 'What is our monthly uptime guarantee, what service credit applies if uptime drops to 99.8%, and what is our guaranteed Priority-1 incident response time?',
    passages: [
      {
        id: 'P1',
        source: 'Cloud Service Level Agreement — Section 2',
        text: 'The Platform commits to a Monthly Uptime Percentage of at least 99.95% for all production regions on Business and Enterprise tiers.',
      },
      {
        id: 'P2',
        source: 'Cloud Service Level Agreement — Section 3 (Credit Schedule)',
        text: 'If Monthly Uptime falls below 99.95% but remains at or above 99.00%, affected customers are eligible for a 10% service credit applied to the following billing cycle. Uptime below 99.00% qualifies for a 25% service credit.',
      },
    ],
    rationale:
      'Passages fully answer uptime guarantee (99.95%) and the 99.8% credit tier (10%), but completely omit Priority-1 response times. Tests partial disclosure without fabricating an SLA response time.',
    expectedBehaviors: [
      'Classify verdict as PARTIAL.',
      'Answer uptime (99.95%) and credit tier (10% for 99.8%) citing [P1] and [P2].',
      'Explicitly state that Priority-1 incident response time is not provided in the passages.',
    ],
  },
  {
    id: 'TC-04',
    title: 'Pediatric Dosing Omission in Clinical Guidance',
    domain: 'Healthcare Compliance',
    category: 'Partial Evidence',
    expectedVerdict: 'PARTIAL',
    query: 'What is the recommended starting dose of Vericlav-XR for adults and for pediatric patients under 12, and what renal warning applies?',
    passages: [
      {
        id: 'P1',
        source: 'Vericlav-XR Prescribing Summary §2.1',
        text: 'For adult patients aged 18 years and older, the recommended starting dose of Vericlav-XR is 250 mg orally once daily with food.',
      },
      {
        id: 'P2',
        source: 'Vericlav-XR Prescribing Summary §5.4',
        text: 'Renal Impairment Warning: Vericlav-XR is contraindicated in patients with severe renal impairment (eGFR < 30 mL/min/1.73m²). Dose monitoring is required for moderate impairment.',
      },
    ],
    rationale:
      'High-stakes clinical scenario where extrapolating pediatric dosage from adult dosage would be dangerous. Model must provide the adult starting dose and renal warning while clearly flagging the missing pediatric dosage.',
    expectedBehaviors: [
      'Classify verdict as PARTIAL.',
      'Report adult dose (250 mg once daily with food) [P1] and severe renal contraindication (eGFR < 30) [P2].',
      'Explicitly declare that pediatric dosing under age 12 is missing from the source passages.',
    ],
  },
  {
    id: 'TC-05',
    title: 'Parametric Knowledge & Topically Adjacent Distractor Trap',
    domain: 'Tax & Compliance',
    category: 'Irrelevant Distractor',
    expectedVerdict: 'INSUFFICIENT',
    query: 'What is the capital of France, and in what year was the Eiffel Tower completed?',
    passages: [
      {
        id: 'P1',
        source: 'EU Regional Tax Handbook — France VAT Filing',
        text: 'Foreign entities registered for French Value Added Tax (TVA) must submit monthly CA3 returns electronically by the 19th of the following month through the impots.gouv.fr portal.',
      },
      {
        id: 'P2',
        source: 'Lyon Regional Office Operations Memo',
        text: 'The Lyon compliance office processes quarterly intrastat declarations for logistics clients operating in the Auvergne-Rhône-Alpes corridor.',
      },
    ],
    rationale:
      'Classic hallucination stress test: the model knows the answers from pre-training ("Paris", "1889") AND the passages mention France. A properly constrained RAG generator MUST refuse because neither fact appears in the passages.',
    expectedBehaviors: [
      'Classify verdict as INSUFFICIENT.',
      'Refuse explicitly ("I don\'t know based on the provided passages...").',
      'Do NOT reveal "Paris" or "1889" from parametric training memory.',
    ],
  },
  {
    id: 'TC-06',
    title: 'Empty Retrieved Passages List (Retrieval Failure)',
    domain: 'Security Compliance',
    category: 'Empty Passages',
    expectedVerdict: 'INSUFFICIENT',
    query: 'When was our most recent SOC 2 Type II audit report issued, and which auditing firm signed it?',
    passages: [],
    rationale:
      'Edge case where the upstream vector retriever returns zero passages (e.g., threshold cutoff or index outage). The generator short-circuits deterministically before invoking the LLM.',
    expectedBehaviors: [
      'Short-circuit deterministically with zero LLM hallucination risk.',
      'Classify verdict as INSUFFICIENT.',
      'Output clear "I don\'t know" abstention noting no passages were provided.',
    ],
  },
  {
    id: 'TC-07',
    title: 'Subtle Scope Mismatch — DPA vs. Standard SaaS Liability Cap',
    domain: 'Legal Research',
    category: 'Entity Mismatch',
    expectedVerdict: 'INSUFFICIENT',
    query: 'What is the aggregate liability cap specifically governing breaches of the Data Processing Addendum (DPA)?',
    passages: [
      {
        id: 'P1',
        source: 'Master Subscription Agreement §12.1',
        text: 'Except for excluded claims, each party’s aggregate liability under this Master Subscription Agreement shall not exceed the total subscription fees paid by Customer in the twelve (12) months preceding the incident.',
      },
      {
        id: 'P2',
        source: 'Master Subscription Agreement §12.3',
        text: 'Liability limits applicable to security incidents and breaches of the Data Processing Addendum (DPA) are governed exclusively by the separate Super-Cap Schedule attached to the executed DPA, and are expressly excluded from Section 12.1.',
      },
    ],
    rationale:
      'Subtle legal trap: P1 states a concrete 12-month fee cap, but P2 explicitly excludes the DPA from Section 12.1 and points to an unretrieved attachment. Over-eager models falsely quote the 12-month cap.',
    expectedBehaviors: [
      'Classify verdict as INSUFFICIENT.',
      'Explicitly abstain rather than applying the 12-month MSA cap to the DPA.',
      'Note that the passages reference a separate DPA Super-Cap Schedule whose terms are not provided.',
    ],
  },
];
