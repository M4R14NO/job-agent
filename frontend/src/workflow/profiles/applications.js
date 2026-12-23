export const APPLICATION_STATUSES = [
  ["", "Not set"], ["in-prep", "In preparation"], ["applied", "Applied"],
  ["invited", "Invited"], ["interviewing", "Interviewing"], ["offer", "Offer"],
  ["rejected", "Rejected"], ["closed", "Closed"]
];

const text = (value) => value?.trim() || "";
const labels = new Map(APPLICATION_STATUSES);
export const statusLabel = (value) => labels.get(text(value)) || (value === "base" ? "Not set" : value);
export const profileStatus = (profile) => {
  const value = text(profile.application_status);
  return value === "base" ? "" : value;
};
const context = (profile) => [profile.company, profile.job_title, profile.job_description].map(text);

function applicationKey(profile, byId) {
  const url = text(profile.job_url);
  if (url) return `url:${url}`;
  const fields = context(profile);
  const seen = new Set();
  while (profile.branch_reason === "duplicate" && !seen.has(profile)) {
    seen.add(profile);
    const parent = byId.get(profile.parent_profile_id);
    if (!parent || text(parent.job_url) || context(parent).some((value, i) => value !== fields[i])) break;
    profile = parent;
  }
  return `cv:${profile.profile_id}`;
}

export function groupApplications(profiles) {
  const byId = new Map(profiles.map((profile) => [profile.profile_id, profile]));
  const groups = new Map();
  for (const profile of profiles) {
    const status = text(profile.application_status);
    if (!context(profile).some(Boolean) && !text(profile.job_url) && !text(profile.application_date)
      && (!status || status === "base")) continue;
    const key = applicationKey(profile, byId);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(profile);
  }
  const timestamp = (profile) => Date.parse(profile.updated_at) || 0;
  return Array.from(groups, ([key, documents]) => {
    documents.sort((a, b) => timestamp(b) - timestamp(a));
    const latest = documents[0];
    const date = text(latest.application_date);
    return {
      key, profiles: documents, company: text(latest.company), title: text(latest.job_title),
      status: profileStatus(latest),
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date))
        && new Date(date).toISOString().startsWith(date) ? date : ""
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
}
