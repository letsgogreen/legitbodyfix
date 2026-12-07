import { createFileRoute } from "@tanstack/react-router";
import { HomepageControl } from "@/components/admin/HomepageControl";
import { VisualCopyEditor } from "@/components/admin/VisualCopyEditor";

export const Route = createFileRoute("/admin/content")({
  head: () => ({
    meta: [
      { title: "Website content — LegitBodyFix Admin" },
      {
        name: "description",
        content: "Click text on the homepage and About page to edit it in place.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <>
      <VisualCopyEditor />
      <HomepageControl adminPrefix="/admin" />
    </>
  ),
});
