import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { HomeScreen } from './src/screens/HomeScreen';
import { ScannerScreen } from './src/screens/ScannerScreen';
import { AssetScreen } from './src/screens/AssetScreen';

type Screen = { name: 'home' } | { name: 'scan'; ignoreCode?: string } | { name: 'asset'; code: string };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const goHome = () => setScreen({ name: 'home' });
  const goScan = () => setScreen({ name: 'scan' });

  // Android back: from the scanner or an asset, return to Home instead of closing the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen.name === 'home') return false;
      goHome();
      return true;
    });
    return () => sub.remove();
  }, [screen.name]);

  return (
    <>
      {screen.name === 'home' && <HomeScreen onScan={goScan} />}
      {screen.name === 'scan' && (
        <ScannerScreen ignoreCode={screen.ignoreCode} onCode={(code) => setScreen({ name: 'asset', code })} onBack={goHome} />
      )}
      {screen.name === 'asset' && (
        <AssetScreen code={screen.code} onScanAgain={() => setScreen({ name: 'scan', ignoreCode: screen.code })} onClose={goHome} />
      )}
      <StatusBar style={screen.name === 'scan' ? 'light' : 'dark'} />
    </>
  );
}
