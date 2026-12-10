import { createFileRoute } from "@tanstack/react-router";

// Tells the browser whether the free member library (muscle dictionary, corrective
// recipes, condition guides) is unlocked. The access cookie itself is HttpOnly.
export const Route = createFileRoute("/api/library-access/status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { hasLibraryAccess } = await import("@/lib/recipe-library-access.server");
        let access = false;
        try {
          access = await hasLibraryAccess(request.headers);
        } catch (cause) {
          console.error("Library access check failed", {
            message: cause instanceof Error ? cause.message : String(cause),
          });
        }
        return Response.json({ access }, { headers: { "Cache-Control": "private, no-store" } });
      },
    },
  },
});
