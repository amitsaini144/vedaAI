"use client";

import Image from "next/image";

export function ExtractingScreen() {
  return (
    <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-[15px] text-center">
      <Image
        src="/ExtractIcon.png"
        alt=""
        width={128}
        height={134}
        className="h-[134px] w-[128px] animate-pulse"
      />
      <div className="flex flex-col items-center">
        <p
          className="bg-clip-text text-[30px] font-bold leading-9 tracking-[-1.2px] text-transparent"
          style={{
            backgroundImage:
              "linear-gradient(90deg, #303030 20%, #606060 40%, #808080 50%, #606060 60%, #303030 80%)",
          }}
        >
          Extracting…
        </p>
        <p className="text-[20px] leading-9 tracking-[-1.2px] text-[rgba(70,70,70,0.75)]">
          This may take a while
        </p>
      </div>
    </div>
  );
}
