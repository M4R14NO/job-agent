import { useMemo, useState } from "react";
import { Badge, Button, Input } from "@chakra-ui/react";
import { ChevronRight, FileText, MoreHorizontal, Search } from "lucide-react";
import { CV_OUTPUT_LANGUAGES } from "../constants/outputLanguages";
import CvDesignThumbnail from "./CvDesignThumbnail";
import CvProfileLineage from "./CvProfileLineage";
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
  const { profilesById, copiesById } = useMemo(() => {
    const saved = profiles.filter((profile) => !profile.__isDraftEntry);
    const profilesById = new Map(saved.map((profile) => [profile.profile_id, profile]));
    const copiesById = new Map();
    for (const profile of saved) {
      const parentId = profile.parent_profile_id;
      if (!profilesById.has(parentId) || parentId === profile.profile_id) continue;
      if (!copiesById.has(parentId)) copiesById.set(parentId, []);
      copiesById.get(parentId).push(profile);
    }
    return { profilesById, copiesById };
  }, [profiles]);
  const statuses = [...new Set(profiles.map((profile) => profile.application_status || "base"))].sort();
  const visible = useMemo(() => profiles
    .filter((profile) => profileMatchesQuery(profile, query)
      && (!status || (profile.application_status || "base") === status))
    .sort((a, b) => {
      if (sort === "updated") {
        const time = (item) => Date.parse(item.updated_at || item.created_at) || 0;
        return time(b) - time(a);
      }
      return normalizeText(a[sort]).localeCompare(normalizeText(b[sort]), undefined, { numeric: true });
    }), [profiles, query, sort, status]);
  const selectable = visible.filter((profile) => !profile.__isDraftEntry);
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
            value={query} onChange={(event) => setQuery(event.target.value)} />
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
        <select aria-label="Filter CVs by status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All CVs</option>
          {statuses.map((value) => <option key={value} value={value}>{value === "base" ? "Base CV" : value}</option>)}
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
        <ul>
          {visible.map((profile) => {
            const id = profile.profile_id;
            const job = [profile.job_title, profile.company].filter(Boolean).join(" · ");
            return (
              <li key={id} data-profile-id={id}>
                <label className="cv-library-select">
                  <input type="checkbox" aria-label={`Select profile ${id}`} checked={selectedIds.has(id)}
                    disabled={profile.__isDraftEntry} onChange={(event) => toggleSelection([profile], event.target.checked)} />
                </label>
                <button type="button" aria-label={`Open CV ${id}`} aria-current={activeId === id || undefined}
                  onClick={() => onOpen(profile)} disabled={disabled}>
                  <CvDesignThumbnail key={profile.template_id} profile={profile} />
                  <span className="cv-library-name">
                    <strong>{id}</strong>
                    {job && <span>{job}</span>}
                    <small>Design preview</small>
                  </span>
                  <Badge>{profile.application_status || "Base CV"}</Badge>
                  <span className="cv-library-meta">
                    {CV_OUTPUT_LANGUAGES.find(({ value }) => value === (profile.audit?.output_language
                      || profile.audit?.final_template_payload?.output_language || "english"))?.label || "Unknown language"}
                    {" · "}
                    {profile.template_id === "hipstercv" ? "HipsterCV" : "AwesomeCV"}
                    {" · Updated "}{formatDateTime(profile.updated_at || profile.created_at)}
                  </span>
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
                {!profile.__isDraftEntry && (
                  <CvProfileLineage profile={profile} profilesById={profilesById}
                    copies={copiesById.get(id) || []} onOpen={onOpen} disabled={disabled} />
                )}
                {(onDownload || onDuplicate || onTailor) && !profile.__isDraftEntry && (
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
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
