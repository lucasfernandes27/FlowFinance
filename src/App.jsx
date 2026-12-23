import { lazy, Suspense } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
// Add page imports here
import { Navigate } from 'react-router-dom';
import ProtectedRoute from '@/components/ProtectedRoute';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import AppLayout from '@/components/layout/AppLayout';
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const AddExpense = lazy(() => import('@/pages/AddExpense'));
const Analysis = lazy(() => import('@/pages/Analysis'));
const BudgetSettings = lazy(() => import('@/pages/BudgetSettings'));
const Summary = lazy(() => import('@/pages/Summary'));
const PlannedBudgets = lazy(() => import('@/pages/PlannedBudgets'));
const PlannedBudgetDetail = lazy(() => import('@/pages/PlannedBudgetDetail'));
const Transactions = lazy(() => import('@/pages/Transactions'));
const Goals = lazy(() => import('@/pages/Goals'));
const Recurring = lazy(() => import('@/pages/Recurring'));
const Profile = lazy(() => import('@/pages/Profile'));
const ConnectedAccounts = lazy(() => import('@/pages/ConnectedAccounts'));
const Cards = lazy(() => import('@/pages/Cards'));
const Bills = lazy(() => import('@/pages/Bills'));
const Assistant = lazy(() => import('@/pages/Assistant'));

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin"></div></div>}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/sobre" element={<About />} />
      <Route path="/contato" element={<Contact />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/adicionar" element={<AddExpense />} />
          <Route path="/analise" element={<Analysis />} />
          <Route path="/orcamento" element={<BudgetSettings />} />
          <Route path="/resumo" element={<Summary />} />
          <Route path="/orcamento-planejado" element={<PlannedBudgets />} />
          <Route path="/orcamento-planejado/:id" element={<PlannedBudgetDetail />} />
          <Route path="/transacoes" element={<Transactions />} />
          <Route path="/metas" element={<Goals />} />
          <Route path="/recorrentes" element={<Recurring />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="/contas" element={<ConnectedAccounts />} />
          <Route path="/cartoes" element={<Cards />} />
          <Route path="/contas-a-pagar" element={<Bills />} />
          <Route path="/assistente" element={<Assistant />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </Suspense>
  );
};


function App() {

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App