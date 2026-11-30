import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { hasSupabase } from "../config";
import { adminEmails, hasSupabaseAdmin } from "../env";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Client tied to the visitor's login cookies. Obeys row level security. */
export async function supabaseServer(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(url, anon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only. The middleware refreshes them.
        }
      },
    },
  });
}

/** Anonymous client for public data (products). No cookies, so pages can be cached. */
export function supabasePublic(): SupabaseClient {
  return createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Full-access client. Server only. Bypasses row level security. */
export function supabaseAdmin(): SupabaseClient {
  if (!hasSupabaseAdmin) throw new Error("Supabase service role key is not set");
  return createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY as string, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function currentUser(): Promise<User | null> {
  if (!hasSupabase) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function currentAdmin(): Promise<User | null> {
  const user = await currentUser();
  if (!user?.email) return null;
  return adminEmails().includes(user.email.toLowerCase()) ? user : null;
}
