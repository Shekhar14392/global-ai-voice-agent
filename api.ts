import { auth } from "@clerk/nextjs";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/**
 * Server-side fetch helper for authenticated API calls from Server Components.
 * Attaches the Clerk session JWT as a bearer token for the Express backend.
 */
export async function apiFetch(path: string, options: RequestInit = {}) {
  const { getToken } = auth();
  const token = await getToken();

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}
