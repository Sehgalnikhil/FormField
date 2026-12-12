"use client";

import React, { useRef, type ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
}

export function TiltCard({ children, className = "" }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const px = useMotionValue(50);
  const py = useMotionValue(50);

  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [4.5, -4.5]), {
    stiffness: 165,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-5.5, 5.5]), {
    stiffness: 165,
    damping: 26,
  });

  const sheen = useMotionTemplate`radial-gradient(460px circle at ${px}% ${py}%, rgba(255, 255, 255, 0.14), transparent 65%)`;

  if (reduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div style={{ perspective: 1400 }} className={className}>
      <motion.div
        ref={ref}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        onMouseMove={(e) => {
          const rect = ref.current?.getBoundingClientRect();
          if (!rect) return;
          const nx = (e.clientX - rect.left) / rect.width;
          const ny = (e.clientY - rect.top) / rect.height;
          x.set(nx - 0.5);
          y.set(ny - 0.5);
          px.set(nx * 100);
          py.set(ny * 100);
        }}
        onMouseLeave={() => {
          x.set(0);
          y.set(0);
          px.set(50);
          py.set(50);
        }}
        className="relative h-full w-full will-change-transform"
      >
        {children}
        <motion.div
          aria-hidden="true"
          style={{ background: sheen }}
          className="pointer-events-none absolute inset-0 z-20 rounded-[16px]"
        />
      </motion.div>
    </div>
  );
}
