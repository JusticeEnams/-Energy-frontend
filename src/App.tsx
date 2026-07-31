import type { ReactNode } from 'react';
import { Redirect, Route, Switch } from 'wouter';
import { AppShell } from './components/AppShell';
import { useAuthStore } from './store/authStore';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { FeedPage } from './pages/FeedPage';
import { GangsPage } from './pages/GangsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { GangRoomPage } from './pages/GangRoomPage';
import { MessagesPage } from './pages/MessagesPage';
import { ProfilePage } from './pages/ProfilePage';
import { FriendsPage } from './pages/FriendsPage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const token = useAuthStore((state) => state.token);
  return token ? <AppShell>{children}</AppShell> : <Redirect to="/login" replace />;
}

export default function App() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/signup" component={SignupPage} />
      <Route path="/verify-email" component={VerifyEmailPage} />
      <Route path="/feed"><ProtectedRoute><FeedPage /></ProtectedRoute></Route>
      <Route path="/gangs"><ProtectedRoute><GangsPage /></ProtectedRoute></Route>
      <Route path="/gangs/:gangId"><ProtectedRoute><GangRoomPage /></ProtectedRoute></Route>
      <Route path="/privacy"><ProtectedRoute><PrivacyPage /></ProtectedRoute></Route>
      <Route path="/messages"><ProtectedRoute><MessagesPage /></ProtectedRoute></Route>
      <Route path="/friends"><ProtectedRoute><FriendsPage /></ProtectedRoute></Route>
      <Route path="/profile"><ProtectedRoute><ProfilePage /></ProtectedRoute></Route>
      <Route><Redirect to="/" replace /></Route>
    </Switch>
  );
}
