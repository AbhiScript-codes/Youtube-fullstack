import { Navigate, Route, Routes, useLocation } from "react-router";
import { useAuth } from "./auth/AuthProvider";
import { AppLayout } from "./components/Layout";
import { PageLoading } from "./components/Primitives";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { HomePage, ChannelPage, HistoryPage, LikedPage, SubscriptionsPage, WatchPage } from "./pages/BrowsePages";
import { AccountPage, DashboardPage, PlaylistDetailPage, PlaylistsPage, UploadPage } from "./pages/CreatorPages";
import { TweetsPage } from "./pages/CommunityPages";

function ProtectedLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <AppLayout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/watch/:videoId" element={<WatchPage />} />
        <Route path="/channels/:username" element={<ChannelPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/liked" element={<LikedPage />} />
        <Route path="/subscriptions" element={<SubscriptionsPage />} />
        <Route path="/playlists" element={<PlaylistsPage />} />
        <Route path="/playlists/:playlistId" element={<PlaylistDetailPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/tweets" element={<TweetsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
