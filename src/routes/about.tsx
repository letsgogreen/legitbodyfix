import { createFileRoute } from "@tanstack/react-router";
import { AboutView } from "@/components/site/AboutView";
import { getAboutCopy } from "@/lib/about.functions";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About LegitBodyFix" },
      { name: "description", content: "Learn how LegitBodyFix organizes movement education and guided programs." },
    ],
  }),
  loader: () => getAboutCopy(),
  component: AboutPage,
});

function AboutPage() {
  return <AboutView copy={Route.useLoaderData()} />;
}
