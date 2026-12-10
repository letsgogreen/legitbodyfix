import { programSalesHref } from "@/lib/program-sales-links";

// Free foot self-check: the lead magnet for the foot & ankle funnel.
// Educational sorting only: it never diagnoses and never invents personal scores.

export type FootPattern = "high-arch-varus" | "flat-pronated" | "unstable-ankle" | "balanced";

type Weights = Partial<Record<Exclude<FootPattern, "balanced">, number>> & { bunion?: boolean };

export type FootCheckOption = { id: string; label: string; weights: Weights };
export type FootCheckQuestion = {
  id: string;
  prompt: string;
  hint: string;
  options: FootCheckOption[];
};

export const footCheckQuestions: FootCheckQuestion[] = [
  {
    id: "arch",
    prompt: "Stand barefoot. How does your inner arch look?",
    hint: "Look from the inside of each foot, weight evenly on both feet.",
    options: [
      { id: "high", label: "High: a clear gap under the arch", weights: { "high-arch-varus": 3 } },
      { id: "medium", label: "Medium: a small gap", weights: {} },
      {
        id: "low",
        label: "Low: the arch nearly touches the floor",
        weights: { "flat-pronated": 3 },
      },
      { id: "unsure", label: "Not sure", weights: {} },
    ],
  },
  {
    id: "heel",
    prompt: "From behind, how do your heels and ankles look?",
    hint: "Ask someone to look, or take a photo of your heels while standing.",
    options: [
      {
        id: "outer",
        label: "Weight sits on the outer edge; ankles lean outward",
        weights: { "high-arch-varus": 3, "unstable-ankle": 1 },
      },
      {
        id: "inner",
        label: "Ankles roll inward toward each other",
        weights: { "flat-pronated": 3 },
      },
      { id: "straight", label: "Fairly straight", weights: {} },
      { id: "unsure", label: "Not sure", weights: {} },
    ],
  },
  {
    id: "wear",
    prompt: "Where do your shoes wear out first?",
    hint: "Check the soles of a pair you wear often.",
    options: [
      { id: "outer", label: "Outer heel and outer edge", weights: { "high-arch-varus": 2 } },
      { id: "inner", label: "Inner heel and inner edge", weights: { "flat-pronated": 2 } },
      { id: "even", label: "Fairly evenly", weights: {} },
      { id: "unsure", label: "Not sure", weights: {} },
    ],
  },
  {
    id: "sprains",
    prompt: "Have you rolled or sprained an ankle?",
    hint: "Count the times you needed to stop or limp afterwards.",
    options: [
      {
        id: "repeat",
        label: "Two or more times",
        weights: { "unstable-ankle": 3, "high-arch-varus": 1 },
      },
      { id: "once", label: "Once", weights: { "unstable-ankle": 1 } },
      { id: "never", label: "Never", weights: {} },
    ],
  },
  {
    id: "balance",
    prompt: "Stand on one leg for 30 seconds, eyes open. How does it go?",
    hint: "Stay next to a wall or counter. Try each side.",
    options: [
      { id: "easy", label: "Steady on both sides", weights: {} },
      {
        id: "wobbly",
        label: "Wobbly, or one side is clearly worse",
        weights: { "unstable-ankle": 2 },
      },
      {
        id: "hard",
        label: "I need to touch down before 30 seconds",
        weights: { "unstable-ankle": 3 },
      },
    ],
  },
  {
    id: "area",
    prompt: "Where do you notice discomfort or fatigue most?",
    hint: "Pick the closest match.",
    options: [
      {
        id: "outer",
        label: "Outer foot or outer ankle",
        weights: { "high-arch-varus": 2, "unstable-ankle": 1 },
      },
      { id: "arch", label: "Inner arch or inner ankle", weights: { "flat-pronated": 2 } },
      { id: "toe", label: "Base of the big toe", weights: { bunion: true } },
      { id: "heel", label: "Bottom of the heel", weights: {} },
      { id: "none", label: "Nowhere in particular", weights: {} },
    ],
  },
  {
    id: "toe",
    prompt: "Does your big toe angle toward your other toes?",
    hint: "A bump at the base of the big toe is a common sign.",
    options: [
      { id: "yes", label: "Yes", weights: { bunion: true, "flat-pronated": 1 } },
      { id: "no", label: "No", weights: {} },
      { id: "unsure", label: "Not sure", weights: {} },
    ],
  },
];

export type FootCheckAnswers = Record<string, string>;

export type FootCheckResult = { pattern: FootPattern; bunion: boolean };

const tieOrder: readonly ["high-arch-varus", "flat-pronated", "unstable-ankle"] = [
  "high-arch-varus",
  "flat-pronated",
  "unstable-ankle",
] as const;

export function isCompleteFootCheck(answers: FootCheckAnswers) {
  return footCheckQuestions.every((question) =>
    question.options.some((option) => option.id === answers[question.id]),
  );
}

export function scoreFootCheck(answers: FootCheckAnswers): FootCheckResult {
  const scores = { "high-arch-varus": 0, "flat-pronated": 0, "unstable-ankle": 0 };
  let bunion = false;
  for (const question of footCheckQuestions) {
    const option = question.options.find((item) => item.id === answers[question.id]);
    if (!option) continue;
    for (const key of tieOrder) scores[key] += option.weights[key] ?? 0;
    bunion ||= option.weights.bunion === true;
  }
  const best = tieOrder.reduce<(typeof tieOrder)[number]>(
    (top, key) => (scores[key] > scores[top] ? key : top),
    tieOrder[0],
  );
  // Fewer than three points means no clear pattern from the answers.
  return { pattern: scores[best] >= 3 ? best : "balanced", bunion };
}

export type FootPatternContent = {
  title: string;
  short: string;
  explanation: string;
  tryThis: string[];
  guides: { title: string; href: string }[];
  program: { title: string; description: string; href: string; meta: string };
};

const ankleProgram = {
  title: "Ankle Sprain Rehabilitation",
  description: "A progressive session for ankle mobility, balance, stability, and strength.",
  href: programSalesHref("ankle-recovery"),
  meta: "11 min · Intermediate · Guided video",
};

export const bunionProgram = {
  title: "Bunion / Hallux Valgus Guide",
  description: "Practical guidance on toe mobility, foot control, and footwear decisions.",
  href: programSalesHref("bunion-hallux-valgus-guide"),
  meta: "23 min · All levels · Guided video",
};

export const footPatterns: Record<FootPattern, FootPatternContent> = {
  "high-arch-varus": {
    title: "High arch, outer-edge loading",
    short:
      "Your answers point to a higher arch with weight drifting to the outer edge of the foot.",
    explanation:
      "When the arch sits high and the heel tips toward the outside, the foot has less room to absorb load. Weight tends to travel along the outer edge, which can leave the outer ankle working harder and less prepared for uneven ground.",
    tryThis: [
      "Stand barefoot and spread your weight across the big toe, little toe, and heel (the foot tripod). Hold for 30 seconds, 3 times a day.",
      "Practice slow calf raises while keeping pressure under the big toe, so the ankle does not roll outward at the top.",
      "Add single-leg balance next to a wall once the tripod feels easy.",
    ],
    guides: [
      { title: "High arch & varus heel", href: "/conditions/high-arch-varus-heel" },
      { title: "When the forefoot drives the heel", href: "/conditions/forefoot-drives-heel" },
    ],
    program: ankleProgram,
  },
  "flat-pronated": {
    title: "Low arch, inward rolling",
    short:
      "Your answers point to a lower arch with the ankles rolling inward as you load the foot.",
    explanation:
      "A low arch is common and is not a problem on its own. What matters is whether the foot can lift and control its arch when you walk, squat, or stand for long periods. Building that control usually helps more than chasing a perfect shape.",
    tryThis: [
      "Stand barefoot and gently press the big toe and the ball of the foot down while lifting the arch without curling the toes. Hold 5 seconds, 10 times.",
      "Practice the foot tripod while standing at the sink or desk.",
      "Do slow calf raises with the heel moving straight up, not inward.",
    ],
    guides: [{ title: "Flat feet", href: "/conditions/flat-feet" }],
    program: ankleProgram,
  },
  "unstable-ankle": {
    title: "Ankle control and balance",
    short:
      "Your answers point to an ankle that has lost some balance and control, often after past sprains.",
    explanation:
      "After a sprain, pain often settles before balance and reaction time return. The ankle can feel fine walking but give way on stairs, uneven ground, or during sport. Rebuilding balance and strength in stages restores that confidence.",
    tryThis: [
      "Single-leg balance next to a wall: 3 rounds of 30 seconds on each side.",
      "When that feels steady, repeat it with your eyes closed or while turning your head.",
      "Add slow calf raises on one leg, holding a support as needed.",
    ],
    guides: [{ title: "Ankle sprain recovery", href: "/conditions/ankle-sprain-recovery" }],
    program: ankleProgram,
  },
  balanced: {
    title: "No clear pattern",
    short:
      "Your answers do not point strongly to one foot pattern. That is a good place to start from.",
    explanation:
      "Feet change with footwear, activity, and fatigue. Keeping balance and calf strength in your routine helps your feet stay adaptable, especially if you run, hike, or stand for long periods.",
    tryThis: [
      "Practice the foot tripod: even pressure through the big toe, little toe, and heel.",
      "Single-leg balance for 30 seconds on each side, a few times a week.",
      "Slow calf raises, 2 sets of 12, keeping the ankle straight.",
    ],
    guides: [
      { title: "Flat feet", href: "/conditions/flat-feet" },
      { title: "High arch & varus heel", href: "/conditions/high-arch-varus-heel" },
    ],
    program: ankleProgram,
  },
};

export function isFootPattern(value: unknown): value is FootPattern {
  return typeof value === "string" && value in footPatterns;
}

export const footCheckSafetyNote =
  "This check sorts your answers into common patterns for education. It is not a diagnosis. See a clinician if you have numbness, swelling that does not settle, pain at rest or at night, trouble bearing weight, or diabetes-related foot changes.";
