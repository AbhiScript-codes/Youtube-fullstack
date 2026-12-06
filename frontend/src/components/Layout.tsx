import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark, ChevronDown, Clapperboard, Compass, Film, History,
  House, ListVideo, LogOut, Menu, Search, Settings2, ThumbsUp, Upload,
  UserRound, UsersRound, X,
} from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { api, requestData } from "../lib/api";
import type { ApiResponse } from "../types";

function HealthBadge() {
  const health = useQuery({ queryKey: ["healthcheck"], queryFn: () => requestData(api.get<ApiResponse<{ status: string }>>("/healthcheck")), retry: false, refetchInterval: 60_000 });
  const online = health.data?.status === "OK";
  return <span className={`health-badge${online ? " online" : health.isError ? " offline" : ""}`}><i />{health.isPending ? "Checking API" : online ? "API connected" : "API unavailable"}</span>;
}

const primaryLinks = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/subscriptions", label: "Subscriptions", icon: UsersRound },
  { to: "/liked", label: "Liked videos", icon: ThumbsUp },
  { to: "/history", label: "Watch history", icon: History },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState(new URLSearchParams(location.search).get("query") ?? "");
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => { setSearch(new URLSearchParams(location.search).get("query") ?? ""); }, [location.search]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("query", search.trim());
    navigate({ pathname: "/", search: params.toString() });
  }

  async function signOut() {
    await logout();
    navigate("/login", { replace: true });
  }

  const sidebar = (
    <>
      <div className="sidebar-section">
        <span className="sidebar-label">Discover</span>
        {primaryLinks.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} onClick={() => setMobileOpen(false)}>
            <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
          </NavLink>
        ))}
      </div>
      <div className="sidebar-section">
        <span className="sidebar-label">Your space</span>
        <NavLink to="/playlists" className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} onClick={() => setMobileOpen(false)}><ListVideo size={19} /><span>Playlists</span></NavLink>
        <NavLink to="/tweets" className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} onClick={() => setMobileOpen(false)}><Bookmark size={19} /><span>Community</span></NavLink>
        <NavLink to="/dashboard" className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} onClick={() => setMobileOpen(false)}><Clapperboard size={19} /><span>Creator studio</span></NavLink>
        <NavLink to="/account" className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} onClick={() => setMobileOpen(false)}><Settings2 size={19} /><span>Account settings</span></NavLink>
      </div>
      <div className="sidebar-bottom">
        <div className="sidebar-promo"><span className="promo-orb"><Film size={19} /></span><p>Your next favorite video is one search away.</p><button onClick={() => { navigate("/"); setMobileOpen(false); }} className="text-button">Explore videos <Compass size={14} /></button></div>
        <div className="sidebar-footer"><HealthBadge /><span>VideoTube · Built for creators</span></div>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar${mobileOpen ? " sidebar-open" : ""}`}>
        <div className="sidebar-brand-row"><Link className="brand" to="/"><span className="brand-mark"><Film size={17} fill="currentColor" /></span><span>video<span className="brand-accent">tube</span></span></Link><button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={19} /></button></div>
        <div className="sidebar-scroll">{sidebar}</div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={21} /></button><Link className="brand mobile-brand" to="/"><span className="brand-mark"><Film size={16} fill="currentColor" /></span><span>video<span className="brand-accent">tube</span></span></Link></div>
          <form className="search-bar" role="search" onSubmit={submitSearch}><Search size={18} /><input aria-label="Search videos" placeholder="Search videos, creators, and more" value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>↵</kbd></form>
          <div className="topbar-actions"><Link to="/upload" className="upload-shortcut"><Upload size={17} /><span>Upload</span></Link><div className="account-menu-wrap"><button className="account-chip" onClick={() => setAccountOpen(!accountOpen)} aria-expanded={accountOpen}>
            {user?.avatar ? <img src={user.avatar} alt="" /> : <span className="avatar-fallback">{user?.fullName?.slice(0, 1) || <UserRound size={16} />}</span>}<span className="account-name">{user?.fullName || "Account"}</span><ChevronDown size={14} />
          </button>{accountOpen && <div className="account-dropdown"><div className="dropdown-profile"><strong>{user?.fullName}</strong><span>@{user?.username}</span></div><Link to="/account" onClick={() => setAccountOpen(false)}><Settings2 size={16} />Account settings</Link><Link to="/dashboard" onClick={() => setAccountOpen(false)}><Clapperboard size={16} />Creator studio</Link><button onClick={signOut}><LogOut size={16} />Sign out</button></div>}</div></div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}

