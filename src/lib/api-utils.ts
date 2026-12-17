import { NextResponse } from "next/server";

export function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json();
    return b && typeof b === "object" && !Array.isArray(b)
      ? (b as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function parseId(v: string): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function dbErrorCode(e: unknown): string | undefined {
  return (e as { code?: string }).code;
}
