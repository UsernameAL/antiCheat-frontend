import { describe, expect, it } from "vitest";
import { getMessage } from "../src/i18n";
import { extractOutline, summarizeEvents } from "../src/utils";
import { initialDoc } from "../src/api/mockData";
import type { ProseMirrorContent, SessionEvent } from "../src/types";

describe("i18n and document utilities", () => {
  it("falls back to English messages and ships Chinese messages", () => {
    expect(getMessage("en", "review.guidance")).toContain("not verdicts");
    expect(getMessage("zh-CN", "review.guidance")).toContain("不是结论");
  });

  it("extracts a heading-only outline tree and excludes document title", () => {
    const outline = extractOutline({ format: "prosemirror_json", body: initialDoc } as ProseMirrorContent);
    expect(outline).toHaveLength(1);
    expect(outline[0].text).toBe("Policy ambition and implementation gaps");
    expect(outline[0].children.map((item) => item.text)).toContain("Where the draft is still weak");
  });

  it("summarizes session event types", () => {
    const events = [
      { event_type: "insert" },
      { event_type: "paste" },
      { event_type: "paste" }
    ] as SessionEvent[];
    expect(summarizeEvents(events)).toEqual({ insert: 1, paste: 2 });
  });
});

