import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { DEFAULT_TEMPLATE_THEME_COLORS, normalizeHexColor } from "../workflow/profiles/profilePayloadUtils";
import "./profile-list.css";

export default function CvDesignThumbnail({ profile }) {
  const image = useRef(null);
  const canvas = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const template = profile.template_id;
  const supported = Object.hasOwn(DEFAULT_TEMPLATE_THEME_COLORS, template);
  const color = normalizeHexColor(profile.theme_color, DEFAULT_TEMPLATE_THEME_COLORS[template]);

  useEffect(() => {
    if (!loaded || failed) return;
    try {
      const context = canvas.current.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Canvas rendering is unavailable");
      context.drawImage(image.current, 0, 0, 144, 204);
      const pixels = context.getImageData(0, 0, 144, 204);
      const rgb = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
      for (let i = 0; i < pixels.data.length; i += 4) {
        const red = pixels.data[i];
        const green = pixels.data[i + 1];
        const blue = pixels.data[i + 2];
        // The bundled samples use teal accents; preserve neutral text and paper.
        if (Math.min(green, blue) - red > 20) {
          pixels.data[i] = rgb[0];
          pixels.data[i + 1] = rgb[1];
          pixels.data[i + 2] = rgb[2];
        }
      }
      context.putImageData(pixels, 0, 0);
    } catch (error) {
      console.error("Could not display CV design preview", error);
      setFailed(true);
    }
  }, [color, loaded, failed]);

  const unavailable = !supported || failed;
  return (
    <span className="cv-design-thumbnail" role="img"
      aria-label={unavailable ? `No design preview for ${profile.profile_id}` : `Design preview for ${profile.profile_id}, ${template}, ${color}; sample layout, not PDF content`}
      title={unavailable ? "No design preview available" : "Design preview only; not the current PDF"}
      data-color={unavailable ? undefined : color}>
      {!unavailable && <>
        <img ref={image} src={`${import.meta.env.BASE_URL}template-previews/preview-${template}.png`}
          alt="" loading="lazy" decoding="async" width="48" height="68"
          onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
        <canvas ref={canvas} width="144" height="204" aria-hidden="true" hidden={!loaded} />
      </>}
      {(!loaded || unavailable) && <FileText size={22} aria-hidden="true" />}
    </span>
  );
}
