import { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Trash2 } from "lucide-react";

export default function CvEntryList({ entries, fields, noun, onAdd, onChange, onMove, onRemove,
  detailsText, onDetails, suggestion, drag }) {
  const [openId, setOpenId] = useState(null);
  const prefix = useId();
  const list = useRef(null);
  const pendingFocus = useRef(null);
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    const { index, edit } = pendingFocus.current;
    pendingFocus.current = null;
    const row = list.current.children[index];
    const target = row?.querySelector(edit ? "input" : "button[aria-expanded]") || list.current.lastElementChild;
    target.focus();
    target.scrollIntoView?.({ block: "nearest" });
  });

  const toggle = (id, index) => {
    const edit = id !== openId;
    pendingFocus.current = { index, edit };
    setOpenId(edit ? id : null);
  };
  const move = (index, delta) => {
    pendingFocus.current = { index: index + delta };
    onMove(index, delta);
  };

  return <div className="preview-stack cv-entry-list" ref={list}>
    {entries.map((entry, index) => {
      const open = entry.id === openId;
      const panel = `${prefix}-${index}`;
      const text = detailsText?.(entry);
      const [heading, ...context] = fields.map((key) => String(entry[key] ?? "").trim()).filter(Boolean);
      const title = heading || text?.trim().slice(0, 80) || `Untitled ${noun} ${index + 1}`;
      const label = `${title}, ${index + 1} of ${entries.length}`;
      const handle = drag?.(index);
      return <div key={entry.id} className={`sub-card${handle?.className || ""}`} {...handle?.events}>
        <div className="cv-entry-heading">
          {handle?.button}
          <button type="button" className="workspace-section-toggle" aria-expanded={open}
            aria-controls={panel} onClick={() => toggle(entry.id, index)}>
            {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <span><strong>{title}</strong>
              {context.length > 0 && <span className="helper">{context.join(" · ")}</span>}
            </span>
          </button>
          <button type="button" className="icon-button" aria-label={`Move ${label} up`}
            disabled={!index} onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
          <button type="button" className="icon-button" aria-label={`Move ${label} down`}
            disabled={index === entries.length - 1} onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
        </div>
        <div id={panel} hidden={!open}>
          <div className="preview-stack">
            <div className="field-grid">
              {fields.map((key) => <label className="form-field" key={key}>
                {key[0].toUpperCase() + key.slice(1)}
                <input value={entry[key] ?? ""} onChange={(event) => onChange(index, { [key]: event.target.value })} />
              </label>)}
            </div>
            {detailsText && <>
              <label className="form-field">Details (one per line)
                <textarea rows={5} value={text} onChange={(event) => onDetails(index, event.target.value)} />
              </label>
              {suggestion(entry, index, text)}
            </>}
            <div className="sub-card-header">
              <button type="button" className="btn-danger" aria-label={`Remove ${label}`} onClick={() => {
                pendingFocus.current = { index: Math.min(index, entries.length - 2) };
                setOpenId(null);
                onRemove(index);
              }}><Trash2 size={16} /> Remove</button>
              <button type="button" className="ghost" onClick={() => toggle(entry.id, index)}>Done</button>
            </div>
          </div>
        </div>
      </div>;
    })}
    {!entries.length && <p className="helper">No entries yet.</p>}
    <button type="button" className="ghost" onClick={() => toggle(onAdd(), entries.length)}>Add {noun}</button>
  </div>;
}
