import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, ListOrdered, Plus } from "lucide-react";

export function SectionMenu({ className, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const menu = ref.current;
    const dismiss = (event) => {
      if (!menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  return <details className={className} ref={ref} onToggle={(event) => setOpen(event.currentTarget.open)}
    onKeyDown={(event) => {
      if (event.key !== "Escape" || !ref.current.open) return;
      event.stopPropagation();
      ref.current.open = false;
      ref.current.querySelector("summary").focus();
    }}>{children}</details>;
}

export default function CvSectionControls({ groups, labels, hiddenSections, onAdd, onReorder, onEdit }) {
  const [announcement, setAnnouncement] = useState("");
  const [dragged, setDragged] = useState(null);
  const rows = useRef({});
  const pendingFocus = useRef(null);
  const orderSignature = groups.map((group) => group.order.join(",")).join("|");

  useEffect(() => {
    const key = pendingFocus.current;
    if (!key) return;
    pendingFocus.current = null;
    rows.current[key]?.focus({ preventScroll: true });
    rows.current[key]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [orderSignature]);

  const move = (group, key, targetIndex) => {
    const index = group.order.indexOf(key);
    if (index < 0 || index === targetIndex || targetIndex < 0 || targetIndex >= group.order.length) return;
    const next = [...group.order];
    next.splice(index, 1);
    next.splice(targetIndex, 0, key);
    pendingFocus.current = key;
    onReorder(group.id, next);
    setAnnouncement(`${labels[key]} moved to position ${targetIndex + 1} of ${next.length} in ${group.label}.`);
  };

  return (
    <div className="workspace-section-controls">
      <SectionMenu className="workspace-add-section">
        <summary className="secondary" aria-label="Add section" title="Add section"><Plus size={16} /><span>Add section</span></summary>
        <div className="workspace-section-panel workspace-section-add-list">
          <p className="helper">Each supported section can appear once. Existing content is kept when hidden.</p>
          {hiddenSections.length ? hiddenSections.map((key) => (
            <button key={key} type="button" className="ghost" aria-label={`Add ${labels[key]} section`}
              onClick={() => onAdd(key)}><Plus size={14} /> {labels[key]}</button>
          )) : <p className="helper">All supported sections are already added.</p>}
        </div>
      </SectionMenu>
      <SectionMenu className="workspace-organize-sections">
        <summary className="secondary" aria-label="Organize sections" title="Organize sections"><ListOrdered size={16} /><span>Organize sections</span></summary>
        <div className="workspace-section-panel">
        <p className="helper">
          Use the drag handle or Move up/down buttons. Personal information stays first.
          {groups.length > 1 ? " Sections stay in their template column; Contact stays first in the sidebar." : ""}
        </p>
        <div className="workspace-section-order-fixed"><strong>Personal information</strong><span>Fixed</span></div>
        {groups.map((group) => (
          <div key={group.id} className="workspace-section-order-group" role="group" aria-label={group.label}>
            {groups.length > 1 && <h4>{group.label}</h4>}
            {group.id === "sidebar" && <div className="workspace-section-order-fixed"><strong>Contact</strong><span>Fixed</span></div>}
            <ol aria-label={`${group.label} section order`}>
              {group.order.map((key, index) => (
                <li key={key} data-section-key={key} tabIndex={-1} ref={(node) => { rows.current[key] = node; }}
                  aria-label={`${labels[key]}, position ${index + 1} of ${group.order.length}`}
                  className={`workspace-section-order-row${dragged?.key === key ? " is-dragged" : ""}`}
                  onDragOver={(event) => { if (dragged?.groupId === group.id) event.preventDefault(); }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (dragged?.groupId === group.id) move(group, dragged.key, index);
                    setDragged(null);
                  }}>
                  <button type="button" className="ghost workspace-section-grip" draggable
                    aria-label={`Drag ${labels[key]} to reorder`} title="Drag within this column, or use Move up/down"
                    onPointerDown={(event) => { event.currentTarget.draggable = event.pointerType === "mouse"; }}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", key);
                      setDragged({ key, groupId: group.id });
                    }}
                    onDragEnd={() => setDragged(null)}><GripVertical size={16} /></button>
                  <button type="button" className="ghost workspace-section-order-label" onClick={() => onEdit(key)}>
                    {labels[key]}
                  </button>
                  <button type="button" className="ghost" aria-label={`Move ${labels[key]} up`}
                    disabled={index === 0} onClick={() => move(group, key, index - 1)}><ArrowUp size={16} /></button>
                  <button type="button" className="ghost" aria-label={`Move ${labels[key]} down`}
                    disabled={index === group.order.length - 1} onClick={() => move(group, key, index + 1)}><ArrowDown size={16} /></button>
                </li>
              ))}
            </ol>
          </div>
        ))}
        </div>
      </SectionMenu>
      <span className="workspace-section-announcement" role="status" aria-live="polite" aria-atomic="true">{announcement}</span>
    </div>
  );
}
