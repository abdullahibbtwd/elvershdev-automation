import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layout/DashboardLayout';
import { ChannelsPage } from './pages/ChannelsPage';
import { LoginPage } from './pages/LoginPage';
import { MediaPage } from './pages/MediaPage';
import { PicturesLibraryPage } from './pages/PicturesLibraryPage';
import { PicturesOverviewPage } from './pages/PicturesOverviewPage';
import { PicturesSettingsPage } from './pages/PicturesSettingsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StoryDetailPage } from './pages/StoryDetailPage';
import { SystemOpsPage } from './pages/SystemOpsPage';
import { VideosLibraryPage } from './pages/VideosLibraryPage';
import { VideosOverviewPage } from './pages/VideosOverviewPage';
import { VideosSettingsPage } from './pages/VideosSettingsPage';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/pictures" replace />} />

        <Route path="/pictures" element={<PicturesOverviewPage />} />
        <Route path="/pictures/library" element={<PicturesLibraryPage />} />
        <Route path="/pictures/settings" element={<PicturesSettingsPage />} />

        <Route path="/videos" element={<VideosOverviewPage />} />
        <Route path="/videos/library" element={<VideosLibraryPage />} />
        <Route path="/videos/settings" element={<VideosSettingsPage />} />

        <Route path="/stories/:id" element={<StoryDetailPage />} />
        <Route path="/media" element={<MediaPage />} />
        <Route path="/channels" element={<ChannelsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/system" element={<SystemOpsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/pictures" replace />} />
    </Routes>
  );
}
