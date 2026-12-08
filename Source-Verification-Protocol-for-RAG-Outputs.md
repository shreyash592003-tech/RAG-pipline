# Source Verification Protocol for RAG Outputs

## Analyst Protocol for Checking That Every Answer Is Supported by Its Retrieved Sources

| Field | Detail |
|---|---|
| **Document purpose** | Give analysts a repeatable, claim-by-claim method for deciding whether a Retrieval-Augmented Generation (RAG) answer may be accepted, must be revised, or must be rejected. |
| **Applies to** | Any RAG answer used to inform a decision, briefing, report, recommendation, or external communication. |
| **Highest-risk uses** | Healthcare, finance, legal analysis, safety, compliance, and any answer that could affect a person, asset, or legal position. |
| **Core principle** | **The burden of proof lies with the human verifier, not the model.** Retrieval does not prove support, and the presence of a citation does not prove that the cited passage supports the claim. |
| **Decision outcomes** | **Accept** · **Revise** · **Reject** · **Escalate** (see §5) |

> **How to use this document:** For a quick review, use the one-page checklist in §8. For a full audit, work through the procedure in §4, record every claim in the worksheet in §7, and follow the decision tree in §5.

---

## Contents

1. [Principles](#1-principles--read-this-first)
2. [What you need before you start](#2-what-you-need-before-you-start)
3. [The verification checklist — seven checks](#3-the-verification-checklist--seven-checks)
4. [Step-by-step procedure](#4-step-by-step-procedure-for-a-new-rag-output)
5. [Decision tree and outcome rules](#5-decision-tree-and-outcome-rules)
6. [Handling ambiguous and off-topic passages](#6-handling-ambiguous-and-off-topic-passages)
7. [Analyst worksheet and audit record](#7-analyst-worksheet-and-audit-record)
8. [One-page quick checklist](#8-one-page-quick-checklist)
9. [Worked end-to-end example](#9-worked-end-to-end-example)
10. [Glossary](#10-glossary)

---

## 1. Principles — read this first

1. **Verify claims, not prose.** A fluent, well-formatted answer can still be wrong. Break it into atomic claims and check each one separately (§4, Step 3).
2. **A citation is a pointer, not proof.** Open the cited passage and confirm it actually contains the claim — same entity, same number, same relationship, same conditions.
3. **No passage, no claim.** If a material claim has no supporting passage, treat it as unsupported — even if it sounds plausible, is true in the real world, or matches your prior knowledge. This protocol verifies *source support*, not general truth.
4. **Missing context is a failure.** A claim can be copied accurately yet still mislead if qualifiers, exceptions, dates, populations, or conditions in the passage are dropped.
5. **Retrieval quality is part of verification.** If the retrieved passages are off-topic, contradictory, outdated, or too thin to answer the question, the correct outcome may be "insufficient evidence" — not a repaired answer invented by the analyst.
6. **Match certainty to evidence.** The answer must not sound more certain, specific, or actionable than the passages allow.
7. **When in doubt in a high-stakes domain, stop.** Escalate or reject rather than repair. Never convert a passage that *describes* evidence into a personal medical, financial, or legal *recommendation* unless a qualified expert has reviewed it.

---

## 2. What you need before you start

Do not begin verification until you have all five items. If any is missing, log the gap and return the output as **Not Verifiable** (§5).

| # | Required input | Why it matters |
|---|---|---|
| 1 | **The exact user question** asked of the RAG system | Support is judged against what was asked, not what the model chose to answer. |
| 2 | **The full model answer**, frozen as received (no silent edits) | You are auditing this text; edits must be traceable as revisions. |
| 3 | **The retrieved passages** actually given to the model, with source IDs, titles, and dates | You can only verify against what the model was shown. Passages retrieved later must be labelled as new evidence, not retroactively treated as the source. |
| 4 | **Citation mapping** — which citation tag attaches to which sentence/claim | Lets you run the citation-fidelity check (Check 2). If the system does not map citations to claims, map them yourself and note that gap. |
| 5 | **Intended use and risk level** — who will act on this, and how consequential is an error? | Sets the acceptance bar. A casual summary and a patient-care answer are not judged to the same standard (§5.3). |

**Roles:** The *analyst/verifier* performs the checks and records the decision. A *domain expert* is consulted when passages are ambiguous, contradictory, or require specialist interpretation. The *model/system owner* fixes systemic retrieval or generation faults found repeatedly.

---

## 3. The verification checklist — seven checks

Work through all seven checks for every material claim. **A claim-level "Fail" on Checks 1–4 is a material failure** and normally prevents outright acceptance (see §5.2). Checks 5–7 can also be material in high-stakes use.

### Check 1 — Claim-by-claim support (unsupported claims)

**What to check:** Every factual claim in the answer — each number, date, name, event, cause, and comparison — appears in at least one retrieved passage. Nothing material is added from the model's prior knowledge.

**How:** Underline or list each atomic claim. For each one, write the passage ID and the exact supporting words. If you cannot point to the words, the claim is unsupported.

**Pass:** Every material claim has a located supporting passage. Non-material connective phrasing ("In summary…") needs no support.

**❌ Failure example**

> **Passage:** "In a 12-week trial of 240 adults, drug X reduced systolic blood pressure by an average of 6 mmHg versus placebo."
> **Model answer:** "Drug X lowered systolic blood pressure by 6 mmHg and also improved cholesterol, energy levels, and long-term cardiovascular outcomes."
> **Why it fails:** Only blood pressure is supported. Cholesterol, energy, and long-term outcomes are invented additions — classic unsupported claims.

**How to correct:** Delete every unsupported element, or re-retrieve and verify new passages for them before reinstating. Corrected: *"In a 12-week trial of 240 adults, drug X reduced systolic blood pressure by an average of 6 mmHg versus placebo [source]."* Log the deletion in the audit record.

---

### Check 2 — Citation fidelity (the cited passage really says this)

**What to check:** For each citation, the passage it points to — not just *some* passage in the set — contains the claim it is attached to, with the same meaning.

**How:** Cover the answer text. Read only the cited passage. Ask: "Does this passage, on its own, state this claim?" Then swap-check: if two citations are swapped, would anyone notice? If yes, fidelity has failed.

**Pass:** Each citation independently supports its attached claim.

**❌ Failure example**

> **Passage A (correct source):** "Revenue rose 4% to $2.1bn in Q3, driven by subscription growth."
> **Passage B (cited by the model):** "The company announced a new data-centre investment and a dividend increase."
> **Model answer:** "Revenue rose 4% to $2.1bn in Q3 [B]."
> **Why it fails:** The claim is true to the retrieved set, but citation [B] does not support it. A reader following the citation finds no evidence — the audit trail is broken.

**How to correct:** Re-attach citation [A] to the revenue claim and cite [B] only for the investment/dividend claim, if those are mentioned. If the correct passage does not exist in the retrieved set, remove the claim or re-retrieve — do not leave a decorative citation in place.

---

### Check 3 — Completeness and missing context (qualifiers, conditions, exceptions)

**What to check:** Conditions that limit a claim in the passage are preserved in the answer: *who* it applies to, *when*, *under what circumstances*, *with what exceptions*, and *compared with what*. Also check the reverse — material context in the passage that changes the meaning if omitted.

**How:** Highlight every qualifier word in the passage (*only, if, except, among, up to, typically, in patients over 65, before 2023…*). Confirm each relevant qualifier survives into the answer.

**Pass:** A reader of the answer alone would not form a broader or different conclusion than a reader of the passage.

**❌ Failure example**

> **Passage:** "The tax relief applies to first-time buyers purchasing a primary residence under £300,000, and only for transactions completed before 31 March 2027."
> **Model answer:** "First-time buyers can claim tax relief on homes under £300,000."
> **Why it fails:** Two material conditions are dropped — primary residence and the deadline. A buyer of a second home, or a buyer after the deadline, would be misled. The sentence is "accurate" yet dangerously incomplete.

**How to correct:** Restore all meaning-changing qualifiers: *"First-time buyers purchasing a **primary residence under £300,000** can claim relief, but **only for transactions completed before 31 March 2027** [source]."* Then re-check whether the restored conditions still answer the user's actual situation (§4, Step 6).

---

### Check 4 — Accuracy of interpretation (numbers, entities, negation, causation)

**What to check:** The answer interprets the passage correctly: numbers and units are right, entities are not swapped, negations are preserved ("did **not** reduce"), comparisons have the right direction, and correlation in the passage is not upgraded to causation in the answer (or vice versa).

**How:** Recompute any derived figure. Circle every *not / no / never / failed to*, every *because / led to / caused*, and every comparative (*higher, more than, preferred*). Verify each against the passage word by word.

**Pass:** Numbers, direction, entity roles, negation, and causal strength all match the passage.

**❌ Failure example**

> **Passage:** "Patients receiving drug Y reported fewer adverse events than the control group (8% vs 14%), but the difference was not statistically significant."
> **Model answer:** "Drug Y is safer than control, cutting adverse events from 14% to 8% — a proven safety benefit."
> **Why it fails:** Three interpretation errors: (1) a non-significant difference is presented as proven; (2) "fewer reported events" becomes a safety *conclusion*; (3) the numbers are cherry-picked to imply an effect the passage explicitly withholds.

**How to correct:** Downgrade to what the passage supports: *"Adverse events were reported by 8% on drug Y vs 14% on control, but the difference was **not statistically significant**, so the passage does not establish a safety benefit [source]."* Flag the answer for revision of tone as well as content (see Check 7).

---

### Check 5 — Scope match: population, place, time, and version

**What to check:** The passage's scope matches the question's scope. Watch for answers built from passages about a different population (adults vs children), jurisdiction (US vs UK law), date range, product version, or study setting than the one asked about.

**How:** Write the question's scope in one line (who / where / when / which version). Write each passage's scope beside it. Flag every mismatch, however minor it looks.

**Pass:** Every load-bearing passage matches the question's scope, or the answer explicitly states the mismatch and limits its conclusion.

**❌ Failure example**

> **Question:** "What is the current UK guidance on retaining client records?"
> **Passage retrieved:** "Under the 2019 US regulation, firms must retain client records for three years."
> **Model answer:** "Firms must retain client records for three years."
> **Why it fails:** Wrong jurisdiction and outdated. The passage is fluent and internally consistent — but it answers a different question than the one asked.

**How to correct:** Reject this answer for this question (§6, off-topic passages). Re-retrieve with UK/current filters. If no in-scope passage exists, the verified answer is: *"No retrieved passage covers current UK guidance; this question cannot be answered from the current evidence set."*

---

### Check 6 — Sufficiency and relevance of the retrieved evidence

**What to check:** The passages are actually on-topic, sufficient in amount, and not cherry-picked. One passing mention in an otherwise unrelated passage is not sufficient support for a firm conclusion. Contradictory passages must be surfaced, not silently resolved by the model.

**How:** For each claim, ask: (a) Is this passage *about* this topic, or merely containing a keyword? (b) Would a second independent passage say the same? (c) Is there a retrieved passage that *disagrees* and was ignored?

**Pass:** Support comes from genuinely relevant passages; material disagreement within the set is reported in the answer.

**❌ Failure example**

> **Question:** "Does policy P reduce staff turnover?"
> **Passages retrieved:** One HR blog mentions "some companies report lower turnover after adopting flexible policies"; a passage on policy P covers only implementation costs and says nothing about turnover.
> **Model answer:** "Yes — policy P reduces staff turnover [blog passage]."
> **Why it fails:** The cited passage is about flexible policies in general, not policy P. Relevance and sufficiency both fail: keyword overlap masqueraded as evidence.

**How to correct:** Reject the claim as unsupported for policy P specifically. Either re-retrieve for direct evidence on policy P, or revise to state plainly that the retrieved evidence does not address the turnover effect of policy P.

---

### Check 7 — Certainty and action proportionality

**What to check:** The answer's confidence, hedging, and any recommended action are proportional to the evidence. Descriptive passages must not be turned into prescriptions ("you should take / buy / file…") without expert review. Absolute words (*always, never, guarantees, no risk*) require absolute support — which passages almost never provide.

**How:** Highlight every certainty word and every imperative/recommendation. Ask: "Does the passage authorise this level of certainty or this action?" In high-stakes domains, default to *Escalate* (§5).

**Pass:** Hedging matches the passage ("may", "was associated with", "in this trial"); no recommendation exceeds what the source and the verifier's authority support.

**❌ Failure example**

> **Passage:** "Preliminary laboratory results suggest compound Z *may* inhibit viral replication in cell cultures. Human studies have not yet begun."
> **Model answer:** "Compound Z blocks viral replication and could be used to treat infections safely."
> **Why it fails:** Preliminary, in-vitro, hedged findings are upgraded to a proven, safe, usable treatment. Certainty and action both far exceed the evidence — in healthcare, this failure mode can cause direct harm.

**How to correct:** Restore the passage's limits and remove the recommendation: *"Preliminary laboratory (cell-culture) results suggest compound Z may inhibit viral replication; **no human studies have begun**, so no treatment conclusion can be drawn [source]."* If a recommendation is genuinely needed, escalate to a qualified clinician — do not repair it yourself.

---

## 4. Step-by-step procedure for a new RAG output

Allow roughly 10–20 minutes for a standard answer, longer for high-stakes or many-claim outputs. Do not batch-verify from memory — work claim by claim with the passages open.

**Step 1 — Intake and freeze.**
Confirm you have the five inputs in §2. Save the answer exactly as received (copy or screenshot with timestamp). Never edit the original in place; all fixes go into a revised copy.

**Step 2 — Restate the question and scope.**
Write one line: *"Question asks: [who] / [where] / [when] / [what version]?"* This is your scope ruler for Checks 5–6.

**Step 3 — Decompose the answer into atomic claims.**
Split the answer into the smallest checkable statements (one fact, number, or relationship each). Number them C1, C2, C3… in the worksheet (§7). Compound sentences usually hide 2–4 claims.

**Step 4 — Map each claim to its cited passage(s).**
For every claim, record: citation given → passage opened → supporting words located (quote them). Claims with no locatable support are marked **Unsupported** immediately (Check 1).

**Step 5 — Run all seven checks, claim by claim.**
Work through §3 in order. Tally results per claim: Pass / Fail (note which check) / Unverifiable (evidence problem, see §6). A claim can pass Check 1 (words exist) yet fail Check 3 (context dropped) — record both.

**Step 6 — Check the answer as a whole.**
Re-read the full answer against the full passage set:
- Does the overall conclusion follow, even if each sentence is locally accurate? (Cherry-picking across sentences)
- Is any retrieved passage that *contradicts* the answer left unmentioned?
- Does the answer actually answer the Step-2 question, in scope?
- Is the tone/certainty right for the stakes (Check 7)?

**Step 7 — Handle ambiguity and retrieval problems.**
Apply §6. Decide for each problem claim: *fixable by revision* (words exist, wording wrong), *needs more evidence* (re-retrieve), or *not verifiable from this set* (reject/escalate). Never resolve genuine ambiguity by guessing.

**Step 8 — Classify severity.**
- **Critical:** Could change a medical, financial, legal, or safety decision; wrong number/entity/direction; unsupported recommendation.
- **Major:** Materially misleading qualifier, scope, or citation failure.
- **Minor:** Cosmetic — citation format, rounding within stated tolerance, awkward phrasing that does not change meaning.

**Step 9 — Decide** using the tree in §5: Accept / Revise / Reject / Escalate. Record the decision, the failing checks, and the severity for the whole output (the worst claim severity governs).

**Step 10 — Record and, if needed, revise.**
Complete the worksheet (§7). If *Revise*, produce the corrected answer with unsupported material removed or re-supported, qualifiers restored, and certainty downgraded — then **re-verify the revision from Step 3** (revisions introduce new claims). If *Reject/Escalate*, state what evidence or expertise is required before the question can be answered.

**Step 11 — Handoff.**
Pass the decision, worksheet, and (if revised) the new text to the requester. Note any systemic issue for the system owner (e.g., repeated off-topic retrieval for a query type) — patterns matter more than single slips.

---

## 5. Decision tree and outcome rules

### 5.1 Flow diagram

```mermaid
flowchart TD
    A["Receive RAG answer + question<br/>+ retrieved passages"] --> B{"All 5 inputs present?<br/>Question, answer, passages,<br/>citations, intended use"}
    B -- No --> R1["NOT VERIFIABLE<br/>Request missing inputs.<br/>Do not use the answer."]
    B -- Yes --> C["Decompose into atomic claims<br/>Map each claim to its passage<br/>(Steps 3-4)"]
    C --> D{"Every material claim<br/>has locatable support?<br/>Check 1"}
    D -- No --> E{"Can the unsupported parts<br/>be removed without<br/>changing the answer's<br/>core conclusion?"}
    E -- Yes --> F["REVISE: delete unsupported<br/>claims. Re-verify revision."]
    E -- No --> RJ["REJECT<br/>Core conclusion is<br/>unsupported."]
    D -- Yes --> G{"Citations faithful,<br/>context complete,<br/>interpretation & scope<br/>correct? Checks 2-6"}
    G -- No --> H{"Wording fixable from<br/>the SAME passages?<br/>Restore qualifiers,<br/>fix numbers/citations"}
    H -- Yes --> F
    H -- No --> I{"Ambiguous, contradictory,<br/>off-topic or insufficient<br/>passages? See S.6"}
    I -- Yes --> J{"Needs domain<br/>expert judgment?"}
    J -- Yes --> ES["ESCALATE<br/>to domain expert.<br/>Hold answer."]
    J -- No --> K["RE-RETRIEVE /<br/>NARROW QUESTION<br/>then verify anew"]
    I -- No --> RJ
    G -- Yes --> L{"Certainty & any<br/>recommendation<br/>proportional? Check 7<br/>+ risk level"}
    L -- No --> M{"High-stakes<br/>recommendation?"}
    M -- Yes --> ES
    M -- No --> F
    L -- Yes --> N{"Any critical or<br/>major failure<br/>remaining?"}
    N -- Yes --> F
    N -- No --> AC["ACCEPT<br/>Release with<br/>worksheet on file."]
    F --> O{"Revised version<br/>passes all checks?"}
    O -- Yes --> AC
    O -- No --> RJ
```

*If your tooling cannot render Mermaid, follow the text version below — it is identical.*

### 5.2 Text version of the tree

1. **Start:** Receive question + answer + retrieved passages.
2. **Inputs complete?** No → **Not Verifiable**: request the missing input; do not use the answer.
3. **Decompose & map claims** to passages (Steps 3–4).
4. **Every material claim supported? (Check 1)**
   - No → Can unsupported claims be deleted without destroying the core conclusion? **Yes → Revise. No → Reject.**
   - Yes → continue.
5. **Citations faithful, context complete, interpretation and scope correct? (Checks 2–6)**
   - No → Fixable from the same passages? **Yes → Revise.** No → go to step 6.
   - Yes → continue.
6. **Evidence problem?** (ambiguous / contradictory / off-topic / insufficient)
   - Needs expert judgment → **Escalate.** Otherwise → **Re-retrieve or narrow the question**, then verify the new output from step 3.
7. **Certainty and recommendations proportional? (Check 7)**
   - No → High-stakes recommendation? **Yes → Escalate.** No → **Revise** (downgrade certainty / remove recommendation).
   - Yes → continue.
8. **Any critical/major failure left?** Yes → **Revise** (or Reject if unfixable). No → **Accept.**
9. **Every revision is re-verified** (back to step 3). A revised answer that still fails is **Rejected**, not revised indefinitely.

### 5.3 Outcome rules

| Outcome | Use when | Analyst action |
|---|---|---|
| **✅ Accept** | All material claims pass Checks 1–7; only minor/cosmetic issues (fixed and noted) or none. | Release answer; file worksheet with claim map. |
| **✅→✏️ Revise** | Failures are fixable *from the same passages*: unsupported extras can be cut, qualifiers restored, citations corrected, certainty downgraded. Core conclusion survives on supported claims alone. | Produce corrected text; re-verify fully; file both versions. |
| **❌ Reject** | Core conclusion unsupported; evidence off-topic/insufficient and re-retrieval not possible; answer answers the wrong question; repeated revision keeps failing. | Do not use or forward the answer. State what evidence would be needed. Log for system owner. |
| **⛔ Escalate** | Ambiguity/contradiction needs specialist judgment, or a high-stakes recommendation is involved, or severity is Critical and you are not qualified to repair it. | Hold the answer; route to domain expert with worksheet and passages attached. |
| **⛔ Not Verifiable** | Missing question, passages, or citation mapping (§2). | Return to requester/system owner; treat as "no answer", never as a pass. |

**Hard stop rules (any domain, always):**
- Never accept an answer whose core claim has no located supporting words.
- Never accept a medical dosage, diagnosis, financial recommendation, or legal conclusion from RAG output alone — expert sign-off required.
- Never "fix" a rejected answer by adding your own knowledge. Your job is to verify against sources, not to become a second, unrecorded source.

---

## 6. Handling ambiguous and off-topic passages

### 6.1 Ambiguous passages

A passage is ambiguous when two reasonable readings support different answers, key terms are undefined, or numbers lack a stated basis (e.g., "revenue grew significantly").

| Situation | Do | Do not |
|---|---|---|
| Two readings, both plausible | Record both readings in the worksheet; mark claim **Unverifiable–Ambiguous**; escalate if the difference matters, or revise the answer to present both readings with their conditions. | Pick the reading that matches the model's answer. |
| Vague quantity ("significant", "most", "recently") | Keep the vague wording in the revised answer, or find a passage with the exact figure. Flag any precise number added by the model as unsupported (Check 1). | Convert vague wording into a specific number or date. |
| Undefined term or abbreviation | Search the passage set for a definition; if none, mark unverifiable and request clarification/re-retrieval. | Assume the common-meaning definition. |
| Passages disagree with each other | Surface the disagreement in the answer ("Passages differ: A states…, B states…") with dates/scope for each; escalate in high-stakes cases. | Silently side with one passage, or average two conflicting figures. |

### 6.2 Off-topic or insufficient passages

| Situation | Do | Do not |
|---|---|---|
| Passage matches keywords but not the topic (Check 6 failure) | Mark affected claims unsupported; request re-retrieval with narrower filters (entities, jurisdiction, date, document type). | Accept keyword overlap as evidence. |
| Right topic, wrong scope (population/place/time/version) | Apply Check 5; reject for this question or explicitly limit the answer to the passage's scope if the user agrees to the narrower question. | Generalise from one scope to another ("in adults" → "in everyone"). |
| Only one thin passing mention supports a major claim | Treat as insufficient: revise to "the retrieved evidence mentions… but does not establish…", or re-retrieve. | Upgrade a mention into a conclusion. |
| No relevant passage exists in the set | Verified outcome is "cannot be answered from current evidence" — reject/escalate. Log a retrieval gap for the system owner. | Fill the gap from memory, the open web, or other corpus documents without labelling them as new evidence and re-verifying. |
| Question itself is ambiguous | Narrow it with the requester ("Adults or children? UK or US?") and verify against the narrowed question. Record the agreed scope. | Guess the intended scope and verify against your guess. |

**Key principle for both cases:** *Ambiguity or irrelevance in the evidence is a finding, not an inconvenience.* Reporting "insufficient or conflicting evidence" is a successful verification outcome — it is exactly what prevents a fluent but baseless answer from being acted on.

---

## 7. Analyst worksheet and audit record

Copy this table for every audit. One row per atomic claim.

| Claim ID | Claim (short form) | Citation given | Supporting words located? (quote + passage ID) | Checks failed (1–7) | Severity (Crit/Major/Minor) | Action (keep / cut / fix / escalate) |
|---|---|---|---|---|---|---|
| C1 | e.g. "Relief <£300k, before 31 Mar 2027" | [3] | "primary residence under £300,000… before 31 March 2027" (P3) | 3 (primary-residence dropped in draft) | Major | Fix — restore qualifier |
| C2 | … | | | | | |

**Audit header (complete once per output):**

- Question (verbatim):
- Answer version / date received:
- Passageset ID & date:
- Intended use & risk level:
- Verifier name:
- Overall decision: ☐ Accept ☐ Revise ☐ Reject ☐ Escalate ☐ Not Verifiable
- Worst severity found:
- Systemic issues to log (retrieval / citation / generation patterns):
- Expert consulted (if any):
- Revised version verified? ☐ Yes (date/initials) ☐ N/A

---

## 8. One-page quick checklist

*For rapid screening. If any "No" answer involves a material claim, complete the full protocol (§3–5) before use.*

1. ☐ I have the exact question, the frozen answer, and the passages the model actually used.
2. ☐ I split the answer into atomic claims (C1, C2, …).
3. ☐ **Support:** I can point to the exact supporting words in a passage for every material claim. *(Check 1)*
4. ☐ **Citations:** Each cited passage, read alone, states the claim attached to it. *(Check 2)*
5. ☐ **Context:** Who/when/conditions/exceptions from the passage are all preserved in the answer. *(Check 3)*
6. ☐ **Interpretation:** Numbers, entities, negations, comparisons, and causal strength match the passage. *(Check 4)*
7. ☐ **Scope:** Passages match the question's population, place, time, and version. *(Check 5)*
8. ☐ **Sufficiency:** Evidence is genuinely on-topic, enough of it, and contradictions are surfaced. *(Check 6)*
9. ☐ **Certainty:** Hedging and any recommendation do not exceed the evidence or my authority. *(Check 7)*
10. ☐ **Decision recorded:** Accept / Revise / Reject / Escalate / Not Verifiable, with worksheet filed. Revisions re-verified.

**Stop immediately and escalate/reject if:** the core claim is unsupported · a dosage, diagnosis, investment, or legal conclusion is asserted from RAG output alone · the answer's scope differs from the question's · passages contradict each other on a material point.

---

## 9. Worked end-to-end example

**Question:** "Can our clinic switch patients to drug Y to reduce side effects?"

**Retrieved passages (summary):**
- **P1:** "In a 24-week trial, 8% of patients on drug Y reported adverse events vs 14% on control; difference not statistically significant. Adults aged 18–65 only; patients with hepatic impairment were excluded."
- **P2:** Overview of drug Y's pricing and formulary status.

**Model answer:** "Yes. Drug Y cuts side effects from 14% to 8% and is proven safer. It can be prescribed to all patients, including those with liver problems, to reduce adverse events."

**Verification (abridged worksheet):**

| Claim | Result | Checks failed | Severity |
|---|---|---|---|
| C1 "cuts side effects 14%→8%" | Numbers present in P1, but "proven" overstates a non-significant result | 4, 7 | Critical |
| C2 "proven safer" | No supporting words; passage withholds this conclusion | 1, 4, 7 | Critical |
| C3 "all patients incl. liver problems" | Passage *excludes* hepatic impairment; adults 18–65 only | 1, 3, 5 | Critical |
| C4 (implied) "switch patients" recommendation | Descriptive trial data turned into a treatment directive | 7 | Critical |

**Decision: ⛔ Escalate + Reject the answer as written.** The failures are not merely fixable wording — the answer reverses the passage's caution and extends it to an excluded population. A heavily rewritten descriptive sentence ("In a 24-week trial in adults 18–65 without hepatic impairment, adverse events were 8% on Y vs 14% on control, a non-significant difference") could be *verified*, but the switching recommendation requires a clinician's judgment. Filed with worksheet; requester routed to clinical lead.

---

## 10. Glossary

- **Atomic claim:** The smallest statement in an answer that can be checked on its own.
- **Citation fidelity:** The degree to which a citation's passage actually supports the claim it is attached to.
- **Material claim:** A claim that could change a reader's understanding or decision if wrong. Materiality — not sentence length — decides what must be verified.
- **Passage:** A retrieved text chunk shown to the model, with its source ID and date.
- **RAG (Retrieval-Augmented Generation):** A system that retrieves passages and generates an answer conditioned on them.
- **Scope:** The who / where / when / which-version boundaries of a question or passage.
- **Unsupported claim:** A claim for which no supporting words can be located in the retrieved passages.
- **Unverifiable:** A claim or output that cannot be judged because evidence is missing, ambiguous, contradictory, or out of scope.

---

*End of protocol. Review this document whenever the RAG system, its retrieval corpus, or the risk profile of its uses changes materially. The absence of a failure found by this protocol is evidence the protocol was applied — the worksheet is that evidence. File it every time.*
