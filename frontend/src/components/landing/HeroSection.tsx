"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "framer-motion";
import { Pause, Play, Pencil, Send, X } from "lucide-react";
import { ShowcaseVideo } from "./ShowcaseVideo";

const products = [
  {name:"Intelligent Forms", verb:"Ask", film:"forms", description:"Build forms that adapt to every respondent and then analyze your data for rich insights."},
  {name:"Growth Flow", verb:"Act", film:"growth", description:"Convert and keep customers with automated AI segmentation and follow-ups."},
  {name:"Research Flow", verb:"Learn", film:"research", description:"Make confident business decisions fast with AI-moderated studies and automated reports."},
];
const query = "(prefers-reduced-motion: reduce)";
function watchMotion(change: () => void) {
  const media = matchMedia(query); media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HeroSection() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [allowMotion, setAllowMotion] = useState(false);
  const [editing, setEditing] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [filmActive, setFilmActive] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const touchX = useRef(0);
  const reduced = useSyncExternalStore(watchMotion, ()=>matchMedia(query).matches, ()=>true);
  const stopped = paused || (reduced && !allowMotion);
  const product = products[active];

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const rawShowcaseY = useTransform(scrollYProgress, [0, 1], [0, -28]);
  const rawShowcaseScale = useTransform(scrollYProgress, [0, 1], [1, 0.975]);
  const showcaseY = useSpring(rawShowcaseY, { stiffness: 280, damping: 32, mass: 0.5 });
  const showcaseScale = useSpring(rawShowcaseScale, { stiffness: 280, damping: 32, mass: 0.5 });

  const update = useCallback((fraction:number)=>{if(progress.current)progress.current.style.transform='scaleX('+fraction+')';},[]);
  function select(index:number, focus = false) {
    setEditing(false);
    if(index===active && video.current) video.current.currentTime=0;
    update(0);
    setActive(index);
    if(focus) strip.current?.querySelectorAll<HTMLButtonElement>('[role=tab]')[index]?.focus({preventScroll:true});
  }
  useEffect(()=>{
    const list = strip.current;
    const tab = list?.children[active] as HTMLElement | undefined;
    if (list && tab && list.scrollWidth > list.clientWidth) list.scrollTo({left:tab.offsetLeft-list.offsetLeft,behavior:reduced?"instant":"smooth"});
  },[active,reduced]);
  function togglePlay() { if(stopped){setAllowMotion(true);setPaused(false);}else setPaused(true); }
  function stopEditing() { setEditing(false); requestAnimationFrame(()=>editButton.current?.focus()); }
  return <section ref={sectionRef} className="ff-hero">
    <motion.div
      className="ff-hero-copy ff-container"
      initial={reduced ? false : "hidden"}
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.08 } },
      }}
    >
      <motion.p
        className="ff-eyebrow"
        variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } }}
      >
        AI forms &amp; automation
      </motion.p>
      <motion.h1
        className="ff-display"
        variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } }}
      >
        Your favorite forms.<br/>Now with AI automation.
      </motion.h1>
      <motion.p
        className="ff-lead"
        variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } }}
      >
        Combine AI forms and automated workflows to drive revenue growth. Run in-depth research and manage the entire customer lifecycle. All in Formfield.
      </motion.p>
      <motion.div
        variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } }}
      >
        <Link className="ff-button" href="/workspace">Get started—it’s free</Link>
      </motion.div>
    </motion.div>
    <motion.div
      className="ff-showcase ff-container"
      initial={reduced ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.22, ease: EASE }}
      style={reduced ? undefined : { y: showcaseY, scale: showcaseScale }}
    >
      <div role="tablist" aria-label="Product showcase" className="ff-tabs" ref={strip}>
        {products.map((p,i)=><button key={p.film} role="tab" id={'tab-'+p.film} aria-controls="showcase-panel" aria-selected={i===active} tabIndex={i===active?0:-1}
          onClick={()=>select(i)} onKeyDown={e=>{
            const keys:Record<string,number>={ArrowLeft:(active+2)%3,ArrowRight:(active+1)%3,Home:0,End:2};
            if(e.key in keys){e.preventDefault();select(keys[e.key],true);}
          }}>
          <span className="ff-tab-inner"><span className="ff-verb">{p.verb}</span>
          <span className="ff-tab-title">{p.name}{i>0 && <small className="ff-new">New</small>}</span>
          <span className="ff-tab-body">{p.description}</span>
          <span className="ff-progress"><span ref={i===active?progress:undefined} key={i===active?"active":"inactive"}/></span></span>
        </button>)}
      </div>
      <div id="showcase-panel" role="tabpanel" aria-labelledby={'tab-'+product.film} className="ff-panel">
        <div
          className="ff-film"
          onMouseEnter={() => setFilmActive(true)}
          onMouseLeave={() => setFilmActive(false)}
          onTouchStart={e => {
            setFilmActive(true);
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={e => {
            const delta = e.changedTouches[0].clientX - touchX.current;
            if (!editing && Math.abs(delta) > 65) select((active + (delta < 0 ? 1 : 2)) % 3);
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={product.film}
              initial={reduced ? false : { opacity: 0, scale: 0.988 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.992 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="h-full w-full"
            >
              <ShowcaseVideo
                name={product.film}
                label={product.name + " simulated product demonstration"}
                activeRef={video}
                paused={stopped || editing}
                allowMotion={allowMotion}
                onProgress={update}
                onEnd={() => select((active + 1) % 3)}
              />
            </motion.div>
          </AnimatePresence>
          <AnimatePresence>
            {(filmActive || stopped) && !editing && (
              <motion.button
                type="button"
                aria-label={stopped ? "Play video" : "Pause video"}
                aria-pressed={stopped}
                onClick={togglePlay}
                initial={reduced ? false : { opacity: 0, scale: 0.78 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.82 }}
                whileHover={reduced ? undefined : { scale: 1.08 }}
                whileTap={reduced ? undefined : { scale: 0.94 }}
                transition={{ duration: 0.22, ease: EASE }}
                className="ff-liquid-play"
              >
                {stopped ? <Play size={26} className="translate-x-0.5" /> : <Pause size={26} />}
              </motion.button>
            )}
          </AnimatePresence>
          <span className="ff-demo-label">Product demo</span>
          <div className="ff-film-actions">
            {active===0 && <button ref={editButton} onClick={()=>setEditing(true)}><Pencil size={15}/>Try a prompt</button>}
            {active===1 && <button onClick={()=>{if(video.current){video.current.currentTime=4.0;setPaused(false);setAllowMotion(true);}}}>Submit sample lead</button>}
            <button aria-label={stopped?"Play showcase":"Pause showcase"} aria-pressed={stopped} onClick={togglePlay}>{stopped?<Play size={16}/>:<Pause size={16}/>}</button>
          </div>
          {editing && <form className="ff-live-prompt" action="/workspace" onKeyDown={e=>{if(e.key==="Escape")stopEditing();}}>
            <label htmlFor="demo-prompt">Describe your form</label><textarea id="demo-prompt" autoFocus name="prompt" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Build a signup form for my fitness studio" required/>
            <div><button type="button" onClick={stopEditing} aria-label="Close prompt editor"><X size={17}/></button><button type="submit">Open workspace <Send size={16}/></button></div>
          </form>}
        </div>
        <p className="ff-mobile-description">{product.description}</p>
      </div>
    </motion.div>
  </section>;
}
