import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '@layouts/MainLayout';
import { HomePage } from '@pages/HomePage';
import { NotFoundPage } from '@pages/NotFoundPage';
import { ROUTES } from '@constants/routes.constants';

/**
 * Root route tree. As each epic lands, its routes are added here following
 * the table in docs/ARCHITECTURE.md § 11.1 (auth, profile, portfolio, jobs, ...).
 * Route guarding (<ProtectedRoute roles={...}>) is introduced in Epic 1 once
 * AuthContext exists.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
