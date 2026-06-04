import type { ProseMirrorContent, SessionEvent } from "./types";

export function nowIso(): string {
  return new Date().toISOString();
}

export function addMinutes(date: Date, minutes: number): string {
  return new Date(date.getTime() + minutes * 60_000).toISOString();
}

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function formatDate(value: string | null): string {
  if (!value) return "Unscheduled";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function plainTextFromProseMirror(content: ProseMirrorContent): string {
  const body = content.body as { content?: Array<Record<string, unknown>> };
  const chunks: string[] = [];

  function walk(node: unknown): void {
    if (!node || typeof node !== "object") return;
    const candidate = node as { text?: unknown; content?: unknown };
    if (typeof candidate.text === "string") {
      chunks.push(candidate.text);
    }
    if (Array.isArray(candidate.content)) {
      candidate.content.forEach(walk);
      chunks.push("\n");
    }
  }

  body.content?.forEach(walk);
  return chunks.join(" ").replace(/\s+\n/g, "\n").replace(/\n\s+/g, "\n").trim();
}

export interface OutlineNode {
  id: string;
  text: string;
  level: number;
  children: OutlineNode[];
}

export function extractOutline(content: ProseMirrorContent): OutlineNode[] {
  const body = content.body as { content?: Array<Record<string, unknown>> };
  const roots: OutlineNode[] = [];
  const stack: OutlineNode[] = [];

  body.content?.forEach((node, index) => {
    if (node.type !== "heading") return;
    const attrs = node.attrs as { level?: number } | undefined;
    const level = Math.min(Math.max(attrs?.level ?? 1, 1), 5);
    const text = textFromNode(node) || `Heading ${index + 1}`;
    const item: OutlineNode = {
      id: `heading-${index}`,
      text,
      level,
      children: []
    };

    while (stack.length && stack[stack.length - 1].level >= level) {
      stack.pop();
    }
    if (stack.length === 0) {
      roots.push(item);
    } else {
      stack[stack.length - 1].children.push(item);
    }
    stack.push(item);
  });

  return roots;
}

function textFromNode(node: Record<string, unknown>): string {
  const content = node.content;
  if (!Array.isArray(content)) return "";
  return content
    .map((child) => {
      if (child && typeof child === "object" && "text" in child) {
        return String((child as { text?: unknown }).text ?? "");
      }
      return "";
    })
    .join("");
}

export function summarizeEvents(events: SessionEvent[]): Record<string, number> {
  return events.reduce<Record<string, number>>((acc, event) => {
    acc[event.event_type] = (acc[event.event_type] ?? 0) + 1;
    return acc;
  }, {});
}

