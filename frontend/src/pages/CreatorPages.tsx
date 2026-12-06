import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, BarChart3, Check, Clock3, FileVideo2, ImagePlus, ListVideo, Pencil, Plus, Save, Settings2, Trash2, Upload, UsersRound, X } from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { EmptyState, ErrorPanel, Notice, PageLoading, SectionHeading } from "../components/Primitives";
import { VideoCard } from "../components/VideoCard";
import { api, apiMessage, requestData } from "../lib/api";
import { formatViews } from "../lib/format";
import { unwrapList, type ApiResponse, type DashboardStats, type Paginated, type Playlist, type User, type Video } from "../types";

export function DashboardPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const statsQuery = useQuery({ queryKey: ["dashboard-stats"], queryFn: () => requestData(api.get<ApiResponse<DashboardStats>>("/dashboard/stats")) });
  const videosQuery = useQuery({ queryKey: ["dashboard-videos"], queryFn: () => requestData(api.get<ApiResponse<Video[]>>("/dashboard/videos")) });
  const remove = useMutation({ mutationFn: (id: string) => requestData(api.delete<ApiResponse<{ _id: string }>>(`/videos/${id}`)), onSuccess: () => { client.invalidateQueries({ queryKey: ["dashboard-videos"] }); client.invalidateQueries({ queryKey: ["dashboard-stats"] }); client.invalidateQueries({ queryKey: ["videos"] }); } });
  const toggle = useMutation({ mutationFn: (id: string) => requestData(api.patch<ApiResponse<Video>>(`/videos/toggle/publish/${id}`)), onSuccess: () => { client.invalidateQueries({ queryKey: ["dashboard-videos"] }); client.invalidateQueries({ queryKey: ["dashboard-stats"] }); } });
  if (statsQuery.isPending || videosQuery.isPending) return <PageLoading />;
  if (statsQuery.isError) return <ErrorPanel message={apiMessage(statsQuery.error)} retry={() => void statsQuery.refetch()} />;
  if (videosQuery.isError) return <ErrorPanel message={apiMessage(videosQuery.error)} retry={() => void videosQuery.refetch()} />;
  const stats = statsQuery.data;
  const videos = videosQuery.data ?? [];
  return <>
    <SectionHeading eyebrow="Creator studio" title={`Welcome back, ${user?.fullName?.split(" ")[0] || "creator"}`} detail="A clear view of your channel and everything you’ve shared." action={<Link to="/upload" className="button button-primary"><Upload size={16} />Upload video</Link>} />
    <div className="stat-grid"><StatCard icon={<FileVideo2 size={18} />} label="Videos" value={stats.totalVideos} hint="Published and in progress" /><StatCard icon={<BarChart3 size={18} />} label="Views" value={stats.totalViews} hint="Across your channel" /><StatCard icon={<UsersRound size={18} />} label="Subscribers" value={stats.totalSubscribers} hint="Growing your community" /><StatCard icon={<Check size={18} />} label="Likes" value={stats.totalLikes} hint="On your videos" /></div>
    <div className="section-heading dashboard-list-heading"><div><span className="eyebrow">Your library</span><h2>Videos</h2></div><Link to="/upload" className="button button-secondary"><Plus size={16} />New upload</Link></div>
    {videos.length ? <div className="manager-list">{videos.map((video) => <article className="manager-row panel" key={video._id}><Link to={`/watch/${video._id}`} className="manager-thumb"><img src={video.thumbnail} alt="" /><span>{video.isPublished ? "Published" : "Unpublished"}</span></Link><div className="manager-info"><Link to={`/watch/${video._id}`}><strong>{video.title}</strong></Link><span>{formatViews(video.views)} views · {formatViews(video.duration)} sec</span><div className="manager-status"><i className={video.isPublished ? "status-live" : "status-draft"} />{video.isPublished ? "Live on your channel" : "Only visible to you"}</div></div><div className="manager-actions"><VideoEdit video={video} /><button className="button button-secondary button-small" disabled={toggle.isPending} onClick={() => toggle.mutate(video._id)}>{video.isPublished ? "Unpublish" : "Publish"}</button><button className="icon-button danger-hover" aria-label={`Delete ${video.title}`} onClick={() => { if (window.confirm(`Delete “${video.title}”? This cannot be undone.`)) remove.mutate(video._id); }}><Trash2 size={17} /></button></div></article>)}</div> : <EmptyState title="Your channel is ready" detail="Upload your first video to start building an audience." action={<Link to="/upload" className="button button-primary"><Upload size={16} />Upload a video</Link>} />}
    {remove.isError && <Notice>{apiMessage(remove.error)}</Notice>}{toggle.isError && <Notice>{apiMessage(toggle.error)}</Notice>}
  </>;
}

function StatCard({ icon, label, value, hint }: { icon: ReactNode; label: string; value: number; hint: string }) {
  return <article className="stat-card panel"><span className="stat-icon">{icon}</span><span className="stat-label">{label}</span><strong>{new Intl.NumberFormat().format(value || 0)}</strong><span className="stat-hint">{hint}</span></article>;
}

function VideoEdit({ video }: { video: Video }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [error, setError] = useState("");
  const update = useMutation({ mutationFn: () => { const body = new FormData(); body.append("title", title.trim()); body.append("description", description.trim()); if (thumbnail) body.append("thumbnail", thumbnail); return requestData(api.patch<ApiResponse<Video>>(`/videos/${video._id}`, body)); }, onSuccess: () => { setOpen(false); client.invalidateQueries({ queryKey: ["dashboard-videos"] }); client.invalidateQueries({ queryKey: ["video", video._id] }); } });
  function submit(event: FormEvent) { event.preventDefault(); setError(""); if (!title.trim() || !description.trim()) { setError("Add a title and description before saving."); return; } update.mutate(); }
  return <><button className="button button-secondary button-small" onClick={() => setOpen(true)}><Pencil size={14} />Edit</button>{open && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby={`edit-title-${video._id}`}><div className="modal-header"><div><span className="eyebrow">Video details</span><h2 id={`edit-title-${video._id}`}>Edit video</h2></div><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close"><X size={19} /></button></div>{error && <Notice>{error}</Notice>}{update.isError && <Notice>{apiMessage(update.error)}</Notice>}<form onSubmit={submit} className="form-stack"><label className="field-label">Title<input className="text-input" maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} /></label><label className="field-label">Description<textarea className="text-area" rows={4} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} /></label><label className="file-line"><ImagePlus size={18} /><span>{thumbnail?.name || "Replace thumbnail (optional)"}</span><input type="file" accept="image/*" onChange={(event) => setThumbnail(event.target.files?.[0] ?? null)} /></label><div className="modal-actions"><button type="button" className="button button-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="button button-primary" disabled={update.isPending}><Save size={16} />{update.isPending ? "Saving…" : "Save changes"}</button></div></form></section></div>}</>;
}

export function UploadPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [localError, setLocalError] = useState("");
  const upload = useMutation({ mutationFn: async () => { const data = new FormData(); data.append("title", title.trim()); data.append("description", description.trim()); if (videoFile) data.append("videoFile", videoFile); if (thumbnail) data.append("thumbnail", thumbnail); const result = await requestData(api.post<ApiResponse<Video>>("/videos", data, { onUploadProgress: (event) => { if (event.total) setProgress(Math.round(event.loaded * 100 / event.total)); } })); return result; }, onSuccess: (video) => { setProgress(100); client.invalidateQueries({ queryKey: ["dashboard-videos"] }); client.invalidateQueries({ queryKey: ["dashboard-stats"] }); client.invalidateQueries({ queryKey: ["videos"] }); navigate(`/watch/${video._id}`); } });
  function submit(event: FormEvent) { event.preventDefault(); setLocalError(""); if (!title.trim() || !description.trim() || !videoFile || !thumbnail) { setLocalError("Add a title, description, video file, and thumbnail."); return; } if (!videoFile.type.startsWith("video/") || !thumbnail.type.startsWith("image/")) { setLocalError("Choose a video file and an image thumbnail."); return; } upload.mutate(); }
  return <div className="upload-page"><SectionHeading eyebrow="Creator studio" title="Upload a video" detail="Bring your next idea to the channel." /><div className="upload-layout"><form className="panel upload-form" onSubmit={submit}><label className="field-label">Video title<input className="text-input" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give your video a clear title" /></label><label className="field-label">Description<textarea className="text-area" required rows={6} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What should viewers know before they watch?" /></label><FileDrop title="Video file" detail={videoFile ? `${videoFile.name} · ${formatBytes(videoFile.size)}` : "Choose a video from your device"} accept="video/*" icon={<FileVideo2 size={21} />} onFile={(file) => setVideoFile(file)} /><FileDrop title="Thumbnail" detail={thumbnail ? `${thumbnail.name} · ${formatBytes(thumbnail.size)}` : "Choose an image that tells the story"} accept="image/*" icon={<ImagePlus size={21} />} onFile={(file) => setThumbnail(file)} />{localError && <Notice>{localError}</Notice>}{upload.isError && <Notice>{apiMessage(upload.error)}</Notice>}{upload.isPending && <div className="progress-wrap"><div><span>Uploading to your channel</span><strong>{progress}%</strong></div><div className="progress-track"><i style={{ width: `${progress}%` }} /></div></div>}<div className="upload-submit-row"><span className="muted">Your video will be published after upload.</span><button className="button button-primary" disabled={upload.isPending}><Upload size={16} />{upload.isPending ? "Uploading…" : "Publish video"}</button></div></form><aside className="upload-side"><div className="upload-side-art"><span className="art-ring ring-one" /><span className="art-ring ring-two" /><span className="art-icon"><FileVideo2 size={30} /></span></div><h2>Make it yours</h2><p>Add a useful title and thumbnail so your video feels at home in the feed.</p><div className="upload-check"><Check size={15} /> MP4, MOV, and other browser-supported video files</div><div className="upload-check"><Check size={15} /> Image thumbnail required</div></aside></div></div>;
}

function FileDrop({ title, detail, accept, icon, onFile }: { title: string; detail: string; accept: string; icon: ReactNode; onFile: (file: File) => void }) {
  return <label className="file-drop"><span className="file-drop-icon">{icon}</span><span className="file-drop-text"><strong>{title}</strong><small>{detail}</small></span><span className="button button-secondary button-small">Choose file</span><input type="file" accept={accept} onChange={(event) => { const file = event.target.files?.[0]; if (file) onFile(file); }} /></label>;
}

function formatBytes(size: number) { return size > 1024 ** 3 ? `${(size / 1024 ** 3).toFixed(1)} GB` : `${(size / 1024 ** 2).toFixed(1)} MB`; }

export function PlaylistsPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const query = useQuery({ queryKey: ["playlists", user?._id], queryFn: () => requestData(api.get<ApiResponse<Playlist[]>>(`/playlist/user/${user?._id}`)), enabled: Boolean(user?._id) });
  const create = useMutation({ mutationFn: () => requestData(api.post<ApiResponse<Playlist>>("/playlist", { name: name.trim(), description: description.trim() })), onSuccess: () => { setName(""); setDescription(""); client.invalidateQueries({ queryKey: ["playlists", user?._id] }); } });
  if (query.isPending) return <PageLoading />;
  if (query.isError) return <ErrorPanel message={apiMessage(query.error)} retry={() => void query.refetch()} />;
  return <><SectionHeading eyebrow="Organize your watchlist" title="Playlists" detail="Keep the videos you love together." /><form className="playlist-create panel" onSubmit={(event) => { event.preventDefault(); setError(""); if (!name.trim() || !description.trim()) { setError("Add a name and description for your playlist."); return; } create.mutate(); }}><div className="playlist-create-icon"><ListVideo size={20} /></div><div className="playlist-create-copy"><strong>Start a new playlist</strong><span>Give your collection a name and a little context.</span></div><input className="text-input" value={name} maxLength={100} onChange={(event) => setName(event.target.value)} placeholder="Playlist name" aria-label="Playlist name" /><input className="text-input" value={description} maxLength={500} onChange={(event) => setDescription(event.target.value)} placeholder="Description" aria-label="Playlist description" /><button className="button button-primary" disabled={create.isPending}><Plus size={16} />Create</button>{error && <Notice>{error}</Notice>}{create.isError && <Notice>{apiMessage(create.error)}</Notice>}</form>{query.data?.length ? <div className="playlist-grid">{query.data.map((playlist) => <Link to={`/playlists/${playlist._id}`} className="playlist-card panel" key={playlist._id}><div className="playlist-card-cover"><span><ListVideo size={27} /></span><small>{playlist.totalVideos ?? 0} videos</small></div><div className="playlist-card-copy"><strong>{playlist.name}</strong><p>{playlist.description}</p><span>Open playlist <ArrowUpRight size={14} /></span></div></Link>)}</div> : <EmptyState title="No playlists yet" detail="Create a playlist to collect videos around a topic, mood, or moment." />}</>;
}

export function PlaylistDetailPage() {
  const { playlistId = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [videoId, setVideoId] = useState("");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [error, setError] = useState("");
  const query = useQuery({ queryKey: ["playlist", playlistId], queryFn: () => requestData(api.get<ApiResponse<Playlist>>(`/playlist/${playlistId}`)), enabled: Boolean(playlistId) });
  const videoQuery = useQuery({ queryKey: ["available-videos"], queryFn: () => requestData(api.get<ApiResponse<Paginated<Video> | Video[]>>("/videos", { params: { limit: 50 } })) });
  const playlist = query.data;
  useEffect(() => { if (playlist) { setEditName(playlist.name); setEditDescription(playlist.description); } }, [playlist?._id, playlist?.name, playlist?.description]);
  const videos = Array.isArray(playlist?.video) ? playlist.video.filter((video): video is Video => typeof video === "object" && video !== null) : [];
  const available = unwrapList(videoQuery.data).filter((video) => !videos.some((entry) => entry._id === video._id));
  const ownerId = typeof playlist?.owner === "object" ? playlist.owner?._id : playlist?.owner;
  const mine = ownerId === user?._id;
  const update = useMutation({ mutationFn: () => requestData(api.patch<ApiResponse<Playlist>>(`/playlist/${playlistId}`, { name: editName.trim(), description: editDescription.trim() })), onSuccess: () => client.invalidateQueries({ queryKey: ["playlist", playlistId] }) });
  const add = useMutation({ mutationFn: () => requestData(api.patch<ApiResponse<Playlist>>(`/playlist/add/${videoId}/${playlistId}`)), onSuccess: () => { setVideoId(""); client.invalidateQueries({ queryKey: ["playlist", playlistId] }); client.invalidateQueries({ queryKey: ["playlists"] }); } });
  const remove = useMutation({ mutationFn: (id: string) => requestData(api.patch<ApiResponse<Playlist>>(`/playlist/remove/${id}/${playlistId}`)), onSuccess: () => { client.invalidateQueries({ queryKey: ["playlist", playlistId] }); client.invalidateQueries({ queryKey: ["playlists"] }); } });
  const deleteList = useMutation({ mutationFn: () => requestData(api.delete<ApiResponse<{ _id: string }>>(`/playlist/${playlistId}`)), onSuccess: () => { client.invalidateQueries({ queryKey: ["playlists"] }); navigate("/playlists", { replace: true }); } });
  if (query.isPending) return <PageLoading />;
  if (query.isError || !playlist) return <ErrorPanel message={apiMessage(query.error)} retry={() => void query.refetch()} />;
  return <><SectionHeading eyebrow="Playlist" title={playlist.name} detail={playlist.description} action={mine && <button className="button button-danger-soft" onClick={() => { if (window.confirm("Delete this playlist?")) deleteList.mutate(); }}><Trash2 size={15} />Delete playlist</button>} />
    {mine && <div className="playlist-manage panel"><form className="playlist-edit-form" onSubmit={(event: FormEvent) => { event.preventDefault(); setError(""); if (!editName.trim() || !editDescription.trim()) { setError("Name and description cannot be empty."); return; } update.mutate(); }}><input className="text-input" value={editName} onChange={(event) => setEditName(event.target.value)} placeholder={playlist.name} aria-label="New playlist name" /><input className="text-input" value={editDescription} onChange={(event) => setEditDescription(event.target.value)} placeholder={playlist.description} aria-label="New playlist description" /><button className="button button-secondary button-small" disabled={update.isPending}><Save size={14} />Update details</button></form><form className="playlist-add-form" onSubmit={(event) => { event.preventDefault(); if (videoId) add.mutate(); }}><select className="select-input" value={videoId} onChange={(event) => setVideoId(event.target.value)} aria-label="Choose a video to add"><option value="">Choose a published video</option>{available.map((video) => <option key={video._id} value={video._id}>{video.title}</option>)}</select><button className="button button-primary button-small" disabled={!videoId || add.isPending}><Plus size={14} />Add video</button></form>{(error || update.isError || add.isError || deleteList.isError) && <Notice>{error || apiMessage(update.error || add.error || deleteList.error)}</Notice>}</div>}
    {videos.length ? <div className="video-grid">{videos.map((video) => <div className="playlist-video-wrap" key={video._id}><VideoCard video={video} />{mine && <button className="playlist-remove" onClick={() => remove.mutate(video._id)} disabled={remove.isPending}><X size={14} />Remove</button>}</div>)}</div> : <EmptyState title="This playlist is empty" detail={mine ? "Add a video from the selector above." : "The owner has not added any videos yet."} />}
  </>;
}

export function AccountPage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const client = useQueryClient();
  const updateAccount = useMutation({ mutationFn: () => requestData(api.patch<ApiResponse<User>>("/users/update-account", { fullName: fullName.trim(), email: email.trim().toLowerCase() })), onSuccess: async () => { setMessage("Account details saved."); setError(""); await refreshUser(); } });
  const changePassword = useMutation({ mutationFn: () => requestData(api.post<ApiResponse<Record<string, never>>>("/users/change-password", { oldPassword, newPassword })), onSuccess: () => { setOldPassword(""); setNewPassword(""); setMessage("Password changed."); setError(""); } });
  const updateImage = useMutation({ mutationFn: ({ field, file, endpoint }: { field: "avatar" | "coverImage"; file: File; endpoint: string }) => { const form = new FormData(); form.append(field, file); return requestData(api.patch<ApiResponse<User>>(endpoint, form)); }, onSuccess: async () => { setMessage("Profile image updated."); await refreshUser(); client.invalidateQueries({ queryKey: ["current-user"] }); } });
  function saveAccount(event: FormEvent) { event.preventDefault(); setMessage(""); setError(""); if (!fullName.trim() || !email.trim()) { setError("Name and email are required."); return; } updateAccount.mutate(); }
  function savePassword(event: FormEvent) { event.preventDefault(); setMessage(""); setError(""); if (!oldPassword.trim() || !newPassword.trim()) { setError("Enter both your current and new password."); return; } changePassword.mutate(); }
  function uploadImage(field: "avatar" | "coverImage", endpoint: string, file?: File) { if (!file) return; if (!file.type.startsWith("image/")) { setError("Choose an image file."); return; } setMessage(""); setError(""); updateImage.mutate({ field, endpoint, file }); }

  return <><SectionHeading eyebrow="Personal settings" title="Your account" detail="Keep your details current and your channel unmistakably yours." />{message && <Notice tone="success">{message}</Notice>}{error && <Notice>{error}</Notice>}
    <div className="settings-grid"><section className="settings-card panel"><div className="settings-card-heading"><span className="settings-icon"><Settings2 size={18} /></span><div><h2>Profile details</h2><p>Update the name and email connected to your account.</p></div></div><form className="form-stack" onSubmit={saveAccount}><label className="field-label">Full name<input className="text-input" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></label><label className="field-label">Email<input className="text-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><div className="readonly-field"><span>Username</span><strong>@{user?.username}</strong></div><button className="button button-primary" disabled={updateAccount.isPending}><Save size={15} />{updateAccount.isPending ? "Saving…" : "Save profile"}</button>{updateAccount.isError && <Notice>{apiMessage(updateAccount.error)}</Notice>}</form></section>
      <section className="settings-card panel"><div className="settings-card-heading"><span className="settings-icon"><ImagePlus size={18} /></span><div><h2>Channel imagery</h2><p>Give your creator profile a recognizable look.</p></div></div><div className="image-settings"><div className="image-setting-row"><span className="settings-preview avatar-preview">{user?.avatar ? <img src={user.avatar} alt="Current avatar" /> : user?.fullName.slice(0, 1)}</span><div><strong>Avatar</strong><small>Shown beside your videos and comments.</small></div><label className="button button-secondary button-small">Replace<input type="file" accept="image/*" onChange={(event) => uploadImage("avatar", "/users/avatar", event.target.files?.[0])} /></label></div><div className="image-setting-row"><span className="settings-preview cover-preview">{user?.coverImage ? <img src={user.coverImage} alt="Current cover" /> : <ImagePlus size={18} />}</span><div><strong>Cover image</strong><small>Set the scene on your channel page.</small></div><label className="button button-secondary button-small">Replace<input type="file" accept="image/*" onChange={(event) => uploadImage("coverImage", "/users/cover-image", event.target.files?.[0])} /></label></div></div>{updateImage.isError && <Notice>{apiMessage(updateImage.error)}</Notice>}</section>
      <section className="settings-card panel"><div className="settings-card-heading"><span className="settings-icon"><Clock3 size={18} /></span><div><h2>Password & security</h2><p>Choose a new password to protect your account.</p></div></div><form className="form-stack" onSubmit={savePassword}><label className="field-label">Current password<input className="text-input" type="password" autoComplete="current-password" value={oldPassword} onChange={(event) => setOldPassword(event.target.value)} required /></label><label className="field-label">New password<input className="text-input" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label><button className="button button-primary" disabled={changePassword.isPending}>{changePassword.isPending ? "Updating…" : "Change password"}</button>{changePassword.isError && <Notice>{apiMessage(changePassword.error)}</Notice>}</form></section>
      <section className="settings-card settings-shortcut panel"><span className="settings-icon"><ListVideo size={18} /></span><div><h2>Your viewing activity</h2><p>Pick up from a video you’ve watched or liked.</p><div className="shortcut-links"><Link to="/history">Watch history <ArrowUpRight size={14} /></Link><Link to="/liked">Liked videos <ArrowUpRight size={14} /></Link></div></div></section>
    </div>
  </>;
}

