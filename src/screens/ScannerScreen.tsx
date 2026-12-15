import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { parseAssetCode } from '../lib/parseAssetCode';
import { colors } from '../theme';

const INVALID_MESSAGE_MS = 2000;
// After Scan Again the same QR is often still in view: ignore it briefly so the user isn't bounced straight back.
const IGNORE_REPEAT_MS = 2000;

export function ScannerScreen({ onCode, onBack, ignoreCode }: { onCode: (code: string) => void; onBack: () => void; ignoreCode?: string }) {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [invalid, setInvalid] = useState(false);
  // The camera reports the same QR many times per second: accept only the first valid one,
  // and pause briefly after an invalid one so the warning stays readable.
  const locked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ignoring = useRef(ignoreCode);

  useEffect(() => {
    const t = setTimeout(() => {
      ignoring.current = undefined;
    }, IGNORE_REPEAT_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // The permission hook only reads on mount: re-check when the user comes back from Settings.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') getPermission();
    });
    return () => sub.remove();
  }, [getPermission]);

  const handleScan = ({ data }: { data: string }) => {
    if (locked.current) return;
    const code = parseAssetCode(data);
    if (code && code === ignoring.current) return;
    locked.current = true;
    if (code) {
      onCode(code);
      return;
    }
    setInvalid(true);
    timer.current = setTimeout(() => {
      setInvalid(false);
      locked.current = false;
    }, INVALID_MESSAGE_MS);
  };

  if (!permission) return <View style={styles.dark} />;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Camera access needed</Text>
        <Text style={styles.body}>Allow camera access to scan asset QR codes.</Text>
        {permission.canAskAgain ? (
          <Pressable style={styles.primary} onPress={requestPermission}>
            <Text style={styles.primaryText}>Allow Camera</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.primary} onPress={() => Linking.openSettings()}>
            <Text style={styles.primaryText}>Open Settings</Text>
          </Pressable>
        )}
        <Pressable style={styles.secondary} onPress={onBack}>
          <Text style={styles.secondaryText}>Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.dark}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={handleScan}
      />
      <View style={styles.overlay} pointerEvents="box-none">
        <Pressable style={styles.back} onPress={onBack}>
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        <View style={styles.frame} />
        <Text style={invalid ? styles.warning : styles.hint}>
          {invalid ? 'Not an asset QR code.' : 'Point the camera at the QR code on an IT asset.'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dark: { flex: 1, backgroundColor: '#000' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: StatusBar.currentHeight ?? 0 },
  back: { position: 'absolute', top: (StatusBar.currentHeight ?? 0) + 12, left: 16, padding: 8 },
  backText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  frame: { width: 240, height: 240, borderWidth: 3, borderColor: colors.green, borderRadius: 24 },
  hint: { marginTop: 24, color: '#fff', fontSize: 15, textAlign: 'center', paddingHorizontal: 24 },
  warning: {
    marginTop: 24, color: '#fff', fontSize: 15, fontWeight: '700', backgroundColor: '#DC2626',
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, overflow: 'hidden',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 8 },
  body: { fontSize: 15, color: colors.muted, textAlign: 'center', marginBottom: 24 },
  primary: { backgroundColor: colors.blue, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, minWidth: 220, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondary: { marginTop: 12, padding: 12 },
  secondaryText: { color: colors.blue, fontSize: 15, fontWeight: '600' },
});
