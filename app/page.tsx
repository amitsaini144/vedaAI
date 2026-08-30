"use client";

import { AppShell } from "@/components/layout/AppShell";
import { HomeScreen } from "@/components/home/HomeScreen";
import { UploadScreen } from "@/components/upload/UploadScreen";
import { ExtractingScreen } from "@/components/extracting/ExtractingScreen";
import { MappingScreen } from "@/components/mapping/MappingScreen";
import { useAppStore } from "@/lib/store";

export default function Home() {
  const screen = useAppStore((s) => s.screen);

  return (
    <AppShell>
      {screen === "home" && <HomeScreen />}
      {screen === "upload" && <UploadScreen />}
      {screen === "extracting" && <ExtractingScreen />}
      {screen === "mapping" && <MappingScreen />}
    </AppShell>
  );
}
