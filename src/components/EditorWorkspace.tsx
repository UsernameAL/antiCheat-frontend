import { Node, mergeAttributes } from "@tiptap/core";
import CharacterCount from "@tiptap/extension-character-count";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Columns3,
  FileUp,
  Heading1,
  Heading2,
  Highlighter,
  ImagePlus,
  Italic,
  Link,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  Pilcrow,
  Plus,
  Quote,
  Rows3,
  Sigma,
  Table2,
  Trash2,
  Underline as UnderlineIcon
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api/client";
import { useI18n } from "../i18n";
import type { Assignment, Draft, DraftSupportingFile, SessionEvent, WritingSession } from "../types";
import { countWords, createId, extractOutline, formatDate, plainTextFromProseMirror } from "../utils";
import { Button, Menu, MenuItem, MiniChart, Modal, StatusPill } from "./ui";

const FormulaBlock = Node.create({
  name: "formulaBlock",
  group: "block",
  content: "text*",
  defining: true,
  parseHTML() {
    return [{ tag: "pre[data-type='formula']" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["pre", mergeAttributes(HTMLAttributes, { "data-type": "formula", class: "formula-block" }), ["code", 0]];
  }
});

type SaveState = "saved" | "saving" | "offline" | "conflict";
type ReadingWidth = "narrow" | "default" | "wide";

interface EditorWorkspaceProps {
  assignment: Assignment;
  draft: Draft;
  readonly?: boolean;
  onSubmitted?: (submissionId: string) => void;
}

const widthValues: Record<ReadingWidth, number> = {
  narrow: 920,
  default: 1080,
  wide: 1240
};

export function EditorWorkspace({ assignment, draft, readonly = false, onSubmitted }: EditorWorkspaceProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState(draft.title);
  const [draftVersion, setDraftVersion] = useState(draft.version);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSavedAt, setLastSavedAt] = useState(draft.last_saved_at);
  const [readingWidth, setReadingWidth] = useState<ReadingWidth>("default");
  const [session, setSession] = useState<WritingSession | null>(null);
  const [seqNo, setSeqNo] = useState(1);
  const [selectionActive, setSelectionActive] = useState(false);
  const [slashOpen, setSlashOpen] = useState(false);
  const [supportingFiles, setSupportingFiles] = useState<DraftSupportingFile[]>([]);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const eventQueue = useRef<SessionEvent[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const editor = useEditor({
    editable: !readonly,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5] }
      }),
      Underline,
      Highlight,
      LinkExtension.configure({ openOnClick: false }),
      Image.configure({ inline: false, allowBase64: true }),
      Placeholder.configure({ placeholder: "Start with a claim, question, or evidence note..." }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      CharacterCount,
      FormulaBlock
    ],
    content: draft.content.body,
    editorProps: {
      attributes: {
        class: "document-editor",
        "aria-label": "Draft editor"
      },
      handlePaste(_view, event) {
        const text = event.clipboardData?.getData("text/plain") ?? "";
        if (text.length > 0) {
          queueEvent("paste", text.slice(0, 180), text.length, "clipboard");
        }
        return false;
      },
      handleDrop(_view, event) {
        const file = event.dataTransfer?.files?.[0];
        if (file) {
          void handleFile(file);
          return true;
        }
        return false;
      }
    },
    onSelectionUpdate({ editor }) {
      setSelectionActive(!editor.state.selection.empty);
    },
    onUpdate({ editor }) {
      const text = editor.getText();
      const previous = eventQueue.current[eventQueue.current.length - 1];
      if (!previous || Date.now() - new Date(previous.client_ts).getTime() > 1000) {
        queueEvent("insert", text.slice(-160), Math.max(1, text.length), "keyboard");
      }
      setSlashOpen(text.endsWith("/"));
    }
  });

  useEffect(() => {
    api.student.startSession(draft.id).then((result) => {
      setSession(result.session);
      setSeqNo(result.event_ingest.next_seq_no);
    });
    api.student.listSupportingFiles(draft.id).then((result) => setSupportingFiles(result.items));
  }, [draft.id]);

  const contentForSave = useMemo(() => {
    if (!editor) return draft.content;
    return { format: "prosemirror_json" as const, body: editor.getJSON() as Record<string, unknown> };
  }, [draft.content, editor, editor?.state.doc]);

  const outline = useMemo(() => extractOutline(contentForSave), [contentForSave]);
  const wordCount = useMemo(() => {
    if (!editor) return draft.word_count;
    return countWords(editor.getText());
  }, [draft.word_count, editor, editor?.state.doc]);

  useEffect(() => {
    if (!editor || readonly) return;
    const interval = window.setInterval(() => {
      void saveDraft();
    }, assignment.policy.autosave_interval_seconds * 1000);
    return () => window.clearInterval(interval);
  });

  useEffect(() => {
    if (!session || readonly) return;
    const heartbeat = window.setInterval(() => {
      void api.student.heartbeat(session.id, wordCount, draftVersion, document.visibilityState === "visible" ? "visible" : "hidden");
    }, 15_000);
    return () => window.clearInterval(heartbeat);
  }, [draftVersion, readonly, session, wordCount]);

  function queueEvent(
    event_type: SessionEvent["event_type"],
    content_excerpt: string,
    char_count: number,
    source: string
  ) {
    if (!session) return;
    const event: SessionEvent = {
      client_event_id: createId("evt_client"),
      session_id: session.id,
      draft_id: draft.id,
      event_type,
      client_ts: new Date().toISOString(),
      seq_no: seqNo + eventQueue.current.length,
      position_start: editor?.state.selection.from ?? 0,
      position_end: editor?.state.selection.to ?? 0,
      char_count,
      content_excerpt,
      source,
      metadata: {}
    };
    eventQueue.current.push(event);
  }

  async function flushEvents() {
    if (!session || eventQueue.current.length === 0) return;
    const events = eventQueue.current.splice(0);
    const result = await api.student.batchEvents(session.id, events);
    setSeqNo(result.next_seq_no);
  }

  async function saveDraft() {
    if (!editor || readonly) return draftVersion;
    setSaveState("saving");
    try {
      const result = await api.student.autosave(draft.id, draftVersion, contentForSave, wordCount, title);
      await flushEvents();
      setDraftVersion(result.version);
      setLastSavedAt(result.saved_at);
      setSaveState(result.conflict ? "conflict" : "saved");
      return result.version;
    } catch {
      setSaveState("offline");
      return draftVersion;
    }
  }

  async function handleFile(file: File) {
    const purpose = file.type.startsWith("image/") ? "student_source" : "student_supporting_file";
    const created = await api.uploads.create(file, purpose, { type: "draft", id: draft.id });
    const completed = await api.uploads.complete(created.upload_session.id, created.upload_session.file_id);
    if (completed.file) {
      const support = await api.student.addSupportingFile(draft.id, completed.file.id, completed.file.filename, "research_notes");
      setSupportingFiles((items) => [support.supporting_file, ...items]);
      if (file.type.startsWith("image/")) {
        editor?.chain().focus().setImage({ src: completed.file.download.url, alt: completed.file.filename }).run();
      } else {
        editor?.chain().focus().insertContent(`\nAttached source file: ${completed.file.filename}\n`).run();
      }
    }
  }

  async function submitDraft() {
    const savedVersion = await saveDraft();
    const response = await api.student.submitDraft(
      draft.id,
      savedVersion ?? draftVersion,
      supportingFiles.map((file) => file.file.id)
    );
    onSubmitted?.(response.submission.id);
  }

  function setLink() {
    const url = window.prompt("Paste link URL");
    if (!url || !editor) return;
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  function insertFormula() {
    editor
      ?.chain()
      .focus()
      .insertContent({ type: "formulaBlock", content: [{ type: "text", text: "E = mc^2" }] })
      .run();
  }

  function fillTableDown() {
    editor?.chain().focus().insertContent(" copied").run();
    queueEvent("replace", "Drag fill / copy behavior simulated", 7, "table_control");
  }

  const saveLabel =
    saveState === "saving"
      ? t("editor.saving")
      : saveState === "offline"
        ? t("editor.offline")
        : saveState === "conflict"
          ? "Version conflict"
          : t("editor.autosaved");

  return (
    <section className="workspace-grid">
      <aside className="outline-column">
        <div className="outline-header">
          <strong>{t("editor.outline")}</strong>
          <StatusPill tone={session?.state === "active" ? "green" : "amber"}>{session?.state ?? "starting"}</StatusPill>
        </div>
        <OutlineTree nodes={outline} />
        <div className="side-panel">
          <h3>Session capture</h3>
          <p>Captures text edits, paste/cut events, focus changes, saves, check-ins, and disclosure events.</p>
          <p>No webcam, screen recording, keystroke passwords, or device-wide monitoring.</p>
        </div>
      </aside>

      <div className="editor-column" style={{ ["--document-width" as string]: `${widthValues[readingWidth]}px` }}>
        <div className="editor-status-row">
          <div>
            <StatusPill tone={saveState === "saved" ? "green" : saveState === "offline" ? "amber" : "blue"}>
              {saveLabel}
            </StatusPill>
            <span>Last saved {formatDate(lastSavedAt)}</span>
            <span>{wordCount} words</span>
          </div>
          <div className="control-surface" aria-label={t("editor.readingWidth")}>
            {(["narrow", "default", "wide"] as ReadingWidth[]).map((item) => (
              <button
                key={item}
                className={readingWidth === item ? "active" : ""}
                onClick={() => setReadingWidth(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <article className="document-flow">
          <input
            className="document-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={readonly}
            aria-label="Document title"
          />
          <p className="save-state-line">{saveLabel}</p>
          {!readonly && selectionActive ? <SelectionToolbar editor={editor} onLink={setLink} /> : null}
          {!readonly ? (
            <div className="block-affordance" aria-label="Block tools">
              <Button variant="ghost" size="icon" onClick={() => setSlashOpen((value) => !value)}>
                <Plus size={18} />
              </Button>
              <span>::</span>
            </div>
          ) : null}
          {slashOpen && !readonly ? (
            <SlashMenu
              onClose={() => setSlashOpen(false)}
              onSelect={(action) => {
                action();
                setSlashOpen(false);
              }}
              actions={{
                paragraph: () => editor?.chain().focus().setParagraph().run(),
                heading: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
                table: () => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: false }).run(),
                image: () => fileInputRef.current?.click(),
                formula: insertFormula,
                citation: () => editor?.chain().focus().toggleBlockquote().run()
              }}
            />
          ) : null}
          <EditorContent editor={editor} />
        </article>

        {!readonly ? (
          <div className="editor-action-bar">
            <div className="control-surface">
              <Button size="nav" variant="ghost" onClick={() => editor?.chain().focus().toggleBulletList().run()}>
                <List size={16} /> Bullet
              </Button>
              <Button size="nav" variant="ghost" onClick={() => editor?.chain().focus().toggleOrderedList().run()}>
                <ListOrdered size={16} /> Numbered
              </Button>
              <Button size="nav" variant="ghost" onClick={() => editor?.chain().focus().toggleTaskList().run()}>
                <CheckSquare size={16} /> Checklist
              </Button>
              <TablePicker onPick={(rows, cols) => editor?.chain().focus().insertTable({ rows, cols, withHeaderRow: false }).run()} />
              <Button size="nav" variant="ghost" onClick={() => fileInputRef.current?.click()}>
                <FileUp size={16} /> File
              </Button>
            </div>
            <div className="control-surface">
              <Button size="nav" variant="ghost" onClick={() => editor?.chain().focus().addRowAfter().run()}>
                <Rows3 size={16} /> Row
              </Button>
              <Button size="nav" variant="ghost" onClick={() => editor?.chain().focus().addColumnAfter().run()}>
                <Columns3 size={16} /> Column
              </Button>
              <Button size="nav" variant="ghost" onClick={() => editor?.chain().focus().mergeCells().run()}>
                Merge
              </Button>
              <Button size="nav" variant="ghost" onClick={() => editor?.chain().focus().splitCell().run()}>
                Split
              </Button>
              <Button size="nav" variant="ghost" onClick={fillTableDown}>
                Fill
              </Button>
              <Button size="nav" variant="ghost" onClick={() => setCropOpen(true)}>
                Crop image
              </Button>
            </div>
            <Button variant="secondary" onClick={() => void saveDraft()}>
              Save now
            </Button>
            <Button variant="primary" onClick={() => setSubmitOpen(true)}>
              Submit
            </Button>
          </div>
        ) : null}

        <input
          ref={fileInputRef}
          type="file"
          hidden
          accept="application/pdf,image/png,image/jpeg,text/plain"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
            event.currentTarget.value = "";
          }}
        />

        <section className="supporting-files">
          <h2>Supporting files</h2>
          <div className="file-list">
            {supportingFiles.map((item) => (
              <div className="file-row" key={item.id}>
                <FileUp size={18} />
                <span>{item.label}</span>
                <StatusPill tone={item.file.status === "ready" ? "green" : "amber"}>
                  {item.file.processing_steps?.ocr === "ready" ? "scan + OCR ready" : item.file.status}
                </StatusPill>
              </div>
            ))}
          </div>
        </section>

        <section className="summary-band">
          <div>
            <h2>Process quick view</h2>
            <p>Autosave, session heartbeat, paste tracking, disclosure, and supporting files are connected to DraftTrace.</p>
          </div>
          <MiniChart values={[12, 18, 7, 21, 5, wordCount / 10]} label="Editing activity preview" />
        </section>
      </div>

      <aside className="assignment-column">
        <h2>{assignment.title}</h2>
        <p>{assignment.requirements}</p>
        <dl>
          <div>
            <dt>Deadline</dt>
            <dd>{formatDate(assignment.deadline_at)}</dd>
          </div>
          <div>
            <dt>Autosave</dt>
            <dd>{assignment.policy.autosave_interval_seconds}s</dd>
          </div>
          <div>
            <dt>Paste policy</dt>
            <dd>{assignment.policy.paste_policy}</dd>
          </div>
          <div>
            <dt>AI policy</dt>
            <dd>{assignment.policy.ai_use_policy}</dd>
          </div>
        </dl>
      </aside>

      <Modal title="Confirm final submission" open={submitOpen} onClose={() => setSubmitOpen(false)}>
        <p>
          Submitting locks this version unless the assignment is reopened. Supporting files attached to this draft become part
          of the evidence record.
        </p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setSubmitOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => void submitDraft()}>
            Submit final
          </Button>
        </div>
      </Modal>

      <Modal title="Image crop" open={cropOpen} onClose={() => setCropOpen(false)}>
        <p>Crop controls are contextual. In mock mode, use replace/remove/resize in the image selection surface.</p>
        <div className="modal-actions">
          <Button onClick={() => setCropOpen(false)}>Done</Button>
        </div>
      </Modal>
    </section>
  );
}

function SelectionToolbar({
  editor,
  onLink
}: {
  editor: ReturnType<typeof useEditor>;
  onLink: () => void;
}) {
  if (!editor) return null;
  return (
    <div className="selection-toolbar" role="toolbar" aria-label="Selection formatting">
      <Menu label="Block" icon={<Pilcrow size={16} />} align="left">
        {(close) => (
          <>
            <MenuItem
              active={editor.isActive("paragraph")}
              onSelect={() => {
                editor.chain().focus().setParagraph().run();
                close();
              }}
            >
              <Pilcrow size={16} /> Paragraph
            </MenuItem>
            <MenuItem
              active={editor.isActive("heading", { level: 1 })}
              onSelect={() => {
                editor.chain().focus().toggleHeading({ level: 1 }).run();
                close();
              }}
            >
              <Heading1 size={16} /> Heading 1
            </MenuItem>
            <MenuItem
              active={editor.isActive("heading", { level: 2 })}
              onSelect={() => {
                editor.chain().focus().toggleHeading({ level: 2 }).run();
                close();
              }}
            >
              <Heading2 size={16} /> Heading 2
            </MenuItem>
          </>
        )}
      </Menu>
      <Menu label="Align" icon={<AlignLeft size={16} />} align="left">
        {(close) => (
          <>
            {[
              ["left", AlignLeft],
              ["center", AlignCenter],
              ["right", AlignRight]
            ].map(([value, Icon]) => (
              <MenuItem
                key={String(value)}
                active={editor.isActive({ textAlign: value })}
                onSelect={() => {
                  editor.chain().focus().setTextAlign(String(value)).run();
                  close();
                }}
              >
                <Icon size={16} /> {String(value)}
              </MenuItem>
            ))}
          </>
        )}
      </Menu>
      <div className="control-surface">
        <Button size="icon" variant="ghost" onClick={() => editor.chain().focus().toggleBold().run()} aria-label="Bold">
          <Bold size={16} />
        </Button>
        <Button size="icon" variant="ghost" onClick={() => editor.chain().focus().toggleItalic().run()} aria-label="Italic">
          <Italic size={16} />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          aria-label="Underline"
        >
          <UnderlineIcon size={16} />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          aria-label="Highlight"
        >
          <Highlighter size={16} />
        </Button>
        <Button size="icon" variant="ghost" onClick={onLink} aria-label="Link">
          <Link size={16} />
        </Button>
      </div>
      <Menu label="More" icon={<MoreHorizontal size={16} />} align="left">
        {(close) => (
          <>
            <MenuItem
              onSelect={() => {
                editor.chain().focus().toggleBlockquote().run();
                close();
              }}
            >
              <Quote size={16} /> Quote
            </MenuItem>
            <MenuItem
              onSelect={() => {
                editor.chain().focus().setHorizontalRule().run();
                close();
              }}
            >
              <Minus size={16} /> Divider
            </MenuItem>
            <MenuItem
              onSelect={() => {
                editor.chain().focus().deleteSelection().run();
                close();
              }}
            >
              <Trash2 size={16} /> Delete selection
            </MenuItem>
          </>
        )}
      </Menu>
    </div>
  );
}

function SlashMenu({
  actions,
  onSelect,
  onClose
}: {
  actions: Record<string, () => void>;
  onSelect: (action: () => void) => void;
  onClose: () => void;
}) {
  const items = [
    ["paragraph", Pilcrow, "Paragraph"],
    ["heading", Heading2, "Heading"],
    ["table", Table2, "Table grid"],
    ["image", ImagePlus, "Image or file"],
    ["formula", Sigma, "Formula"],
    ["citation", Quote, "Citation note"]
  ] as const;

  return (
    <div className="slash-menu" role="menu">
      {items.map(([key, Icon, label]) => (
        <button key={key} onClick={() => onSelect(actions[key])}>
          <Icon size={16} />
          <span>{label}</span>
        </button>
      ))}
      <button onClick={onClose}>Close</button>
    </div>
  );
}

function TablePicker({ onPick }: { onPick: (rows: number, cols: number) => void }) {
  const [hovered, setHovered] = useState<[number, number]>([3, 3]);
  return (
    <Menu label="Table" icon={<Table2 size={16} />} align="left">
      {(close) => (
        <div className="table-picker">
          <span>
            {hovered[0]} x {hovered[1]}
          </span>
          <div className="table-grid-picker">
            {Array.from({ length: 36 }, (_, index) => {
              const row = Math.floor(index / 6) + 1;
              const col = (index % 6) + 1;
              const active = row <= hovered[0] && col <= hovered[1];
              return (
                <button
                  key={index}
                  className={active ? "active" : ""}
                  onMouseEnter={() => setHovered([row, col])}
                  onClick={() => {
                    onPick(row, col);
                    close();
                  }}
                  aria-label={`Insert ${row} by ${col} table`}
                />
              );
            })}
          </div>
        </div>
      )}
    </Menu>
  );
}

function OutlineTree({ nodes }: { nodes: ReturnType<typeof extractOutline> }) {
  if (nodes.length === 0) return <p className="muted">Headings H1-H5 will appear here. The title is intentionally excluded.</p>;
  return (
    <ol className="outline-tree">
      {nodes.map((node) => (
        <li key={node.id}>
          <button
            onClick={() => {
              document.querySelector(".document-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <span>H{node.level}</span>
            {node.text}
          </button>
          {node.children.length > 0 ? <OutlineTree nodes={node.children} /> : null}
        </li>
      ))}
    </ol>
  );
}
