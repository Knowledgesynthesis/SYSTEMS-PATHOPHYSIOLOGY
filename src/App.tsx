import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from '@/components/Layout';
import Home from '@/pages/Home';
import LessonPage from '@/pages/LessonPage';

const CascadeLab = lazy(() => import('@/pages/CascadeLab'));
const Cases = lazy(() => import('@/pages/Cases'));
const Quiz = lazy(() => import('@/pages/Quiz'));
const Tools = lazy(() => import('@/pages/Tools'));
const Sources = lazy(() => import('@/pages/Sources'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="p-8 text-muted-foreground">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="learn/:slug" element={<LessonPage />} />
            <Route path="lab" element={<CascadeLab />} />
            <Route path="cases" element={<Cases />} />
            <Route path="quiz" element={<Quiz />} />
            <Route path="tools" element={<Tools />} />
            <Route path="sources" element={<Sources />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
