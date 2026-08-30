"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { UploadCard } from "./UploadCard";
import { Button } from "@/components/ui/button";
import { useAppStore, type UploadedDoc } from "@/lib/store";
import { rasterizeFile } from "@/lib/pdf";
import { runPipeline } from "@/lib/pipeline";

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

function formatSize(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(mb >= 10 ? 0 : 1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

type FileKind = "question" | "answer";

export function UploadScreen() {
  const questionPaper = useAppStore((s) => s.questionPaper);
  const answerSheet = useAppStore((s) => s.answerSheet);
  const setQuestionPaper = useAppStore((s) => s.setQuestionPaper);
  const setAnswerSheet = useAppStore((s) => s.setAnswerSheet);
  const setScreen = useAppStore((s) => s.setScreen);
  const setStatusMessage = useAppStore((s) => s.setStatusMessage);
  const setPipelineResult = useAppStore((s) => s.setPipelineResult);
  const setError = useAppStore((s) => s.setError);
  const errorMessage = useAppStore((s) => s.errorMessage);

  const [busyKind, setBusyKind] = useState<FileKind | null>(null);
  const [fileErrors, setFileErrors] = useState<Record<FileKind, string | null>>({
    question: null,
    answer: null,
  });

  async function handleSelect(kind: FileKind, file: File) {
    setFileErrors((prev) => ({ ...prev, [kind]: null }));

    if (file.size > MAX_SIZE_BYTES) {
      setFileErrors((prev) => ({ ...prev, [kind]: "File exceeds the 10MB limit." }));
      return;
    }
    if (file.type !== "application/pdf" && !file.type.startsWith("image/")) {
      setFileErrors((prev) => ({ ...prev, [kind]: "Only PDF, PNG, or JPG files are supported." }));
      return;
    }

    setBusyKind(kind);
    try {
      const pages = await rasterizeFile(file);
      const doc: UploadedDoc = {
        file,
        fileName: file.name,
        sizeLabel: formatSize(file.size),
        pages,
      };
      if (kind === "question") setQuestionPaper(doc);
      else setAnswerSheet(doc);
    } catch {
      setFileErrors((prev) => ({
        ...prev,
        [kind]: "Couldn't read this file. Try a different PDF or image.",
      }));
    } finally {
      setBusyKind(null);
    }
  }

  const canStart = Boolean(questionPaper && answerSheet) && !busyKind;

  async function handleStart() {
    if (!questionPaper || !answerSheet) return;
    setError("");
    setScreen("extracting");
    try {
      const result = await runPipeline(questionPaper, answerSheet, setStatusMessage);
      setPipelineResult(result);
      setScreen("mapping");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong during processing.");
      setScreen("upload");
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-8 py-6 text-center">
      <div>
        <h1 className="text-2xl font-bold text-balance text-foreground sm:text-3xl">
          Upload{" "}
          <span className="rounded-md bg-orange-50 px-2 py-1 text-orange-600">
            Question Paper &amp; Answer Sheets
          </span>
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Upload both files to get started
        </p>
      </div>

      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50 ring-8 ring-orange-50">
        <Image
          src="/upload-icon.png"
          alt=""
          width={96}
          height={96}
          className="h-full w-full rounded-full object-cover"
        />
      </div>

      {errorMessage && (
        <p className="w-full max-w-xl rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="w-full rounded-3xl border border-border/70 bg-white/70 p-3 shadow-sm">
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <UploadCard
            accentLabel="Question Paper"
            doc={questionPaper}
            busy={busyKind === "question"}
            error={fileErrors.question}
            onSelect={(file) => handleSelect("question", file)}
            onRemove={() => setQuestionPaper(null)}
          />
          <UploadCard
            accentLabel="Answer Sheet"
            doc={answerSheet}
            busy={busyKind === "answer"}
            error={fileErrors.answer}
            onSelect={(file) => handleSelect("answer", file)}
            onRemove={() => setAnswerSheet(null)}
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2">
        <Button size="lg" className="rounded-full px-6" disabled={!canStart} onClick={handleStart}>
          Start Mapping <ArrowRight className="h-4 w-4" />
        </Button>
        <p className="text-xs text-muted-foreground">
          Once both files are uploaded, you&apos;ll be able to map answers with questions
        </p>
      </div>
    </div>
  );
}
