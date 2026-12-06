import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Eye, EyeOff, Film, ImagePlus, LockKeyhole, Mail, UserRound, UserRoundPlus } from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { api, apiMessage, requestData } from "../lib/api";
import type { ApiResponse, User } from "../types";
import { Notice } from "../components/Primitives";

export function LoginPage() {
  const { login, user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const notice = (location.state as { notice?: string } | null)?.notice;
  useEffect(() => { if (!loading && user) navigate("/", { replace: true }); }, [loading, user, navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const clean = identity.trim();
      await login({ ...(clean.includes("@") ? { email: clean } : { username: clean }), password });
      const target = (location.state as { from?: string } | null)?.from || "/";
      navigate(target, { replace: true });
    } catch (reason) { setError(apiMessage(reason)); }
    finally { setBusy(false); }
  }

  return <main className="auth-screen"><Link className="brand auth-brand" to="/"><span className="brand-mark"><Film size={17} fill="currentColor" /></span><span>video<span className="brand-accent">tube</span></span></Link><div className="auth-card"><div className="auth-heading"><span className="auth-icon"><LockKeyhole size={21} /></span><span className="eyebrow">Welcome back</span><h1>Sign in to your space</h1><p>Pick up where you left off and find something worth watching.</p></div>{notice && <Notice tone="success">{notice}</Notice>}{error && <Notice>{error}</Notice>}<form onSubmit={submit} className="form-stack"><label className="field-label">Email or username<div className="input-wrap"><UserRound size={17} /><input required autoComplete="username" value={identity} onChange={(event) => setIdentity(event.target.value)} placeholder="you@example.com" /></div></label><label className="field-label">Password<div className="input-wrap"><LockKeyhole size={17} /><input required type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /><button type="button" className="input-action" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label><button className="button button-primary button-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button></form><div className="auth-divider"><span />or<span /></div><p className="auth-foot">New to VideoTube? <Link to="/register">Create an account</Link></p></div><p className="auth-caption">A little inspiration, every time you press play.</p></main>;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [fields, setFields] = useState({ fullName: "", email: "", username: "", password: "" });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [coverPreview, setCoverPreview] = useState("");

  function setField(key: keyof typeof fields, value: string) { setFields((current) => ({ ...current, [key]: value })); }
  function setImage(kind: "avatar" | "coverImage", file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file for your profile artwork."); return; }
    if (kind === "avatar") { setAvatar(file); setAvatarPreview(URL.createObjectURL(file)); }
    else { setCoverImage(file); setCoverPreview(URL.createObjectURL(file)); }
    setError("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!avatar) { setError("An avatar image is required."); return; }
    setBusy(true);
    const form = new FormData();
    form.append("fullName", fields.fullName.trim()); form.append("email", fields.email.trim().toLowerCase());
    form.append("username", fields.username.trim().toLowerCase()); form.append("password", fields.password);
    form.append("avatar", avatar);
    if (coverImage) form.append("coverImage", coverImage);
    try {
      await requestData(api.post<ApiResponse<User>>("/users/register", form));
      navigate("/login", { replace: true, state: { notice: "Your account is ready. Sign in to continue." } });
    } catch (reason) { setError(apiMessage(reason)); }
    finally { setBusy(false); }
  }

  return <main className="auth-screen register-screen"><Link className="brand auth-brand" to="/"><span className="brand-mark"><Film size={17} fill="currentColor" /></span><span>video<span className="brand-accent">tube</span></span></Link><div className="auth-card register-card"><div className="auth-heading"><span className="auth-icon"><UserRoundPlus size={21} /></span><span className="eyebrow">Make yourself at home</span><h1>Create your account</h1><p>Join a community built around videos worth sharing.</p></div>{error && <Notice>{error}</Notice>}<form onSubmit={submit} className="form-stack"><div className="form-two-col"><label className="field-label">Full name<input className="text-input" required maxLength={100} value={fields.fullName} onChange={(event) => setField("fullName", event.target.value)} placeholder="Alex Morgan" /></label><label className="field-label">Username<input className="text-input" required maxLength={40} value={fields.username} onChange={(event) => setField("username", event.target.value)} placeholder="alexmorgan" /></label></div><label className="field-label">Email address<div className="input-wrap"><Mail size={17} /><input required type="email" autoComplete="email" value={fields.email} onChange={(event) => setField("email", event.target.value)} placeholder="you@example.com" /></div></label><label className="field-label">Password<div className="input-wrap"><LockKeyhole size={17} /><input required minLength={1} type={showPassword ? "text" : "password"} autoComplete="new-password" value={fields.password} onChange={(event) => setField("password", event.target.value)} placeholder="Create a password" /><button type="button" className="input-action" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label><div className="upload-pickers"><label className="image-picker avatar-picker"><input type="file" accept="image/*" onChange={(event) => setImage("avatar", event.target.files?.[0])} /><span className="picker-preview">{avatarPreview ? <img src={avatarPreview} alt="Avatar preview" /> : <UserRound size={20} />}</span><span><strong>Avatar <em>Required</em></strong><small>Choose a profile image</small></span><ImagePlus size={17} /></label><label className="image-picker"><input type="file" accept="image/*" onChange={(event) => setImage("coverImage", event.target.files?.[0])} /><span className="picker-preview cover-picker-preview">{coverPreview ? <img src={coverPreview} alt="Cover preview" /> : <ImagePlus size={19} />}</span><span><strong>Cover image <em>Optional</em></strong><small>Set the tone for your channel</small></span><ImagePlus size={17} /></label></div><button className="button button-primary button-full" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button></form><div className="auth-divider"><span />or<span /></div><p className="auth-foot">Already have an account? <Link to="/login">Sign in</Link></p></div><p className="auth-caption">By continuing, you agree to keep the community thoughtful.</p></main>;
}

