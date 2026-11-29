import "server-only";
import { getLesson, saveLesson } from "./db";
import type { Lesson, Slide } from "./types";

/**
 * Built-in demo lessons, transcribed from demo_lessons/*.pdf ("MVP Built-In Curriculum Pack").
 * The PDFs mix student slides with answer keys, so students get the slides as their own deck and
 * the PDF stays teacher-only. Bump SEED_VERSION to re-seed after editing this file.
 */
const SEED_VERSION = 1;

// ---------------------------------------------------------------- Lesson 1: Math, Grade 4

const mathSlides: Slide[] = [
  {
    title: "Equivalent Fractions",
    html: `
<h3>Same Amount, Different-Sized Pieces</h3>
<p>Two fractions are <b>equivalent</b> when they cover the exact same portion of a whole. Cutting a bar into more pieces makes each piece smaller, so you need more pieces to keep the amount equal.</p>
<table class="fraction-bars">
  <tr><th>Halves (1/2)</th><td colspan="4" class="on">1/2</td><td colspan="4">1/2</td></tr>
  <tr><th>Quarters (2/4)</th><td colspan="2" class="on">1/4</td><td colspan="2" class="on">1/4</td><td colspan="2">1/4</td><td colspan="2">1/4</td></tr>
  <tr><th>Eighths (4/8)</th><td class="on">1/8</td><td class="on">1/8</td><td class="on">1/8</td><td class="on">1/8</td><td>1/8</td><td>1/8</td><td>1/8</td><td>1/8</td></tr>
</table>
<p><b>Golden Rule of Equivalence:</b> Multiply (or divide) both the <b>numerator</b> (top number) and the <b>denominator</b> (bottom number) by the same whole number:<br/>
<b>(1 × 2) / (2 × 2) = 2/4</b> and <b>(1 × 4) / (2 × 4) = 4/8</b>.</p>`,
  },
  {
    title: "Comparison Strategies",
    html: `
<h3>Two Ways to Compare Fractions</h3>
<p>When two fractions have different denominators, use one of these two strategies before deciding which fraction is larger:</p>
<ul>
  <li><b>Strategy A — Benchmark 1/2:</b> Compare each fraction to half of its denominator.<br/>Example: Compare <b>3/8</b> and <b>1/2</b>. Half of 8 is 4 (<b>4/8 = 1/2</b>). Since 3 is less than 4, <b>3/8 &lt; 1/2</b>.</li>
  <li><b>Strategy B — Common Denominator:</b> Rewrite one fraction so both share the same bottom number.<br/>Example: Compare <b>2/3</b> and <b>5/6</b>. Multiply 2/3 top and bottom by 2 to get <b>4/6</b>. Since <b>4/6 &lt; 5/6</b>, <b>2/3 &lt; 5/6</b>.</li>
</ul>`,
  },
  {
    title: "Combining Equal Parts",
    html: `
<h3>Adding Fractions with Like Denominators</h3>
<p>When two fractions share the same denominator, every piece is the exact same size. Add only the numerators and keep the denominator unchanged:</p>
<p class="big"><b>2/8 + 3/8 = (2 + 3) / 8 = 5/8</b></p>
<p><b>Checkpoint Reminder:</b> Always check whether your sum equals one full whole (such as <b>8/8 = 1</b>) or matches a simpler equivalent fraction (such as <b>4/8 = 1/2</b>).</p>`,
  },
];

const mathLesson = (): Lesson => ({
  id: "demo-math-g4",
  title: "Fractions in Action: Equivalence & Comparison",
  subject: "math",
  gradeLevel: 4,
  objective:
    "Recognize and create equivalent fractions, compare fractions with different denominators (benchmark 1/2 or common denominator), and add fractions with like denominators.",
  material: { pdfFile: null, pdfPageCount: null, text: null },
  materialSummary: slidesToText(mathSlides),
  slides: mathSlides,
  guardrails: { assistanceLevel: 3, inquiryFreedom: 1, revealAnswers: false }, // pack: assistance 75%, freedom 35%, answer lock on
  status: "published",
  joinCode: "MATH04",
  builtIn: { seedVersion: SEED_VERSION, sourcePdf: "Built-In Demo Lesson 1 - Mathematics (Grade 4).pdf" },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  plan: [
    {
      id: "m-read",
      kind: "explain",
      title: "Read the slides",
      instructions:
        "Read all three slides (use the arrows above the slide). They explain equivalent fractions, two ways to compare fractions, and how to add fractions with the same denominator. When you're ready, go to Question 1.",
      slidePage: 1,
      expectedAnswer: null,
      tutorNotes: "Grade 4. Point back to specific slide rules (Golden Rule on Slide 1, Strategies A/B on Slide 2, adding on Slide 3).",
    },
    {
      id: "m-q1",
      kind: "question",
      title: "Question 1: Equivalent Fractions & Visual Proof",
      instructions:
        "Maya and Leo each have a chocolate bar of the exact same size. Maya breaks her bar into 3 equal pieces and eats 2 pieces (2/3). Leo breaks his bar into 12 equal pieces.\n\nHow many pieces must Leo eat so that he eats the exact same amount of chocolate as Maya? Write the equivalent fraction and explain how you found it.",
      slidePage: 1,
      expectedAnswer:
        "Leo must eat 8 pieces, the equivalent fraction 8/12. Because 3 × 4 = 12, each third of Maya's bar equals 4 twelfths of Leo's bar. Golden Rule (Slide 1): (2 × 4) / (3 × 4) = 8/12.",
      tutorNotes:
        "Never say 8 or 8/12. Guide: what do you multiply 3 by to get 12? Then multiply the top by the same number. Watch for 2/12 (multiplied denominator only) and 11/12 (added 9 to top and bottom).",
      correctIf: ["8/12", "8pieces", "eight pieces", "eats8", "eat8"],
      flags: [
        { label: "Multiplied the denominator only (2/12)", anyOf: ["2/12"] },
        { label: "Added the same number to top and bottom (11/12)", anyOf: ["11/12"] },
      ],
    },
    {
      id: "m-q2",
      kind: "question",
      title: "Question 2: Multi-Step Addition & Benchmark Comparison",
      instructions:
        "During morning soccer practice, Liam drank 3/10 of a liter of water before the break and 4/10 of a liter after the break. His teammate Noah drank 1/2 of a liter in total.\n\n(a) How much water did Liam drink in total?\n(b) Who drank more water during practice, Liam or Noah? Show how you compared their amounts.",
      slidePage: 2,
      expectedAnswer:
        "(a) 3/10 + 4/10 = 7/10 liter. (b) Liam drank more: 1/2 = (1 × 5)/(2 × 5) = 5/10, and 7/10 > 5/10, so Liam drank 2/10 (1/5) liter more than Noah.",
      tutorNotes:
        "Don't give 7/10 or say who drank more. Point to Slide 3 for (a) and Strategy A / B on Slide 2 for (b). Watch for adding denominators (7/20) and claiming 1/2 > 7/10 without converting.",
      correctIf: ["7/10"],
      flags: [
        { label: "Added the denominators (7/20)", anyOf: ["7/20"] },
        { label: "Says Noah drank more (compared without converting)", anyOf: ["noahdrankmore", "noahdrinksmore", "noahhasmore", "noahismore", "1/2>7/10"] },
      ],
    },
    {
      id: "m-lab",
      kind: "interactive",
      title: "Interactive: The Classroom Smoothie Station",
      instructions:
        "Fill the 1-liter pitcher (8 equal ticks, each tick is 1/8 liter) with Mango, Berry and Pineapple juice so that it holds exactly 1 whole liter and follows all three rules. Then write a two-sentence Recipe Proof explaining why your eighths satisfy every rule.",
      slidePage: 3,
      expectedAnswer:
        "Mango 2/8 (because 1/4 = 2/8), Berry 3/8 (1/4 = 2/8 and 1/2 = 4/8, so 3/8 is between them), Pineapple 3/8 (8/8 − (2/8 + 3/8) = 3/8). Total 8/8 = 1 liter.",
      tutorNotes:
        "Don't give tick counts. Guide: convert 1/4 and 1/2 into eighths first, then check whether a choice sits between them; check the total is 8/8.",
      interactive: {
        type: "fraction-mix",
        ticks: 8,
        unit: "liter",
        containerName: "1-Liter Measuring Pitcher",
        ingredients: [
          { id: "mango", name: "Mango", color: "#f59e0b" },
          { id: "berry", name: "Berry", color: "#be185d" },
          { id: "pineapple", name: "Pineapple", color: "#facc15" },
        ],
        rules: [
          "Rule 1 (Mango Juice): must equal exactly 1/4 liter.",
          "Rule 2 (Berry Juice): must be greater than 1/4 liter and less than 1/2 liter.",
          "Rule 3 (Pineapple Juice): must fill the remaining space so the total mixture equals 8/8 (1 whole liter).",
        ],
        checks: [
          { rule: "Mango = 1/4 (2/8)", ingredientId: "mango", min: 2, max: 2 },
          { rule: "1/4 < Berry < 1/2 (3/8)", ingredientId: "berry", min: 3, max: 3 },
          { rule: "Total = 8/8", ingredientId: "total", min: 8, max: 8 },
        ],
        proofPrompt: "Recipe Proof (two sentences): why do your eighths satisfy all three rules?",
      },
    },
  ],
});

// ---------------------------------------------------------------- Lesson 2: ELA, Grade 7

const PASSAGE_P1 =
  "Although the afternoon sky over Heron Bay looked deceptively <b>serene</b>, Captain Rina kept her binoculars trained on the western horizon. Unlike the weekend tourists who cheerfully unloaded kayaks along the pier, she noticed the barometer inside the harbormaster’s shack had plummeted six millibars in less than an hour. Offshore, seagulls abandoned the open water and huddled tightly beneath the wooden boardwalk.";
const PASSAGE_P2 =
  "Rina stepped onto the dock and tapped the brass bell twice—the signal for an immediate harbor <b>embargo</b> on all departing vessels. “No boats leave the channel until dawn,” she announced firmly, ignoring the groans from a group of charter fishermen. One angler protested that the water was still as glass, yet Rina pointed toward the distant buoy, which had begun tilting violently against an unseen undercurrent. Without another word, the fishermen secured their moorings and hauled their gear back up the ramp.";

const elaSlides: Slide[] = [
  {
    title: "Vocabulary Strategy",
    html: `
<h3>Decoding Unfamiliar Words with the IDEAS Framework</h3>
<p>Strong readers determine the meaning of unfamiliar words by examining surrounding clues before consulting a dictionary or tutor:</p>
<table>
  <tr><th>Clue Type</th><th>What to Look For</th><th>Common Signal Words</th></tr>
  <tr><td><b>I — Inference</b></td><td>Unstated clues from actions, mood, or setting.</td><td>Behavioral details, cause-and-effect events.</td></tr>
  <tr><td><b>D — Definition</b></td><td>Direct explanation built into the sentence.</td><td><i>meaning, that is, in other words</i>, or dashes.</td></tr>
  <tr><td><b>E — Example</b></td><td>Specific instances illustrating the word.</td><td><i>such as, for instance, including</i>.</td></tr>
  <tr><td><b>A — Antonym / Contrast</b></td><td>Opposite ideas showing how two things differ.</td><td><i>although, however, unlike, whereas, yet</i>.</td></tr>
  <tr><td><b>S — Synonym</b></td><td>Nearby words reinforcing a similar meaning.</td><td><i>also, similarly, or</i> paired descriptors.</td></tr>
</table>`,
  },
  {
    title: "Evidence Formula",
    html: `
<h3>Building Defensible Inferences from Text</h3>
<p>An inference is a logical conclusion supported by explicit evidence in the text:</p>
<p class="big"><b>Exact Text Quote + Logical Explanation = Valid Inference</b></p>
<ul>
  <li><b>Weak Evidence (Unsupported Summary):</b> “Maya felt nervous because the situation looked scary.” (No specific details from the passage.)</li>
  <li><b>Strong Evidence (Quoted Proof + Reasoning):</b> “Maya felt nervous because she ‘checked her watch three times’ and ‘folded the slip until its creases turned white,’ actions that reveal anxious anticipation.”</li>
</ul>`,
  },
  {
    title: "Primary Reading Passage",
    html: `
<h3>“The Midnight Tide Warning”</h3>
<div class="passage"><p>${PASSAGE_P1}</p><p>${PASSAGE_P2}</p></div>`,
  },
];

const elaLesson = (): Lesson => ({
  id: "demo-ela-g7",
  title: "Reading Detective: Context Clues & Textual Evidence",
  subject: "english",
  gradeLevel: 7,
  objective:
    "Determine word meaning from context clues (IDEAS framework) and build defensible inferences using exact text quotes plus logical explanation.",
  material: { pdfFile: null, pdfPageCount: null, text: null },
  materialSummary: slidesToText(elaSlides),
  slides: elaSlides,
  guardrails: { assistanceLevel: 2, inquiryFreedom: 3, revealAnswers: false }, // pack: assistance 45%, freedom 80%, answer lock on
  status: "published",
  joinCode: "READ07",
  builtIn: { seedVersion: SEED_VERSION, sourcePdf: "Built-In Demo Lesson 2 - English Language Arts (Grade 7).pdf" },
  createdAt: new Date(Date.now() - 1000).toISOString(),
  updatedAt: new Date().toISOString(),
  plan: [
    {
      id: "e-read",
      kind: "explain",
      title: "Read the slides and the passage",
      instructions:
        "Read Slide 1 (the IDEAS framework), Slide 2 (the evidence formula) and the passage “The Midnight Tide Warning” on Slide 3. Use the arrows above the slide to move between them. When you're ready, go to Question 1.",
      slidePage: 1,
      expectedAnswer: null,
      tutorNotes:
        "Grade 7. Never supply vocabulary definitions or ready-to-copy quotes. Coach students to form and test their own hypotheses; point to signal words and tone shifts.",
    },
    {
      id: "e-q1",
      kind: "question",
      title: "Question 1: Vocabulary in Context & Clue Identification",
      instructions:
        "Re-read the first paragraph of “The Midnight Tide Warning” on Slide 3. Using context clues from the surrounding sentences, determine the meaning of the word serene as used in the passage.\n\nIdentify which type of context clue (from Slide 1) helped you determine the meaning, and quote the exact words from the text that prove your answer.",
      slidePage: 3,
      expectedAnswer:
        "Serene means calm, peaceful, or untroubled. Clue type: Antonym / Contrast (supported by Inference). The signal word “Although” contrasts the calm-looking sky with Captain Rina’s vigilance (“kept her binoculars trained on the western horizon”), supported by “cheerfully unloaded kayaks” and “water was still as glass.”",
      tutorNotes:
        "Don't define serene. Point to the contrast signal word 'Although'. Once they have a meaning, push them to name the IDEAS category and quote exact words. Watch for 'stormy' (missed the contrast).",
      correctIf: ["calm", "peaceful", "untroubled", "tranquil", "quiet"],
      flags: [{ label: "Misread serene as stormy (missed the contrast signal “Although”)", anyOf: ["stormy", "rough", "dangerous"] }],
    },
    {
      id: "e-q2",
      kind: "question",
      title: "Question 2: Evidence-Based Inference & Character Persuasion",
      instructions:
        "At first, the charter fishermen groaned and protested Captain Rina’s order to remain in port, yet moments later they cooperated “without another word.”\n\nWhat can you infer convinced the fishermen that Rina was right? Support your inference with two specific pieces of textual evidence and explain how they connect.",
      slidePage: 3,
      expectedAnswer:
        "Inference: the fishermen realized that although the surface looked calm, a dangerous hidden undercurrent / storm surge had reached the bay, making departure unsafe. Evidence: (1) the buoy “had begun tilting violently against an unseen undercurrent,” contradicting “the water was still as glass”; (2) the barometer “had plummeted six millibars” and “seagulls abandoned the open water.”",
      tutorNotes:
        "Don't hand over quotes. Push the Slide 2 formula: exact quote + explanation. Watch for answers relying only on authority ('because she was the captain').",
      correctIf: ["buoy", "undercurrent"],
      flags: [
        {
          label: "Relies on authority instead of textual evidence",
          anyOf: ["becauseshewasthecaptain", "becauseshesthecaptain", "becauseshe'sthecaptain", "becauseshewasincharge", "becauseshewastheboss"],
        },
      ],
    },
    {
      id: "e-board",
      kind: "interactive",
      title: "Interactive: The Textual Evidence Detective Board",
      instructions:
        "Assign each passage excerpt to the claim it best supports. Exactly one excerpt is a red herring: a procedural action that shows neither weather danger nor resistance. Then write a two-sentence Justification Note explaining why the red-herring quote does not support Claims A, B, or C.",
      slidePage: 3,
      expectedAnswer:
        "A: seagulls abandoned the open water… B: “No boats leave the channel until dawn,” … ignoring the groans… C: water was still as glass, yet … buoy tilting violently… Red herring: Rina stepped onto the dock and tapped the brass bell twice.",
      tutorNotes:
        "Don't say which slot an excerpt goes in. Have the student test each quote against every word of the claim (e.g. does tapping the bell show resistance, or is it just a signal?).",
      interactive: {
        type: "evidence-board",
        slots: [
          { id: "A", label: "Claim A", description: "Early wildlife behavior signaled approaching severe weather before human instruments were checked." },
          { id: "B", label: "Claim B", description: "Captain Rina prioritized harbor safety over commercial convenience despite resistance." },
          { id: "C", label: "Claim C", description: "Surface appearances in nature can disguise hazardous underwater conditions." },
          { id: "RH", label: "Red-Herring Bin", description: "A procedural action rather than weather danger or resistance." },
        ],
        excerpts: [
          { id: "x1", text: "Rina stepped onto the dock and tapped the brass bell twice." },
          { id: "x2", text: "One angler protested that the water was still as glass, yet Rina pointed toward the distant buoy, which had begun tilting violently against an unseen undercurrent." },
          { id: "x3", text: "Offshore, seagulls abandoned the open water and huddled tightly beneath the wooden boardwalk." },
          { id: "x4", text: "“No boats leave the channel until dawn,” she announced firmly, ignoring the groans from a group of charter fishermen." },
        ],
        notePrompt: "Justification Note (two sentences): why does the red-herring quote not support Claims A, B, or C?",
        key: { x1: "RH", x2: "C", x3: "A", x4: "B" },
      },
    },
  ],
});

// ----------------------------------------------------------------

function slidesToText(slides: Slide[]): string {
  return slides
    .map((s, i) => `Slide ${i + 1}: ${s.title}\n${s.html.replace(/<[^>]+>/g, " ").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim()}`)
    .join("\n\n");
}

let inflight: Promise<void> | null = null;

/**
 * Idempotent: creates the built-in lessons if missing (e.g. after data/ was deleted), or refreshes
 * them when SEED_VERSION changes. Concurrent callers share one run.
 */
export function ensureDemoLessons(): Promise<void> {
  inflight ??= (async () => {
    for (const make of [mathLesson, elaLesson]) {
      const fresh = make();
      const existing = await getLesson(fresh.id);
      if (!existing || (existing.builtIn?.seedVersion ?? 0) < SEED_VERSION) {
        await saveLesson({ ...fresh, insights: existing?.insights });
      }
    }
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}
