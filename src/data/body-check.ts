// Free 2-minute body check: the survey funnel at the bottom of the value ladder.
// It sorts answers into common educational patterns, asks how the visitor wants help,
// and recommends one next step. It never diagnoses and never invents personal scores.

import {
  footCheckQuestions,
  footPatterns,
  scoreFootCheck,
  type FootPattern,
} from "@/data/foot-check";
import { programSalesHref } from "@/lib/program-sales-links";
import type { BodyCheckVisual } from "@/components/site/BodyCheckFigure";

export type BodyCheckRegion = "neck-shoulder" | "back-hip" | "knee" | "ankle-foot";
export type BodyCheckIntent = "free" | "quick" | "program" | "expert";

type Option = {
  id: string;
  label: string;
  weights?: Record<string, number>;
  /** Picture shown on the option card for picture-choice questions. */
  visual?: BodyCheckVisual | undefined;
};
export type BodyCheckQuestion = { id: string; prompt: string; hint: string; options: Option[] };

export const regionQuestion: BodyCheckQuestion = {
  id: "region",
  prompt: "Which area would you most like to improve first?",
  hint: "Pick one. You can take the check again for another area.",
  options: [
    { id: "neck-shoulder", label: "Neck and shoulders" },
    { id: "back-hip", label: "Lower back and hips" },
    { id: "knee", label: "Knees" },
    { id: "ankle-foot", label: "Feet and ankles" },
  ],
};

const footVisuals: Record<string, BodyCheckVisual> = {
  "arch-high": "arch-high",
  "arch-medium": "arch-medium",
  "arch-low": "arch-low",
  "heel-outer": "heel-outer",
  "heel-inner": "heel-inner",
  "heel-straight": "heel-straight",
};

const regionQuestions: Record<BodyCheckRegion, BodyCheckQuestion[]> = {
  "neck-shoulder": [
    {
      id: "screen",
      prompt: "How many hours a day do you spend at a desk or looking at a phone?",
      hint: "Add up work, study, and scrolling.",
      options: [
        { id: "6plus", label: "Six hours or more", weights: { "forward-head": 2 } },
        { id: "3to6", label: "Three to six hours", weights: { "forward-head": 1 } },
        { id: "under3", label: "Less than three hours" },
      ],
    },
    {
      id: "tension",
      prompt: "Where do you notice tension or fatigue most?",
      hint: "Pick the closest match.",
      options: [
        {
          id: "skull",
          label: "Back of the neck or base of the skull",
          weights: { "forward-head": 3 },
        },
        { id: "traps", label: "Top of the shoulders", weights: { "forward-head": 2 } },
        { id: "front", label: "Front of the shoulder", weights: { "shoulder-glide": 3 } },
        {
          id: "blade",
          label: "Around the shoulder blade",
          weights: { "shoulder-glide": 1, "forward-head": 1 },
        },
        { id: "none", label: "Nowhere in particular" },
      ],
    },
    {
      id: "posture",
      prompt: "Which side view looks most like you when you stand relaxed?",
      hint: "Check in a mirror or ask someone for a side photo. The dots mark the ear and the shoulder.",
      options: [
        { id: "aligned", label: "Ear above the shoulder", visual: "neck-aligned" },
        {
          id: "forward",
          label: "Head a little ahead of the shoulder",
          weights: { "forward-head": 2 },
          visual: "neck-forward",
        },
        {
          id: "far",
          label: "Head well ahead, upper back rounded",
          weights: { "forward-head": 3, "shoulder-glide": 1 },
          visual: "neck-far-forward",
        },
        { id: "unsure", label: "Not sure" },
      ],
    },
    {
      id: "overhead",
      prompt: "Raise both arms straight overhead. How does it feel?",
      hint: "Move slowly and stop where it feels uncomfortable.",
      options: [
        { id: "easy", label: "Easy, arms reach beside my ears" },
        {
          id: "pinch",
          label: "Pinching or effort at the front of the shoulder",
          weights: { "shoulder-glide": 3 },
        },
        {
          id: "short",
          label: "My arms stop short or my back arches",
          weights: { "shoulder-glide": 2 },
        },
      ],
    },
  ],
  "back-hip": [
    {
      id: "sitting",
      prompt: "After an hour of sitting, how do your back and hips feel when you stand up?",
      hint: "Think of a normal work day.",
      options: [
        {
          id: "stiff",
          label: "Stiff; I need a minute to straighten up",
          weights: { "sitting-stiff": 3 },
        },
        { id: "some", label: "A little stiff", weights: { "sitting-stiff": 1 } },
        { id: "fine", label: "Fine" },
      ],
    },
    {
      id: "squat",
      prompt: "Squat down as far as is comfortable. What do you notice?",
      hint: "Hold a counter if you need to.",
      options: [
        { id: "blocked", label: "My hips or back feel blocked", weights: { "sitting-stiff": 2 } },
        { id: "shift", label: "I shift toward one side", weights: { "hip-control": 3 } },
        { id: "fine", label: "It feels fine" },
      ],
    },
    {
      id: "single",
      prompt: "Stand on one leg. Does your pelvis drop or your body lean to the side?",
      hint: "Use a mirror or a phone video. Try each side.",
      options: [
        {
          id: "yes",
          label: "Yes, clearly on one or both sides",
          weights: { "hip-control": 3 },
          visual: "pelvis-drop",
        },
        { id: "little", label: "A little", weights: { "hip-control": 1 }, visual: "pelvis-slight" },
        { id: "no", label: "No, I stay level", visual: "pelvis-level" },
      ],
    },
    {
      id: "area",
      prompt: "Where do you notice discomfort or fatigue most?",
      hint: "Pick the closest match.",
      options: [
        { id: "lowback", label: "Lower back", weights: { "sitting-stiff": 2 } },
        { id: "fronthip", label: "Front of the hip", weights: { "sitting-stiff": 2 } },
        { id: "sidehip", label: "Side of the hip or buttock", weights: { "hip-control": 2 } },
        { id: "none", label: "Nowhere in particular" },
      ],
    },
  ],
  knee: [
    {
      id: "squat",
      prompt: "Watch your knees in a mirror as you squat. What happens?",
      hint: "Go only as deep as is comfortable.",
      options: [
        {
          id: "inward",
          label: "My knees drift inward",
          weights: { "knee-control": 3 },
          visual: "knee-inward",
        },
        {
          id: "front",
          label: "My knees travel far forward and I feel it at the front",
          weights: { "knee-load": 3 },
          visual: "knee-front",
        },
        { id: "fine", label: "They track over my toes comfortably", visual: "knee-tracking" },
      ],
    },
    {
      id: "stairs",
      prompt: "How do stairs feel?",
      hint: "Think of going down a full flight.",
      options: [
        {
          id: "down",
          label: "Going down is harder than going up",
          weights: { "knee-load": 2, "knee-control": 1 },
        },
        { id: "both", label: "Both directions bother me", weights: { "knee-load": 2 } },
        { id: "fine", label: "Fine" },
      ],
    },
    {
      id: "single",
      prompt: "Do a small single-leg squat next to a wall. Does your knee wobble?",
      hint: "A quarter squat is enough. Try each side.",
      options: [
        { id: "yes", label: "Yes, it wobbles or caves in", weights: { "knee-control": 3 } },
        { id: "little", label: "A little on one side", weights: { "knee-control": 1 } },
        { id: "no", label: "No, it stays steady" },
      ],
    },
    {
      id: "straight",
      prompt: "Sitting with your leg out straight, can you fully straighten the knee?",
      hint: "Compare both sides.",
      options: [
        { id: "yes", label: "Yes, both sides" },
        { id: "no", label: "One side stays slightly bent", weights: { "knee-load": 2 } },
        { id: "unsure", label: "Not sure" },
      ],
    },
  ],
  "ankle-foot": footCheckQuestions.map((question) => ({
    id: question.id,
    prompt: question.prompt,
    hint: question.hint,
    options: question.options.map((option) => ({
      id: option.id,
      label: option.label,
      visual: footVisuals[`${question.id}-${option.id}`],
    })),
  })),
};

export const commonQuestions: BodyCheckQuestion[] = [
  {
    id: "goal",
    prompt: "What would you most like to change?",
    hint: "Pick the one that matters most right now.",
    options: [
      { id: "comfort", label: "Feel less stiff or uncomfortable day to day" },
      { id: "training", label: "Get back to training or sport with confidence" },
      { id: "posture", label: "Improve my posture and how I carry myself" },
      { id: "move", label: "Move more freely in general" },
    ],
  },
  {
    id: "tried",
    prompt: "What have you tried so far?",
    hint: "Pick the closest match.",
    options: [
      { id: "nothing", label: "Nothing yet" },
      { id: "self", label: "Videos or exercises on my own" },
      { id: "pro", label: "A physio, trainer, or other professional" },
    ],
  },
  {
    id: "help",
    prompt: "What kind of help would suit you best?",
    hint: "This decides what we suggest next. Free resources are always included.",
    options: [
      { id: "free", label: "Free guides; I will explore on my own" },
      { id: "quick", label: "One short routine I can follow today" },
      { id: "program", label: "A complete guided session with a clear sequence" },
      { id: "expert", label: "Someone to look at my movement and tell me what to do" },
    ],
  },
];

export function isBodyCheckRegion(value: unknown): value is BodyCheckRegion {
  return regionQuestion.options.some((option) => option.id === value);
}

/** The full question list for a region, region question first. */
export function bodyCheckQuestions(region: BodyCheckRegion | undefined): BodyCheckQuestion[] {
  return region
    ? [regionQuestion, ...regionQuestions[region], ...commonQuestions]
    : [regionQuestion];
}

export type BodyCheckAnswers = Record<string, string>;

export function isCompleteBodyCheck(answers: BodyCheckAnswers) {
  const region = answers["region"];
  if (!isBodyCheckRegion(region)) return false;
  return bodyCheckQuestions(region).every((question) =>
    question.options.some((option) => option.id === answers[question.id]),
  );
}

type ProgramRef = {
  slug: string;
  title: string;
  description: string;
  meta: string;
  tier: "entry" | "core";
};

const programsBySlug = {
  neck: {
    slug: "neck-shoulder-reset",
    title: "Neck Control Session",
    description: "An 11-minute guided sequence to ease neck tension and build deep-neck control.",
    meta: "11 min · Guided video · One-time payment",
    tier: "entry",
  },
  shoulder: {
    slug: "shoulder-movement",
    title: "Complete Shoulder Session",
    description: "A 45-minute session to reduce forward glide, build control, and reach overhead.",
    meta: "45 min · Guided video · One-time payment",
    tier: "core",
  },
  ankle: {
    slug: "ankle-recovery",
    title: "Progressive Ankle Session",
    description: "An 11-minute session for ankle mobility, balance, stability, and strength.",
    meta: "11 min · Guided video · One-time payment",
    tier: "entry",
  },
  bunion: {
    slug: "bunion-hallux-valgus-guide",
    title: "Complete Foot Session",
    description: "A 23-minute session for big-toe movement, foot control, and loading.",
    meta: "23 min · Guided video · One-time payment",
    tier: "core",
  },
} satisfies Record<string, ProgramRef>;

export function programHref(program: ProgramRef) {
  return programSalesHref(program.slug);
}

type Link = { title: string; href: string };

export type BodyCheckPattern = {
  title: string;
  short: string;
  explanation: string;
  routines: Link[];
  guides: Link[];
  programs: ProgramRef[];
};

const recipe = (id: string, title: string): Link => ({
  title,
  href: `/knowledge.html?type=recipes&id=${id}`,
});

const neckRoutines = [
  recipe("neck-desk-reset", "Neck desk reset"),
  recipe("thoracic-rotation-reset", "Thoracic rotation reset"),
];

const patterns: Record<string, BodyCheckPattern> = {
  "forward-head": {
    title: "Desk neck: head drifting forward",
    short:
      "Your answers point to a head that drifts forward, with the neck and upper shoulders doing extra work.",
    explanation:
      "Long hours at a screen can leave the surface neck muscles working while the deep neck flexors do less. The result is often tension at the base of the skull and the tops of the shoulders. Rebuilding deep-neck control and shoulder-blade support usually helps more than stretching alone.",
    routines: neckRoutines,
    guides: [{ title: "Head & neck area", href: "/movement-check?region=head-neck" }],
    programs: [programsBySlug.neck, programsBySlug.shoulder],
  },
  "shoulder-glide": {
    title: "Shoulder drifting forward",
    short: "Your answers point to a shoulder that tends to glide forward when you reach or lift.",
    explanation:
      "When the top of the arm sits forward in the socket, reaching overhead can feel pinched or limited at the front of the shoulder. Building rotator cuff and shoulder-blade control helps the shoulder stay centred as the arm rises.",
    routines: [
      recipe("overhead-reach-preparation", "Overhead reach preparation"),
      recipe("neck-desk-reset", "Neck desk reset"),
    ],
    guides: [{ title: "Shoulder & arm area", href: "/movement-check?region=shoulder-arm" }],
    programs: [programsBySlug.shoulder, programsBySlug.neck],
  },
  "neck-balanced": {
    title: "No clear neck or shoulder pattern",
    short: "Your answers do not point strongly to one neck or shoulder pattern.",
    explanation:
      "That is a good starting point. Regular breaks from the screen, upper-back rotation, and easy overhead reaching help keep the neck and shoulders adaptable.",
    routines: neckRoutines,
    guides: [{ title: "Shoulder & arm area", href: "/movement-check?region=shoulder-arm" }],
    programs: [programsBySlug.neck, programsBySlug.shoulder],
  },
  "sitting-stiff": {
    title: "Stiff from sitting",
    short:
      "Your answers point to hips and a lower back that stiffen up after long periods of sitting.",
    explanation:
      "Sitting for hours keeps the hips bent and the trunk still. Standing up can then feel stiff until the hips open and the trunk starts working again. Short movement breaks and trunk control work are a practical place to start.",
    routines: [
      recipe("pelvic-balance-baseline", "Pelvic balance baseline"),
      recipe("trunk-control-before-lifting", "Trunk control before lifting"),
    ],
    guides: [{ title: "Hip & pelvis area", href: "/movement-check?region=hip-pelvis" }],
    programs: [],
  },
  "hip-control": {
    title: "Hip control on one side",
    short: "Your answers point to a pelvis that shifts or drops when one leg takes your weight.",
    explanation:
      "When the side hip muscles do not hold the pelvis level, the body shifts sideways in a squat or on one leg. Building single-leg hip control usually makes walking, stairs, and squatting feel more even.",
    routines: [
      recipe("hip-control-walking-prep", "Hip control walking preparation"),
      recipe("pelvic-balance-baseline", "Pelvic balance baseline"),
    ],
    guides: [{ title: "Hip & pelvis area", href: "/movement-check?region=hip-pelvis" }],
    programs: [],
  },
  "hip-balanced": {
    title: "No clear hip or back pattern",
    short: "Your answers do not point strongly to one hip or lower-back pattern.",
    explanation:
      "Keep moving through full hip range and practise trunk control before heavier lifting to keep your back and hips adaptable.",
    routines: [
      recipe("trunk-control-before-lifting", "Trunk control before lifting"),
      recipe("hip-control-walking-prep", "Hip control walking preparation"),
    ],
    guides: [{ title: "Hip & pelvis area", href: "/movement-check?region=hip-pelvis" }],
    programs: [],
  },
  "knee-control": {
    title: "Knee drifting inward",
    short: "Your answers point to a knee that drifts inward when it bends under load.",
    explanation:
      "Knee position often follows what the hip and foot do. Building control at the hip and keeping the foot tripod grounded helps the knee track over the toes in squats, stairs, and landings.",
    routines: [
      recipe("knee-control-return-to-squat", "Knee control before squatting"),
      recipe("stair-control-preparation", "Stair control preparation"),
    ],
    guides: [{ title: "Knee area", href: "/movement-check?region=knee" }],
    programs: [],
  },
  "knee-load": {
    title: "Front-of-knee load",
    short:
      "Your answers point to the front of the knee taking much of the load in squats and stairs.",
    explanation:
      "When the knee does not fully straighten or the thigh muscles tire quickly, stairs and squats can load the front of the knee. Restoring full extension and building gradual strength is a common starting point.",
    routines: [
      recipe("knee-extension-baseline", "Knee extension baseline"),
      recipe("stair-control-preparation", "Stair control preparation"),
    ],
    guides: [{ title: "Knee area", href: "/movement-check?region=knee" }],
    programs: [],
  },
  "knee-balanced": {
    title: "No clear knee pattern",
    short: "Your answers do not point strongly to one knee pattern.",
    explanation:
      "Keep full knee extension and single-leg control in your routine to keep your knees ready for training and stairs.",
    routines: [
      recipe("knee-control-return-to-squat", "Knee control before squatting"),
      recipe("knee-extension-baseline", "Knee extension baseline"),
    ],
    guides: [{ title: "Knee area", href: "/movement-check?region=knee" }],
    programs: [],
  },
};

const footRoutines = [
  recipe("foot-tripod-walking-reset", "Foot tripod walking reset"),
  recipe("calf-raise-readiness", "Calf raise readiness"),
  recipe("ankle-rehabilitation-progression", "Ankle rehabilitation progression"),
];

function footPattern(pattern: FootPattern): BodyCheckPattern {
  const content = footPatterns[pattern];
  return {
    title: content.title,
    short: content.short,
    explanation: content.explanation,
    routines: footRoutines,
    guides: content.guides,
    programs: [programsBySlug.ankle],
  };
}

const scoredRegions: Record<
  Exclude<BodyCheckRegion, "ankle-foot">,
  { keys: string[]; fallback: string }
> = {
  "neck-shoulder": { keys: ["forward-head", "shoulder-glide"], fallback: "neck-balanced" },
  "back-hip": { keys: ["sitting-stiff", "hip-control"], fallback: "hip-balanced" },
  knee: { keys: ["knee-control", "knee-load"], fallback: "knee-balanced" },
};

export type BodyCheckResult = {
  region: BodyCheckRegion;
  pattern: string;
  bunion: boolean;
  goal: string;
  tried: string;
  intent: BodyCheckIntent;
};

export function scoreBodyCheck(answers: BodyCheckAnswers): BodyCheckResult {
  const region = answers["region"] as BodyCheckRegion;
  const common = {
    goal: answers["goal"] ?? "",
    tried: answers["tried"] ?? "",
    intent: (answers["help"] ?? "free") as BodyCheckIntent,
  };
  if (region === "ankle-foot") {
    const foot = scoreFootCheck(answers);
    return { region, pattern: foot.pattern, bunion: foot.bunion, ...common };
  }
  const { keys, fallback } = scoredRegions[region];
  const scores: Record<string, number> = Object.fromEntries(keys.map((key) => [key, 0]));
  for (const question of regionQuestions[region]) {
    const option = question.options.find((item) => item.id === answers[question.id]);
    for (const key of keys) scores[key]! += option?.weights?.[key] ?? 0;
  }
  const best = keys.reduce((top, key) => (scores[key]! > scores[top]! ? key : top), keys[0]!);
  // Fewer than three points means no clear pattern from the answers.
  return { region, pattern: scores[best]! >= 3 ? best : fallback, bunion: false, ...common };
}

export function bodyCheckPattern(result: Pick<BodyCheckResult, "region" | "pattern">) {
  if (result.region === "ankle-foot") {
    const pattern = (result.pattern in footPatterns ? result.pattern : "balanced") as FootPattern;
    return footPattern(pattern);
  }
  return patterns[result.pattern] ?? patterns[scoredRegions[result.region].fallback]!;
}

export function isBodyCheckPattern(region: BodyCheckRegion, pattern: string) {
  if (region === "ankle-foot") return pattern in footPatterns;
  const { keys, fallback } = scoredRegions[region];
  return keys.includes(pattern) || pattern === fallback;
}

export type BodyCheckOffer = {
  /** Which ladder step the result page leads with. */
  kind: "free" | "entry" | "core" | "expert" | "waitlist";
  headline: string;
  body: string;
  programs: ProgramRef[];
};

/** Picks the one next step the result page leads with, from the visitor's own answer. */
export function recommendOffer(result: BodyCheckResult): BodyCheckOffer {
  const pattern = bodyCheckPattern(result);
  let programs = [...pattern.programs];
  if (result.region === "ankle-foot" && result.bunion) programs.push(programsBySlug.bunion);

  if (result.intent === "expert") {
    return {
      kind: "expert",
      headline: "1:1 movement assessments are opening soon",
      body: "You asked for someone to look at your movement. We are opening a small number of online 1:1 assessments and will email you first when they open. Until then, start with the routines above.",
      programs: programs.slice(0, 1),
    };
  }
  if (!programs.length) {
    return {
      kind: "waitlist",
      headline: "A guided session for this area is in the works",
      body: "There is no guided session for this area yet. We will email you when one is ready. The free routines above are the best place to start.",
      programs: [],
    };
  }
  if (result.intent === "free") {
    return {
      kind: "free",
      headline: "When you want more structure",
      body: "Start with the free routines. If you would like to follow one guided sequence from start to finish, this session fits your result.",
      programs: programs.slice(0, 1),
    };
  }
  const wanted = result.intent === "quick" ? "entry" : "core";
  // Lead with the session that matches the pace they asked for, then the pattern's own order.
  programs = [
    ...programs.filter((program) => program.tier === wanted),
    ...programs.filter((program) => program.tier !== wanted),
  ];
  const lead = programs[0]!;
  return {
    kind: lead.tier,
    headline:
      lead.tier === "entry" ? "Your recommended first session" : "Your recommended guided session",
    body:
      lead.tier === "entry"
        ? "A short guided sequence you can follow today and repeat whenever you need it."
        : "A complete session that takes you through each phase: reduce excess tension, build control, and bring it into movement.",
    programs: programs.slice(0, 2),
  };
}

export const regionLabels: Record<BodyCheckRegion, string> = {
  "neck-shoulder": "Neck & shoulders",
  "back-hip": "Lower back & hips",
  knee: "Knees",
  "ankle-foot": "Feet & ankles",
};

export const bodyCheckSafetyNote =
  "This check sorts your answers into common movement patterns for education. It is not a diagnosis. See a clinician if you have numbness, tingling, swelling that does not settle, pain at rest or at night, pain after a fall or injury, or symptoms that keep getting worse.";

/** The shareable report URL path, used on the page and in the report email. */
export function bodyCheckReportPath(result: BodyCheckResult) {
  const params = new URLSearchParams({ r: result.region, p: result.pattern, i: result.intent });
  if (result.bunion) params.set("b", "1");
  return `/body-check?${params.toString()}`;
}
