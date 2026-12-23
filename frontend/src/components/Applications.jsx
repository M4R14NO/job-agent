import { useMemo, useState } from "react";
import { Badge, Button } from "@chakra-ui/react";
import { FileText, RotateCcw } from "lucide-react";
import { APPLICATION_STATUSES, groupApplications } from "../workflow/profiles/applications";

const labels = new Map(APPLICATION_STATUSES);
const statusLabel = (status) => status ? labels.get(status) || status : "Unknown status";
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
});

export default function Applications({ profiles, loading, error, onRetry, onOpen, disabled }) {
  const applications = useMemo(() => groupApplications(profiles), [profiles]);
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const statuses = new Set(applications.map((item) => item.status));
  if (status !== "all") statuses.add(status);
  const matches = applications.filter((item) =>
    (status === "all" || item.status === status) &&
    (!from || item.date >= from) && (!to || (item.date && item.date <= to)));

  return <section className="cv-applications" aria-label="Applications">
    <div className="cv-application-filters">
      <label>Status
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All statuses</option>
          {[...statuses].sort().map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
        </select>
      </label>
      <label>From<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} /></label>
      <label>To<input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} /></label>
      <Button variant="outline" size="sm" onClick={() => {
        setStatus("all");
        setFrom("");
        setTo("");
      }}><RotateCcw size={15} />Reset</Button>
    </div>
    {error ? <div className="cv-library-empty">
      <p role="alert">{error}</p><Button onClick={() => onRetry()}>Retry</Button>
    </div> : loading && !profiles.length ? <p role="status">Loading applications...</p>
      : !applications.length ? <p className="cv-library-empty">No applications yet. Add job or application details in Job &amp; AI.</p>
      : from && to && from > to ? <p role="alert">From must not be later than To.</p>
      : !matches.length ? <p role="status" className="cv-library-empty">No matching applications. Try resetting the filters.</p>
      : <>
        <p role="status">{matches.length} {matches.length === 1 ? "application" : "applications"}</p>
        <ul>
          {matches.map((item) => <li key={item.key}>
            <div><strong>{item.company || "Unknown company"}</strong><p>{item.title || "Unknown job title"}</p></div>
            <div className="cv-application-meta">
              <Badge>{statusLabel(item.status)}</Badge>
              {item.date ? <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time> : "Unknown date"}
            </div>
            <div className="cv-application-links">
              {item.profiles.map((profile) => <Button key={profile.profile_id} variant="ghost" colorPalette="blue"
                aria-label={`Open CV ${profile.profile_id}`} disabled={disabled} onClick={() => onOpen(profile)}>
                <FileText size={16} />{profile.profile_id}
              </Button>)}
            </div>
          </li>)}
        </ul>
      </>}
  </section>;
}
