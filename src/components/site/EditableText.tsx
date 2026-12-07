import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

/**
 * Click-to-edit text for the admin visual editor.
 *
 * Public pages wrap their CMS-controlled strings in <EditableText>. With no
 * editor context (the live site) it renders the plain value and nothing else.
 * Inside <InlineEditProvider> (the admin editor) each string can be clicked
 * and edited in place; edits are collected as drafts until the admin saves.
 */

export type InlineEditState = {
  /** Current draft values, keyed by site_copy key. */
  drafts: Record<string, string>;
  /** Keys whose draft differs from the saved value. */
  dirty: Set<string>;
  active: string | null;
  setActive: (key: string | null) => void;
  setDraft: (key: string, value: string) => void;
};

const InlineEditContext = createContext<InlineEditState | null>(null);

export function InlineEditProvider({
  value,
  children,
}: {
  value: InlineEditState;
  children: ReactNode;
}) {
  return <InlineEditContext.Provider value={value}>{children}</InlineEditContext.Provider>;
}

export function useIsInlineEditing() {
  return useContext(InlineEditContext) !== null;
}

type EditableTextProps = {
  /** site_copy key this text is stored under. */
  k: string;
  /** Saved value, used on the live site and as the starting draft. */
  value: string;
  /** Allow line breaks (Enter adds a new line; Ctrl/Cmd+Enter finishes). */
  multiline?: boolean;
  /** Element used for the editable wrapper. Defaults to span. */
  as?: ElementType;
  className?: string;
  /** Custom display for the value when not being edited (e.g. headline lines). */
  render?: (value: string) => ReactNode;
};

export function EditableText(props: EditableTextProps) {
  const editor = useContext(InlineEditContext);
  if (!editor) {
    const { value, as, className, render } = props;
    const content = render ? render(value) : value;
    if (!as && !className) return <>{content}</>;
    const Tag = as ?? "span";
    return <Tag className={className}>{content}</Tag>;
  }
  return <EditableField {...props} editor={editor} value={editor.drafts[props.k] ?? props.value} />;
}

function EditableField({
  editor,
  k,
  value,
  multiline,
  as,
  className,
  render,
}: EditableTextProps & { editor: InlineEditState }) {
  const Tag = (as ?? "span") as ElementType;
  const ref = useRef<HTMLElement>(null);
  const editing = editor.active === k;
  const dirty = editor.dirty.has(k);
  const cancelled = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!editing || !node) return;
    cancelled.current = false;
    node.textContent = value;
    node.focus();
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(node);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    // Only when editing starts; the DOM owns the text while editing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  function finish() {
    const node = ref.current;
    if (node && !cancelled.current) {
      let next = node.innerText.replace(/\r/g, "");
      if (!multiline) next = next.replace(/\n+/g, " ");
      next = next.replace(/\n+$/, "");
      if (next !== value) editor.setDraft(k, next);
    }
    editor.setActive(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancelled.current = true;
      ref.current?.blur();
      return;
    }
    if (event.key === "Enter" && (!multiline || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      ref.current?.blur();
    }
  }

  const base = `lbf-editable ${dirty ? "lbf-editable-dirty" : ""} ${className ?? ""}`;

  if (editing) {
    return (
      <Tag
        ref={ref}
        className={`${base} lbf-editable-active whitespace-pre-wrap`}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        spellCheck
        role="textbox"
        aria-multiline={multiline ? true : undefined}
        aria-label={`Edit ${k}`}
        onBlur={finish}
        onKeyDown={onKeyDown}
        onClick={(event: MouseEvent) => event.stopPropagation()}
      />
    );
  }

  const empty = !value.trim();
  return (
    <Tag
      className={base}
      role="button"
      tabIndex={0}
      title="Click to edit"
      aria-label={`Edit text: ${value || "empty"}`}
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        editor.setActive(k);
      }}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          editor.setActive(k);
        }
      }}
    >
      {empty ? (
        <span className="lbf-editable-placeholder">Click to add text</span>
      ) : render ? (
        render(value)
      ) : (
        value
      )}
    </Tag>
  );
}
