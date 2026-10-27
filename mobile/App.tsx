/**
 * Cricket Auction - Production Mobile Application
 * Powered by React Native, TypeScript & ASP.NET Core SignalR
 */

import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/store/ThemeContext';
import { AuthProvider } from './src/store/AuthContext';
import { AuctionProvider } from './src/store/AuctionContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { DialogProvider } from './src/store/DialogContext';

const MainApp: React.FC = () => {
  const { isDark, colors } = useTheme();

  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />
      <AuthProvider>
        <AuctionProvider>
          <DialogProvider>
            <RootNavigator />
          </DialogProvider>
        </AuctionProvider>
      </AuthProvider>
    </>
  );
};

function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <MainApp />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
