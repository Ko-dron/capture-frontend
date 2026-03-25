import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';

export default function GalleryPage() {
  useEffect(() => { document.title = 'Gallery — Capture'; }, []);
  // Gallery is accessed through the Dashboard — redirect there
  return <Navigate to="/dashboard" replace />;
}
