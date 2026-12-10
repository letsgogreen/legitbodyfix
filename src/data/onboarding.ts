// Unboxing funnel: what a buyer sees and receives in the first week after purchase.
// Keyed by the program slug used in the programs table and the library URL.

import type { BodyCheckRegion } from "@/data/body-check";
import { programSalesHref } from "@/lib/program-sales-links";

type Link = { title: string; href: string };

export type OnboardingProgram = {
  slug: string;
  title: string;
  region: BodyCheckRegion;
  /** One movement to note before the first session and retest on day 7. */
  baseline: string;
  routines: Link[];
  next: { slug: string; title: string; why: string };
};

const recipe = (id: string, title: string): Link => ({
  title,
  href: `/knowledge.html?type=recipes&id=${id}`,
});

export const onboardingPrograms: Record<string, OnboardingProgram> = {
  "neck-shoulder-reset": {
    slug: "neck-shoulder-reset",
    title: "Neck Control Session",
    region: "neck-shoulder",
    baseline:
      "Turn your head slowly to each side and note where it stops or feels tight. Then stand against a wall and note whether the back of your head reaches it with your eyes level.",
    routines: [
      recipe("neck-desk-reset", "Neck desk reset"),
      recipe("thoracic-rotation-reset", "Thoracic rotation reset"),
    ],
    next: {
      slug: "shoulder-movement",
      title: "Complete Shoulder Session",
      why: "Neck control holds better when the shoulder blade supports it. The shoulder session builds that support and carries it into reaching overhead.",
    },
  },
  "shoulder-movement": {
    slug: "shoulder-movement",
    title: "Complete Shoulder Session",
    region: "neck-shoulder",
    baseline:
      "Raise both arms slowly overhead and note where they stop, and whether you feel effort or pinching at the front of the shoulder.",
    routines: [
      recipe("overhead-reach-preparation", "Overhead reach preparation"),
      recipe("neck-desk-reset", "Neck desk reset"),
    ],
    next: {
      slug: "neck-shoulder-reset",
      title: "Neck Control Session",
      why: "A forward head often comes with a forward shoulder. The short neck session adds deep-neck control to the shoulder work.",
    },
  },
  "ankle-recovery": {
    slug: "ankle-recovery",
    title: "Progressive Ankle Session",
    region: "ankle-foot",
    baseline:
      "Stand on one leg next to a wall and count how many seconds you can hold steady on each side, up to 30.",
    routines: [
      recipe("ankle-rehabilitation-progression", "Ankle rehabilitation progression"),
      recipe("calf-raise-readiness", "Calf raise readiness"),
    ],
    next: {
      slug: "bunion-hallux-valgus-guide",
      title: "Complete Foot Session",
      why: "Ankle stability starts at the foot. The foot session builds big-toe and arch control so the ankle has a steadier base.",
    },
  },
  "bunion-hallux-valgus-guide": {
    slug: "bunion-hallux-valgus-guide",
    title: "Complete Foot Session",
    region: "ankle-foot",
    baseline:
      "Stand barefoot and try to lift only your big toe while the other toes stay down. Note how easy it is on each side.",
    routines: [
      recipe("foot-tripod-walking-reset", "Foot tripod walking reset"),
      recipe("calf-raise-readiness", "Calf raise readiness"),
    ],
    next: {
      slug: "ankle-recovery",
      title: "Progressive Ankle Session",
      why: "Once the foot has a better base, the ankle session builds balance and strength on top of it.",
    },
  },
};

export function findOnboardingProgram(slug: string | undefined) {
  return slug ? onboardingPrograms[slug] : undefined;
}

export function nextProgramHref(program: OnboardingProgram) {
  return programSalesHref(program.next.slug);
}

export function recheckHref(program: OnboardingProgram) {
  return `/body-check?region=${program.region}&from=${encodeURIComponent(`/recheck/${program.slug}`)}`;
}

export const firstWeekSteps = [
  {
    title: "Note your starting point",
    body: "Before your first session, try the quick check below and write down what you notice. You will repeat it on day 7.",
  },
  {
    title: "Do your first session today",
    body: "Follow it once at a comfortable pace. Work within a range that feels controlled, never into sharp pain.",
  },
  {
    title: "Plan two more sessions this week",
    body: "Three sessions in the first week is enough to feel whether the sequence suits you. Put them in your calendar now.",
  },
];

export const commonMistakes = [
  {
    title: "Rushing the first phase",
    body: "The first phase reduces unnecessary tension. Give it the full time, because the activation work that follows depends on it.",
  },
  {
    title: "Pushing harder to feel more",
    body: "Control matters more than effort. If larger muscles take over or the movement turns jerky, make it smaller and slower.",
  },
  {
    title: "Skipping the last phase",
    body: "The integration phase is where the new control reaches everyday movement. Finish with it even on a short day.",
  },
];
