// Throwaway: compare three ways to find and edit a single CV via ?variant=A/B/C.
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Badge, Button, ChakraProvider } from "@chakra-ui/react";
import { ChevronDown, ChevronUp, FileText, Pencil, SlidersHorizontal } from "lucide-react";
import { system } from "../theme";
import { APPLICATION_STATUSES } from "../workflow/profiles/applications";
import "../styles.css";
import "./profile-list.css";

const names = ["A · Compare", "B · Focus", "C · Cards"];
const rows = [
  ["Nordlicht", "Senior Product Designer", "2026-12-18", "invited", ["Product Design EN", "Portfolio edition", "Product Design DE", "Senior Product Designer – Digital Platforms and Accessibility", "Short version", "Design Systems", "First draft"]],
  ["Studio Fern", "UX Researcher", "2026-12-14", "applied", ["Research EN"]],
  ["Komet Labs", "Design Engineer", "2026-12-12", "interviewing", ["Frontend EN", "Frontend DE"]],
  ["Atlas Mobility", "Product Designer", "2026-12-09", "applied", ["Mobility EN"]],
  ["Birke", "—", "", "", ["General CV"]]
];
const options = APPLICATION_STATUSES.map(([id, label]) => <option key={id} value={id}>{label}</option>);
const label = id => new Map(APPLICATION_STATUSES).get(id);
const date = value => value ? new Date(value).toLocaleDateString("en-GB", {day:"numeric",month:"short",year:"numeric"}) : "—";

function PrototypeSwitcher({variant, change}) {
  useEffect(() => {
    function key(e) {
      if (e.target.closest("input,select,textarea,[contenteditable]")) return;
      if (["ArrowLeft","ArrowRight"].includes(e.key)) change(e.key === "ArrowLeft" ? -1 : 1);
    }
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  return <aside><button onClick={()=>change(-1)}>←</button>Mockup · {names[variant]}<button onClick={()=>change(1)}>→</button></aside>;
}

function Preview() {
  const [variant, setVariant] = useState(Math.max(0, ["A","B","C"].indexOf(new URLSearchParams(location.search).get("variant"))));
  const [open, expand] = useState(null);
  const [edit, select] = useState("");
  const [draft, setDraft] = useState("");
  const [values, save] = useState({});
  const [filter, setFilter] = useState("all");
  const [from, start] = useState("");
  const [to, end] = useState("");
  const [filters, toggle] = useState(false);
  const [message, notify] = useState("");
  const status = (row,i=0) => values[row[4][i]] ?? (i ? i===1 ? "applied" : "in-prep" : row[3]);
  const matches = rows.filter(r => (filter==="all" || status(r)===filter) && (!from || r[2]>=from) && (!to || r[2] && r[2]<=to));
  const focus = variant===1;
  const active = matches.includes(open) ? open : focus ? matches[0] : null;
  function change(delta) {
    const next = (variant+delta+3)%3;
    history.replaceState(null,"",`?variant=${names[next][0]}`);
    setVariant(next); expand(null); select(""); notify("");
  }
  function details(row) {
    const [company,,,,docs] = row;
    return <div className="versions">
      <strong>{company} · CV versions</strong>
      {docs.map((doc,i)=><div key={doc}>
        <div className="line">
          <Button variant="ghost" colorPalette="blue" className="doc" onClick={()=>notify(`Preview only · Open ${doc}`)}><FileText size={16}/>{doc}</Button>
          <Badge>{label(status(row,i))}</Badge>
          <Button variant="ghost" onClick={()=>{select(doc); setDraft(status(row,i)); notify("");}}>Edit status</Button>
        </div>
        {edit===doc && editor(row,doc)}
      </div>)}
    </div>;
  }
  function editor(row,doc) {
    return <form className="versions" onKeyDown={e=>{if(e.key==="Escape") select("");}} onSubmit={e=>{
      e.preventDefault(); save({...values,[doc]:draft}); select("");
      notify(`Demo only · ${doc} → ${label(draft)}`);
    }}>
      <strong>Change status only for {row[0]} / {doc}</strong>
      <div className="line"><label>Application status<select autoFocus value={draft} onChange={e=>setDraft(e.target.value)}>{options}</select></label>
      <Button type="button" variant="outline" onClick={()=>select("")}>Cancel</Button>
      <Button type="submit" colorPalette="blue">Save status</Button></div>
    </form>;
  }
  return <main className="cv-applications">
    <style>{`
      body{background:#f5f7fa;overflow:auto}
      main.cv-applications{width:min(1120px,96%);margin:3vh auto 96px;background:white;padding:clamp(12px,3vw,32px);border:1px solid #dee4ed;border-radius:12px;color:#192b42}
      main h1{font-size:24px;font-weight:700;margin-bottom:14px}
      .line,header,aside{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      header{justify-content:space-between;padding:12px 0}
      article{border-top:1px solid #dee4ed;padding:10px 4px;min-width:0}
      .summary{display:grid;grid-template-columns:1fr 180px 130px 100px;align-items:center;gap:6px}
      .versions{background:#f5f8fc;padding:12px;border-radius:8px;margin-top:8px;min-width:0}
      .versions .line{border-top:1px solid #dee4ed;margin-top:6px;padding-top:6px}
      main .doc{flex:1;justify-content:start;white-space:normal;text-align:left;height:auto;min-width:130px}
      main select,main input{display:block;border:1px solid #bbc6d5;border-radius:8px;padding:6px;background:white}
      .layout1,.layout2{display:grid;gap:16px;grid-template-columns:2fr 3fr;align-items:start}
      .layout1 .summary,.layout2 .summary{grid-template-columns:1fr auto}
      .layout1 article:has([aria-pressed=true]){background:#eff6ff}
      .layout2{grid-template-columns:repeat(2,minmax(0,1fr))}
      .layout2 article{border:1px solid #dee4ed;border-radius:8px;padding:16px}
      .layout2 article:has(.versions){grid-column:1/-1}
      aside{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);background:#18273d;color:white;border-radius:30px;font-weight:600;flex-wrap:nowrap;white-space:nowrap;padding:3px 8px}
      aside button{cursor:pointer;font-size:20px}
      @media(max-width:760px){
        .layout1,.layout2{display:block}.layout2 article{margin-top:10px}
        .summary{grid-template-columns:1fr auto}.versions .doc{flex-basis:100%}
        .cv-application-filters{grid-template-columns:1fr}
      }
    `}</style>
    <h1>My CVs</h1>
    <div className="cv-library-views"><Button variant="ghost" disabled>Documents</Button><Button variant="subtle">Applications</Button></div>
    <header><strong>{matches.length} applications</strong>
      <Button variant="outline" onClick={()=>toggle(!filters)}><SlidersHorizontal size={16}/>Filters {filter!=="all" && label(filter)} {from} {to}</Button>
    </header>
    {filters && <div className="cv-application-filters">
      <label>Status<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option>{options}</select></label>
      <label>From<input type="date" value={from} onChange={e=>start(e.target.value)}/></label>
      <label>To<input type="date" value={to} onChange={e=>end(e.target.value)}/></label>
      <Button variant="outline" onClick={()=>{start("");end("");setFilter("all");}}>Reset</Button>
    </div>}
    <p>Status and date reflect the last edited CV.</p>
    {message && <strong role="status">{message}</strong>}
    {!matches.length && <p>No matching applications. Try resetting the filters.</p>}
    <div className={`layout${variant}`}>
      <div style={{display:focus?"block":"contents",minWidth:0}}>
      {matches.map(row=>{
        const [company,role,when,,docs] = row;
        const single = docs.length===1;
        const shown = active===row;
        function reveal(){expand(shown&&!focus?null:row);select("");notify("");}
        return <article key={company}>
          <div className="summary">
            <div><strong>{company}</strong><p>{role}</p></div>
            <Button variant="ghost" justifySelf="start" onClick={()=>{
              if(!single || focus) return reveal();
              expand(null);select(docs[0]);setDraft(status(row));notify("");
            }}><Badge colorPalette={status(row)?"blue":"gray"}>{label(status(row))}</Badge>{single&&!focus && <Pencil size={16}/>}</Button>
            <time>{date(when)}</time>
            <Button variant="ghost" aria-pressed={shown} onClick={reveal}>{docs.length} CV{!single&&"s"}{shown?<ChevronUp size={16}/>:<ChevronDown size={16}/>}</Button>
          </div>
          {!focus && shown && details(row)}
          {!focus && !shown && single && edit===docs[0] && editor(row,docs[0])}
        </article>;
      })}
      </div>
      {focus && active && details(active)}
    </div>
    <PrototypeSwitcher variant={variant} change={change}/>
  </main>;
}

if (import.meta.env.DEV) createRoot(document.getElementById("root")).render(<ChakraProvider value={system}><Preview/></ChakraProvider>);
