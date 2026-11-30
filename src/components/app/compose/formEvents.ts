import type { DragEvent, KeyboardEvent } from "react";

/** The Compose form's shortcuts: Ctrl/⌘+Enter checks and sends; dropping files attaches them. */
export function composeFormEvents(submit: () => void, attach: (files: File[]) => void) {
  return {
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) submit();
    },
    onDragOver: (event: DragEvent) => event.preventDefault(),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      attach(Array.from(event.dataTransfer.files));
    },
  };
}
