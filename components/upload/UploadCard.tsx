"use client";

import { useCallback, useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UploadedDoc } from "@/lib/store";

type Props = {
  accentLabel: string;
  doc: UploadedDoc | null;
  busy: boolean;
  error: string | null;
  onSelect: (file: File) => void;
  onRemove: () => void;
};

const ACCEPTED = ".pdf,.png,.jpg,.jpeg";

export function UploadCard({ accentLabel, doc, busy, error, onSelect, onRemove }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (file) onSelect(file);
    },
    [onSelect]
  );

  if (doc) {
    return (
      <div className="flex min-h-40 flex-col items-stretch justify-center rounded-2xl border-2 border-dashed border-border bg-white p-4">
        <div className="relative flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-500 text-white">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0 text-left">
            <p className="truncate text-sm font-semibold text-foreground">{doc.fileName}</p>
            <p className="text-xs text-muted-foreground">
              {doc.sizeLabel} • {doc.pages.length} {doc.pages.length === 1 ? "Page" : "Pages"}
            </p>
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${doc.fileName}`}
            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-white shadow"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
      disabled={busy}
      className={cn(
        "flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition-colors",
        dragOver ? "border-orange-400 bg-orange-50" : "border-border bg-white hover:border-orange-300",
        busy && "opacity-60"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Upload className="h-5 w-5" />
      </span>
      <p className="text-sm font-semibold text-foreground">
        Upload <span className="text-orange-600">{accentLabel}</span>
      </p>
      <p className="text-xs text-muted-foreground">Max 10MB</p>
      {busy && <p className="text-xs text-muted-foreground">Reading file…</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </button>
  );
}
