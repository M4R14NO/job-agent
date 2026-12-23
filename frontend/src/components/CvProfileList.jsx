import { useId, useMemo, useState } from "react";
import { Badge, Button, Input } from "@chakra-ui/react";
import { ChevronDown, ChevronRight, FileText, Minus, MoreHorizontal, Plus, Search } from "lucide-react";
import { CV_OUTPUT_LANGUAGES } from "../constants/outputLanguages";
import CvDesignThumbnail from "./CvDesignThumbnail";
import { groupCvProfiles } from "../workflow/profiles/groupCvProfiles";
import { statusLabel } from "../workflow/profiles/applications";
import "./profile-list.css";

const formatDateTime = (value) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit"
  });
};

const normalizeText = (value) => String(value || "").toLowerCase();

const fuzzyFieldMatch = (query, text) => {
  const q = normalizeText(query).trim();
  const t = normalizeText(text);
  if (!q || q.length < 4) return false;
  if (t.includes(q)) return true;
  let qi = 0;
  let startIndex = -1;
  let endIndex = -1;
  for (let ti = 0; ti < t.length && qi < q.length; ti += 1) {
    if (t[ti] === q[qi]) {
      if (startIndex === -1) startIndex = ti;
      endIndex = ti;
      qi += 1;
    }
  }
  if (qi !== q.length) return false;
  // Reject very wide matches to avoid matching almost every row.
  const span = endIndex - startIndex + 1;
  return span <= q.length * 3;
};

const profileSearchFields = (profile) => [
  profile.profile_id,
  profile.company,
  profile.application_status,
  profile.application_date,
  profile.job_title,
  profile.job_description,
  profile.job_url,
  profile.template_id,
  profile.audit?.raw_resume_text,
  JSON.stringify(profile.data || {})
];

const profileMatchesQuery = (profile, query) => {
  const normalized = normalizeText(query).trim();
  if (!normalized) return true;
  const terms = normalized.split(/\s+/).filter(Boolean);
  const fields = profileSearchFields(profile).map((field) => normalizeText(field));
  return terms.every((term) => fields.some((field) => field.includes(term) || fuzzyFieldMatch(term, field)));
};


export default function CvProfileList({
  profiles, loading, error, onRetry, activeId, onOpen, selectedIds, setSelectedIds, disabled, actions,
  onDownload, onDuplicate, onTailor, copyDisabled
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updated");
  const [status, setStatus] = useState("");
  const [showRelated, setShowRelated] = useState(true);
  const [collapsed, setCollapsed] = useState(new Set());
  const listId = useId();
  const statuses = new Set(profiles.map((profile) => profile.application_status || "base"));
  if (status) statuses.add(status);
  const sorted = useMemo(() => [...profiles]
    .sort((a, b) => {
      if (sort === "updated") {
        const time = (item) => Date.parse(item.updated_at || item.created_at) || 0;
        return time(b) - time(a);
      }
      return normalizeText(a[sort]).localeCompare(normalizeText(b[sort]), undefined, { numeric: true });
    }), [profiles, sort]);
  const visible = useMemo(() => sorted.filter((profile) => profileMatchesQuery(profile, query)
    && (!status || (profile.application_status || "base") === status)), [sorted, query, status]);
  const { families, selectable, related } = useMemo(
    () => groupCvProfiles(sorted, visible, collapsed, showRelated),
    [sorted, visible, collapsed, showRelated]
  );
  const allSelected = selectable.length > 0 && selectable.every(({ profile_id }) => selectedIds.has(profile_id));

  const toggleSelection = (items, checked) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      for (const { profile_id } of items) {
        if (checked) next.add(profile_id);
        else next.delete(profile_id);
      }
      return next;
    });
  };

  return (
    <section aria-label="CV list" className="cv-library">
      <div className="cv-library-tools">
        <div className="cv-library-search">
          <Search size={16} aria-hidden="true" />
          <Input type="search" aria-label="Search CVs" placeholder="Search CVs, companies or roles"
            value={query} onChange={(event) => { setQuery(event.target.value); setCollapsed(new Set()); }} />
        </div>
        <select aria-label="Sort CVs" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="updated">Recently updated</option>
          <option value="profile_id">CV name</option>
          <option value="company">Company</option>
          <option value="job_title">Job title</option>
          <option value="application_status">Status</option>
          <option value="template_id">Template</option>
          <option value="revision">Revision</option>
        </select>
        <select aria-label="Filter CVs by status" value={status} onChange={(event) => { setStatus(event.target.value); setCollapsed(new Set()); }}>
          <option value="">All CVs</option>
          {[...statuses].sort().map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
        </select>
        {actions}
      </div>
      {profiles.length > 0 && (
        <div className="cv-library-selection">
          <label>
            <input type="checkbox" checked={allSelected} disabled={!selectable.length}
              onChange={(event) => toggleSelection(selectable, event.target.checked)} />
            Select all ({selectable.length})
          </label>
          {related > 0 && (
            <Button variant="outline" size="sm" aria-expanded={showRelated} onClick={() => setShowRelated(!showRelated)}>
              {showRelated ? "Hide" : "Show"} {related} related {related === 1 ? "CV" : "CVs"} outside results
              {showRelated ? <ChevronDown /> : <ChevronRight />}
            </Button>
          )}
          {selectedIds.size > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
              Clear selection ({selectedIds.size})
            </Button>
          )}
        </div>
      )}
      {loading ? <p role="status">Loading CVs...</p> : error ? (
        <div className="cv-library-empty" role="alert">
          <p>Could not load CVs: {error}</p>
          {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Retry loading CVs</Button>}
        </div>
      ) : !visible.length ? (
        <div className="cv-library-empty" role="status">
          <FileText size={26} aria-hidden="true" />
          {profiles.length ? "No CVs match your search or filters." : "No CVs yet. Create a CV or import a JSON file to get started."}
          {profiles.length > 0 && <Button size="sm" variant="outline" onClick={() => { setQuery(""); setStatus(""); }}>Clear search and filters</Button>}
        </div>
      ) : (
        <ul className="cv-library-tree">
          {renderRows(families)}
        </ul>
      )}
    </section>
  );

  function renderRows(nodes) {
    return nodes.map(({ profile, context, depth, copies, source }) => {
      const id = profile.profile_id;
      const infoId = `${listId}-${encodeURIComponent(id)}`;
      const expanded = !collapsed.has(id);
      const hasCopies = copies.length > 0;
      const job = [profile.job_title, profile.company].filter(Boolean).join(" · ");
      return (
        <li key={id} data-profile-id={id} style={{ "--depth": Math.min(depth, 3) }}
          className={depth > 3 ? "cv-library-deep" : undefined}>
          <div className="cv-library-row" data-context={context || undefined}>
            {!context && <label className="cv-library-select">
              <input type="checkbox" aria-label={`Select profile ${id}`} checked={selectedIds.has(id)}
                disabled={profile.__isDraftEntry} onChange={(event) => toggleSelection([profile], event.target.checked)} />
            </label>}
            {hasCopies ? (
              <button type="button" className="cv-library-collapse" aria-expanded={expanded}
                aria-label={`${expanded ? "Hide" : "Show"} copies of ${id}`}
                onClick={() => {
                  const next = new Set(collapsed);
                  if (expanded) next.add(id);
                  else next.delete(id);
                  setCollapsed(next);
                }}>
                {expanded ? <Minus size={22} /> : <Plus size={22} />}
              </button>
            ) : depth > 0 && <span className="cv-library-dot" aria-hidden="true" />}
            <button type="button" aria-label={`Open CV ${id}`} aria-current={activeId === id || undefined}
              aria-describedby={infoId} className="cv-library-open"
              onClick={() => onOpen(profile)} disabled={disabled}>
              <CvDesignThumbnail key={profile.template_id} profile={profile} />
              <span className="cv-library-info" id={infoId}>
                <span className="cv-library-name">
                  <strong>{id}</strong>
                  {job && <span>{job}</span>}
                  <span className="cv-library-meta">
                    {CV_OUTPUT_LANGUAGES.find(({ value }) => value === (profile.audit?.output_language
                      || profile.audit?.final_template_payload?.output_language || "english"))?.label || "Unknown language"}
                    {" · "}
                    {profile.template_id === "hipstercv" ? "HipsterCV" : "AwesomeCV"}
                    {" · "}<span>Updated {formatDateTime(profile.updated_at || profile.created_at)}</span>
                  </span>
                  <small>Design preview{context && " · Outside results"}</small>
                </span>
                {profile.application_status && profile.application_status !== "base" && <Badge>{statusLabel(profile.application_status)}</Badge>}
                {source && <span className={depth ? "cv-library-source" : "cv-library-origin"}>Copy of {source.profile_id}</span>}
                {hasCopies && <Badge className="cv-library-relation">
                  {!source && "Starting CV · "}{copies.length} {copies.length === 1 ? "copy" : "copies"}
                </Badge>}
              </span>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
            {!context && (onDownload || onDuplicate || onTailor) && !profile.__isDraftEntry && (
              <details className="cv-library-row-menu" name="cv-library-row-actions">
                <summary aria-label={`Actions for ${id}`}><MoreHorizontal size={20} /></summary>
                <div className="cv-library-row-actions">
                  {[
                    ["Open editor", onOpen, disabled],
                    ["Download PDF", onDownload, disabled],
                    ["Duplicate", onDuplicate, disabled || copyDisabled],
                    ["Tailor to job", onTailor, disabled]
                  ].filter(([, action]) => action).map(([label, action, unavailable]) => (
                    <button key={label} type="button" disabled={unavailable} onClick={(event) => {
                      event.currentTarget.closest("details").open = false;
                      action(profile);
                    }}>{label}</button>
                  ))}
                </div>
              </details>
            )}
          </div>
          {expanded && hasCopies && <ul>{renderRows(copies)}</ul>}
        </li>
      );
    });
  }
}
