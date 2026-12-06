import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownWideNarrow, ArrowUpRight, MessageCircle, Pencil, Send, ThumbsUp, Trash2, X } from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { ErrorPanel, EmptyState, Notice, PageLoading, SectionHeading, Spinner } from "../components/Primitives";
import { VideoCard } from "../components/VideoCard";
import { api, apiMessage, requestData } from "../lib/api";
import { formatRelativeDate, formatViews } from "../lib/format";
import { ownerOf, unwrapList, type ApiResponse, type ChannelProfile, type Comment, type Paginated, type Subscription, type Video } from "../types";

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const query = params.get("query") || "";
  const sortBy = params.get("sortBy") || "createdAt";
  const sortType = params.get("sortType") || "desc";
  useEffect(() => { setPage(1); }, [query, sortBy, sortType]);
  const videos = useQuery({
    queryKey: ["videos", query, sortBy, sortType, page],
    queryFn: () => requestData(api.get<ApiResponse<Paginated<Video> | Video[]>>("/videos", { params: { page, limit: 12, ...(query ? { query } : {}), sortBy, sortType } })),
  });
  const list = unwrapList(videos.data);
  const totalPages = !Array.isArray(videos.data) ? videos.data?.totalPages || 1 : 1;

  function updateSort(field: string, direction: string) {
    const next = new URLSearchParams(params);
    next.set("sortBy", field); next.set("sortType", direction);
    setParams(next); setPage(1);
  }

  if (videos.isPending) return <PageLoading />;
  if (videos.isError) return <ErrorPanel message={apiMessage(videos.error)} retry={() => void videos.refetch()} />;
  return <>
    <SectionHeading eyebrow={query ? "Search results" : "Your next watch"} title={query ? `Results for “${query}”` : "Explore videos"} detail={query ? `${videos.data && !Array.isArray(videos.data) ? videos.data.totalDocs ?? list.length : list.length} videos found` : "Fresh ideas, familiar voices, and unexpected discoveries."} action={<div className="sort-controls"><ArrowDownWideNarrow size={17} /><select aria-label="Sort videos" value={sortBy} onChange={(event) => updateSort(event.target.value, sortType)}><option value="createdAt">Newest</option><option value="views">Most viewed</option><option value="duration">Duration</option><option value="title">Title</option></select><button className="icon-button sort-direction" aria-label="Toggle sort direction" onClick={() => updateSort(sortBy, sortType === "asc" ? "desc" : "asc")}>{sortType === "asc" ? "↑" : "↓"}</button></div>} />
    {list.length ? <div className="video-grid">{list.map((video) => <VideoCard key={video._id} video={video} />)}</div> : <EmptyState title={query ? "No videos found" : "Nothing to watch yet"} detail={query ? "Try a different search or clear the filters." : "When creators publish videos, they’ll appear here."} action={query ? <button className="button button-secondary" onClick={() => { setParams({}); setPage(1); }}>Clear search</button> : undefined} />}
    {totalPages > 1 && <div className="pagination"><button className="button button-secondary" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><span>Page {page} of {totalPages}</span><button className="button button-secondary" disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button></div>}
  </>;
}

export function WatchPage() {
  const { videoId = "" } = useParams();
  const { user } = useAuth();
  const client = useQueryClient();
  const [content, setContent] = useState("");
  const [likedCommentIds, setLikedCommentIds] = useState<string[]>([]);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentContent, setEditCommentContent] = useState("");
  const videoQuery = useQuery({ queryKey: ["video", videoId], queryFn: () => requestData(api.get<ApiResponse<Video>>(`/videos/${videoId}`)), enabled: Boolean(videoId) });
  const commentsQuery = useQuery({ queryKey: ["comments", videoId], queryFn: () => requestData(api.get<ApiResponse<Paginated<Comment> | Comment[]>>(`/comments/${videoId}`, { params: { page: 1, limit: 30 } })), enabled: Boolean(videoId) });
  const likedQuery = useQuery({ queryKey: ["liked-videos"], queryFn: () => requestData(api.get<ApiResponse<Video[]>>("/likes/videos")) });
  const comments = unwrapList(commentsQuery.data);
  const liked = likedQuery.data?.some((video) => video._id === videoId) ?? false;
  const video = videoQuery.data;
  const owner = ownerOf(video?.owner);
  const isOwner = typeof video?.owner === "object" && video.owner?._id === user?._id;
  const likeMutation = useMutation({ mutationFn: () => requestData(api.post<ApiResponse<{ isLiked: boolean }>>(`/likes/toggle/v/${videoId}`)), onSuccess: () => client.invalidateQueries({ queryKey: ["liked-videos"] }) });
  const addComment = useMutation({ mutationFn: (text: string) => requestData(api.post<ApiResponse<Comment>>(`/comments/${videoId}`, { content: text })), onSuccess: () => { setContent(""); client.invalidateQueries({ queryKey: ["comments", videoId] }); } });
  const deleteComment = useMutation({ mutationFn: (id: string) => requestData(api.delete<ApiResponse<{ _id: string }>>(`/comments/c/${id}`)), onSuccess: () => client.invalidateQueries({ queryKey: ["comments", videoId] }) });
  const updateComment = useMutation({ mutationFn: ({ id, text }: { id: string; text: string }) => requestData(api.patch<ApiResponse<Comment>>(`/comments/c/${id}`, { content: text })), onSuccess: () => { setEditingCommentId(null); client.invalidateQueries({ queryKey: ["comments", videoId] }); } });
  const toggleCommentLike = useMutation({ mutationFn: (id: string) => requestData(api.post<ApiResponse<{ isLiked: boolean }>>(`/likes/toggle/c/${id}`)), onSuccess: (data, id) => setLikedCommentIds((ids) => data.isLiked ? [...new Set([...ids, id])] : ids.filter((value) => value !== id)) });

  function submitComment(event: FormEvent) { event.preventDefault(); if (content.trim()) addComment.mutate(content.trim()); }
  if (videoQuery.isPending) return <PageLoading />;
  if (videoQuery.isError || !video) return <ErrorPanel message={apiMessage(videoQuery.error)} retry={() => void videoQuery.refetch()} />;

  return <div className="watch-layout">
    <section className="watch-main"><div className="player-frame"><video controls playsInline poster={video.thumbnail} src={video.videoFile} aria-label={video.title} /></div>
      <div className="watch-title-row"><div><span className="eyebrow">Now playing</span><h1>{video.title}</h1></div><button className={`button ${liked ? "button-liked" : "button-secondary"}`} disabled={likeMutation.isPending} onClick={() => likeMutation.mutate()}><ThumbsUp size={17} fill={liked ? "currentColor" : "none"} />{liked ? "Liked" : "Like"}</button></div>
      <div className="watch-meta"><span>{formatViews(video.views)} views</span><span>·</span><span>{formatRelativeDate(video.createdAt)}</span>{!video.isPublished && <span className="status-pill">Unpublished</span>}</div>
      <div className="creator-strip"><Link to={`/channels/${owner.username || ""}`} className="creator-avatar">{owner.avatar ? <img src={owner.avatar} alt="" /> : <span>{owner.fullName?.slice(0, 1) || "V"}</span>}</Link><div className="creator-copy"><Link to={`/channels/${owner.username || ""}`}><strong>{owner.fullName || owner.username || "Creator"}</strong></Link><span>Creator channel</span></div>{isOwner && <Link to="/dashboard" className="button button-secondary">Manage video <ArrowUpRight size={15} /></Link>}</div>
      <div className="description-box"><p>{video.description || "No description provided."}</p></div>
      {likeMutation.isError && <Notice>{apiMessage(likeMutation.error)}</Notice>}
    </section>
    <section className="comments-panel"><div className="comments-heading"><div><span className="eyebrow">Join the conversation</span><h2>Comments <span>{comments.length}</span></h2></div><MessageCircle size={20} /></div>
      <form className="comment-compose" onSubmit={submitComment}><div className="small-avatar">{user?.avatar ? <img src={user.avatar} alt="" /> : user?.fullName.slice(0, 1)}</div><div className="compose-field"><textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={2000} placeholder="Share a thoughtful comment…" aria-label="Write a comment" /><div className="compose-actions"><span>{content.length}/2000</span><button className="button button-primary button-small" disabled={!content.trim() || addComment.isPending}><Send size={14} />{addComment.isPending ? "Posting" : "Comment"}</button></div></div></form>
      {addComment.isError && <Notice>{apiMessage(addComment.error)}</Notice>}
      {commentsQuery.isPending ? <Spinner label="Loading comments" /> : commentsQuery.isError ? <ErrorPanel message={apiMessage(commentsQuery.error)} retry={() => void commentsQuery.refetch()} /> : comments.length ? <div className="comment-list">{comments.map((comment) => { const commenter = ownerOf(comment.owner); const mine = typeof comment.owner === "object" ? comment.owner?._id === user?._id : comment.owner === user?._id; const commentLiked = likedCommentIds.includes(comment._id); return <article className="comment-item" key={comment._id}><div className="small-avatar">{commenter.avatar ? <img src={commenter.avatar} alt="" /> : (commenter.fullName || "U").slice(0, 1)}</div><div className="comment-copy"><div className="comment-byline"><strong>{commenter.fullName || commenter.username || "Community member"}</strong><span>{formatRelativeDate(comment.createdAt)}</span></div>{editingCommentId === comment._id ? <form className="edit-comment-form" onSubmit={(event) => { event.preventDefault(); if (editCommentContent.trim()) updateComment.mutate({ id: comment._id, text: editCommentContent.trim() }); }}><textarea value={editCommentContent} maxLength={2000} onChange={(event) => setEditCommentContent(event.target.value)} aria-label="Edit comment" /><div className="comment-actions"><button type="button" className="text-button" onClick={() => setEditingCommentId(null)}><X size={13} />Cancel</button><button className="text-button" disabled={!editCommentContent.trim() || updateComment.isPending}><Pencil size={13} />Save</button></div></form> : <><p>{comment.content}</p><div className="comment-actions"><button className={`text-button${commentLiked ? " liked" : ""}`} aria-label="Toggle comment like" onClick={() => toggleCommentLike.mutate(comment._id)} disabled={toggleCommentLike.isPending}><ThumbsUp size={13} />{commentLiked ? "Liked" : "Toggle like"}</button>{mine && <><button className="text-button" onClick={() => { setEditingCommentId(comment._id); setEditCommentContent(comment.content); }}><Pencil size={13} />Edit</button><button className="text-button comment-delete" onClick={() => { if (window.confirm("Delete this comment?")) deleteComment.mutate(comment._id); }} disabled={deleteComment.isPending}><Trash2 size={13} />Delete</button></>}</div></> }</div></article>; })}</div> : <EmptyState title="Be the first to comment" detail="Start a thoughtful conversation about this video." />}
      {toggleCommentLike.isError && <Notice>{apiMessage(toggleCommentLike.error)}</Notice>}
      {updateComment.isError && <Notice>{apiMessage(updateComment.error)}</Notice>}
    </section>
  </div>;
}

export function ChannelPage() {
  const { username = "" } = useParams();
  const client = useQueryClient();
  const [showSubscribers, setShowSubscribers] = useState(false);
  const profileQuery = useQuery({ queryKey: ["channel", username], queryFn: () => requestData(api.get<ApiResponse<ChannelProfile>>(`/users/c/${encodeURIComponent(username)}`)), enabled: Boolean(username) });
  const profile = profileQuery.data;
  const videosQuery = useQuery({ queryKey: ["channel-videos", profile?._id], queryFn: () => requestData(api.get<ApiResponse<Paginated<Video> | Video[]>>("/videos", { params: { page: 1, limit: 30, userId: profile?._id } })), enabled: Boolean(profile?._id) });
  const subscribersQuery = useQuery({ queryKey: ["subscribers", profile?._id], queryFn: () => requestData(api.get<ApiResponse<Subscription[]>>(`/subscriptions/c/${profile?._id}`)), enabled: showSubscribers && Boolean(profile?._id) });
  const videos = unwrapList(videosQuery.data);
  const subscription = useMutation({ mutationFn: () => requestData(api.post<ApiResponse<{ isSubscribed: boolean }>>(`/subscriptions/c/${profile?._id}`)), onSuccess: () => { client.invalidateQueries({ queryKey: ["channel", username] }); client.invalidateQueries({ queryKey: ["subscriptions"] }); } });

  if (profileQuery.isPending) return <PageLoading />;
  if (profileQuery.isError || !profile) return <ErrorPanel message={apiMessage(profileQuery.error)} retry={() => void profileQuery.refetch()} />;
  return <>
    <section className="channel-hero"><div className="channel-cover">{profile.coverImage && <img src={profile.coverImage} alt="" />}</div><div className="channel-profile"><div className="channel-avatar">{profile.avatar ? <img src={profile.avatar} alt={`${profile.fullName} avatar`} /> : profile.fullName.slice(0, 1)}</div><div className="channel-main-info"><h1>{profile.fullName}</h1><p>@{profile.username} <span>·</span> {formatViews(profile.subscribersCount)} subscribers <span>·</span> {profile.channelsSubscribedToCount} following</p></div><div className="channel-actions"><button className="button button-primary" disabled={subscription.isPending} onClick={() => subscription.mutate()}>{profile.isSubscribed ? "Subscribed" : "Subscribe"}</button><button className="button button-secondary" onClick={() => setShowSubscribers((value) => !value)}>{showSubscribers ? "Hide subscribers" : "View subscribers"}</button></div></div></section>
    {subscription.isError && <Notice>{apiMessage(subscription.error)}</Notice>}
    {showSubscribers && <section className="subscriber-strip"><h2>Subscribers</h2>{subscribersQuery.isPending ? <Spinner label="Loading subscribers" /> : subscribersQuery.isError ? <Notice>{apiMessage(subscribersQuery.error)}</Notice> : subscribersQuery.data?.length ? <div className="subscriber-list">{subscribersQuery.data.map((item) => { const subscriber = ownerOf(item.subscriber); return <Link className="subscriber-pill" key={item._id} to={`/channels/${subscriber.username || ""}`}><span className="small-avatar">{subscriber.avatar ? <img src={subscriber.avatar} alt="" /> : subscriber.fullName?.slice(0, 1)}</span>{subscriber.fullName || subscriber.username}</Link>; })}</div> : <p className="muted">No subscribers to show yet.</p>}</section>}
    <div className="channel-tabs"><span className="channel-tab-active">Videos</span><span>About</span></div>
    <SectionHeading title="Videos" detail="Published videos from this creator." />
    {videosQuery.isPending ? <Spinner /> : videosQuery.isError ? <ErrorPanel message={apiMessage(videosQuery.error)} retry={() => void videosQuery.refetch()} /> : videos.length ? <div className="video-grid">{videos.map((video) => <VideoCard video={video} key={video._id} />)}</div> : <EmptyState title="No published videos yet" detail="Check back when this creator shares something new." />}
  </>;
}

function UserVideoCollection({ title, eyebrow, endpoint, emptyTitle, emptyDetail }: { title: string; eyebrow: string; endpoint: string; emptyTitle: string; emptyDetail: string }) {
  const query = useQuery({ queryKey: [endpoint], queryFn: () => requestData(api.get<ApiResponse<Video[]>>(endpoint)) });
  if (query.isPending) return <PageLoading />;
  if (query.isError) return <ErrorPanel message={apiMessage(query.error)} retry={() => void query.refetch()} />;
  const videos = query.data ?? [];
  return <><SectionHeading eyebrow={eyebrow} title={title} detail={`${videos.length} videos`} />{videos.length ? <div className="video-grid">{videos.map((video) => <VideoCard key={video._id} video={video} />)}</div> : <EmptyState title={emptyTitle} detail={emptyDetail} />}</>;
}

export function HistoryPage() { return <UserVideoCollection endpoint="/users/history" eyebrow="Your activity" title="Watch history" emptyTitle="Your history is clear" emptyDetail="Videos you watch will show up here." />; }
export function LikedPage() { return <UserVideoCollection endpoint="/likes/videos" eyebrow="Saved for later" title="Liked videos" emptyTitle="No liked videos yet" emptyDetail="Tap Like on a video and it’ll be easy to find here." />; }

export function SubscriptionsPage() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["subscriptions", user?._id], queryFn: () => requestData(api.get<ApiResponse<Subscription[]>>(`/subscriptions/u/${user?._id}`)), enabled: Boolean(user?._id) });
  if (query.isPending) return <PageLoading />;
  if (query.isError) return <ErrorPanel message={apiMessage(query.error)} retry={() => void query.refetch()} />;
  const channels = query.data ?? [];
  return <><SectionHeading eyebrow="Creators you follow" title="Subscriptions" detail="Channels you’ve chosen to keep close." />{channels.length ? <div className="channel-grid">{channels.map((entry) => { const channel = ownerOf(entry.channel); return <Link className="channel-card" key={entry._id} to={`/channels/${channel.username || ""}`}><span className="channel-card-avatar">{channel.avatar ? <img src={channel.avatar} alt="" /> : (channel.fullName || "C").slice(0, 1)}</span><strong>{channel.fullName || channel.username || "Creator"}</strong><span>@{channel.username}</span><span className="button button-secondary button-small">View channel <ArrowUpRight size={14} /></span></Link>; })}</div> : <EmptyState title="Your feed starts with a follow" detail="Find a creator you enjoy and subscribe to see their channel here." />}</>;
}

