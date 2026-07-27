type Messages = Record<string, unknown>;

export function getNestedMessage(messages: Messages, path: string): string | undefined {
  const parts = path.split(".");
  let cur: unknown = messages;
  for (const p of parts) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Messages)[p];
  }
  return typeof cur === "string" ? cur : undefined;
}

export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key) => String(params[key] ?? `{${key}}`));
}

export function createTranslator(messages: Messages) {
  return (path: string, params?: Record<string, string | number>): string => {
    const value = getNestedMessage(messages, path);
    if (value !== undefined) return interpolate(value, params);
    return path;
  };
}
