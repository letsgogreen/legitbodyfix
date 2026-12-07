import { createFileRoute } from "@tanstack/react-router";
import { HomepageView } from "@/components/site/HomepageView";
import { getHomepageRegionData } from "@/lib/homepage.functions";
import { getPublicPrograms } from "@/lib/public-programs.functions";
import { homepageCopyDefaults } from "@/data/homepage-copy";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [regionResult, programResult] = await Promise.allSettled([
      getHomepageRegionData(),
      getPublicPrograms(),
    ]);

    return {
      regionData: regionResult.status === "fulfilled" ? regionResult.value : null,
      programs: programResult.status === "fulfilled" ? programResult.value : [],
      regionLoadFailed: regionResult.status === "rejected",
      programLoadFailed: programResult.status === "rejected",
    };
  },
  head: () => ({
    meta: [
      { title: "LegitBodyFix — Move Better With a Plan" },
      {
        name: "description",
        content:
          "Choose what feels limited, check your starting point, and follow a focused program built for your movement goal.",
      },
      { property: "og:title", content: "LegitBodyFix — Move Better With a Plan" },
      {
        property: "og:description",
        content: "Clear movement guidance and focused progressions for active adults.",
      },
    ],
  }),
  component: PhaseOneHomepage,
});

function PhaseOneHomepage() {
  const { regionData, programs, regionLoadFailed, programLoadFailed } = Route.useLoaderData();
  return (
    <HomepageView
      copy={regionData?.copy ?? homepageCopyDefaults}
      regionData={regionData}
      programs={programs}
      regionLoadFailed={regionLoadFailed}
      programLoadFailed={programLoadFailed}
    />
  );
}
