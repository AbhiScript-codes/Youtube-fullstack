import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Pencil, Send, ThumbsUp, Trash2, X } from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { EmptyState, ErrorPanel, Notice, PageLoading, SectionHeading } from "../components/Primitives";
import { api, apiMessage, requestData } from "../lib/api";
import { formatRelativeDate } from "../lib/format";
import { ownerOf, type ApiResponse, type Tweet } from "../types";

export function TweetsPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [content, setContent] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const query = useQuery({ queryKey: ["tweets", user?._id], queryFn: () => requestData(api.get<ApiResponse<Tweet[]>>(`/tweets/user/${user?._id}`)), enabled: Boolean(user?._id) });
  const create = useMutation({ mutationFn: (text: string) => requestData(api.post<ApiResponse<Tweet>>("/tweets", { content: text })), onSuccess: () => { setContent(""); client.invalidateQueries({ queryKey: ["tweets", user?._id] }); } });
  const update = useMutation({ mutationFn: ({ id, text }: { id: string; text: string }) => requestData(api.patch<ApiResponse<Tweet>>(`/tweets/${id}`, { content: text })), onSuccess: () => { setEditing(null); client.invalidateQueries({ queryKey: ["tweets", user?._id] }); } });
  const remove = useMutation({ mutationFn: (id: string) => requestData(api.delete<ApiResponse<{ _id: string }>>(`/tweets/${id}`)), onSuccess: () => client.invalidateQueries({ queryKey: ["tweets", user?._id] }) });
  const toggleLike = useMutation({ mutationFn: (id: string) => requestData(api.post<ApiResponse<{ isLiked: boolean }>>(`/likes/toggle/t/${id}`)), onSuccess: (data, id) => setLikedIds((ids) => data.isLiked ? [...new Set([...ids, id])] : ids.filter((value) => value !== id)) });

  function submit(event: FormEvent) { event.preventDefault(); if (content.trim()) create.mutate(content.trim()); }
  if (query.isPending) return <PageLoading />;
  if (query.isError) return <ErrorPanel message={apiMessage(query.error)} retry={() => void query.refetch()} />;
  const tweets = query.data ?? [];
  return <><SectionHeading eyebrow="Community" title="Creator notes" detail="Short updates, conversations, and thoughts from your corner of VideoTube." />
    <form className="tweet-compose panel" onSubmit={submit}><div className="small-avatar">{user?.avatar ? <img src={user.avatar} alt="" /> : user?.fullName.slice(0, 1)}</div><div className="tweet-compose-body"><label className="visually-hidden" htmlFor="tweet-content">Write a post</label><textarea id="tweet-content" value={content} maxLength={280} onChange={(event) => setContent(event.target.value)} placeholder="What’s on your mind?" /><div className="compose-actions"><span>{content.length}/280</span><button className="button button-primary button-small" disabled={!content.trim() || create.isPending}><Send size={14} />{create.isPending ? "Posting…" : "Post update"}</button></div></div></form>
    {create.isError && <Notice>{apiMessage(create.error)}</Notice>}
      {tweets.length ? <div className="tweet-list">{tweets.map((tweet) => { const owner = ownerOf(tweet.owner); const mine = typeof tweet.owner === "string" ? tweet.owner === user?._id : tweet.owner?._id === user?._id; return <article className="tweet-card panel" key={tweet._id}><div className="tweet-author-avatar">{user?.avatar ? <img src={user.avatar} alt="" /> : (user?.fullName || "U").slice(0, 1)}</div><div className="tweet-content"><div className="tweet-byline"><div><strong>{owner.fullName || user?.fullName}</strong><span>@{owner.username || user?.username}</span><span>·</span><time>{formatRelativeDate(tweet.createdAt)}</time></div>{mine && <div className="tweet-actions"><button className="icon-button" aria-label="Edit post" onClick={() => { setEditing(tweet._id); setEditContent(tweet.content); }}><Pencil size={15} /></button><button className="icon-button danger-hover" aria-label="Delete post" disabled={remove.isPending} onClick={() => { if (window.confirm("Delete this post?")) remove.mutate(tweet._id); }}><Trash2 size={15} /></button></div>}</div>{editing === tweet._id ? <form className="edit-tweet-form" onSubmit={(event) => { event.preventDefault(); if (editContent.trim()) update.mutate({ id: tweet._id, text: editContent.trim() }); }}><textarea maxLength={280} value={editContent} onChange={(event) => setEditContent(event.target.value)} aria-label="Edit post" /><div className="compose-actions"><button type="button" className="button button-ghost button-small" onClick={() => setEditing(null)}><X size={14} />Cancel</button><button className="button button-primary button-small" disabled={!editContent.trim() || update.isPending}>Save</button></div></form> : <p className="tweet-text">{tweet.content}</p>}<div className="tweet-footer"><button className={`tweet-action${likedIds.includes(tweet._id) ? " liked" : ""}`} aria-label="Toggle tweet like" onClick={() => toggleLike.mutate(tweet._id)} disabled={toggleLike.isPending}><ThumbsUp size={16} fill={likedIds.includes(tweet._id) ? "currentColor" : "none"} />{likedIds.includes(tweet._id) ? "Liked" : "Toggle like"}</button><span className="tweet-action"><MessageCircle size={16} />Community post</span><Link to="/" className="tweet-action">Explore videos</Link></div></div></article>; })}</div> : <EmptyState title="A quiet community—for now" detail="Share your first update to start a conversation." />}
    {update.isError && <Notice>{apiMessage(update.error)}</Notice>}{remove.isError && <Notice>{apiMessage(remove.error)}</Notice>}{toggleLike.isError && <Notice>{apiMessage(toggleLike.error)}</Notice>}
  </>;
}

