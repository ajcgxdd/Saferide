export class InputError extends Error {}

export async function readObject(req: Request): Promise<Record<string, unknown>> {
  let value: unknown;
  try {
    value = await req.json();
  } catch {
    throw new InputError("Invalid JSON");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new InputError("Expected a JSON object");
  }
  return value as Record<string, unknown>;
}

export function textField(value: unknown, name: string, limit: number, fallback?: string) {
  if (value == null && fallback !== undefined) return fallback;
  if (typeof value !== "string" || (!value.trim() && fallback === undefined)) {
    throw new InputError(`${name} must be text`);
  }
  return value.trim().slice(0, limit);
}

export function coordinate(value: unknown, axis: "lat" | "lng") {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  const limit = axis === "lat" ? 90 : 180;
  if (typeof n !== "number" || !Number.isFinite(n) || Math.abs(n) > limit) {
    throw new InputError(`Invalid ${axis} coordinate`);
  }
  return n;
}

export function validateId(id: string) {
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    throw new InputError("Invalid record ID");
  }
}
