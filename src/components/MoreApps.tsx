import Feather from '@expo/vector-icons/Feather';
import { Image, Linking, Pressable, StyleSheet, View } from 'react-native';

import { useI18n } from '@/i18n';
import { shownApps, storeUrl } from '@/lib/wellapps';
import { useTheme } from '@/theme/ThemeProvider';
import { Card, T } from './Themed';

/** „Mehr von WellApps“ – Links in den Store, sonst nichts. */
export function MoreApps() {
  const { theme } = useTheme();
  const { t } = useI18n();
  const m = t.moreApps;
  return (
    <Card style={{ paddingVertical: 4 }}>
      {shownApps().map((app, i) => (
        <Pressable
          key={app.id}
          onPress={() => Linking.openURL(storeUrl(app))}
          accessibilityRole="link"
          style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.border }]}>
          <Image source={app.icon} style={styles.icon} accessibilityIgnoresInvertColors />
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: theme.fonts.uiBold }}>{app.nameKey ? m[app.nameKey] : app.name}</T>
            <T variant="muted">{m.lines[app.id as keyof typeof m.lines]}</T>
          </View>
          <Feather name="external-link" size={16} color={theme.colors.textMuted} />
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  icon: { width: 44, height: 44, borderRadius: 10 },
});
