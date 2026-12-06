import { Link } from "react-router";
import type { Video } from "../types";
import { ownerOf } from "../types";
import { formatDuration, formatRelativeDate, formatViews } from "../lib/format";

export function VideoCard({ video, compact = false }: { video: Video; compact?: boolean }) {
  const owner = ownerOf(video.owner);
  return (
    <article className={`video-card${compact ? " video-card-compact" : ""}`}>
      <Link className="video-thumb" to={`/watch/${video._id}`} aria-label={`Watch ${video.title}`}>
        {video.thumbnail ? <img src={video.thumbnail} alt="" loading="lazy" /> : <div className="thumb-fallback">V</div>}
        <span className="duration">{formatDuration(video.duration)}</span>
      </Link>
      <div className="video-card-body">
        {!compact && <Link to={`/channels/${owner.username || ""}`} className="avatar-link" aria-label={`Visit ${owner.fullName || "channel"}`}>
          {owner.avatar ? <img src={owner.avatar} alt="" /> : <span className="avatar-fallback">{(owner.fullName || "V").slice(0, 1)}</span>}
        </Link>}
        <div className="video-card-copy">
          <Link to={`/watch/${video._id}`} className="video-title">{video.title}</Link>
          <Link to={`/channels/${owner.username || ""}`} className="video-owner">{owner.fullName || owner.username || "Unknown creator"}</Link>
          <p className="video-meta">{formatViews(video.views)} views <span>·</span> {formatRelativeDate(video.createdAt)}</p>
        </div>
      </div>
    </article>
  );
}

