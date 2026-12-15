import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchAssetByCode, type FetchResult } from '../lib/api';
import type { PublicAsset } from '../types';
import { colors } from '../theme';

const WAKING_AFTER_MS = 5000;

// Same names and rows as the web /asset/<code> page (HRIS server.js assetViewPage).
const ORG_NAMES: Record<string, string> = {
  KHEALTH: 'Khealth Corporation',
  CAREVIEW: 'Careview Corporation',
  GLOWFIND: 'Glowfind',
};

const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) : '';

type Row = [label: string, value: string | undefined];

function assignmentRows(a: PublicAsset): Row[] {
  return [
    ['Assigned To', a.assignedTo],
    ['ID No.', a.employeeId],
    ['Position', a.position],
    ['Department', a.department],
  ];
}

function deviceRows(a: PublicAsset): Row[] {
  return [
    ['Asset / Tag No.', a.deviceCode],
    ['Item', a.name],
    ['Category', a.category],
    ['Brand / Model', [a.brand, a.model].filter(Boolean).join(' / ')],
    ['Serial Number', a.serialNumber],
    ['Specifications', a.specifications],
    ['Status', a.status],
    ['Location', a.location],
    ['Purchase Date', fmtDate(a.purchaseDate)],
    ['Warranty Expiry', fmtDate(a.warrantyExpiry)],
    ['Remarks', a.notes],
  ];
}

const filled = (rows: Row[]) => rows.filter(([, v]) => v !== undefined && String(v).trim() !== '');

function Section({ title, rows }: { title: string; rows: Row[] }) {
  const visible = filled(rows);
  if (!visible.length) return null;
  return (
    <View>
      <Text style={styles.sec}>{title}</Text>
      {visible.map(([label, value], i) => (
        <View key={label} style={[styles.row, i > 0 && styles.rowBorder]}>
          <Text style={styles.k}>{label}</Text>
          <Text style={styles.v}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

export function AssetScreen({ code, onScanAgain, onClose }: { code: string; onScanAgain: () => void; onClose: () => void }) {
  const [result, setResult] = useState<FetchResult | null>(null);
  const [waking, setWaking] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => setWaking(true), WAKING_AFTER_MS);
    fetchAssetByCode(code, { signal: controller.signal }).then((r) => {
      clearTimeout(timer);
      if (!controller.signal.aborted) setResult(r);
    });
    // Leaving the screen stops the request instead of letting it run out the timeout.
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [code, attempt]);

  const tryAgain = () => {
    setResult(null);
    setWaking(false);
    setAttempt((n) => n + 1);
  };

  const scanAgain = (
    <Pressable style={styles.primary} onPress={onScanAgain}>
      <Text style={styles.primaryText}>Scan Again</Text>
    </Pressable>
  );

  if (!result) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.blue} />
        {waking && <Text style={styles.body}>Waking up the server…</Text>}
        <Pressable style={styles.secondary} onPress={onClose}>
          <Text style={styles.secondaryText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  if (result.kind !== 'ok') {
    const message =
      result.kind === 'not-found' ? `No asset found with code ${code}.`
      : result.kind === 'not-it' ? 'This is not an IT asset.'
      : result.kind === 'config' ? 'The API URL is not set.'
      : 'No internet connection, or the server is unavailable.';
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{message}</Text>
        {result.kind === 'error' && (
          <Pressable style={styles.secondary} onPress={tryAgain}>
            <Text style={styles.secondaryText}>Try Again</Text>
          </Pressable>
        )}
        {scanAgain}
      </View>
    );
  }

  const a = result.asset;
  const org = (a.company && ORG_NAMES[a.company]) || a.company || '';
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.wrap}>
      <LinearGradient colors={[colors.blue, colors.green]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
        <Text style={styles.org}>{org}</Text>
        <Text style={styles.code}>{a.deviceCode}</Text>
        {!!a.name && <Text style={styles.name}>{a.name}</Text>}
      </LinearGradient>
      <View style={styles.card}>
        <Section title="Assignment" rows={assignmentRows(a)} />
        <Section title="Asset Information" rows={deviceRows(a)} />
      </View>
      <Text style={styles.foot}>Scanned from asset QR · {org}</Text>
      {scanAgain}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  wrap: { padding: 16, paddingTop: (StatusBar.currentHeight ?? 0) + 16, paddingBottom: 40 },
  head: { borderRadius: 16, padding: 20 },
  org: { color: '#fff', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', opacity: 0.95 },
  code: { color: '#fff', fontSize: 26, fontWeight: '800', fontFamily: 'monospace', marginTop: 4 },
  name: { color: '#fff', fontSize: 15, marginTop: 6 },
  card: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingBottom: 6, marginTop: 16 },
  sec: { color: colors.greenDark, fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', paddingTop: 14, paddingBottom: 8 },
  row: { flexDirection: 'row', paddingVertical: 9 },
  rowBorder: { borderTopWidth: 1, borderTopColor: 'rgba(148,163,184,0.2)' },
  k: { color: colors.muted, width: '42%', paddingRight: 12, fontSize: 14 },
  v: { color: colors.text, fontWeight: '600', fontSize: 14, flex: 1 },
  foot: { textAlign: 'center', marginTop: 22, fontSize: 12, color: '#94A3B8' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  body: { marginTop: 16, fontSize: 15, color: colors.muted },
  message: { fontSize: 17, fontWeight: '600', color: colors.text, textAlign: 'center', marginBottom: 20 },
  primary: { marginTop: 16, backgroundColor: colors.blue, paddingVertical: 14, borderRadius: 14, alignItems: 'center', alignSelf: 'stretch' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondary: { padding: 12 },
  secondaryText: { color: colors.blue, fontSize: 15, fontWeight: '700' },
});
