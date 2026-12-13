"use client";

import { TrendingUp, Video, BarChart3 } from "lucide-react";
import { ProductSection } from "./ProductSection";

const FEATURES = [
  {
    title: "High Response Rate",
    desc: "Build forms people actually fill out with beautiful design and conversational logic that adapts to every response, one question at a time.",
    Icon: TrendingUp,
  },
  {
    title: "Deeper Insights",
    desc: "Get rich answers with video and audio responses, plus extra context from AI-generated follow-up questions that adapt as people complete your form.",
    Icon: Video,
  },
  {
    title: "Advanced Analytics",
    desc: "Dig into both qualitative and quantitative data with topic and sentiment analysis, respondent comparison, and form drop-off analysis.",
    Icon: BarChart3,
  },
];

export function IntelligentFormsSection() {
  return <ProductSection id="intelligent-forms" eyebrow="Intelligent forms" title="Build forms at the drop of a prompt"
    description="Describe the questions you want to ask. Formfield turns your prompt into a form you can edit, style and publish. See how a fitness studio collects its first responses."
    action="Explore forms" href="/f/fitco-lead-gen" film="forms" features={FEATURES}/>;
}
