import React,{useState,useEffect,useRef,useCallback,createContext,useContext} from 'react';
import {motion,AnimatePresence,useReducedMotion} from 'framer-motion';
import {Play,Pause,Menu,X,ChevronUp,Share2,CalendarPlus,MapPin,Navigation} from 'lucide-react';
import {W,mapUrl,dirUrl,embedUrl} from './data.js';
import {T} from './translations.js';

const Lang=createContext();const useT=()=>useContext(Lang);

/* ---- single shared audio element ---- */
const audio=typeof Audio!=='undefined'?new Audio():null;
if(audio){
  audio.src = W.music;
  audio.preload = 'auto';
  audio.loop = true;
}
function useMusic(){
  const [playing,setPlaying]=useState(false);const [err,setErr]=useState(false);const busy=useRef(false);
  useEffect(()=>{const end=()=>setPlaying(false),bad=()=>{setPlaying(false);setErr(true)};
    audio.addEventListener('ended',end);audio.addEventListener('error',bad);
    return()=>{audio.removeEventListener('ended',end);audio.removeEventListener('error',bad)}},[]);
  const toggle = () => {
  if (!audio) return;

  if (audio.paused) {
    audio.play().catch(console.error);
    setPlaying(true);
  } else {
    audio.pause();
    setPlaying(false);
  }
};
  return {playing,err,toggle};
}
function MusicPlayer({m}){const t=useT();
  return <button className={'music'+(m.playing?' on':'')} onClick={m.toggle} aria-label={m.playing?t.pause:t.play} title={m.err?t.audioErr:(m.playing?t.pause:t.play)}>
    {m.playing?<Pause size={22}/>:<Play size={22}/>}</button>;}

/* ---- helpers ---- */
const Reveal=({children,className=''})=>{const ref=useRef();const [on,setOn]=useState(false);
  useEffect(()=>{const el=ref.current;if(!('IntersectionObserver' in window)){setOn(true);return}
    const o=new IntersectionObserver(([e])=>{if(e.isIntersecting){setOn(true);o.disconnect()}},{threshold:.1});o.observe(el);return()=>o.disconnect()},[]);
  return <div ref={ref} className={`rv ${on?'in':''} ${className}`}>{children}</div>};
const Orn=()=><svg className="orn" viewBox="0 0 160 26" aria-hidden="true"><path d="M0 20h58M102 20h58" stroke="currentColor"/><path d="M80 2c7 7 7 15 0 22-7-7-7-15 0-22zM66 8c9 1 14 8 14 16-9 0-14-6-14-16zM94 8c-9 1-14 8-14 16 9 0 14-6 14-16z" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg>;
function Photo({src,alt,label,eager}){const [bad,setBad]=useState(false);
  return <div className="photo">{bad?<div className="fallback" role="img" aria-label={alt}>{label}</div>:
    <img src={src} alt={alt} loading={eager?'eager':'lazy'} onError={()=>setBad(true)}/>}</div>}
const fmtDate=(iso,loc,o)=>new Intl.DateTimeFormat(loc,{timeZone:'UTC',...o}).format(new Date(iso+'T00:00:00Z'));
const longDate=(iso,loc)=>fmtDate(iso,loc,{day:'numeric',month:'long',year:'numeric'});
const dayName=(iso,loc)=>fmtDate(iso,loc,{weekday:'long'});
const clean=s=>s.replace(/<[^>]*>/g,'').replace(/[\u0000-\u001f\u007f]/g,' ').trim();

/* ---- calendar (.ics) ---- */
function addToCalendar(e,t){
  const d=e.date.replace(/-/g,''),tm=x=>x.replace(':','')+'00';
  let s;
  if(e.id==='ceremony'&&!W.ceremonyTime){const n=new Date(e.date+'T00:00:00Z');n.setUTCDate(n.getUTCDate()+1);
    s=`DTSTART;VALUE=DATE:${d}\nDTEND;VALUE=DATE:${n.toISOString().slice(0,10).replace(/-/g,'')}`;}
  else{const st=e.id==='ceremony'?W.ceremonyTime:e.start;const en=e.end||(e.id==='ceremony'?W.ceremonyEnd:st);
    s=`DTSTART;TZID=Asia/Kolkata:${d}T${tm(st)}\nDTEND;TZID=Asia/Kolkata:${d}T${tm(en)}`;}
  const desc=e.id==='ceremony'&&!W.ceremonyTime?t.calTBC+' · '+t.ev.ceremony.v:t.ev[e.id].t;
  const ics=`BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Wedding//EN\nBEGIN:VEVENT\nUID:${e.id}@wedding-2027\nDTSTAMP:20260101T000000Z\n${s}\nSUMMARY:${t.ev[e.id].n} – Pratheep Raj & Vaishnavi.R B.Sc\nDESCRIPTION:${desc}\nLOCATION:${t.ev[e.id].v}\nGEO:${e.lat};${e.lng}\nURL:${mapUrl(e)}\nEND:VEVENT\nEND:VCALENDAR`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download=e.id+'.ics';a.click();URL.revokeObjectURL(a.href);
}

/* ---- opening ---- */
function Opening({onStart,onDone,children}){const t=useT();const [go,setGo]=useState(false);
  const open=()=>{if(go)return;setGo(true);onStart();setTimeout(onDone,1800)};
  return <div className={'opening'+(go?' leaving':'')}><div className="door l"/><div className="door r"/>
    <div className="petals" aria-hidden="true">{[...Array(10)].map((_,i)=><i key={i} style={{left:`${(i*9+4)%96}%`,animationDelay:`${i*1.1}s`,animationDuration:`${10+i%4*3}s`,fontSize:`${14+i%3*6}px`}}>{i%3?'✿':'❀'}</i>)}</div>
    {children}
    <div className="card"><p className="gan">{t.gan}</p><Orn/><p className="eyebrow">{t.blessed}</p><p className="eyebrow">{t.cordial}</p>
      <div className="couple-names">
  <h1>PRATHEEP RAJ A</h1>
  <p className="qualification">B.Sc.</p>

  <span className="ampersand">&</span>

  <h1>VAISHNAVI R</h1>
  <p className="qualification">B.Sc.</p>
</div>
      <p className="eyebrow">{t.invTitle}</p><p className="year">2027</p><button className="btn" onClick={open}>{t.open}</button></div></div>}

/* ---- countdown ---- */
function Countdown(){const t=useT();const [now,setNow]=useState(Date.now());
  useEffect(()=>{const i=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(i)},[]);
  const target=new Date(`2027-04-23T${W.ceremonyTime||'00:00'}:00+05:30`).getTime();
  const diff=Math.max(0,target-now);
  const v=[Math.floor(diff/864e5),Math.floor(diff/36e5)%24,Math.floor(diff/6e4)%60,Math.floor(diff/1e3)%60];
  if(diff===0)return <p className="done">{t.cdDone}</p>;
  return <><div className="cd" role="timer" aria-label={v.map((n,i)=>n+' '+t.cdU[i]).join(', ')}>
    {v.map((n,i)=><div key={i} className="cell"><b>{String(n).padStart(2,'0')}</b><span>{t.cdU[i]}</span></div>)}</div>
    {!W.ceremonyTime&&<p className="note">{t.cdNote}</p>}</>}

/* ---- forms ---- */
async function post(url,data){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)});if(!r.ok)throw new Error(r.status)}
function RSVP(){const t=useT();const url=import.meta.env.VITE_RSVP_ENDPOINT;
  const [f,setF]=useState({name:'',phone:'',join:'',guests:1,events:[],hp:''});const [er,setEr]=useState({});const [st,setSt]=useState('idle');
  const set=(k,v)=>setF(p=>({...p,[k]:v}));
  const submit=async ev=>{ev.preventDefault();if(f.hp)return;const e={};
    if(clean(f.name).length<2)e.name=t.vName;if(!f.join)e.join=t.vJoin;
    if(f.phone&&!/^[+\d][\d\s-]{6,16}$/.test(f.phone))e.phone=t.vPhone;
    if(f.join==='yes'&&!f.events.length)e.ev=t.vEv;setEr(e);if(Object.keys(e).length)return;
    if(!url){setSt('nocfg');return}
    setSt('sending');try{await post(url,{type:'rsvp',name:clean(f.name).slice(0,60),phone:f.phone,attending:f.join,guests:f.join==='yes'?+f.guests:0,events:f.join==='yes'?f.events:[]});setSt('ok')}catch{setSt('err')}};
  if(st==='ok')return <p className="status ok" role="status">{t.rsOk}</p>;
  return <form className="form" onSubmit={submit} noValidate>
    <input className="hp" tabIndex="-1" autoComplete="off" value={f.hp} onChange={e=>set('hp',e.target.value)} aria-hidden="true"/>
    <label>{t.fName}<input value={f.name} maxLength={60} onChange={e=>set('name',e.target.value)} autoComplete="name"/></label>{er.name&&<em role="alert">{er.name}</em>}
    <label>{t.fPhone}<input type="tel" inputMode="tel" value={f.phone} onChange={e=>set('phone',e.target.value)} autoComplete="tel"/></label>{er.phone&&<em role="alert">{er.phone}</em>}
    <fieldset><legend>{t.fJoin}</legend>
      {['yes','no'].map(k=><label key={k} className="opt"><input type="radio" name="join" checked={f.join===k} onChange={()=>set('join',k)}/>{t[k]}</label>)}</fieldset>{er.join&&<em role="alert">{er.join}</em>}
    {f.join==='yes'&&<>
      <label>{t.fGuests}<select value={f.guests} onChange={e=>set('guests',e.target.value)}>{[...Array(10)].map((_,i)=><option key={i}>{i+1}</option>)}</select></label>
      <fieldset><legend>{t.fEvents}</legend>{W.events.map(e=><label key={e.id} className="opt"><input type="checkbox" checked={f.events.includes(e.id)} onChange={()=>set('events',f.events.includes(e.id)?f.events.filter(x=>x!==e.id):[...f.events,e.id])}/>{t.ev[e.id].n}</label>)}</fieldset>{er.ev&&<em role="alert">{er.ev}</em>}</>}
    <button className="btn" disabled={st==='sending'}>{st==='sending'?t.sending:t.submit}</button>
    <p className="status" role="status">{st==='nocfg'?t.noCfg:st==='err'?t.err:''}</p></form>}
function Wishes(){const t=useT();const url=import.meta.env.VITE_WISHES_ENDPOINT;
  const [f,setF]=useState({name:'',msg:'',hp:''});const [er,setEr]=useState({});const [st,setSt]=useState('idle');
  const submit=async ev=>{ev.preventDefault();if(f.hp)return;const e={};
    if(clean(f.name).length<2)e.name=t.vName;const m=clean(f.msg);if(m.length<2||m.length>500)e.msg=t.vMsg;setEr(e);if(Object.keys(e).length)return;
    if(!url){setSt('nocfg');return}
    setSt('sending');try{await post(url,{type:'wish',name:clean(f.name).slice(0,60),message:m,status:'pending'});setSt('ok')}catch{setSt('err')}};
  if(st==='ok')return <p className="status ok" role="status">{t.wsOk}</p>;
  return <form className="form" onSubmit={submit} noValidate>
    <input className="hp" tabIndex="-1" autoComplete="off" value={f.hp} onChange={e=>setF({...f,hp:e.target.value})} aria-hidden="true"/>
    <label>{t.fName}<input value={f.name} maxLength={60} onChange={e=>setF({...f,name:e.target.value})}/></label>{er.name&&<em role="alert">{er.name}</em>}
    <label>{t.fMsg}<textarea rows="5" maxLength={500} value={f.msg} onChange={e=>setF({...f,msg:e.target.value})}/></label><small className="count">{f.msg.length}/500</small>{er.msg&&<em role="alert">{er.msg}</em>}
    <button className="btn" disabled={st==='sending'}>{st==='sending'?t.sending:t.wsBtn}</button>
    <p className="status" role="status">{st==='nocfg'?t.noCfgW:st==='err'?t.err:''}</p></form>}

/* ---- navigation ---- */
const IDS=['home','couple','families','invitation','celebrations','rsvp','wishes'];
function Nav({lang,setLang}){const t=useT();const [open,setOpen]=useState(false);const [act,setAct]=useState('home');
  useEffect(()=>{const o=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&setAct(e.target.id)),{rootMargin:'-45% 0px -50% 0px'});
    IDS.forEach(i=>{const el=document.getElementById(i);el&&o.observe(el)});return()=>o.disconnect()},[]);
  const go=id=>{setOpen(false);document.getElementById(id)?.scrollIntoView({behavior:'smooth'})};
  return <header className="nav"><button className="burger" aria-label={t.menu} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    <nav className={open?'open':''} aria-label="Main">{IDS.map((id,i)=><a key={id} href={'#'+id} className={act===id?'act':''} onClick={e=>{e.preventDefault();go(id)}}>{t.nav[i]}</a>)}</nav>
    <div className="langs" role="group" aria-label="Language">{['en','ta'].map(l=><button key={l} className={lang===l?'act':''} aria-pressed={lang===l} onClick={()=>setLang(l)}>{T[l].lang}</button>)}</div></header>}

/* ---- main page ---- */
function Main({lang,setLang,started}){const t=useT();const loc=t.locale;const [msg,setMsg]=useState('');const [showTop,setShowTop]=useState(false);
  useEffect(()=>{const f=()=>setShowTop(scrollY>700);addEventListener('scroll',f,{passive:true});return()=>removeEventListener('scroll',f)},[]);
  const share=async()=>{const d={title:t.shareTitle,url:location.href};
    try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.url);setMsg(t.copied);setTimeout(()=>setMsg(''),2500)}}catch{}};
  const [g,b]=[W.groomParents.join(' & '),W.brideParents.join(' & ')];
  return <><Nav lang={lang} setLang={setLang}/>
  <main>
  <section id="home" className={'hero'+(started?' go':'')}><div className="hb"><Photo src={W.img.couple} alt="Vaishnavi and Pratheep Raj" label="V & P" eager/>
    <div className="couple-names">
  <h1>PRATHEEP RAJ A</h1>
  <p className="qualification">B.Sc.</p>

  <span className="ampersand">&</span>

  <h1>VAISHNAVI R</h1>
  <p className="qualification">B.Sc.</p>
</div><p className="eyebrow gold">{t.tag}</p><p>{t.heroMsg}</p><Orn/>
    <p className="eyebrow">{t.three}</p><p className="eyebrow">{t.one}</p>
    <p className="dates">{W.events.map(e=>longDate(e.date,loc)).join('  |  ')}</p>
    <button className="btn ghost" onClick={share}><Share2 size={16}/> {t.share}</button>{msg&&<p role="status" className="note">{msg}</p>}
    <p className="scroll" aria-hidden="true">{t.scroll} ↓</p></div></section>

  <section className="sec ivory"><Reveal><h2>{t.blessH}</h2><Orn/>{t.bless.map((p,i)=><p key={i}>{p}</p>)}</Reveal></section>

  <section id="couple" className="sec maroon"><Reveal><h2>{t.meetH}</h2><p className="eyebrow">{t.meetS}</p>
    <div className="grid2">{[['groom',t.theGroom,W.groom,t.son,g],['bride',t.theBride,W.bride,t.dau,b]].map(([k,h,n,r,p])=>
      <article key={k} className="profile"><Photo src={W.img[k]} alt={n} label={n[0]}/><p className="eyebrow gold">{h}</p><h3>{n}</h3><p>{r}</p><p className="parents">{p}</p></article>)}</div>
    <p className="eyebrow gold">{t.together}</p></Reveal></section>

  <section id="families" className="sec green"><Reveal><h2>{t.famH}</h2><p className="eyebrow">{t.famS}</p><Orn/>
    <div className="grid2"><article className="famcard"><p className="eyebrow gold">{t.gFam}</p><h3>{g}</h3></article><article className="famcard"><p className="eyebrow gold">{t.bFam}</p><h3>{b}</h3></article></div>
    <p>{t.famEnd}</p></Reveal></section>

  <section id="invitation" className="sec ivory"><Reveal className="frame"><h2>{t.msgH}</h2><p className="eyebrow">{t.msgS}</p><Orn/>
    {t.msg.map((p,i)=><p key={i}>{p}</p>)}<p className="eyebrow gold">{t.withLove}</p><h3>VAISHNAVI &amp; PRATHEEP RAJ</h3><p className="eyebrow">{t.andFam}</p></Reveal></section>

  <section className="sec maroon"><Reveal><h2>{t.cdH}</h2><p className="eyebrow">{t.cdS}</p><Countdown/><p className="eyebrow gold">{t.cdEnd}</p></Reveal></section>

  <section id="celebrations" className="sec ivory"><Reveal><h2>{t.evH}</h2><p className="eyebrow">{t.evS}</p><p>{t.evD}</p></Reveal>
    <ol className="timeline">{W.events.map((e,i)=><li key={e.id}><Reveal className="evcard">
      <p className="eyebrow gold">{t.event} 0{i+1}</p><h3>{t.ev[e.id].n}</h3><p className="big">{longDate(e.date,loc)}</p><p className="eyebrow">{dayName(e.date,loc)}</p>
      <p className="time">{t.ev[e.id].t}</p><p className="vn">{t.ev[e.id].v}</p><p>{t.ev[e.id].d}</p>
      <button className="btn ghost" onClick={()=>addToCalendar(e,t)}><CalendarPlus size={16}/> {t.cal}</button></Reveal></li>)}</ol>
    <p className="eyebrow">{t.evEnd}</p></section>

  <section id="venues" className="sec maroon"><Reveal><h2>{t.vnH}</h2><p>{t.vnD}</p></Reveal>
    <div className="grid3">{W.events.map(e=><article key={e.id} className="venue"><h3>{t.ev[e.id].n}</h3><p>{longDate(e.date,loc)}</p><p className="time">{t.ev[e.id].t}</p>
      <p className="vn">{t.ev[e.id].v}</p>
      <iframe title={t.ev[e.id].n} src={embedUrl(e)} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
      <div className="row"><a className="btn" href={mapUrl(e)} target="_blank" rel="noopener noreferrer"><MapPin size={16}/> {t.view}</a>
      <a className="btn ghost" href={dirUrl(e)} target="_blank" rel="noopener noreferrer"><Navigation size={16}/> {t.dir}</a></div></article>)}</div>
    <p className="eyebrow gold">{t.vnEnd}</p></section>

  <section id="rsvp" className="sec ivory"><Reveal><h2>{t.rsH}</h2><p className="eyebrow">{t.rsS}</p><p>{t.rsD}</p><RSVP/></Reveal></section>

  <section id="wishes" className="sec ivory alt"><Reveal><h2>{t.wsH}</h2><p className="eyebrow">{t.wsS}</p><p>{t.wsD}</p><Wishes/><p className="eyebrow gold">{t.wsEnd}</p></Reveal></section>
  </main>
  <footer className="foot">VAISHNAVI &amp; PRATHEEP RAJ · 2027</footer>
  {showTop&&<button className="totop" aria-label={t.top} onClick={()=>scrollTo({top:0,behavior:'smooth'})}><ChevronUp/></button>}</>}

export default function App(){
  const [lang,setLangS]=useState(()=>{try{return localStorage.getItem('lang')==='ta'?'ta':'en'}catch{return'en'}});
  const [opened,setOpened]=useState(false);const [started,setStarted]=useState(false);const m=useMusic();
  const setLang=useCallback(l=>{setLangS(l);try{localStorage.setItem('lang',l)}catch{}},[]);
  useEffect(()=>{document.documentElement.lang=lang;document.body.dataset.lang=lang},[lang]);
  const t=T[lang];
  return <Lang.Provider value={t}>
    {!opened&&<Opening
  onStart={()=>{
    setStarted(true);
    m.toggle();
    scrollTo(0,0);
  }}
  onDone={()=>setOpened(true)}
>
      <div className="langs top" role="group" aria-label="Language">{['en','ta'].map(l=><button key={l} className={lang===l?'act':''} aria-pressed={lang===l} onClick={()=>setLang(l)}>{T[l].lang}</button>)}</div></Opening>}
    <Main lang={lang} setLang={setLang} started={started}/>
    <MusicPlayer m={m}/></Lang.Provider>}
