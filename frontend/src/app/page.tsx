import "./landing.css";
import type { Metadata } from "next";
import React from "react";
import { LightTransition } from "@/components/landing/LightTransition";
import { Header } from "@/components/landing/Header";
import { ScrollProgressBar } from "@/components/landing/ScrollProgressBar";
import { HeroSection } from "@/components/landing/HeroSection";
import { IntelligentFormsSection } from "@/components/landing/IntelligentFormsSection";
import { FlowsDarkSection } from "@/components/landing/FlowsDarkSection";
import { SocialProofCarousel } from "@/components/landing/SocialProofCarousel";
import { IntegrationsMarqueeSection } from "@/components/landing/IntegrationsMarqueeSection";
import { FinalCtaSection } from "@/components/landing/FinalCtaSection";
import { FooterAndCookies } from "@/components/landing/FooterAndCookies";
import { FloatingAssistantWidget } from "@/components/landing/FloatingAssistantWidget";

export const metadata: Metadata = { title: "Formfield | Forms and automated workflows", description: "Build forms, collect responses, and explore interactive workflow demonstrations with Formfield." };

export default function LandingPage() {
  return (
    <div className="ff-home">
      <ScrollProgressBar />
      <Header />
      <main className="flex-1">
        <HeroSection />
        <LightTransition />
        <IntelligentFormsSection />
        <FlowsDarkSection />
        <SocialProofCarousel />
        <IntegrationsMarqueeSection />
        <FinalCtaSection />
      </main>
      <FooterAndCookies />
      <FloatingAssistantWidget />
    </div>
  );
}
