import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { AuthProvider as CricketHeroesAuthProvider } from './contexts/CricketHeroesAuthContext';
import { SettingsProvider as CricketHeroesSettingsProvider } from './contexts/CricketHeroesSettingsContext';
import { LiveAuctionProvider } from './contexts/LiveAuctionContext';
import { AppRoutes } from './routes/AppRoutes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30000,
      retry: 1
    }
  }
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <CricketHeroesAuthProvider>
            <CricketHeroesSettingsProvider>
              <LiveAuctionProvider>
                <AppRoutes />
              </LiveAuctionProvider>
            </CricketHeroesSettingsProvider>
          </CricketHeroesAuthProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
