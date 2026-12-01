import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import { PageSpinner } from './components/ui/Spinner';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import NotFound from './pages/NotFound';

const Events = lazy(() => import('./pages/host/Events'));
const EventLayout = lazy(() => import('./components/layout/EventLayout'));
const EventOverview = lazy(() => import('./pages/host/EventOverview'));
const EventPhotos = lazy(() => import('./pages/host/EventPhotos'));
const EventWall = lazy(() => import('./pages/host/EventWall'));
const EventShare = lazy(() => import('./pages/host/EventShare'));
const EventSettings = lazy(() => import('./pages/host/EventSettings'));
const WallPresent = lazy(() => import('./pages/host/WallPresent'));
const TableCard = lazy(() => import('./pages/host/TableCard'));
const GuestJoin = lazy(() => import('./pages/guest/GuestJoin'));
const GuestCamera = lazy(() => import('./pages/guest/GuestCamera'));
const GuestMine = lazy(() => import('./pages/guest/GuestMine'));
const ShareView = lazy(() => import('./pages/share/ShareView'));
const FindMe = lazy(() => import('./pages/share/FindMe'));
const PhotographerUpload = lazy(() => import('./pages/photographer/PhotographerUpload'));

// Old QR codes point at /upload/:token; keep them working.
function LegacyUpload() {
  const { eventToken } = useParams();
  return <Navigate to={`/e/${eventToken}`} replace />;
}

const host = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <Suspense fallback={<PageSpinner />}>
              <Routes>
                <Route path="/" element={<Navigate to="/events" replace />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route path="/events" element={host(<Events />)} />
                <Route path="/events/:eventId" element={host(<EventLayout />)}>
                  <Route index element={<EventOverview />} />
                  <Route path="photos" element={<EventPhotos />} />
                  <Route path="wall" element={<EventWall />} />
                  <Route path="share" element={<EventShare />} />
                  <Route path="settings" element={<EventSettings />} />
                </Route>
                <Route path="/events/:eventId/wall/present" element={host(<WallPresent />)} />
                <Route path="/events/:eventId/print" element={host(<TableCard />)} />
                <Route path="/dashboard" element={<Navigate to="/events" replace />} />

                <Route path="/e/:eventToken" element={<GuestJoin />} />
                <Route path="/e/:eventToken/camera" element={<GuestCamera />} />
                <Route path="/e/:eventToken/mine" element={<GuestMine />} />
                <Route path="/upload/:eventToken" element={<LegacyUpload />} />

                <Route path="/share/:token" element={<ShareView />} />
                <Route path="/share/:token/find-me" element={<FindMe />} />

                <Route path="/p/:token" element={<PhotographerUpload />} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
