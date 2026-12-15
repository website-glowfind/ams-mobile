import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme';

export function HomeScreen({ onScan }: { onScan: () => void }) {
  return (
    <View style={styles.screen}>
      <View style={styles.brand}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
        <Text style={styles.title}>KHealth | Careview</Text>
        <Text style={styles.subtitle}>Asset Management System</Text>
      </View>
      <Pressable onPress={onScan} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <LinearGradient colors={[colors.blue, colors.green]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradient}>
          <Text style={styles.buttonText}>Scan QR</Text>
        </LinearGradient>
      </Pressable>
      <Text style={styles.hint}>I-scan ang QR code na nakadikit sa IT asset.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  brand: { alignItems: 'center', marginBottom: 48 },
  logo: { width: 112, height: 112, marginBottom: 20 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 6 },
  button: { alignSelf: 'stretch', borderRadius: 18, overflow: 'hidden' },
  pressed: { opacity: 0.85 },
  gradient: { paddingVertical: 20, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: 0.5 },
  hint: { marginTop: 16, fontSize: 13, color: colors.muted, textAlign: 'center' },
});
