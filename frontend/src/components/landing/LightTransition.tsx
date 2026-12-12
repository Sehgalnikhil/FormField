"use client";
import { useEffect, useRef } from "react";

export function LightTransition() {
  const transition = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = transition.current;
    if (!el) return;
    const enabled = matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let height = 0;
    let target = 0;
    function draw() {
      frame = 0;
      if (!el || !enabled.matches) return;
      const vh = window.innerHeight;
      const top = el.getBoundingClientRect().top;
      const progress = Math.max(0, Math.min(1, (.8 * vh - top) / (.84 * vh)));
      target = vh * (1.4 - 1.2 * progress);
      if (!height) height = target;
      height += (target - height) * .11;
      if (Math.abs(target-height)<.5) height=target;
      el.style.height=height+'px';
      if (height!==target) frame=requestAnimationFrame(draw);
    }
    function schedule() {
      if (!enabled.matches) { el?.style.removeProperty("height"); height=0; return; }
      if (!frame) frame=requestAnimationFrame(draw);
    }
    schedule();
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule);
    enabled.addEventListener("change",schedule);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);enabled.removeEventListener("change",schedule);};
  },[]);
  return <div ref={transition} className="ff-light-transition" aria-hidden="true"/>;
}
