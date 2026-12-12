// Original, deterministic motion artwork. The offline renderer seeks this timeline in seconds.
const stage = document.querySelector('#stage');
const scene = new URLSearchParams(location.search).get('scene') || 'forms';
const duration = {forms:10.68, growth:19.76, research:25.88, 'feature-forms':16.08, 'feature-growth':4.08, 'feature-research':4.08, closing:5}[scene];
const tracks = [];
const dynamic = [];
function layer(classes, html = '', parent = stage, styles = {}) {
  const el = document.createElement('div');
  el.className = 'layer ' + classes;
  el.innerHTML = html;
  Object.assign(el.style, styles);
  parent.appendChild(el);
  return el;
}
function cue(el, start, end, from = 'translateY(16px) scale(.97)', to = 'none', exit = 'translateY(-10px) scale(.98)') {
  if (to === 'none') to = 'translate3d(0px,0px,0px) scale(1)';
  const enter = Math.min(.52, (end - start) / 4);
  const leave = Math.min(.35, (end - start) / 4);
  const atStart = start === 0;
  const atEnd = end >= duration;
  el.style.opacity = atStart ? 1 : 0;
  tracks.push([el, {
    opacity:[atStart ? 1 : 0,1,1,atEnd ? 1 : 0],
    transform:[from,to,to,atEnd ? to : exit]
  }, {at:start,duration:end-start,times:[0,enter/(end-start),1-leave/(end-start),1],ease:'easeInOut'}]);
  return el;
}
function move(el, from, to, start = 0, end = duration) {
  tracks.push([el, {transform:[from,to]}, {at:start,duration:end-start,ease:'easeInOut'}]);
}
function textReveal(el, phrase, start, end) {
  dynamic.push(t => {el.textContent = phrase.slice(0, Math.round(phrase.length * Math.min(1, Math.max(0,(t-start)/(end-start)))));});
}
const movie = (name, start = 0) => '<video muted playsinline preload="auto" data-start="'+start+'" src="assets/'+name+'.mp4" poster="assets/'+name+'.jpg"></video>';
function form(parent, variant = '', question = 'Save a spot in our first studio class', start = 0) {
  return layer('form-card '+variant, '<div class="form-copy"><span class="brand">Pace Studio</span><h2>'+question+'</h2><small class="answer">mira@example.com</small><span class="submit">Submit</span></div><div class="photo">'+movie('studio',start)+'</div>',parent);
}
function interview(parent, start = 0) {
  return layer('interview','<article><span class="brand">FIELD STUDY</span><h2>What would make your workday easier?</h2><small>◉ &nbsp; Listening…</small></article><div class="clip">'+movie('interview',start)+'</div>', parent);
}
function node(title, detail, icon, left, top, parent = stage) {
  return layer('glass node','<i>'+icon+'</i><span>'+title+(detail?'<small>'+detail+'</small>':'')+'</span>',parent,{left,top});
}
function pointer(start, end, targetX, targetY) {
  const el = layer('pointer','<svg viewBox="0 0 40 47"><path d="M4 3 Q4 1 7 3 L34 20 Q37 22 33 24 L21 27 L16 39 Q14 43 12 39Z" fill="white" stroke="#302b33" stroke-width="2"/></svg>',stage,{left:targetX,top:targetY});
  cue(el,start,end,'translate(75px,55px) scale(1.2)','translate(0,0)','scale(.88)');
}
function light(start) {
  const field=layer('light-field','<div class="ribbon"></div>',stage,{inset:'0'});
  cue(field,start,duration,'translate(12%,22%)','translate(0,0)');
  move(field.firstElementChild,'translate(-5%,7%) rotate(-29deg)','translate(4%,-9%) rotate(-21deg)',start,duration);
}
function forms() {
  layer('vignette');
  cue(layer('site','<header><b>PACE STUDIO</b><span>Classes &nbsp; About &nbsp; ↗</span></header><strong>Move together.</strong>'),.34,3.95,'translate(-75px,25px) rotate(-10deg)','rotate(-4deg)','translate(-45px,-35px) rotate(-9deg)');
  cue(layer('bottle','PACE'),.6,4.05,'translate(90px,150px) rotate(8deg)','rotate(20deg)','translate(65px,70px) rotate(29deg)');
  const c = layer('glass composer','<span class="prompt"></span><i class="cursor"></i><footer><span>♩</span><span>▷</span></footer>');
  cue(c,0,3.99,'scale(.9)','scale(1)','scale(.86)');
  textReveal(c.querySelector('.prompt'),'Build a signup form for my fitness studio, Pace Studio',.12,2.96);
  const f=form(stage);cue(f,3.82,9.68,'perspective(1200px) rotateX(9deg) scale(.88)','none','scale(.98)');
  const photo=f.querySelector('.photo video');
  tracks.push([photo,{opacity:[0,0,1]},{at:3.9,duration:4.12,times:[0,.82,1]}]);
  textReveal(f.querySelector('.answer'),'mira@example.com',7.52,8.36);
  cue(layer('glass styler','<b>Style your form</b><small>Heading · Studio Sans</small><div class="swatches"><i style="background:#705d20"></i><i style="background:#d5ed72"></i><i style="background:#f5f7d8"></i></div><small>Brand palette</small>'),4.68,7.35,'translateX(-35px)','none','translateX(-25px)');
  pointer(7.58,9.6,'39%','64%');
  cue(layer('thank','See you in the studio!'),9.52,duration,'scale(.94)','none');
}
function growth() {
  layer('vignette');
  cue(layer('footage',movie('studio')),0,4.7,'scale(1.04)','scale(1.02)');
  const f=form(stage,'olive');cue(f,0,4.8,'scale(.52)','scale(.92)','scale(.72)');
  textReveal(f.querySelector('.answer'),'mira@example.com',.35,1.72);
  pointer(2.51,4.1,'42%','62%');
  light(4.38);
  cue(node('Add new contact','STUDIO PROSPECTS','♧','40%','42%'),4.56,7.75);
  cue(node('Enrich contact data','','◎','39%','23%'),7.52,15.42,'translate(150px,80px)','none','translate(-150px,65px)');
  const p=layer('glass profile','mira@example.com<ul><li>Interest · Group classes</li><li>Location · London</li><li>Segment · New member</li></ul>');
  cue(p,9.6,15.56,'translateY(25px) scale(.87)','none','scale(.82)');
  p.querySelectorAll('li').forEach((el,i)=>cue(el,10.94+i*.65,15.56,'translateY(12px)','none'));
  cue(layer('wire'),15.25,17.63);
  cue(node('Enrich contact data','','◎','19%','57%'),15.2,17.78);
  cue(node('Send follow-up email','','✉','53%','36%'),15.84,18.06);
  cue(layer('glass email','<small>PACE STUDIO</small><h2>Your first class is waiting.</h2><b>Explore membership</b>'),17.58,duration,'translateY(45px) scale(.85)','none');
}
function research() {
  layer('vignette');
  const opening=layer('footage',movie('interview'));cue(opening,0,2.9,'scale(1.03)','scale(1)');
  cue(layer('caption','Start a research study'),.1,2.8);
  cue(interview(stage,2.5),2.62,6.63,'scale(.76)','scale(.88)','scale(.92)');
  cue(layer('footage',movie('interview',6.4)),6.4,8.65,'scale(1.02)','scale(1)');
  cue(layer('caption','Analyze results'),6.55,8.6);
  light(8.28);
  [['Executive summary','✦',8.6,12.24],['Summarize interviews','≋',11.46,15.5],['Analyze sentiment','◎',13.98,17.25],['Create report','▤',16.28,19.46]].forEach(([title,icon,start,end],i)=>{
    const el=node(title,i===0?'24 interviews · Field study':'',icon,'38%','41%');
    cue(el,start,end,'translate(280px,-80px) scale(.83)','translate(0,0)','translate(-380px,115px) scale(1.08)');
  });
  const report=layer('report glass','<header><span>◈ &nbsp; Field research</span><b class="share">Share report</b></header><h2>Workday routines study</h2><main><article><b>✦ Executive summary</b><p class="summary"></p></article><div class="clip">'+movie('interview',18.7)+'<i>▶</i></div></main><section class="chart"><b>Question analysis</b><p>How do people feel about a shorter workday?</p><div class="bars">'+[45,72,57,33].map((h,i)=>'<div><i style="height:'+h+'px"></i><small>'+['Positive','Curious','Neutral','Mixed'][i]+'</small></div>').join('')+'</div></section><aside class="glass share-panel">Share report<p>Copy study link ↗</p><small>Export PDF &nbsp; · &nbsp; CSV</small></aside>');
  cue(report,18.72,duration,'translateY(65px) scale(.76)','none');
  textReveal(report.querySelector('.summary'),'Participants value fewer meetings and longer blocks of focused work. Several described a quieter afternoon as the most useful change.',19,20.94);
  report.querySelectorAll('.bars i').forEach((el,i)=>move(el,'scaleY(.02)','scaleY(1)',19.2+i*.15,20.5+i*.15));
  cue(report.querySelector('aside'),21.32,23.84);
  pointer(20.76,23.69,'68%','14%');
  const camera=layer('camera','',stage,{inset:'0'});camera.appendChild(report);
  tracks.push([camera,{transform:['scale(1)','scale(1.42) translate(-4%,8%)','scale(1.42) translate(-4%,8%)','scale(.81)']},{at:20.32,duration:5.52,times:[0,.28,.63,1],ease:'easeInOut'}]);
}
function feature(variant) {
  stage.className='feature '+(variant==='forms'?'light':'');
  const glow=layer('ambient','',stage,{inset:'0',background:variant==='forms'?'radial-gradient(ellipse at 70% 70%,#fff9,transparent 40%)':'radial-gradient(ellipse at 60% 41%,#9a4ebf99,transparent 39%),radial-gradient(ellipse at 49% 68%,#64376f,transparent 40%)'});
  move(glow,'scale(.93)','scale(1.08)');
  const orbit=layer('orbit');
  const angle=(deg)=>'perspective(1100px) rotateY(-16deg) rotateX(6deg) rotateZ('+deg+'deg)';
  tracks.push([orbit,{transform:[angle(11),angle(8),angle(11)]},{at:0,duration,ease:'easeInOut'}]);
  if(variant==='research'){
    interview(orbit);node('Recruit participants','24 VERIFIED','♧','57%','9%',orbit);node('Finalize study design','','✓','9%','68%',orbit);
  }else{
    const f=form(orbit,'olive',variant==='forms'?'How was your first class?':'Sign up for a free studio class');
    if(variant==='forms'){
      f.querySelector('.answer').outerHTML='<span class="stars">★★★★☆</span>';f.querySelector('.submit').remove();
      layer('prompt-note','Build a feedback form for my fitness studio.',orbit);
      layer('sample-tile','Pace Studio',orbit,{left:'10%',top:'17%'});layer('sample-tile','Aa',orbit,{left:'16%',top:'34%'});
      layer('thumbs','<img src="assets/studio.jpg"><img src="assets/studio.jpg" style="object-position:80% center"><img src="assets/studio.jpg" style="object-position:20% center">',orbit);
    }else{
      node('Studio membership','WELCOME EMAIL','✉','55%','9%',orbit);const contact=node('Add new contact','MIRA · NEW LEAD','♧','12%','68%',orbit);
      tracks.push([contact,{transform:['translateZ(34px) translateY(0)','translateZ(34px) translateY(-8px)','translateZ(34px) translateY(0)']},{at:0,duration}]);
    }
  }
}
function closing(){
  const sky=layer('sky');
  for(let i=0;i<100;i++){const star=document.createElement('i');star.className='spark';const radius=i%5===0?2:1;Object.assign(star.style,{left:((i*79.37)%100)+'%',top:((i*i*17.03)%100)+'%',width:radius+'px',height:radius+'px',opacity:(.12+(i%7)*.045).toString()});sky.append(star);}
  tracks.push([sky,{opacity:[.65,1,.65],transform:['scale(1)','scale(1.018)','scale(1)']},{at:0,duration,ease:'easeInOut'}]);
}
if(scene.startsWith('feature-')) feature(scene.slice(8));
else ({forms,growth,research,closing})[scene]();
const timeline=Motion.animate(tracks);
timeline.pause();
const videos = Array.from(document.querySelectorAll('video'));
window.drawFrame = async (seconds) => {
  timeline.time = seconds;
  dynamic.forEach(draw=>draw(seconds));
  await Promise.all(videos.map(async v=>{
    if(v.readyState<2) await new Promise(resolve=>v.addEventListener('loadeddata',resolve,{once:true}));
    const time=Math.max(0,seconds-Number(v.dataset.start))%v.duration;
    if(Math.abs(v.currentTime-time)>.004) await new Promise(resolve=>{v.addEventListener('seeked',resolve,{once:true});v.currentTime=time;});
  }));
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
};
window.sceneDuration = duration;
