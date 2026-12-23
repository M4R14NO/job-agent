export const ENTRY_SECTIONS = {
  experience: { noun: "experience", fields: ["title", "organization", "period", "location"], bullets: "exp_bullet" },
  volunteer: { noun: "volunteer role", fields: ["role", "organization", "period", "location"], bullets: "vol_bullet" },
  education: { noun: "education", fields: ["degree", "institution", "period", "location"], bullets: "edu_bullet" },
  honors: { noun: "award", fields: ["title", "issuer", "year", "location"], mapped: ["award", "event", "date", "location"] },
  certificates: { noun: "certificate", fields: ["title", "issuer", "year", "location"], mapped: ["title", "organization", "date", "location"] },
  writing: {
    noun: "publication", fields: ["title", "venue", "year", "role"],
    mapped: ["title", "location", "period", "role"], payloadField: "writings", notes: true
  }
};

export function emptyEntry(key, id) {
  const { fields, bullets, notes } = ENTRY_SECTIONS[key];
  const entry = { id, ...Object.fromEntries(fields.map((field) => [field, ""])) };
  if (bullets) entry.bullets = [];
  if (notes) entry.notes = "";
  return entry;
}

// Template mappings can truncate lists and details. Never rebuild the draft from them.
function previewItems(key, entries) {
  const { fields, mapped = fields, bullets, notes } = ENTRY_SECTIONS[key];
  return entries.map((entry) => {
    const item = Object.fromEntries(fields.map((field, index) => [mapped[index], entry[field]]));
    if (bullets) item.details = entry.bullets.map((bullet) => bullet.text);
    if (notes) {
      item.details = entry.notes.split("\n");
      if (!item.role && (item.title || item.location || item.period || entry.notes)) item.role = "Publication";
    }
    return item;
  });
}

export function restorePreviewEntries(payload, formData, canonicalFields) {
  const preview = { ...payload };
  for (const [key, { payloadField = key }] of Object.entries(ENTRY_SECTIONS)) {
    if (Array.isArray(payload[payloadField])) {
      preview[payloadField] = previewItems(key, formData[canonicalFields[key]]);
    }
  }
  return preview;
}

export function replaceCvEntries({ key, section, entries, formData, previewPayload }) {
  const draft = { ...formData, [section]: entries };
  if (!previewPayload) return { draft, preview: null };
  const { payloadField = key } = ENTRY_SECTIONS[key];
  const items = previewItems(key, entries);
  const hasContent = items.some((item) =>
    Object.values(item).flat().some((value) => String(value ?? "").trim())
  );
  return {
    draft,
    preview: {
      ...previewPayload, [payloadField]: items,
      sections: { ...previewPayload.sections, [key]: hasContent }
    }
  };
}
