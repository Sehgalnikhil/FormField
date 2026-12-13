"use client";
import { LandingDialog } from "./LandingDialog";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ShowcaseVideo } from "./ShowcaseVideo";
import { X, Check } from "lucide-react";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    desc: "Build interactive forms and collect real responses.",
    features: ["Unlimited forms", "Question logic & themes", "Live response dashboard"],
  },
  {
    name: "Plus",
    price: "$25/mo",
    desc: "Custom branding and higher monthly response limits.",
    features: ["Remove branding", "Custom redirect URLs", "File upload fields"],
  },
  {
    name: "Business",
    price: "$83/mo",
    desc: "AI insights, drop-off analytics, and priority support.",
    features: ["AI response summaries", "Conversion tracking", "Team workspaces"],
  },
];

export function FinalCtaSection() {
  const [plansOpen, setPlansOpen] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end end"],
  });
  const rawCopyY = useTransform(scrollYProgress, [0, 1], [24, 0]);
  const rawCopyOpacity = useTransform(scrollYProgress, [0, 0.65, 1], [0.25, 1, 1]);
  const copyY = useSpring(rawCopyY, { stiffness: 280, damping: 32, mass: 0.5 });
  const copyOpacity = useSpring(rawCopyOpacity, { stiffness: 280, damping: 32, mass: 0.5 });

  return (
    <section ref={sectionRef} id="pricing" className="ff-closing">
      <div className="ff-closing-film" aria-hidden="true"><ShowcaseVideo name="closing" label="Atmospheric light" showSoundToggle={false}/></div>
      <motion.div
        className="ff-closing-copy"
        style={reduced ? undefined : { y: copyY, opacity: copyOpacity }}
      ><h2 className="ff-display">AI forms and automation.<br/>All in Formfield.</h2>
        <Link href="/workspace" className="ff-button">Get started—it’s free</Link>
        <button className="ff-plans" onClick={()=>setPlansOpen(true)}>Compare demo plans</button>
      </motion.div>
      {plansOpen && (
        <LandingDialog label="plans-modal-title" dismiss={()=>setPlansOpen(false)}>
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8 text-[#2A222B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 pb-4">
              <div>
                <h3
                  id="plans-modal-title"
                  className="font-display-serif text-[28px]"
                >
                  Compare Plans
                </h3>
                <p className="text-[13px] text-[#5E5460]">
                  Independent educational clone — all local workspace features
                  are free to use.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlansOpen(false)}
                aria-label="Close plans comparison"
                className="rounded-lg p-1.5 text-[#5E5460] hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className="rounded-xl border border-black/10 bg-[#FAF9FB] p-5 flex flex-col justify-between"
                >
                  <div>
                    <h4 className="text-[18px] font-semibold">{plan.name}</h4>
                    <p className="mt-1 font-display-serif text-[32px]">
                      {plan.price}
                    </p>
                    <p className="mt-2 text-[13px] text-[#5E5460]">
                      {plan.desc}
                    </p>
                    <ul className="mt-4 space-y-2 text-[13px]">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-[#8F43EE] shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href="/workspace"
                    className="mt-6 block w-full rounded-lg bg-[#2A222B] py-2.5 text-center text-[13px] font-medium text-white hover:bg-[#3A2F3B]"
                  >
                    Open Workspace
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </LandingDialog>
      )}
    </section>
  );
}
