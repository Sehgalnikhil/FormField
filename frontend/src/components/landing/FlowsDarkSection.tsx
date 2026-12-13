"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { UserPlus, ListFilter, Mail, Lightbulb, Video, BadgeCheck } from "lucide-react";
import { ProductSection } from "./ProductSection";

const GROWTH_FEATURES = [
  {
    title: "Instant Lead Capture",
    desc: "Close deals directly in your forms. Capture e-signatures, schedule meetings with Google Calendar and Calendly, and accept payments with Stripe and Paypal.",
    Icon: UserPlus,
  },
  {
    title: "Data Enrichment",
    desc: "Enrich data to complete customer profiles, with industry-leading match rates of up to 92% for B2B companies and 71% for B2C companies.",
    Icon: ListFilter,
  },
  {
    title: "Customer Engagement",
    desc: "Follow up instantly across email, SMS, and your favorite tools. Trigger personalized workflows from any form submission or contact update.",
    Icon: Mail,
  },
];

const RESEARCH_FEATURES = [
  {
    title: "Fast Insights",
    desc: "Get insights in hours, not weeks. AI handles recruiting, moderating, and synthesizing research studies from start to finish, so you uncover deep insights at light speed.",
    Icon: Lightbulb,
  },
  {
    title: "Qualitative & Quantitative",
    desc: "Run AI-moderated text, video, and voice interviews at survey scale and in one platform. Capture tone, hesitation, and the reasoning behind every answer.",
    Icon: Video,
  },
  {
    title: "Verified Panel Recruitment",
    desc: "Get the best possible insights. Use 400+ targeting criteria to reach the right audience, with built-in incentive management so you need fewer tools.",
    Icon: BadgeCheck,
  },
];

export function FlowsDarkSection() {
  const introRef = useRef<HTMLElement>(null);
  const streakRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress: introProgress } = useScroll({
    target: introRef,
    offset: ["start end", "end start"],
  });
  const introY = useTransform(introProgress, [0, 1], [18, -18]);

  const { scrollYProgress: streakProgress } = useScroll({
    target: streakRef,
    offset: ["start end", "end start"],
  });
  const streakOpacity = useTransform(streakProgress, [0, 0.5, 1], [0.45, 1, 0.55]);

  return (
    <>
      <section ref={introRef} className="ff-flow-intro">
        <motion.h2
          initial={reduced ? false : { opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={reduced ? undefined : { y: introY }}
        >
          When the form ends,<br />the flow begins...
        </motion.h2>
      </section>
      <ProductSection
        id="growth-flow"
        eyebrow="Growth Flow"
        title="Be proactive with customer data"
        description="Follow a new lead from their first signup to a personalized message. This Growth Flow demo shows how enrichment, segments and follow-ups fit together."
        href="/workspace/contacts"
        action="Explore Growth Flow"
        film="growth"
        features={GROWTH_FEATURES}
      />
      <div ref={streakRef} className="ff-light-streak" aria-hidden="true">
        <motion.div
          className="ff-light-streak-glow"
          style={reduced ? undefined : { opacity: streakOpacity }}
        />
      </div>
      <ProductSection
        id="research-flow"
        eyebrow="Research Flow"
        title="Run fast research, moderated by AI"
        description="Explore a simulated study from interview to final report. Research Flow brings participant responses, sentiment and question analysis together in one place."
        href="/workspace"
        action="Explore Research Flow"
        film="research"
        features={RESEARCH_FEATURES}
      />
    </>
  );
}
