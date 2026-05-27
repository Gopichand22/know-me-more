import { YOUTUBE } from "@/lib/config";

/**
 * Reusable "Subscribe on YouTube" call-to-action.
 * `variant="banner"` is a full-width card; `variant="inline"` is a compact link row.
 */
export default function YouTubeCta({
  variant = "banner",
  message = "Enjoying the game? Subscribe to my YouTube! 🎬",
}: {
  variant?: "banner" | "inline";
  message?: string;
}) {
  if (variant === "inline") {
    return (
      <a
        className="yt-inline"
        href={YOUTUBE.subscribeUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        ▶️ Subscribe on YouTube
      </a>
    );
  }

  return (
    <a
      className="yt-banner"
      href={YOUTUBE.subscribeUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className="yt-icon">▶</span>
      <span className="yt-text">
        <strong>{message}</strong>
        <span className="yt-handle">{YOUTUBE.handle}</span>
      </span>
      <span className="yt-btn">Subscribe</span>
    </a>
  );
}
