/** A real Firebase session never reads/writes the legacy shared localStorage keys. */
let uid: string | null = null;
let values: Record<string, unknown> = {};
let changed: (() => void) | null = null;
export function openPrivateSession(
  next: string,
  initial: Record<string, unknown>,
  onChange: () => void
) {
  unsavedCheck = () => false;
  uid = next;
  values = structuredClone(initial);
  changed = onChange;
}
export function closePrivateSession() {
  uid = null;
  values = {};
  changed = null;
  unsavedCheck = () => false;
}
export function privateSessionUid() {
  return uid;
}
export function readPrivate<T>(key: string, fallback: T): T {
  return structuredClone(key in values ? values[key] : fallback) as T;
}
export function writePrivate(key: string, value: unknown) {
  values[key] = structuredClone(value);
  changed?.();
}
export function privateValues() {
  return structuredClone(values);
}

let unsavedCheck: () => boolean = () => false;
export function setPrivateUnsavedCheck(check: () => boolean) {
  unsavedCheck = check;
}
export function privateSessionHasUnsaved() {
  return uid !== null && unsavedCheck();
}
