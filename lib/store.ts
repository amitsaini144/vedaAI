import { create } from "zustand";
import type {
  Question,
  AnswerBlock,
  MappingResult,
  GradingResult,
  SessionDoc,
  SessionStatus,
  SessionSummary,
} from "./schemas";
import type { RasterizedPage } from "./pdf";

export type UploadedDoc = {
  file?: File;
  fileName: string;
  sizeLabel: string;
  pages: RasterizedPage[];
};

export type Screen = "home" | "upload" | "extracting" | "mapping";
export type NavSection = "home" | "exams";

type Store = {
  screen: Screen;
  activeNav: NavSection;
  questionPaper: UploadedDoc | null;
  answerSheet: UploadedDoc | null;

  sessionId: string | null;
  status: SessionStatus | null;
  statusMessage: string;
  questions: Question[];
  answerBlocks: AnswerBlock[];
  mapping: MappingResult | null;
  grading: GradingResult | null;
  errorMessage: string | null;

  sessions: SessionSummary[];
  sessionsLoading: boolean;
  sessionsError: string | null;

  selectedQuestionId: string | null;
  currentAnswerPage: number;
  zoom: number;
  expandedQuestionIds: Set<string>;
  sidebarCollapsed: boolean;

  setQuestionPaper: (doc: UploadedDoc | null) => void;
  setAnswerSheet: (doc: UploadedDoc | null) => void;
  setScreen: (screen: Screen) => void;
  toggleSidebar: () => void;
  /** Clears any in-progress upload/pipeline state and returns to the exams list. */
  goHome: () => void;
  /** Jumps into the exam workspace — resumes whatever's in progress, or opens a blank upload screen. */
  goToExams: () => void;
  /** Clears any in-progress upload/pipeline state and opens a blank upload screen. */
  startNewUpload: () => void;
  /** Fetches the exams list for the Home screen. */
  loadSessions: () => Promise<void>;
  /** Loads one previously-parsed exam and jumps straight to the mapping screen. */
  openSession: (id: string) => Promise<void>;
  setStatusMessage: (message: string) => void;
  setPipelineResult: (partial: Partial<{
    sessionId: string;
    status: SessionStatus;
    questions: Question[];
    answerBlocks: AnswerBlock[];
    mapping: MappingResult;
    grading: GradingResult;
  }>) => void;
  setError: (message: string) => void;
  selectQuestion: (id: string | null) => void;
  setCurrentAnswerPage: (page: number) => void;
  setZoom: (zoom: number) => void;
  toggleExpanded: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
};

const initialPipelineState = {
  sessionId: null,
  status: null,
  statusMessage: "",
  questions: [],
  answerBlocks: [],
  mapping: null,
  grading: null,
  errorMessage: null,
  selectedQuestionId: null,
  currentAnswerPage: 1,
  zoom: 1,
  expandedQuestionIds: new Set<string>(),
} satisfies Partial<Store>;

/** Clears any question paper/answer sheet + pipeline state, landing on the given screen/nav. */
function resetWorkspace(screen: Screen, activeNav: NavSection) {
  return {
    screen,
    activeNav,
    questionPaper: null,
    answerSheet: null,
    ...initialPipelineState,
    expandedQuestionIds: new Set<string>(),
  } satisfies Partial<Store>;
}

function assetToUploadedDoc(asset: SessionDoc["questionPaper"]): UploadedDoc {
  return {
    fileName: asset.fileName,
    sizeLabel: "",
    pages: asset.pageImageUrls.map((dataUrl, i) => ({
      dataUrl,
      width: asset.pageWidths[i],
      height: asset.pageHeights[i],
    })),
  };
}

export const useAppStore = create<Store>((set) => ({
  screen: "home",
  activeNav: "home",
  questionPaper: null,
  answerSheet: null,
  sidebarCollapsed: false,
  sessions: [],
  sessionsLoading: false,
  sessionsError: null,
  ...initialPipelineState,

  setQuestionPaper: (doc) => set({ questionPaper: doc }),
  setAnswerSheet: (doc) => set({ answerSheet: doc }),
  setScreen: (screen) => set({ screen }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  goHome: () => set(resetWorkspace("home", "home")),
  goToExams: () =>
    set((state) =>
      state.activeNav !== "home" ? { activeNav: "exams" } : resetWorkspace("upload", "exams")
    ),
  startNewUpload: () => set(resetWorkspace("upload", "exams")),
  loadSessions: async () => {
    set({ sessionsLoading: true, sessionsError: null });
    try {
      const res = await fetch("/api/session");
      if (!res.ok) throw new Error("Failed to load exams");
      const data = (await res.json()) as { sessions: SessionSummary[] };
      set({ sessions: data.sessions, sessionsLoading: false });
    } catch (err) {
      set({
        sessionsLoading: false,
        sessionsError: err instanceof Error ? err.message : "Failed to load exams",
      });
    }
  },
  openSession: async (id) => {
    set({ sessionsError: null });
    try {
      const res = await fetch(`/api/session/${id}`);
      if (!res.ok) throw new Error("Failed to load this exam");
      const data = (await res.json()) as SessionDoc;
      set({
        screen: "mapping",
        activeNav: "home",
        sessionId: data.id,
        status: data.status,
        statusMessage: "",
        questionPaper: assetToUploadedDoc(data.questionPaper),
        answerSheet: assetToUploadedDoc(data.answerSheet),
        questions: data.questions ?? [],
        answerBlocks: data.answerBlocks ?? [],
        mapping: data.mapping,
        grading: data.grading,
        errorMessage: null,
        selectedQuestionId: null,
        currentAnswerPage: 1,
        zoom: 1,
        expandedQuestionIds: new Set(),
      });
    } catch (err) {
      set({ sessionsError: err instanceof Error ? err.message : "Failed to load this exam" });
    }
  },
  setStatusMessage: (statusMessage) => set({ statusMessage }),
  setPipelineResult: (partial) =>
    set((state) => ({
      ...state,
      ...partial,
      questions: partial.questions ?? state.questions,
      answerBlocks: partial.answerBlocks ?? state.answerBlocks,
    })),
  setError: (errorMessage) => set({ errorMessage }),
  selectQuestion: (selectedQuestionId) =>
    set((state) => ({
      selectedQuestionId,
      expandedQuestionIds: selectedQuestionId ? new Set([selectedQuestionId]) : state.expandedQuestionIds,
    })),
  setCurrentAnswerPage: (currentAnswerPage) => set({ currentAnswerPage }),
  setZoom: (zoom) => set({ zoom }),
  toggleExpanded: (id) =>
    set((state) => {
      const next = new Set(state.expandedQuestionIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { expandedQuestionIds: next };
    }),
  expandAll: () =>
    set((state) => ({
      expandedQuestionIds: new Set(state.questions.map((q) => q.id)),
    })),
  collapseAll: () => set({ expandedQuestionIds: new Set() }),
}));
