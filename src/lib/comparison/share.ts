import type { Dimension, LengthUnit, Subject } from "@/types/content";
import { isLengthDimension } from "./dimensions";

export const SHARE_SCHEMA_VERSION = 1;
export const MAX_SUBJECTS = 10;
export const MAX_NAME_LENGTH = 48;
export const MAX_SHARE_LENGTH = 1800;

export interface ShareState {
  v: number;
  t: "people" | "animals";
  d: Dimension;
  u: LengthUnit;
  s: Array<{ k: string; n: string; v: number; c?: string; s?: string }>;
}

const B64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function bytesToBase64Url(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : undefined;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : undefined;
    out += B64_CHARS[b0 >> 2];
    out += B64_CHARS[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    if (b1 === undefined) break;
    out += B64_CHARS[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)];
    if (b2 === undefined) break;
    out += B64_CHARS[b2 & 63];
  }
  return out;
}

function base64UrlToBytes(input: string): Uint8Array | null {
  const clean = input.replace(/=+$/, "");
  if (!/^[A-Za-z0-9_-]+$/.test(clean)) return null;
  const lookup = new Map<string, number>();
  for (let i = 0; i < B64_CHARS.length; i += 1) lookup.set(B64_CHARS[i], i);
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of clean) {
    const value = lookup.get(char);
    if (value === undefined) return null;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

export function encodeShareState(state: ShareState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  return bytesToBase64Url(bytes);
}

const VALID_UNITS: LengthUnit[] = ["mm", "cm", "m", "in", "ft"];

export function decodeShareState(
  raw: string | null | undefined,
): ShareState | null {
  if (!raw || raw.length > MAX_SHARE_LENGTH) return null;
  const bytes = base64UrlToBytes(raw);
  if (!bytes) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const candidate = parsed as Partial<ShareState>;
  if (candidate.v !== SHARE_SCHEMA_VERSION) return null;
  if (candidate.t !== "people" && candidate.t !== "animals") return null;
  if (!candidate.d || !isLengthDimension(candidate.d)) return null;
  if (!candidate.u || !VALID_UNITS.includes(candidate.u)) return null;
  if (!Array.isArray(candidate.s) || candidate.s.length < 1) return null;
  if (candidate.s.length > MAX_SUBJECTS) return null;

  const subjects = candidate.s
    .filter(
      (item): item is { k: string; n: string; v: number; c?: string; s?: string } =>
        !!item &&
        typeof item === "object" &&
        typeof (item as { k?: unknown }).k === "string" &&
        typeof (item as { n?: unknown }).n === "string" &&
        typeof (item as { v?: unknown }).v === "number",
    )
    .slice(0, MAX_SUBJECTS)
    .map((item) => ({
      k: item.k.slice(0, 40),
      n: item.n.slice(0, MAX_NAME_LENGTH),
      v: Math.min(Math.max(item.v, 1), 100000),
      c: typeof item.c === "string" ? item.c.slice(0, 9) : undefined,
      s: typeof item.s === "string" ? item.s.slice(0, 64) : undefined,
    }));

  if (!subjects.length) return null;
  return { v: SHARE_SCHEMA_VERSION, t: candidate.t, d: candidate.d, u: candidate.u, s: subjects };
}

export function stateFromSubjects(
  tool: "people" | "animals",
  dimension: Dimension,
  unit: LengthUnit,
  subjects: Subject[],
): ShareState {
  return {
    v: SHARE_SCHEMA_VERSION,
    t: tool,
    d: dimension,
    u: unit,
    s: subjects.slice(0, MAX_SUBJECTS).map((s) => ({
      k: s.shape,
      n: s.name.slice(0, MAX_NAME_LENGTH),
      v: Math.round(s.valueCm * 100) / 100,
      c: s.color,
      s: s.entitySlug,
    })),
  };
}

export function clampName(name: string): string {
  return name.trim().slice(0, MAX_NAME_LENGTH);
}
