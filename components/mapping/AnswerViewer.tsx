"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Minus, Plus } from "lucide-react";
import { cn, clamp } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import type { AnswerBlock, BBox } from "@/lib/schemas";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.1;
const DISPLAY_WIDTH = 720;
const BBOX_PADDING_LEFT_RATIO = 0.05;
const BBOX_PADDING_RIGHT_RATIO = 0.1;
const BBOX_PADDING_TOP_RATIO = 0.08;
const BBOX_PADDING_BOTTOM_RATIO = 0.12;
const BBOX_PADDING_MIN = 3;
const BBOX_PADDING_LEFT_MAX = 12;
const BBOX_PADDING_RIGHT_MAX = 85;
const BBOX_PADDING_TOP_MAX = 10;
const BBOX_PADDING_BOTTOM_MAX = 20;
const BBOX_NEIGHBOR_GAP = 4;

function xRangesOverlap(a: BBox, b: BBox): boolean {
  return Math.min(a[2], b[2]) > Math.max(a[0], b[0]);
}

function findVerticalNeighbors(blocks: AnswerBlock[], block: AnswerBlock) {
  let above: AnswerBlock | null = null;
  let below: AnswerBlock | null = null;
  for (const other of blocks) {
    if (other.id === block.id || !xRangesOverlap(other.bbox, block.bbox)) continue;
    if (other.bbox[3] <= block.bbox[1] && (!above || other.bbox[3] > above.bbox[3])) above = other;
    if (other.bbox[1] >= block.bbox[3] && (!below || other.bbox[1] < below.bbox[1])) below = other;
  }
  return { above, below };
}

function formatQuestionBadge(label: string): string {
  return /^q/i.test(label) ? label : `Q${label}`;
}

type DisplayBox = { x0: number; y0: number; x1: number; y1: number };

function getPaddedDisplayBox(block: AnswerBlock, blocksOnPage: AnswerBlock[]): DisplayBox {
  const [rawX0, rawY0, rawX1, rawY1] = block.bbox;
  const blockWidth = rawX1 - rawX0;
  const blockHeight = rawY1 - rawY0;
  const { above, below } = findVerticalNeighbors(blocksOnPage, block);
  const maxPadTop = above ? Math.max(0, rawY0 - above.bbox[3] - BBOX_NEIGHBOR_GAP) : Infinity;
  const maxPadBottom = below ? Math.max(0, below.bbox[1] - rawY1 - BBOX_NEIGHBOR_GAP) : Infinity;

  const padLeft = clamp(blockWidth * BBOX_PADDING_LEFT_RATIO, BBOX_PADDING_MIN, BBOX_PADDING_LEFT_MAX);
  const padRight = clamp(blockWidth * BBOX_PADDING_RIGHT_RATIO, BBOX_PADDING_MIN, BBOX_PADDING_RIGHT_MAX);
  const padTop = Math.min(
    clamp(blockHeight * BBOX_PADDING_TOP_RATIO, BBOX_PADDING_MIN, BBOX_PADDING_TOP_MAX),
    maxPadTop
  );
  const padBottom = Math.min(
    clamp(blockHeight * BBOX_PADDING_BOTTOM_RATIO, BBOX_PADDING_MIN, BBOX_PADDING_BOTTOM_MAX),
    maxPadBottom
  );

  return {
    x0: Math.max(0, rawX0 - padLeft),
    y0: Math.max(0, rawY0 - padTop),
    x1: Math.min(1000, rawX1 + padRight),
    y1: Math.min(1000, rawY1 + padBottom),
  };
}

export function AnswerViewer() {
  const answerSheet = useAppStore((s) => s.answerSheet);
  const currentAnswerPage = useAppStore((s) => s.currentAnswerPage);
  const setCurrentAnswerPage = useAppStore((s) => s.setCurrentAnswerPage);
  const zoom = useAppStore((s) => s.zoom);
  const setZoom = useAppStore((s) => s.setZoom);
  const answerBlocks = useAppStore((s) => s.answerBlocks);
  const mapping = useAppStore((s) => s.mapping);
  const questions = useAppStore((s) => s.questions);
  const selectedQuestionId = useAppStore((s) => s.selectedQuestionId);
  const selectQuestion = useAppStore((s) => s.selectQuestion);

  const pages = answerSheet?.pages ?? [];
  const pageCount = pages.length;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const blockRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const visibilityRef = useRef<Map<number, number>>(new Map());
  const [loadedUrls, setLoadedUrls] = useState<Set<string>>(new Set());
  const [visiblePage, setVisiblePage] = useState(1);

  useEffect(() => {
    pageRefs.current[currentAnswerPage - 1]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [currentAnswerPage]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || pageCount === 0) return;

    visibilityRef.current = new Map();
    setVisiblePage(1);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const pageNumber = Number((entry.target as HTMLElement).dataset.page);
          visibilityRef.current.set(pageNumber, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let best = 1;
        let bestRatio = 0;
        for (const [pageNumber, ratio] of visibilityRef.current) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = pageNumber;
          }
        }
        if (bestRatio > 0) setVisiblePage(best);
      },
      { root, threshold: [0, 0.25, 0.5, 0.75, 1] }
    );

    for (const el of pageRefs.current) {
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [answerSheet, pageCount]);

  const selectedBlockIds = useMemo(() => {
    const m = mapping?.mappings.find((mm) => mm.questionId === selectedQuestionId);
    return new Set(m?.answerBlockIds ?? []);
  }, [mapping, selectedQuestionId]);

  const primarySelectedBlockId = useMemo(() => selectedBlockIds.values().next().value, [selectedBlockIds]);

  useEffect(() => {
    if (!selectedQuestionId) return;
    const [firstBlockId] = selectedBlockIds;
    if (!firstBlockId) return;

    const blockEl = blockRefs.current.get(firstBlockId);
    if (blockEl) {
      blockEl.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const page = answerBlocks.find((b) => b.id === firstBlockId)?.page;
    if (page) pageRefs.current[page - 1]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedQuestionId, selectedBlockIds, answerBlocks]);

  const questionLabelByBlockId = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of mapping?.mappings ?? []) {
      const q = questions.find((qq) => qq.id === m.questionId);
      if (!q) continue;
      for (const blockId of m.answerBlockIds) map.set(blockId, q.label);
    }
    return map;
  }, [mapping, questions]);

  const questionIdByBlockId = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of mapping?.mappings ?? []) {
      for (const blockId of m.answerBlockIds) map.set(blockId, m.questionId);
    }
    return map;
  }, [mapping]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 bg-panel-header px-4 py-3 text-panel-header-foreground">
        <p className="text-sm font-semibold">Answer Sheet</p>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-full border border-white/15 px-1">
            <button
              type="button"
              onClick={() => setZoom(Math.max(MIN_ZOOM, +(zoom - ZOOM_STEP).toFixed(2)))}
              aria-label="Zoom out"
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-xs text-white/70">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom(Math.min(MAX_ZOOM, +(zoom + ZOOM_STEP).toFixed(2)))}
              aria-label="Zoom in"
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1 text-xs text-white/70">
            <button
              type="button"
              disabled={visiblePage <= 1}
              onClick={() => setCurrentAnswerPage(Math.max(1, visiblePage - 1))}
              aria-label="Previous page"
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-30"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span>
              Page {pageCount ? visiblePage : 0} of {pageCount}
            </span>
            <button
              type="button"
              disabled={visiblePage >= pageCount}
              onClick={() => setCurrentAnswerPage(Math.min(pageCount, visiblePage + 1))}
              aria-label="Next page"
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-30"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div ref={containerRef} className="min-h-0 flex-1 overflow-auto bg-muted/30 px-3 py-4">
        {pageCount > 0 ? (
          <div
            className="mx-auto flex w-full origin-top flex-col gap-6"
            style={{
              maxWidth: DISPLAY_WIDTH,
              transform: `scale(${zoom})`,
              transition: "transform 120ms ease-out",
            }}
          >
            {pages.map((page, i) => {
              const pageNumber = i + 1;
              const isImageLoaded = loadedUrls.has(page.dataUrl);
              const blocksOnPage = answerBlocks.filter((b) => b.page === pageNumber);

              return (
                <div
                  key={page.dataUrl}
                  data-page={pageNumber}
                  ref={(el) => {
                    pageRefs.current[i] = el;
                  }}
                >
                  <p className="mb-1 text-xs font-semibold text-muted-foreground">
                    Page {pageNumber} of {pageCount}
                  </p>
                  <div className="relative w-full shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element -- data-URL page images, not optimizable */}
                    <img
                      src={page.dataUrl}
                      alt={`Answer sheet page ${pageNumber}`}
                      className={cn("block h-auto w-full", !isImageLoaded && "invisible")}
                      style={{
                        aspectRatio: page.width && page.height ? `${page.width} / ${page.height}` : undefined,
                      }}
                      draggable={false}
                      onLoad={() => setLoadedUrls((prev) => new Set(prev).add(page.dataUrl))}
                      onError={() => setLoadedUrls((prev) => new Set(prev).add(page.dataUrl))}
                    />
                    {!isImageLoaded && (
                      <div
                        className="absolute inset-0 flex items-start justify-center bg-muted/30 pt-12"
                        aria-label={`Loading answer sheet page ${pageNumber}`}
                      >
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    )}
                    {isImageLoaded && blocksOnPage.map((block) => {
                      const isSelected = selectedBlockIds.has(block.id);
                      const questionId = questionIdByBlockId.get(block.id);
                      const label = questionLabelByBlockId.get(block.id);
                      const { x0, y0, x1, y1 } = getPaddedDisplayBox(block, blocksOnPage);

                      return (
                        <button
                          key={block.id}
                          type="button"
                          ref={(el) => {
                            if (el) blockRefs.current.set(block.id, el);
                            else blockRefs.current.delete(block.id);
                          }}
                          onClick={() => questionId && selectQuestion(questionId)}
                          className={cn(
                            "absolute rounded-md border-2 transition-colors",
                            isSelected ? "border-match bg-match/10" : "border-transparent"
                          )}
                          style={{
                            left: `${x0 / 10}%`,
                            top: `${y0 / 10}%`,
                            width: `${(x1 - x0) / 10}%`,
                            height: `${(y1 - y0) / 10}%`,
                          }}
                        >
                          {isSelected && label && block.id === primarySelectedBlockId && (
                            <span className="absolute -top-5 left-1 rounded-t-md bg-match px-1.5 py-0.5 text-[10px] font-semibold text-match-foreground">
                              {formatQuestionBadge(label)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No answer sheet page to display.
          </div>
        )}
      </div>
    </div>
  );
}
