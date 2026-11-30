import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { AuthProvider as CricketHeroesAuthProvider } from './contexts/CricketHeroesAuthContext';
import { SettingsProvider as CricketHeroesSettingsProvider } from './contexts/CricketHeroesSettingsContext';
import { LiveAuctionProvider } from './contexts/LiveAuctionContext';
import { ColorThemeProvider } from './contexts/ColorThemeContext';
import { AppRoutes } from './routes/AppRoutes';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastProvider } from './components/common/ToastProvider';
import { ThemeCustomizerDrawer } from './components/common/ThemeCustomizerDrawer';
import { PostLoginSplash } from './components/common/PostLoginSplash';
import { useTheme } from './hooks/useTheme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30000,
      retry: 1,
      // Stale-while-revalidate: serve stale data immediately, refresh in background
      gcTime: 5 * 60 * 1000,
    }
  }
});

// ThemeInitializer applies theme class on mount before first render
const ThemeInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useTheme(); // Applies theme to <html> on mount
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <BrowserRouter>
            <ThemeInitializer>
              <ColorThemeProvider>
                <AuthProvider>
                  <CricketHeroesAuthProvider>
                    <CricketHeroesSettingsProvider>
                      <LiveAuctionProvider>
                        <AppRoutes />
                        <PostLoginSplash />
                        <ThemeCustomizerDrawer />
                      </LiveAuctionProvider>
                    </CricketHeroesSettingsProvider>
                  </CricketHeroesAuthProvider>
                </AuthProvider>
              </ColorThemeProvider>
            </ThemeInitializer>
          </BrowserRouter>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
