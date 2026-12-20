import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { Toaster } from 'react-hot-toast';
import { Trophy } from "lucide-react";
import RouteProgress from './components/ux/RouteProgress';
import Footer from './components/ux/Footer';
import GlobalUX from './components/ux/GlobalUX';
import { RouteEffects, PageTransition } from './components/ux/RouteEffects';

// Route-level code splitting: every page is loaded on demand.
const Home = lazy(() => import('./pages/Home'));
const Problems = lazy(() => import('./pages/Problems'));
const ProblemDetail = lazy(() => import('./pages/ProblemDetail'));
const Discussion = lazy(() => import('./pages/Discussion'));
const DiscussionDetail = lazy(() => import('./pages/DiscussionDetail'));
const Game = lazy(() => import('./pages/Game'));
const GameMain = lazy(() => import('./pages/GameMain'));
const RapidFire = lazy(() => import('./pages/RapidFire'));
const Contest = lazy(() => import('./pages/Contest'));
const Interview = lazy(() => import('./pages/Interview'));
const Meet = lazy(() => import('./pages/Meet'));
const Profile = lazy(() => import('./pages/Profile'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Redeem = lazy(() => import('./pages/Redeem'));
const CompanyProblems = lazy(() => import('./pages/CompanyProblems'));
const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard'));
const ContestProblems = lazy(() => import('./pages/ContestProblems'));
const ContestProblemDetail = lazy(() => import('./pages/ContestProblemDetail'));
const Announcements = lazy(() => import('./pages/Announcements'));
const AnnounceDetail = lazy(() => import('./pages/AnnounceDetail'));
const OAuthHandler = lazy(() => import('./pages/OAuthHandler'));
const Chat = lazy(() => import('./pages/Chat'));
const ContestLeaderboard = lazy(() => import('./pages/ContestLeaderboard'));
const GameLeaderboard = lazy(() => import('./pages/GameLeaderboard'));
const RapidFireLeaderboard = lazy(() => import('./pages/RapidFireLeaderboard'));
const SubjectDocuments = lazy(() => import('./pages/SubjectDocuments'));
const AddDocument = lazy(() => import('./pages/AddDocument'));
const ViewDocument = lazy(() => import('./pages/ViewDocument'));
const NotFound = lazy(() => import('./pages/NotFound'));
const MyLists = lazy(() => import('./pages/MyLists'));
const ListDetail = lazy(() => import('./pages/ListDetail'));
const StudyPlans = lazy(() => import('./pages/StudyPlans'));
const StudyPlanDetail = lazy(() => import('./pages/StudyPlanDetail'));
const Review = lazy(() => import('./pages/Review'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Feed = lazy(() => import('./pages/Feed'));
const Settings = lazy(() => import('./pages/Settings'));

// Warm the most common chunks once the browser is idle.
const prefetchCommonPages = () => {
  const run = () => {
    import('./pages/Problems');
    import('./pages/ProblemDetail');
  };
  const w = window as any;
  if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2500);
};

const tips = [
  "Tip 1: Solve problems daily to build consistency.",
  "Tip 2: Write clean and readable code.",
  "Tip 3: Debug systematically, not randomly.",
  "Tip 4: Learn by explaining your solution.",
  "Tip 5: Focus on time and space optimization."
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);

// Lightweight decorative background: few elements, transform/opacity only, no blur filters.
const DarkBackdrop: React.FC = () => {
  const dots = useMemo(
    () =>
      Array.from({ length: 22 }).map((_, i) => ({
        left: `${rand(0, 100)}%`,
        size: i % 3 === 0 ? 4 : i % 3 === 1 ? 3 : 2,
        dur: `${rand(9, 16)}s`,
        delay: `-${rand(0, 14)}s`,
        alpha: i % 3 === 0 ? 0.35 : 0.22,
      })),
    []
  );
  return (
    <>
      <style>{`
        @keyframes ct-fall {
          0% { transform: translate3d(0,-10vh,0); opacity: 0; }
          10%, 85% { opacity: 1; }
          100% { transform: translate3d(60px,110vh,0); opacity: 0; }
        }
        @keyframes ct-drift {
          0%, 100% { transform: translate3d(0,0,0) scale(1); }
          50% { transform: translate3d(30px,-30px,0) scale(1.08); }
        }
        .ct-fall { animation: ct-fall linear infinite; will-change: transform, opacity; }
        .ct-drift { animation: ct-drift 14s ease-in-out infinite; will-change: transform; }
        @media (prefers-reduced-motion: reduce) {
          .ct-fall, .ct-drift { animation: none !important; will-change: auto; }
          .ct-fall { opacity: 0.4; }
        }
      `}</style>
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
        <div className="ct-drift absolute top-1/4 left-1/4 w-72 h-72 rounded-full" style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.10), transparent 70%)' }} />
        <div className="ct-drift absolute bottom-1/4 right-1/4 w-60 h-60 rounded-full" style={{ background: 'radial-gradient(circle, rgba(250,204,21,0.07), transparent 70%)', animationDelay: '-7s' }} />
        {dots.map((d, i) => (
          <div
            key={i}
            className="ct-fall absolute top-0 rounded-full"
            style={{
              left: d.left,
              width: d.size,
              height: d.size,
              background: `rgba(250,204,21,${d.alpha})`,
              animationDuration: d.dur,
              animationDelay: d.delay,
            }}
          />
        ))}
      </div>
    </>
  );
};

const LightBackdrop: React.FC = () => (
  <>
    <style>{`
      @keyframes ct-light-drift {
        0%, 100% { transform: translate3d(0,0,0) scale(1); }
        50% { transform: translate3d(30px,-24px,0) scale(1.06); }
      }
      .ct-light-drift { animation: ct-light-drift 16s ease-in-out infinite; will-change: transform; }
      @media (prefers-reduced-motion: reduce) { .ct-light-drift { animation: none !important; will-change: auto; } }
    `}</style>
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      <div className="ct-light-drift absolute top-[12%] left-[10%] w-80 h-80 rounded-full" style={{ background: 'radial-gradient(circle, rgba(250,204,21,0.18), transparent 70%)' }} />
      <div className="ct-light-drift absolute bottom-[10%] right-[8%] w-72 h-72 rounded-full" style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.12), transparent 70%)', animationDelay: '-8s' }} />
    </div>
  </>
);

const AppRoutes = () => {
  const { loading } = useAuth();
  const { isDark } = useTheme();
  const [tipIndex, setTipIndex] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % tips.length);
    }, 2000); // Change tip every 2 seconds

    return () => clearInterval(interval); // Cleanup on unmount
  }, []);
  useEffect(() => {
    prefetchCommonPages();
  }, []);
  if (loading) {
    return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-ink-950 px-4">
      <div className="text-center">
        <div className="relative inline-block mb-6">
          <div className="gold-spinner h-32 w-32 mx-auto" style={{ borderWidth: 4 }}></div>
          <Trophy className="text-yellow-600 dark:text-yellow-400 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" size={40} />
        </div>
        <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200 mb-2">Loading <span className="text-gold-gradient font-bold">CodeThrone</span>...</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">This will take 15 seconds</p>
        <p className="italic text-sm text-gray-600 dark:text-gray-300 transition-all duration-500">{tips[tipIndex]}</p>
      </div>
    </div>
  );
  }

  return (
    <Router>
      <div className={`min-h-screen transition-colors duration-300 relative ${
        isDark ? "app-bg-dark" : "app-bg-light"
      }`}>
        {isDark ? <DarkBackdrop /> : <LightBackdrop />}

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[130] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-yellow-400 focus:text-black focus:font-semibold"
        >
          Skip to content
        </a>
        <RouteEffects />
        <GlobalUX />
        <Navbar />
        <main id="main-content" className="pt-0 relative z-10">
          <Suspense fallback={<RouteProgress />}>
          <PageTransition>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/problems" element={<Problems />} />
            <Route path="/problems/:id" element={<ProblemDetail />} />
            <Route path="/chats" element={<Chat />} />
            <Route path="/top" element={<Discussion />} />
            <Route path="/top/:id" element={<DiscussionDetail />} />
            <Route path="/game" element={<ProtectedRoute><GameMain /></ProtectedRoute>} />
            <Route path="/game/coding" element={<ProtectedRoute><Game /></ProtectedRoute>} />
            <Route path="/game/play/:gameId" element={<ProtectedRoute><Game /></ProtectedRoute>} />
            <Route path="/rapidfire" element={<ProtectedRoute><RapidFire /></ProtectedRoute>} />
            <Route path="/rapidfire/play/:gameId" element={<ProtectedRoute><RapidFire /></ProtectedRoute>} />
            <Route path="/contest" element={<Contest />} />
            <Route path="/contest/:id/problems" element={<ContestProblems />} />
            <Route path="/contest/:id/problem/:problemId" element={<ContestProblemDetail />} />
            <Route path="/contest/leaderboard" element={<ContestLeaderboard />} />
            <Route path="/game/leaderboard" element={<GameLeaderboard />} />
            <Route path="/rapidfire/leaderboard" element={<RapidFireLeaderboard />} />
            {/* <Route path="/contest" element={<Contest />} />
            <Route path="/contest/:contestId/problems" element={<ContestProblems />} />
            <Route path="/contest/:contestId/problem/:problemId" element={<ContestProblemDetail />} /> */}
            {/* <Route path="/contest/:id" element={<ProtectedRoute><Contest /></ProtectedRoute>}/> */}
            <Route path="/meet" element={<ProtectedRoute><Meet /></ProtectedRoute>} />
            <Route path="/interview" element={<ProtectedRoute><Interview /></ProtectedRoute>} />
            <Route path="/profile/:username" element={<Profile />} />
            <Route path="/redeem" element={<ProtectedRoute><Redeem /></ProtectedRoute>} />
            <Route path="/company/:company" element={<CompanyProblems />} />
            <Route path="/company-problems" element={<CompanyProblems />} />
            <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/documents" element={<ProtectedRoute><SubjectDocuments /></ProtectedRoute>} />
            <Route path="/admin/add-document" element={<ProtectedRoute><AddDocument /></ProtectedRoute>} />
            <Route path="/admin/edit-document/:docId" element={<ProtectedRoute><AddDocument /></ProtectedRoute>} />
            <Route path="/admin/view-document/:docId" element={<ProtectedRoute><ViewDocument /></ProtectedRoute>} />
            <Route path='/announcements' element={<Announcements/>}/>
            <Route path='/announcements/:id' element={<AnnounceDetail/>}/>
            <Route path="/oauth" element={<OAuthHandler />} />
            <Route path="/lists" element={<ProtectedRoute><MyLists /></ProtectedRoute>} />
            <Route path="/lists/:id" element={<ListDetail />} />
            <Route path="/study-plans" element={<StudyPlans />} />
            <Route path="/study-plans/:slug" element={<StudyPlanDetail />} />
            <Route path="/review" element={<ProtectedRoute><Review /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </PageTransition>
          </Suspense>
        </main>
        <Footer />
      </div>
    </Router>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="bottom-right" />
      </AuthProvider>
    </ThemeProvider>
    
  );
}

export default App;
