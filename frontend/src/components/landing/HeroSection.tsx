"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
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

export function HeroSection() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [allowMotion, setAllowMotion] = useState(false);
  const [editing, setEditing] = useState(false);
  const [prompt, setPrompt] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const touchX = useRef(0);
  const reduced = useSyncExternalStore(watchMotion, ()=>matchMedia(query).matches, ()=>true);
  const stopped = paused || (reduced && !allowMotion);
  const product = products[active];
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
  return <section className="ff-hero">
    <motion.div
      className="ff-hero-copy ff-container"
      initial={reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    ><p className="ff-eyebrow">AI forms &amp; automation</p>
      <h1 className="ff-display">Your favorite forms.<br/>Now with AI automation.</h1>
      <p className="ff-lead">Combine AI forms and automated workflows to drive revenue growth. Run in-depth research and manage the entire customer lifecycle. All in Formfield.</p>
      <Link className="ff-button" href="/workspace">Get started—it’s free</Link>
    </motion.div>
    <div className="ff-showcase ff-container">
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
        <div className="ff-film" onTouchStart={e=>{touchX.current=e.touches[0].clientX;}} onTouchEnd={e=>{
          const delta=e.changedTouches[0].clientX-touchX.current;
          if(!editing && Math.abs(delta)>65)select((active+(delta<0?1:2))%3);
        }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={product.film}
              initial={reduced ? false : { opacity: 0, scale: 0.988 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.992 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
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
    </div>
  </section>;
}
