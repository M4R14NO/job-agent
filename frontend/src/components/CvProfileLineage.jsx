import { Button } from "@chakra-ui/react";
import { ChevronDown, ChevronRight, CornerUpLeft } from "lucide-react";

export default function CvProfileLineage({ profile, profilesById, copies, onOpen, disabled }) {
  const origins = [];
  const seen = new Set([profile.profile_id]);
  let parentId = profile.parent_profile_id;
  while (parentId && !seen.has(parentId)) {
    const parent = profilesById.get(parentId);
    if (!parent) break;
    origins.push(parent);
    seen.add(parentId);
    parentId = parent.parent_profile_id;
  }
  if (!origins.length && !copies.length) return null;

  return (
    <details className="cv-library-lineage">
      <summary aria-label={`Origin and copies of ${profile.profile_id}`}>
        <ChevronDown size={16} aria-hidden="true" />
        {origins.length > 0 && "Origin"}
        {origins.length > 0 && copies.length > 0 && " · "}
        {copies.length > 0 && `Copies (${copies.length})`}
      </summary>
      {origins.length > 0 && (
        <div role="group" aria-label={`Origins of ${profile.profile_id}`}>
          {origins.map((origin, index) => (
            <Button key={origin.profile_id} variant="ghost" size="sm" disabled={disabled}
              aria-label={`Open origin CV ${origin.profile_id}`} onClick={() => onOpen(origin)}>
              <CornerUpLeft size={16} aria-hidden="true" />
              <span>{index === 0 ? "Origin" : "Earlier origin"}: {origin.profile_id}</span>
            </Button>
          ))}
        </div>
      )}
      {copies.length > 0 && (
        <div role="group" aria-label={`Copies of ${profile.profile_id}`}>
          {copies.map((copy) => (
            <Button key={copy.profile_id} variant="ghost" size="sm" disabled={disabled}
              aria-label={`Open copy CV ${copy.profile_id}`} onClick={() => onOpen(copy)}>
              <span>{copy.profile_id}</span>
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          ))}
        </div>
      )}
    </details>
  );
}
