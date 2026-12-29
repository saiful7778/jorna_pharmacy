/** @jsxRuntime automatic */
import { useEffect, useState } from "react";
import type { Ref } from "react";

import { EmailEditor } from "@react-email/editor";
import type { EmailEditorProps, EmailEditorRef } from "@react-email/editor";
import { extendTheme } from "@react-email/editor/plugins";
import "@react-email/editor/themes/default.css";
import { useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";

import { useCallbackRef } from "#/hooks/use-callback-ref";

/**
 * Re-maps the editor's defaults onto the app's design tokens so a composed mail
 * looks like the page it was written on.
 */
const emailComposerTheme = extendTheme("basic", {
  body: {
    backgroundColor: "var(--background)",
    color: "var(--foreground)",
    /** The theme stores line height as a percentage. */
    lineHeight: "160%",
  },
  container: {
    backgroundColor: "var(--muted)",
    borderColor: "var(--border)",
    borderRadius: "var(--radius-sm)",
    borderStyle: "solid",
    borderWidth: "1px",
    color: "var(--foreground)",
    paddingInline: "12px",
    width: "auto",
  },
  link: {
    color: "var(--primary)",
    textDecoration: "underline",
  },
  button: {
    backgroundColor: "var(--primary)",
    borderRadius: "var(--radius-lg)",
    color: "var(--primary-foreground)",
  },
  image: {
    borderRadius: "var(--radius-md)",
  },
  codeBlock: {
    backgroundColor: "var(--muted)",
    borderRadius: "var(--radius-sm)",
    color: "var(--foreground)",
  },
  inlineCode: {
    backgroundColor: "var(--muted)",
    borderRadius: "var(--radius-sm)",
    color: "var(--foreground)",
  },
});

const DEFAULT_PLACEHOLDER = "Write your message, or press / for commands";

/** Buttons are edited through their own menu; the text bubble would overlap it. */
const DEFAULT_BUBBLE_MENU = { hideWhenActiveNodes: ["button"] };

export interface EmailComposerProps extends EmailEditorProps {
  /** Forwards the editor so a form can read `getEmail()` on submit. */
  ref?: Ref<EmailComposerRef>;
  /** Labels the editable region for screen readers. */
  "aria-label"?: string;
  /**
   * The editor reports emptiness rather than text, so a form can validate its
   * body from this instead of reading the document on every keystroke.
   */
  onEmptyChange?: (isEmpty: boolean) => void;
}

export type EmailComposerRef = EmailEditorRef;

export function EmailComposer({
  ref,
  theme = emailComposerTheme,
  placeholder = DEFAULT_PLACEHOLDER,
  bubbleMenu = DEFAULT_BUBBLE_MENU,
  onReady,
  onEmptyChange,
  "aria-label": ariaLabel,
  ...editorProps
}: EmailComposerProps) {
  const [editor, setEditor] = useState<Editor | null>(null);

  const handleEmptyChange = useCallbackRef(onEmptyChange);

  const isEmpty =
    useEditorState({
      editor,
      selector: ({ editor: instance }) => !instance || instance.isEmpty,
    }) ?? true;

  useEffect(() => {
    if (!editor) return;
    handleEmptyChange(isEmpty);
  }, [editor, isEmpty, handleEmptyChange]);

  useEffect(() => {
    if (!editor || !ariaLabel) return;
    editor.view.dom.setAttribute("aria-label", ariaLabel);
  }, [editor, ariaLabel]);

  return (
    <div className="flex flex-col">
      <EmailEditor
        ref={ref}
        theme={theme}
        placeholder={placeholder}
        bubbleMenu={bubbleMenu}
        onReady={(instance) => {
          setEditor(instance.editor);
          onReady?.(instance);
        }}
        {...editorProps}
      />
    </div>
  );
}
