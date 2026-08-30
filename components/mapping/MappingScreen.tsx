"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QuestionList } from "./QuestionList";
import { AnswerViewer } from "./AnswerViewer";

export function MappingScreen() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="hidden min-h-0 flex-1 gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_760px]">
        <div className="min-h-0 overflow-hidden rounded-2xl border border-border bg-white">
          <QuestionList />
        </div>
        <div className="min-h-0 overflow-hidden rounded-2xl border border-border bg-white">
          <AnswerViewer />
        </div>
      </div>

      <div className="min-h-0 flex-1 lg:hidden">
        <Tabs defaultValue="questions" className="flex h-full min-h-0 flex-col">
          <TabsList className="mb-3 h-[54px] w-full rounded-full border border-border bg-white p-1">
            <TabsTrigger
              value="questions"
              className="flex-1 gap-1 rounded-full text-base leading-[140%] tracking-[-0.04em] data-active:border-[#7B7B7B] data-active:bg-panel-header data-active:text-panel-header-foreground data-active:shadow-[0px_4px_4px_rgba(0,0,0,0.25),0px_32px_48px_rgba(0,0,0,0.2)] data-active:hover:text-panel-header-foreground"
            >
              Questions
            </TabsTrigger>
            <TabsTrigger
              value="answers"
              className="flex-1 gap-1 rounded-full text-base leading-[140%] tracking-[-0.04em] data-active:border-[#7B7B7B] data-active:bg-panel-header data-active:text-panel-header-foreground data-active:shadow-[0px_4px_4px_rgba(0,0,0,0.25),0px_32px_48px_rgba(0,0,0,0.2)] data-active:hover:text-panel-header-foreground"
            >
              Answer Sheet
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="questions"
            className="min-h-0 flex-1 overflow-hidden rounded-2xl border-2 border-amber-400 bg-white"
          >
            <QuestionList />
          </TabsContent>
          <TabsContent
            value="answers"
            className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-border bg-white"
          >
            <AnswerViewer />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
