"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  Layers,
  Lock,
  Play,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { Header } from "@/components/landing/Header";
import { FooterAndCookies } from "@/components/landing/FooterAndCookies";
import { FloatingAssistantWidget } from "@/components/landing/FloatingAssistantWidget";
import { FormfieldLogo } from "@/components/landing/FormfieldLogo";
import { ScrollProgressBar } from "@/components/landing/ScrollProgressBar";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8008";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_240 = { stiffness: 260, damping: 28, mass: 0.6 };

const USE_CASES = [
  {
    id: "create",
    badge: "CREATE FORMS",
    quote: "“Create a lead-gen form for our webinar and send every response to #marketing”",
    previewTitle: "Created: Webinar Lead-Gen Form",
    latency: "142ms",
    previewSteps: [
      "Generated 5 conversational questions (Name, Email, Role, Company Size, Topic)",
      "Added logic jump for enterprise leads (>500 seats)",
      "Connected webhook -> #marketing Slack channel",
    ],
  },
  {
    id: "analyze",
    badge: "ANALYZE RESPONSES",
    quote: "“Summarize the top themes from last month’s user research survey”",
    previewTitle: "Formfield AI Research Synthesis (128 responses)",
    latency: "184ms",
    previewSteps: [
      "Top theme #1 (64%): Mobile one-question flow boosted finish rate",
      "Top theme #2 (23%): Requested Slack & HubSpot instant alerts",
      "NPS Score: +64 (89% promoters)",
    ],
  },
  {
    id: "contacts",
    badge: "MANAGE CONTACTS",
    quote: "“Create a new contact every time someone fills out the Contact Sales form.”",
    previewTitle: "Contacts Sync Active",
    latency: "98ms",
    previewSteps: [
      "Mapped email, full_name, and company fields",
      "Auto-tagged qualified leads as 'Sales Inbound'",
      "Synced 14 new contacts to Workspace directory",
    ],
  },
  {
    id: "automate",
    badge: "AUTOMATE WORKFLOWS",
    quote: "“Build an onboarding checklist and send me a weekly completion digest”",
    previewTitle: "Onboarding Automation Published",
    latency: "116ms",
    previewSteps: [
      "Built 6-step onboarding check-in with Statement & Rating blocks",
      "Configured webhook trigger on response completion",
      "Scheduled weekly digest summary",
    ],
  },
] as const;

const PROMPT_CARDS = [
  {
    badge: "CREATE FORMS",
    quote: "“Build a form that collects RSVPs for our upcoming webinar.”",
  },
  {
    badge: "ANALYZE RESPONSES",
    quote: "“Create a 10-slide presentation that summarizes the key findings of my customer feedback survey.”",
  },
  {
    badge: "AUTOMATE WORKFLOWS",
    quote: "“Send a follow-up email to every customer who fills out our Contact Sales form.”",
  },
  {
    badge: "MANAGE CONTACTS",
    quote: "“Add everyone who completed our event survey to the newsletter contact list.”",
  },
  {
    badge: "CREATE FORMS",
    quote: "“Turn our NPS survey into a quiz with branching logic.”",
  },
  {
    badge: "ANALYZE RESPONSES",
    quote: "“Flag negative responses from this week and draft a reply to each one.”",
  },
];

const CONNECT_TABS = {
  claude: {
    label: "Claude",
    cta: "Connect to Claude",
    steps: [
      { title: "Open Connectors", desc: "In Claude, go to Customize → Connectors." },
      { title: "Add Formfield", desc: "Find Formfield in the connector directory and click Connect." },
      { title: "Approve and ask", desc: "Log in with Formfield to approve access and start prompting." },
    ],
  },
  chatgpt: {
    label: "ChatGPT",
    cta: "Connect to ChatGPT",
    steps: [
      { title: "Open Plugins", desc: "Go to Plugins on the left sidebar menu." },
      { title: "Add Formfield", desc: "Find Formfield in the plugins directory and click install." },
      { title: "Approve and ask", desc: "Log in with Formfield to approve access and start prompting." },
    ],
  },
  other: {
    label: "Other",
    cta: "Open Workspace",
    steps: [
      { title: "Open Connectors", desc: "Go to Connectors in your AI tool, and add a custom connector." },
      { title: "Add Formfield", desc: "Copy and paste the URL below into the MCP server field, then click save." },
      { title: "Approve and ask", desc: "Log in with Formfield to approve access and start prompting." },
    ],
  },
} as const;

const FAQS = [
  {
    q: "What is Model Context Protocol (MCP)?",
    a: "Model Context Protocol (MCP) is an open standard that lets AI assistants like Claude, ChatGPT, and Cursor securely connect to external tools and data sources like Formfield without custom glue code.",
  },
  {
    q: "How do I connect Claude to Formfield?",
    a: "Open Claude → Customize → Connectors, select Formfield (or paste the remote MCP URL under Custom Connector), approve workspace access, and start creating or analyzing forms right from chat.",
  },
  {
    q: "Is Formfield's MCP server an AI form builder?",
    a: "Yes — it lets any MCP-compatible AI tool create new forms, add questions and logic jumps, fetch response stats, and manage contacts directly in your Formfield workspace.",
  },
  {
    q: "Is Formfield MCP secure? Who can access my data?",
    a: "You stay in full control of permissions: grant read-only access for analytics or require approval for write/delete actions, and revoke access anytime.",
  },
];

function TiltSurface({
  children,
  className = "",
  intensity = 7,
  glowColor = "rgba(236, 207, 250, 0.16)",
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
  glowColor?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const px = useMotionValue(50);
  const py = useMotionValue(50);

  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [intensity, -intensity]), SPRING_240);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-intensity, intensity]), SPRING_240);
  const sheen = useMotionTemplate`radial-gradient(420px circle at ${px}% ${py}%, ${glowColor}, transparent 65%)`;

  if (reduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div style={{ perspective: 1300 }} className={className}>
      <motion.div
        ref={ref}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        onMouseMove={(e) => {
          const rect = ref.current?.getBoundingClientRect();
          if (!rect) return;
          const nx = (e.clientX - rect.left) / rect.width;
          const ny = (e.clientY - rect.top) / rect.height;
          mx.set(nx - 0.5);
          my.set(ny - 0.5);
          px.set(nx * 100);
          py.set(ny * 100);
        }}
        onMouseLeave={() => {
          mx.set(0);
          my.set(0);
          px.set(50);
          py.set(50);
        }}
        className="relative h-full w-full will-change-transform"
      >
        {children}
        <motion.div
          aria-hidden="true"
          style={{ background: sheen }}
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
        />
      </motion.div>
    </div>
  );
}

export function McpLandingPage() {
  const [activeUseCase, setActiveUseCase] = useState(0);
  const [connectTab, setConnectTab] = useState<"claude" | "chatgpt" | "other">("claude");
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mcpTestLoading, setMcpTestLoading] = useState(false);
  const [mcpTestOutput, setMcpTestOutput] = useState<string | null>(null);
  const [mcpTestMethod, setMcpTestMethod] = useState<"tools/list" | "list_forms" | "list_contacts">(
    "tools/list",
  );

  const reduced = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const whatIsRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef<HTMLElement>(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroCardY = useSpring(useTransform(heroScroll, [0, 1], [0, -34]), SPRING_240);
  const heroCardRotate = useSpring(useTransform(heroScroll, [0, 1], [0, -2.5]), SPRING_240);

  const { scrollYProgress: hubScroll } = useScroll({
    target: whatIsRef,
    offset: ["start end", "end start"],
  });
  const hubY = useSpring(useTransform(hubScroll, [0, 1], [26, -26]), SPRING_240);

  const { scrollYProgress: stageScroll } = useScroll({
    target: stageRef,
    offset: ["start end", "end start"],
  });
  const stageY = useSpring(useTransform(stageScroll, [0, 1], [20, -20]), SPRING_240);

  const { scrollYProgress: closingScroll } = useScroll({
    target: closingRef,
    offset: ["start end", "end end"],
  });
  const closingScale = useTransform(closingScroll, [0, 1], [0.96, 1]);
  const closingOpacity = useTransform(closingScroll, [0, 0.7, 1], [0.35, 1, 1]);

  const mcpUrl = `${API_BASE}/api/mcp`;

  const handleCopyUrl = () => {
    void navigator.clipboard.writeText(mcpUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const jumpToConnect = (tab: "claude" | "chatgpt") => {
    setConnectTab(tab);
    const el = document.getElementById("how-to-connect");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const runLiveMcpTest = async (action: "tools/list" | "list_forms" | "list_contacts") => {
    setMcpTestMethod(action);
    setMcpTestLoading(true);
    try {
      const body =
        action === "tools/list"
          ? { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }
          : {
              jsonrpc: "2.0",
              id: action === "list_forms" ? 2 : 3,
              method: "tools/call",
              params: { name: action, arguments: {} },
            };
      const res = await fetch(mcpUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      setMcpTestOutput(JSON.stringify(json, null, 2));
    } catch (err) {
      setMcpTestOutput(
        JSON.stringify(
          { error: err instanceof Error ? err.message : "Failed to reach MCP server" },
          null,
          2,
        ),
      );
    } finally {
      setMcpTestLoading(false);
    }
  };

  const currentCase = USE_CASES[activeUseCase];
  const currentSteps = CONNECT_TABS[connectTab];

  return (
    <div className="ff-home min-h-screen bg-[#faf9fb] text-[#2a222b]">
      <ScrollProgressBar />
      <Header />

      {/* 1. Split Hero (#2a222b) with 3D Layered Depth */}
      <section ref={heroRef} className="grid min-h-[640px] overflow-hidden bg-[#2a222b] text-white lg:grid-cols-2">
        {/* Left 3D Media Panel */}
        <div
          className="relative flex items-center justify-center overflow-hidden p-8 sm:p-12"
          style={{
            background:
              "radial-gradient(circle at 22% 18%, #b96dd5 0%, #6b3b7d 45%, #2a222b 100%)",
          }}
        >
          {/* Ambient 240Hz GPU orbs */}
          {!reduced && (
            <>
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, -14, 0], x: [0, 8, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute -left-10 top-10 h-56 w-56 rounded-full bg-[#eccffa]/20 blur-3xl will-change-transform"
              />
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, 14, 0], x: [0, -10, 0] }}
                transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute -bottom-12 right-4 h-64 w-64 rounded-full bg-[#b96dd5]/25 blur-3xl will-change-transform"
              />
            </>
          )}

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, ease: EASE }}
            style={reduced ? undefined : { y: heroCardY, rotateZ: heroCardRotate }}
            className="w-full max-w-md"
          >
            <TiltSurface intensity={9} className="rounded-2xl">
              <div
                style={{ transformStyle: "preserve-3d" }}
                className="relative rounded-2xl border border-white/25 bg-black/40 p-6 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.65)] backdrop-blur-xl"
              >
                <div
                  style={{ transform: "translateZ(20px)" }}
                  className="flex items-center justify-between text-xs font-medium text-purple-200"
                >
                  <span className="flex items-center gap-2">
                    <Bot className="h-4 w-4" />
                    Your AI assistant · Connected to Formfield MCP
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Live
                  </span>
                </div>

                <div
                  style={{ transform: "translateZ(30px)" }}
                  className="mt-4 rounded-xl border border-white/15 bg-white/10 p-3.5 text-sm leading-relaxed text-white shadow-inner"
                >
                  “Create a 3-slide presentation summarizing the top customer feedback trends from our Q4 survey.”
                </div>

                <div
                  style={{ transform: "translateZ(42px)" }}
                  className="mt-4 flex items-center justify-between rounded-xl border border-white/20 bg-white/95 p-3.5 text-[#191919] shadow-xl"
                >
                  <div>
                    <div className="text-xs font-bold">Key Feedback Trends</div>
                    <div className="text-[11px] text-[#6f6f6f]">
                      Presentation · PPTX · 128 responses
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#2a222b] px-2.5 py-1 text-[11px] font-semibold text-white">
                    Ready
                  </span>
                </div>

                <div
                  style={{ transform: "translateZ(26px)" }}
                  className="mt-4 flex items-center justify-between text-[11px] text-white/65"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-[#eccffa]" />
                    JSON-RPC 2.0 · Streamable HTTP
                  </span>
                  <span>6 tools active</span>
                </div>
              </div>
            </TiltSurface>
          </motion.div>
        </div>

        {/* Right Content Panel */}
        <motion.div
          className="flex flex-col justify-center px-6 py-16 sm:px-14 lg:px-20 lg:py-24"
          initial={reduced ? false : "hidden"}
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.08 } },
          }}
        >
          <motion.span
            variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } }}
            className="text-xs font-semibold uppercase tracking-[0.06em] text-[#c98fe6]"
          >
            FORMFIELD MCP SERVER
          </motion.span>
          <motion.h1
            variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } }}
            className="mt-4 text-4xl font-normal leading-[1.06] tracking-tight text-white sm:text-6xl"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Connect the AI tools you already use to Formfield’s MCP
          </motion.h1>
          <motion.p
            variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } }}
            className="mt-5 text-lg leading-relaxed text-white/85"
          >
            Connect Claude, ChatGPT, or any MCP-ready assistant to your Formfield workspace. Create forms, analyze responses, and automate workflows directly from chat.
          </motion.p>
          <motion.div
            variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <a
              href="#how-to-connect"
              className="inline-flex items-center gap-2 rounded-[10px] bg-white px-6 py-3.5 text-sm font-semibold text-[#191919] transition-all hover:rounded-2xl hover:bg-white/95"
            >
              Connect now
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#what-you-can-do"
              className="inline-flex items-center gap-2 rounded-[10px] border border-white/25 px-5 py-3.5 text-sm font-semibold text-white transition-all hover:rounded-2xl hover:bg-white/10"
            >
              Explore capabilities
            </a>
          </motion.div>
        </motion.div>
      </section>

      {/* 2. What Is MCP 50/50 Light Section */}
      <section ref={whatIsRef} id="what-is-mcp" className="bg-white py-20 text-[#2a222b]">
        <div className="mx-auto grid max-w-[1216px] items-center gap-12 px-6 lg:grid-cols-2 lg:px-10">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9454ab]">
              WHAT IS THE FORMFIELD MCP SERVER?
            </span>
            <h2
              className="mt-3 text-4xl font-normal tracking-tight sm:text-5xl"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Act in Formfield from an AI chat
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#655d67]">
              Model Context Protocol (MCP) is the open standard connecting Claude, ChatGPT, and other AI tools directly to your Formfield workspace—so you can build forms, analyze responses, manage contacts, and trigger webhooks without leaving chat.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => jumpToConnect("claude")}
                className="rounded-[10px] bg-[#191919] px-5 py-3 text-sm font-semibold text-white transition-all hover:rounded-2xl"
              >
                Connect to Claude
              </button>
              <button
                type="button"
                onClick={() => jumpToConnect("chatgpt")}
                className="rounded-[10px] border border-[#2a222b]/25 px-5 py-3 text-sm font-semibold text-[#2a222b] transition-all hover:rounded-2xl hover:bg-[#faf9fb]"
              >
                Connect to ChatGPT
              </button>
            </div>
          </motion.div>

          <motion.div style={reduced ? undefined : { y: hubY }}>
            <TiltSurface intensity={8} glowColor="rgba(255, 255, 255, 0.35)" className="rounded-[24px]">
              <div
                className="flex min-h-[400px] flex-col items-center justify-center rounded-[24px] p-8 text-center shadow-[0_28px_70px_-24px_rgba(148,84,171,0.45)]"
                style={{
                  background:
                    "linear-gradient(120deg, #b96dd5 0%, #d9a9ec 55%, #eccffa 100%)",
                  transformStyle: "preserve-3d",
                }}
              >
                <div
                  style={{ transform: "translateZ(28px)" }}
                  className="flex flex-wrap items-center justify-center gap-4"
                >
                  <div className="flex h-16 items-center justify-center rounded-2xl bg-white px-4 shadow-lg">
                    <FormfieldLogo darkText />
                  </div>
                  <motion.span
                    animate={reduced ? undefined : { scale: [1, 1.15, 1] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                    className="text-xl font-bold text-[#2a222b]"
                  >
                    ↔
                  </motion.span>
                  <div className="flex gap-2.5">
                    {["Claude", "ChatGPT", "Cursor"].map((client) => (
                      <span
                        key={client}
                        className="rounded-xl border border-white/60 bg-white/90 px-3.5 py-2.5 text-xs font-bold text-[#2a222b] shadow-md"
                      >
                        {client}
                      </span>
                    ))}
                  </div>
                </div>
                <p
                  style={{ transform: "translateZ(18px)" }}
                  className="mt-6 max-w-xs text-sm font-medium text-[#2a222b]/85"
                >
                  One remote MCP connection powers every AI client in your stack.
                </p>
              </div>
            </TiltSurface>
          </motion.div>
        </div>
      </section>

      {/* 3. Interactive Use-Case Showcase (#what-you-can-do) */}
      <section id="what-you-can-do" className="bg-[#2a222b] py-24 text-white">
        <div className="mx-auto max-w-[1216px] px-6 lg:px-10">
          <motion.div
            className="mx-auto max-w-[820px] text-center"
            initial={reduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#c98fe6]">
              WHAT YOU CAN DO WITH AN MCP INTEGRATION
            </span>
            <h2
              className="mt-3 text-4xl font-normal tracking-tight sm:text-5xl"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Don&apos;t just ask. Take action.
            </h2>
            <p className="mt-4 text-base text-white/75">
              Formfield MCP extends the power of Formfield to Claude, ChatGPT, and other AI tools, letting you create, analyze, and automate like never before.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-6 lg:grid-cols-12">
            {/* 4 Vertical Tabs */}
            <div className="space-y-4 lg:col-span-5">
              {USE_CASES.map((uc, idx) => {
                const active = activeUseCase === idx;
                return (
                  <motion.button
                    key={uc.id}
                    type="button"
                    whileHover={reduced ? undefined : { x: 4 }}
                    whileTap={reduced ? undefined : { scale: 0.99 }}
                    transition={{ type: "spring", ...SPRING_240 }}
                    onClick={() => setActiveUseCase(idx)}
                    style={
                      active
                        ? {
                            background:
                              "radial-gradient(circle at 12% 20%, rgba(185,109,213,0.24), rgba(255,255,255,0.03) 65%)",
                          }
                        : undefined
                    }
                    className={`w-full rounded-2xl border p-6 text-left transition-colors ${
                      active
                        ? "border-white/35 shadow-[0_12px_36px_-12px_rgba(185,109,213,0.35)]"
                        : "border-white/12 bg-white/[0.04] hover:border-white/25"
                    }`}
                  >
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                        active ? "bg-[#b96dd5] text-white" : "bg-white/15 text-white/80"
                      }`}
                    >
                      {uc.badge}
                    </span>
                    <p
                      className={`mt-3 text-base leading-snug ${
                        active ? "text-white" : "text-white/65"
                      }`}
                    >
                      {uc.quote}
                    </p>
                  </motion.button>
                );
              })}
            </div>

            {/* Right 3D Gradient Stage */}
            <motion.div
              ref={stageRef}
              style={reduced ? undefined : { y: stageY }}
              className="lg:col-span-7"
            >
              <TiltSurface intensity={6} className="h-full rounded-[20px]">
                <div
                  className="flex min-h-[420px] h-full flex-col justify-center rounded-[20px] p-8 sm:p-10 shadow-2xl"
                  style={{
                    background:
                      "linear-gradient(135deg, #b95fd9 0%, #4d2a52 55%, #2a1f2c 100%)",
                    transformStyle: "preserve-3d",
                  }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentCase.id}
                      initial={reduced ? false : { opacity: 0, y: 14, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0, y: -12, scale: 0.98 }}
                      transition={{ duration: 0.24, ease: EASE }}
                      style={{ transform: "translateZ(26px)" }}
                      className="rounded-2xl border border-white/20 bg-[#1c1520]/90 p-6 shadow-2xl backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#eccffa]">
                        <span className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4" />
                          {currentCase.previewTitle}
                        </span>
                        <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white/75">
                          {currentCase.latency}
                        </span>
                      </div>
                      <div className="mt-5 space-y-3">
                        {currentCase.previewSteps.map((step, sIdx) => (
                          <motion.div
                            key={step}
                            initial={reduced ? false : { opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.24, delay: sIdx * 0.06, ease: EASE }}
                            className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.05] p-3 text-sm text-white/90"
                          >
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            <span>{step}</span>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </TiltSurface>
            </motion.div>
          </div>

          <div className="mt-10 text-center">
            <a
              href="#how-to-connect"
              className="inline-flex items-center gap-2 rounded-[10px] bg-white px-6 py-3.5 text-sm font-semibold text-[#191919] transition-all hover:rounded-2xl"
            >
              Connect now
            </a>
          </div>
        </div>
      </section>

      {/* 4. Do Even More Prompt Carousel */}
      <section className="border-t border-white/10 bg-[#2a222b] py-20 text-white">
        <div className="mx-auto max-w-[1328px] px-6">
          <motion.h2
            initial={reduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="text-center text-3xl font-normal tracking-tight sm:text-4xl"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Do even more with the Formfield MCP
          </motion.h2>
          <div className="mt-10 flex gap-5 overflow-x-auto pb-4">
            {PROMPT_CARDS.map((card, i) => (
              <motion.div
                key={i}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: i * 0.05, ease: EASE }}
                whileHover={reduced ? undefined : { y: -4 }}
                style={{
                  background:
                    "radial-gradient(circle at 10% 10%, rgba(185,109,213,0.18), rgba(255,255,255,0.03) 65%)",
                }}
                className="w-[360px] shrink-0 rounded-2xl border border-white/15 p-6 will-change-transform"
              >
                <span className="inline-block rounded-full bg-[#b96dd5] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  {card.badge}
                </span>
                <p className="mt-4 text-sm leading-relaxed text-white/90">{card.quote}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Quick to Connect 3-Column Light Section */}
      <section className="bg-[#faf9fb] py-24 text-[#2a222b]">
        <div className="mx-auto max-w-[1216px] px-6 lg:px-10">
          <motion.h2
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="text-center text-4xl font-normal tracking-tight sm:text-5xl"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Quick to connect, powerful to use
          </motion.h2>
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {[
              {
                icon: Zap,
                eyebrow: "NO TECH SKILLS NEEDED",
                title: "Set up in seconds",
                desc: "Search in Claude/ChatGPT directories, or paste the MCP URL in other AI tools.",
              },
              {
                icon: Lock,
                eyebrow: "YOU CONTROL ACCESS",
                title: "Choose what’s allowed",
                desc: "Grant read-only access or allow AI to make changes per task.",
              },
              {
                icon: Terminal,
                eyebrow: "WORK WITH YOUR CONTEXT",
                title: "Go from chat to action",
                desc: "Use existing memory, skills, and instructions in your AI tools.",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.48, delay: idx * 0.08, ease: EASE }}
                >
                  <TiltSurface intensity={5} glowColor="rgba(185, 109, 213, 0.14)" className="h-full rounded-2xl">
                    <div className="h-full rounded-2xl border border-[#e5e1e5] bg-white p-7 shadow-sm transition-shadow hover:shadow-md">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f7edfc] text-[#9454ab]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-[#9454ab]">
                        {item.eyebrow}
                      </div>
                      <h3 className="mt-2 text-xl font-semibold">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#655d67]">{item.desc}</p>
                    </div>
                  </TiltSurface>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Interactive Setup Guide & Live MCP Playground (#how-to-connect) */}
      <section id="how-to-connect" className="scroll-mt-20 bg-[#2a222b] py-24 text-white">
        <div className="mx-auto max-w-[1216px] px-6 lg:px-10">
          <motion.div
            className="text-center"
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#c98fe6]">
              HOW TO CONNECT TO THE REMOTE MCP SERVER
            </span>
            <h2
              className="mt-3 text-4xl font-normal tracking-tight sm:text-5xl"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Set up in seconds. No code required.
            </h2>
            <p className="mt-3 text-base text-white/75">
              Choose your preferred AI tool and we’ll show you how to get started.
            </p>

            {/* Pill Tab Switcher */}
            <div className="mx-auto mt-8 inline-flex rounded-full bg-white/10 p-1.5">
              {(["claude", "chatgpt", "other"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setConnectTab(key)}
                  className={`rounded-full px-6 py-2 text-xs font-semibold transition-colors ${
                    connectTab === key
                      ? "bg-white text-[#2a222b]"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  {CONNECT_TABS[key].label}
                </button>
              ))}
            </div>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div
              key={connectTab}
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="mt-10 grid gap-6 md:grid-cols-3"
            >
              {currentSteps.steps.map((step, i) => (
                <div
                  key={step.title}
                  style={{
                    background:
                      "radial-gradient(circle at 90% 10%, rgba(185,109,213,0.22), rgba(255,255,255,0.03) 65%)",
                  }}
                  className="rounded-[20px] border border-white/15 p-6"
                >
                  <span className="text-xs font-semibold text-[#c98fe6]">STEP {i + 1}</span>
                  <h3
                    className="mt-2 text-2xl font-normal"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{step.desc}</p>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>

          {/* Copyable MCP Server URL Box + Live MCP Tester */}
          <div className="mx-auto mt-10 max-w-[720px] text-center">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
              YOUR MCP SERVER URL
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-white/[0.08] px-4 py-3">
              <code className="truncate font-mono text-sm text-white">{mcpUrl}</code>
              <button
                type="button"
                onClick={handleCopyUrl}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  copied ? "bg-[#eccffa] text-[#2a222b]" : "bg-white text-[#191919]"
                }`}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <p className="mt-3 text-xs text-white/60">
              Live JSON-RPC 2.0 MCP endpoint backed by your Formfield FastAPI + SQLite workspace.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={mcpTestLoading}
                onClick={() => runLiveMcpTest("tools/list")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 text-[#eccffa]" />
                {mcpTestLoading && mcpTestMethod === "tools/list"
                  ? "Running..."
                  : "Test tools/list"}
              </button>
              <button
                type="button"
                disabled={mcpTestLoading}
                onClick={() => runLiveMcpTest("list_forms")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-50"
              >
                <Layers className="h-3.5 w-3.5 text-emerald-300" />
                {mcpTestLoading && mcpTestMethod === "list_forms"
                  ? "Running..."
                  : "Call list_forms"}
              </button>
              <button
                type="button"
                disabled={mcpTestLoading}
                onClick={() => runLiveMcpTest("list_contacts")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 text-sky-300" />
                {mcpTestLoading && mcpTestMethod === "list_contacts"
                  ? "Running..."
                  : "Call list_contacts"}
              </button>
            </div>

            {mcpTestOutput && (
              <motion.pre
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE }}
                className="mt-4 max-h-64 overflow-auto rounded-xl border border-white/15 bg-[#18121a] p-4 text-left font-mono text-xs text-emerald-200"
              >
                {mcpTestOutput}
              </motion.pre>
            )}
          </div>
        </div>
      </section>

      {/* 7. FAQs Accordion */}
      <section className="bg-white py-24 text-[#2a222b]">
        <div className="mx-auto max-w-3xl px-6">
          <motion.h2
            initial={reduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="text-center text-4xl font-normal tracking-tight"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Formfield MCP FAQs
          </motion.h2>
          <div className="mt-10 divide-y divide-[#e5e1e5] border-y border-[#e5e1e5]">
            {FAQS.map((faq, i) => {
              const open = openFaq === i;
              return (
                <div key={faq.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="flex w-full items-center justify-between text-left text-base font-semibold"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.p
                        initial={reduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reduced ? undefined : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: EASE }}
                        className="overflow-hidden pt-3 text-sm leading-relaxed text-[#655d67]"
                      >
                        {faq.a}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Bottom CTA & Footer */}
      <section ref={closingRef} className="bg-[#faf9fb] py-20 text-center text-[#2a222b]">
        <motion.div
          className="mx-auto max-w-2xl px-6"
          style={reduced ? undefined : { scale: closingScale, opacity: closingOpacity }}
        >
          <h2
            className="text-4xl font-normal tracking-tight sm:text-5xl"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Formfield has entered the (AI) chat
          </h2>
          <p className="mt-3 text-base text-[#655d67]">
            Connect your favorite AI assistant and start building forms in seconds.
          </p>
          <div className="mt-7 flex justify-center gap-3">
            <a
              href="#how-to-connect"
              className="rounded-[10px] bg-[#191919] px-6 py-3 text-sm font-semibold text-white transition-all hover:rounded-2xl"
            >
              Connect now
            </a>
            <Link
              href="/workspace"
              className="rounded-[10px] border border-[#2a222b]/25 bg-white px-6 py-3 text-sm font-semibold text-[#2a222b] transition-all hover:rounded-2xl"
            >
              Open Workspace
            </Link>
          </div>
        </motion.div>
      </section>

      <FooterAndCookies />
      <FloatingAssistantWidget />
    </div>
  );
}
