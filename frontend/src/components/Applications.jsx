import { useMemo, useRef, useState } from "react";
import { Badge, Button } from "@chakra-ui/react";
import { ChevronDown, ChevronUp, FileText, Pencil, RotateCcw, SlidersHorizontal } from "lucide-react";
import { APPLICATION_STATUSES, groupApplications, profileStatus, statusLabel } from "../workflow/profiles/applications";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
});

function StatusEditor({ profile, disabled, dirty, onCancel, onSave }) {
  const initial = profileStatus(profile);
  const [value, setValue] = useState(initial);
  const [failure, setFailure] = useState(null);
  const submit = async (event) => {
    event.preventDefault();
    if (disabled || dirty || value === initial) return;
    setFailure(null);
    try {
      await onSave(profile, value);
    } catch (err) {
      setFailure(err);
    }
  };
  return <form className="cv-status-editor" onSubmit={submit} onKeyDown={event => {
    if (event.key === "Escape" && !disabled) {
      event.preventDefault();
      onCancel();
    }
  }}>
    <strong>Change status only for {profile.profile_id}</strong>
    <label>Application status
      <select autoFocus value={value} disabled={disabled || dirty} onChange={event => setValue(event.target.value)}>
        {APPLICATION_STATUSES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <Button type="button" variant="outline" disabled={disabled} onClick={onCancel}>Cancel</Button>
    <Button type="submit" colorPalette="blue" disabled={disabled || dirty || value === initial}>Save status</Button>
    {dirty && <p role="alert">Save your editor changes before changing this status.</p>}
    {failure && <p role="alert">{failure.message || "Could not save status. Try again."}</p>}
  </form>;
}

export default function Applications({ profiles, loading, error, onRetry, onOpen, disabled, onSaveStatus, dirtyId }) {
  const applications = useMemo(() => groupApplications(profiles), [profiles]);
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState("");
  const trigger = useRef(null);
  const filters = useRef(null);
  const busy = disabled || saving || loading;
  const activeFilters = [status !== "all" && statusLabel(status), from && `From ${from}`, to && `To ${to}`].filter(Boolean);
  const edit = (event, profile) => {
    trigger.current = event.currentTarget;
    setNotice("");
    setConflict("");
    setEditing(profile);
  };
  const close = () => {
    setEditing(null);
    requestAnimationFrame(() => {
      if (trigger.current?.isConnected && !trigger.current.disabled) trigger.current.focus();
      else filters.current?.focus();
    });
  };
  const save = async (profile, value) => {
    setSaving(true);
    try {
      await onSaveStatus(profile, value);
      setNotice(`${profile.profile_id}: ${statusLabel(value)} saved.`);
      close();
    } catch (err) {
      if (err.status !== 409) throw err;
      setConflict(`${profile.profile_id} changed elsewhere. Review its current status before trying again.`);
      await onRetry();
      close();
    } finally {
      setSaving(false);
    }
  };
  const editor = editing && <StatusEditor key={editing.profile_id} profile={editing} disabled={busy}
    dirty={editing.profile_id === dirtyId} onSave={save} onCancel={close} />;
  const statuses = new Set(applications.map((item) => item.status));
  if (status !== "all") statuses.add(status);
  const matches = applications.filter((item) =>
    (status === "all" || item.status === status) &&
    (!from || item.date >= from) && (!to || (item.date && item.date <= to)));

  return <section className="cv-applications" aria-label="Applications">
    <div className="cv-application-toolbar">
      <strong role="status">{!error && !loading && `${matches.length} ${matches.length === 1 ? "application" : "applications"}`}</strong>
      <Button ref={filters} variant="outline" aria-expanded={filtersOpen} disabled={saving}
        onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={16} />Filters</Button>
    </div>
    {!filtersOpen && activeFilters.length > 0 && <p>{activeFilters.join(" · ")}</p>}
    {filtersOpen && <fieldset className="cv-application-filters" disabled={saving} onChange={() => setEditing(null)}>
      <label>Status
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All statuses</option>
          {[...statuses].sort().map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
        </select>
      </label>
      <label>From<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} /></label>
      <label>To<input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} /></label>
      <Button variant="outline" size="sm" onClick={() => {
        setEditing(null);
        setStatus("all");
        setFrom("");
        setTo("");
      }}><RotateCcw size={16} />Reset</Button>
    </fieldset>}
    {notice && <p role="status">{notice}</p>}
    {conflict && <p role="alert">{conflict}</p>}
    {error ? <div className="cv-library-empty">
      <p role="alert">{error}</p><Button onClick={() => onRetry()}>Retry</Button>
    </div> : loading && !profiles.length ? <p role="status">Loading applications...</p>
      : !applications.length ? <p className="cv-library-empty">No applications yet. Add job or application details in Job &amp; AI.</p>
      : from && to && from > to ? <p role="alert">From must not be later than To.</p>
      : !matches.length ? <p role="status" className="cv-library-empty">No matching applications. Try resetting the filters.</p>
      : <>
        <p>Status and date reflect the last edited CV.</p>
        <ul>
          {matches.map(item => {
            const open = expanded === item.key;
            const count = item.profiles.length;
            const latest = item.profiles[0];
            const toggle = () => {
              setEditing(null);
              setExpanded(open ? null : item.key);
            };
            const Arrow = open ? ChevronUp : ChevronDown;
            return <li key={item.key}>
              <div><strong>{item.company || "Company not set"}</strong><p>{item.title || "—"}</p></div>
              <Button variant="ghost" disabled={busy}
                aria-label={count === 1 ? `Edit status for ${latest.profile_id}: ${statusLabel(item.status)}`
                  : `${statusLabel(item.status)}: ${open ? "hide" : "show"} CV statuses for ${item.company || item.title || latest.profile_id}`}
                aria-expanded={count > 1 ? open : undefined}
                onClick={event => count === 1 ? edit(event, latest) : toggle()}>
                <Badge colorPalette={item.status ? "blue" : "gray"}>{statusLabel(item.status)}</Badge>
                {count === 1 && <Pencil size={16} />}
              </Button>
              <div className="cv-application-meta">
                {item.date ? <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time> : "—"}
              </div>
              <Button variant="ghost" disabled={busy} aria-expanded={open} onClick={toggle}>
                {count} {count === 1 ? "CV" : "CVs"}<Arrow size={16} />
              </Button>
              {count === 1 && editing?.profile_id === latest.profile_id && editor}
              {open && <div className="cv-application-versions">
                {item.profiles.map(profile => <div key={profile.profile_id}>
                  <div className="cv-application-links">
                    <Button variant="ghost" colorPalette="blue" aria-label={`Open CV ${profile.profile_id}`}
                      disabled={busy} onClick={() => onOpen(profile)}><FileText size={16} />{profile.profile_id}</Button>
                    <Badge>{statusLabel(profileStatus(profile))}</Badge>
                    {count > 1 && <Button variant="ghost" disabled={busy} aria-label={`Edit status for ${profile.profile_id}`}
                      onClick={event => edit(event, profile)}>Edit status</Button>}
                  </div>
                  {count > 1 && editing?.profile_id === profile.profile_id && editor}
                </div>)}
              </div>}
            </li>;
          })}
        </ul>
      </>}
  </section>;
}
