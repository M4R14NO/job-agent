// Throwaway: compare three wizard headers at /prototype-77.html?variant=A|B|C.
import React, {useState, useEffect} from "react";
import {createRoot} from "react-dom/client";
import {FilePlus, FolderOpen, LogOut, ArrowLeft, ArrowRight, Check, ChevronDown, Plus, Monitor, Smartphone} from "lucide-react";

const titles = ["Template", "Output language", "CV text", "Optional job context", "Review"];
const variants = ["A · Kompakt", "B · Titelzeile", "C · Schrittleiste"];
const icon = {size:16};
function Prototype() {
  const [variant, change] = useState(Math.max(0,"ABC".indexOf(new URLSearchParams(location.search).get("variant"))));
  const [phone, resize] = useState(false);
  const [step, go] = useState(1);
  const [library, show] = useState(false);
  const [apps, filter] = useState(false);
  const [example, toggle] = useState(false);
  function cycle(delta) {
    const i = (variant + delta + 3)%3;
    history.replaceState(null,"",`?variant=${"ABC"[i]}`);
    change(i);
  }
  useEffect(()=>{
    const key = e=>{
      if(e.target.closest("input,textarea,select,[contenteditable]")) return;
      if(e.key==="ArrowLeft") cycle(-1);
      if(e.key==="ArrowRight") cycle(1);
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  });
  const back = <button disabled={!step} onClick={()=>go(step-1)}><ArrowLeft {...icon}/>Back</button>;
  const next = <div className="row end">{step===2 && <button onClick={()=>toggle(!example)}>{example?"Hide":"Show"} example</button>}
    <button className="blue" disabled={step===4} onClick={()=>go(step+1)}>{step===4?"Let AI write CV":<>Next<ArrowRight {...icon}/></>}</button></div>;
  const jump = <details key={`${step}-${variant}`}><summary>{variant===0?<><span>{step+1}/5</span> · {titles[step]}</>:"Jump to step"}<ChevronDown {...icon}/></summary>
    <div className="menu">{titles.map((t,i)=><button key={t} className={step===i?"on":""} onClick={e=>{e.currentTarget.closest("details").open=false;go(i)}}>{i+1} · {t}{i===step&&<Check className="end" {...icon}/>}</button>)}</div></details>;
  const create = ()=>{show(false);go(0)};
  return <>
    <div className={`screen ${phone?"phone":""}`}><div className="frame">
      <nav>
        <button className={!library?"on":""} onClick={create}><FilePlus size={19}/>Create CV</button>
        <button className={library?"on":""} onClick={()=>show(true)}><FolderOpen size={19}/>My CVs</button>
        <div><button title="Nur Layout, keine Abmeldung"><LogOut size={19}/>Logout</button></div>
      </nav>
      <main><article>
        {library?<><header><h2>My CVs</h2><button className="blue end" onClick={create}><Plus {...icon}/>Create CV</button></header>
          <div className="tabs library">{["Documents","Applications"].map((name,i)=><button key={name} className={Number(apps)===i?"on":""} onClick={()=>filter(!!i)}>{name}</button>)}</div>
          {["Product Designer","UX Researcher"].map(name=><div className="doc" key={name}><b>{name}</b><div>{apps?"Applied · Yesterday":"English · AwesomeCV"}</div></div>)}</>:
          <>
            {variant===0&&<header>{back}{jump}{next}</header>}
            {variant===1&&<><header><div><small>Step {step+1} of 5</small><h2>{titles[step]}</h2></div><div className="end">{jump}</div></header><div className="row">{back}{next}</div></>}
            {variant===2&&<><h2>{step+1}/5 · {titles[step]}</h2><div className="tabs">{titles.map((t,i)=><button key={t} className={step===i?"on":""} aria-label={t} onClick={()=>go(i)}>{i+1}<span>{t}</span></button>)}</div><header>{back}{next}</header></>}
            <div className="form" key={step}>{[
              <div className="row"><button className="blue">AwesomeCV <Check {...icon}/></button><button>HipsterCV</button></div>,
              <label>Output language<select><option>🇬🇧 English</option><option>🇩🇪 German</option></select><p>Choose the language for headings and output text.</p></label>,
              <label>CV text<textarea placeholder="Paste your resume text here. Include dates and time spans."/>{example&&<p>Skills: UX research, prototyping</p>}</label>,
              <><label>Job title (optional)<input/></label><label>Company (optional)<input/></label><label>Job description (optional)<textarea/></label></>,
              <div><h2>Ready to create your CV</h2><p>Add CV text in step 3 to generate a draft.</p></div>
            ][step]}</div>
          </>}
      </article></main>
    </div></div>
    <footer><button onClick={()=>cycle(-1)} aria-label="Vorheriger Entwurf">←</button><b><small>Mockup #77</small>{variants[variant]}</b><button onClick={()=>cycle(1)} aria-label="Nächster Entwurf">→</button><button onClick={()=>resize(!phone)} title="Mobil / Desktop">{phone?<Monitor size={18}/>:<Smartphone size={18}/>}</button></footer>
  </>;
}
if(import.meta.env.DEV) createRoot(document.getElementById("root")).render(<Prototype/>);
