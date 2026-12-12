"use client";

import React from "react";

interface WorkspaceShellProps {
  aiPanel: React.ReactNode;
  aiCollapsed: boolean;
  children: React.ReactNode;
}

export function WorkspaceShell({
  aiPanel,
  aiCollapsed,
  children,
}: WorkspaceShellProps) {
  return (
    <div className="h-screen w-full overflow-hidden bg-white text-[#29252B] flex p-[14px] gap-[14px]">
      {!aiCollapsed && aiPanel}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden rounded-[12px] bg-white">
        {children}
      </div>
    </div>
  );
}
