"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X, PanelsTopLeft, LayoutGrid, Wrench, Sparkles, Copy, Check, ArrowRight } from "lucide-react";
import { FormfieldLogo } from "./FormfieldLogo";
import { api } from "@/lib/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8008";

const PLATFORM_ITEMS = [
  { label: "Platform overview", desc: "What is Formfield?", href: "/workspace" },
  { label: "Formfield AI", desc: "Explore form generation", href: "/workspace" },
  { label: "Formfield MCP", desc: "Use Formfield from your AI tools", badge: "NEW", href: "/mcp" },
  { label: "Form templates", desc: "Start with a ready-made form", badge: "NEW", href: "/workspace" },
  { label: "Growth Flow", desc: "Automated workflows for GTM teams", badge: "NEW", href: "/workspace/contacts" },
  { label: "Research Flow", desc: "AI-moderated research studies", badge: "NEW", href: "/workspace" },
  { label: "Contacts & Automations", desc: "Automated workflows to grow your business", href: "/workspace/contacts" },
  { label: "Video engagement", desc: "Interactive video forms", href: "/f/fitco-lead-gen" },
  { label: "Analytics and reporting", desc: "Answers you can act on", href: "/results/form-fitco-lead-gen" },
  { label: "Integrations", desc: "Connect all your apps", href: "/workspace" },
];

const TOOLS_ITEMS = [
  { label: "Form builder", href: "/builder/form-fitco-lead-gen" },
  { label: "Survey maker", href: "/f/product-feedback" },
  { label: "Quiz maker", href: "/workspace" },
  { label: "Test maker", href: "/workspace" },
  { label: "Poll builder", href: "/workspace" },
  { label: "Application form builder", href: "/workspace" },
  { label: "Landing page builder", href: "/workspace" },
  { label: "NPS form builder", href: "/f/product-feedback" },
  { label: "Registration form builder", href: "/f/fitco-lead-gen" },
  { label: "Short form builder", href: "/workspace" },
];

const SIMPLE_MENUS: Record<
  "Solutions" | "Resources",
  { col1Title: string; col1: { label: string; desc: string; href: string }[]; col2Title: string; col2: { label: string; desc: string; href: string }[] }
> = {
  Solutions: {
    col1Title: "TEAMS",
    col1: [
      { label: "Marketing", desc: "Generate & qualify leads faster", href: "/f/fitco-lead-gen" },
      { label: "Product", desc: "Collect user feedback & prioritize", href: "/f/product-feedback" },
      { label: "Customer Success", desc: "Onboard & retain accounts", href: "/f/customer-onboarding" },
    ],
    col2Title: "USE CASES",
    col2: [
      { label: "Lead generation", desc: "Interactive multi-step forms", href: "/f/fitco-lead-gen" },
      { label: "Customer feedback", desc: "CSAT, NPS & sentiment tracking", href: "/results/form-product-feedback" },
      { label: "Event registration", desc: "Streamlined attendee RSVPs", href: "/workspace" },
    ],
  },
  Resources: {
    col1Title: "LEARN",
    col1: [
      { label: "Workspace", desc: "Open your local form workspace", href: "/workspace" },
      { label: "Form Builder", desc: "Try the 3-panel visual editor", href: "/builder/form-fitco-lead-gen" },
      { label: "Live Results", desc: "Inspect SQLite response analytics", href: "/results/form-fitco-lead-gen" },
    ],
    col2Title: "GET STARTED",
    col2: [
      { label: "Create an account", desc: "Local demo sign up", href: "/signup" },
      { label: "Browse templates", desc: "Request intake & project kickoff", href: "/workspace" },
      { label: "Try live form", desc: "Experience the respondent flow", href: "/f/fitco-lead-gen" },
    ],
  },
};

const menus = ["Platform", "Solutions", "Resources"] as const;
type MenuName = typeof menus[number];
type Entry = { label: string; desc?: string; badge?: string; href: string };

function MenuColumn({ title, entries }: { title: string; entries: Entry[] }) {
  return <div className="ff-menu-column"><h2><LayoutGrid size={15}/>{title}</h2>
    {entries.map(item => <Link href={item.href} key={item.label}>
      {item.label}{item.badge && <small className="ff-new">New</small>}
      {item.desc && <span>{item.desc}</span>}
    </Link>)}
  </div>;
}

function MenuPanel({ name }: { name: MenuName }) {
  const detail = name === "Platform" ? null : SIMPLE_MENUS[name];
  return <div className="ff-menu-panel" id={'menu-'+name}>
    <div className="ff-menu-grid">
      <MenuColumn title={detail?.col1Title ?? "Platform"} entries={detail?.col1 ?? PLATFORM_ITEMS}/>
      <MenuColumn title={detail?.col2Title ?? "Tools"} entries={detail?.col2 ?? TOOLS_ITEMS}/>
      <div className="ff-menu-column ff-menu-media">
        <h2><PanelsTopLeft size={16}/>{name === "Resources" ? "Guides" : "Templates"}</h2>
        <Link href="/workspace">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/showcase/feature-forms.jpg" alt="Example studio form with branding controls"/>Form, survey and quiz templates<span>Choose one →</span></Link>
        {name === "Platform" && <><h2><Wrench size={15}/>Research Flow</h2><Link href="#research-flow">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/showcase/feature-research.jpg" alt="Sample moderated interview"/>Explore a simulated study<span>Learn more →</span></Link></>}
      </div>
    </div>
  </div>;
}

export function Header() {
  const [announcement, setAnnouncement] = useState(true);
  const [menu, setMenu] = useState<MenuName | null>(null);
  const [mcpDrawerOpen, setMcpDrawerOpen] = useState(false);
  const [mcpCopied, setMcpCopied] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const triggers = useRef<Partial<Record<MenuName, HTMLButtonElement | null>>>({});
  function close() { setMenu(null); setMcpDrawerOpen(false); setMobile(false); }
  const mcpUrl = `${API_BASE}/api/mcp`;
  function handleCopyMcp() {
    void navigator.clipboard.writeText(mcpUrl);
    setMcpCopied(true);
    setTimeout(() => setMcpCopied(false), 2000);
  }

  useEffect(() => {
    api.warmupBackend();
  }, []);

  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 100);
    const outside = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) close(); };
    const breakpoint = matchMedia("(max-width: 991px)");
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointerdown", outside);
    breakpoint.addEventListener("change", close);
    return () => { window.removeEventListener("scroll", scroll); document.removeEventListener("pointerdown", outside); breakpoint.removeEventListener("change", close); };
  }, []);
  return <>
    {announcement && <div className="ff-announcement"><div>Explore forms, automated workflows, and Formfield MCP in your workspace. <Link href="/mcp">Try Formfield MCP</Link></div><button aria-label="Dismiss announcement" onClick={()=>setAnnouncement(false)}><X size={20}/></button></div>}
    <header ref={header} className={'ff-header'+(scrolled?' scrolled':'')+(mobile?' mobile-open':'')}
      onMouseLeave={()=>{if(!mobile)setMenu(null);}}
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close();}}
      onKeyDown={e=>{
        if(e.key==="Escape") { if(menu){triggers.current[menu]?.focus();setMenu(null);} else if(mcpDrawerOpen){setMcpDrawerOpen(false);} else {toggle.current?.focus();close();} }
      }}>
      <div className="ff-nav-inner ff-container">
        <Link href="/" aria-label="Formfield home" onMouseEnter={()=>setMenu(null)}><FormfieldLogo/></Link>
        <nav aria-label="Primary" className="ff-nav-links" onClick={e=>{if((e.target as HTMLElement).closest("a"))close();}}>
          {menus.map((name,i)=><div className="ff-menu-item" key={name}>
            <button ref={el=>{triggers.current[name]=el;}} aria-expanded={menu===name} aria-controls={menu===name?'menu-'+name:undefined}
              onMouseEnter={e=>{if(!mobile && matchMedia("(hover:hover) and (min-width:992px)").matches && e.buttons===0)setMenu(name);}}
              onClick={()=>setMenu(mobile && menu===name ? null : name)}
              onKeyDown={e=>{
                if(e.key==="ArrowDown"){e.preventDefault();setMenu(name);requestAnimationFrame(()=>document.querySelector<HTMLElement>('#menu-'+name+' a')?.focus());}
                if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();const next=menus[(i+(e.key==="ArrowRight"?1:2))%3];setMenu(next);triggers.current[next]?.focus();}
              }}>{name}<ChevronDown size={16}/></button>
            {menu===name && <MenuPanel name={name}/>}
          </div>)}
          <Link href="/#pricing" onMouseEnter={()=>setMenu(null)}>Pricing</Link>
          <button
            type="button"
            className="ff-nav-mcp"
            aria-expanded={mcpDrawerOpen}
            onMouseEnter={() => setMenu(null)}
            onClick={() => { setMenu(null); setMcpDrawerOpen((o) => !o); }}
          >
            <Sparkles size={14} className="text-[#eccffa]" />
            <span>MCP</span>
            <small className="ff-new">New</small>
          </button>
          <div className="ff-mobile-actions"><Link href="/f/contact-sales">Contact sales</Link><Link href="/signup">Log in</Link></div>
        </nav>
        <div className="ff-nav-actions" onMouseEnter={()=>{if(!mobile)setMenu(null);}}>
          <Link href="/signup" className="ff-login">Log in</Link><Link href="/f/contact-sales" className="ff-button outline sales">Contact sales</Link>
          <Link href="/signup" className="ff-button">Sign up</Link>
          <button aria-label={mobile?"Close navigation":"Open navigation"} aria-expanded={mobile} onClick={()=>{setMobile(!mobile);setMenu(null);}} className="ff-menu-toggle" ref={toggle}>{mobile?<X/>:<Menu/>}</button>
        </div>
      </div>
      {mcpDrawerOpen && (
        <div
          className="ff-menu-panel border-t border-white/10"
          role="region"
          aria-label="Formfield MCP quick connect"
        >
          <div className="ff-container py-7 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#d59ae8]">
                <Sparkles size={13} />
                <span>FORMFIELD MCP SERVER</span>
              </div>
              <h2
                className="mt-2 text-2xl sm:text-[28px] font-normal tracking-tight text-white"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Connect Claude, ChatGPT, or Cursor to Formfield
              </h2>
              <p className="mt-1.5 text-[13.5px] text-white/75">
                Create forms, analyze responses, and automate workflows directly from your AI assistant.
              </p>
            </div>

            <div className="w-full max-w-[440px] space-y-2.5">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-white/[0.06] px-3.5 py-2.5">
                <code className="truncate font-mono text-[13px] text-white">{mcpUrl}</code>
                <button
                  type="button"
                  onClick={handleCopyMcp}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    mcpCopied ? "bg-[#eccffa] text-[#2a222b]" : "bg-white text-[#191919] hover:bg-white/90"
                  }`}
                >
                  {mcpCopied ? <Check size={13} /> : <Copy size={13} />}
                  <span>{mcpCopied ? "Copied!" : "Copy"}</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-xs">
                <Link
                  href="/mcp"
                  onClick={() => setMcpDrawerOpen(false)}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#eccffa] hover:underline"
                >
                  <span>Open full Formfield MCP page</span>
                  <ArrowRight size={13} />
                </Link>
                <button
                  type="button"
                  onClick={() => setMcpDrawerOpen(false)}
                  className="text-white/60 hover:text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  </>;
}
