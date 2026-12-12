"use client";

import React from "react";

interface SignupLayoutProps {
  left: React.ReactNode;
  right: React.ReactNode;
}

export function SignupLayout({ left, right }: SignupLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-[#29222B] grid grid-cols-1 lg:grid-cols-2 overflow-x-hidden">
      {/* Left 50%: Product Showcase (hidden on mobile to prioritize signup controls) */}
      <section
        aria-label="Product showcase"
        className="hidden lg:block h-full min-h-screen overflow-hidden"
      >
        {left}
      </section>

      {/* Right 50%: White Signup Panel with subtle rounded left corners */}
      <section
        aria-label="Account signup"
        className="h-full min-h-screen w-full"
      >
        {right}
      </section>
    </div>
  );
}
