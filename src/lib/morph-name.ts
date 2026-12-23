/** Turns any string into a valid view-transition-name. Safe to call on the server. */
export function morphName(name: string) {
  return "ab-" + name.replace(/[^a-zA-Z0-9_-]/g, "-");
}
