import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type LibraryAccessState = "loading" | "granted" | "locked";

/** Whether the free member library is unlocked for this browser. */
export function useLibraryAccess(): LibraryAccessState {
  const [state, setState] = useState<LibraryAccessState>("loading");
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        const response = await fetch("/api/library-access/status", {
          headers: token ? { authorization: `Bearer ${token}` } : {},
          cache: "no-store",
        });
        const body = (await response.json()) as { access?: boolean };
        if (active) setState(body.access ? "granted" : "locked");
      } catch {
        // Never hide content because the check itself failed.
        if (active) setState("granted");
      }
    }
    void check();
    return () => {
      active = false;
    };
  }, []);
  return state;
}
