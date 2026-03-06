import { Example1 } from '@/components/pages/Example1';
import { Example2 } from '@/components/pages/Example2';
import { Login } from '@/components/pages/Login';
import { Simulator } from '@/components/pages/Simulator';
import { Top } from '@/components/pages/Top';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

export const MainRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* ログインページ */}
        <Route path="/login" element={<Login />} />

        {/* 保護されたルート */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Top />
            </ProtectedRoute>
          }
        />
        <Route
          path="/example1"
          element={
            <ProtectedRoute>
              <Example1 />
            </ProtectedRoute>
          }
        />
        <Route
          path="/example2"
          element={
            <ProtectedRoute>
              <Example2 />
            </ProtectedRoute>
          }
        />
        <Route
          path="/example3"
          element={
            <ProtectedRoute>
              <Simulator />
            </ProtectedRoute>
          }
        />

        {/* その他の未定義ルートはログインへリダイレクト */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
