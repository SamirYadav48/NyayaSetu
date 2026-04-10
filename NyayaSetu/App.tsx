// App.tsx
import React from 'react';
import AppNavigator from './src/navigation/AppNavigator';
import { LanguageProvider } from './src/context/LanguageContext';

function App(): React.JSX.Element {
  return (
    <LanguageProvider>
      <AppNavigator />
    </LanguageProvider>
  );
}

export default App;