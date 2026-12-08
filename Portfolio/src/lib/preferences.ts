import { cookies } from "next/headers";
import { PLAIN_COOKIE } from "@/lib/constants";

/** Reads the persistent plain-mode preference. Async in Next.js 16. */
export async function readPlainMode(): Promise<boolean> {
  const store = await cookies();
  return store.get(PLAIN_COOKIE)?.value === "1";
}
