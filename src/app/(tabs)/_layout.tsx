
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { Feather } from '@expo/vector-icons';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';

import { useAppSettings } from '@/contexts/app-settings-context';

export default function TabLayout() {
  const { colors, t } = useAppSettings();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const bottomPadding = Math.max(insets.bottom, 8);
  const smallScreen = width < 360;

  const isActive = (path: string) => {
    if (path === '/') {
      return pathname === '/' || pathname === '/(tabs)';
    }
    return pathname.includes(path);
  };

  const renderMenu = (
    name: string,
    href: '/' | '/panduan' | '/identifikasi' | '/riwayat' | '/pengaturan',
    icon: keyof typeof Feather.glyphMap,
    label: string,
    active: boolean,
    center = false,
  ) => {
    if (center) {
      return (
        <TabTrigger key={name} name={name} href={href} style={styles.centerItem}>
          <View
            style={[
              styles.scanButton,
              {
                width: smallScreen ? 50 : 56,
                height: smallScreen ? 50 : 56,
                borderRadius: smallScreen ? 25 : 28,
                backgroundColor: colors.accent,
                borderColor: colors.tabBar,
              },
            ]}
          >
            <Feather name={icon} size={24} color="#FFFFFF" />
          </View>
          <Text style={[styles.scanLabel, { color: active ? colors.accent : colors.tabInactive }]}>
            {label}
          </Text>
        </TabTrigger>
      );
    }

    return (
      <TabTrigger key={name} name={name} href={href} style={styles.item}>
        <Feather
          name={icon}
          size={smallScreen ? 19 : 21}
          color={active ? colors.accent : colors.tabInactive}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            {
              color: active ? colors.accent : colors.tabInactive,
              fontWeight: active ? '700' : '500',
            },
          ]}
        >
          {label}
        </Text>
      </TabTrigger>
    );
  };

  return (
    <Tabs>
      <TabSlot
        style={{
          flex: 1,
          backgroundColor: colors.background,
        }}
      />

      <TabList
        style={[
          styles.navigation,
          {
            minHeight: 66 + bottomPadding,
            paddingBottom: bottomPadding,
            backgroundColor: colors.tabBar,
            borderTopColor: colors.border,
          },
        ]}
      >
        {renderMenu('index', '/', 'home', t('home'), isActive('/'))}
        {renderMenu('panduan', '/panduan', 'book-open', t('guide'), isActive('/panduan'))}
        {renderMenu(
          'identifikasi',
          '/identifikasi',
          'camera',
          t('identification'),
          isActive('/identifikasi'),
          true,
        )}
        {renderMenu('riwayat', '/riwayat', 'clock', t('history'), isActive('/riwayat'))}
        {renderMenu('pengaturan', '/pengaturan', 'settings', t('settings'), isActive('/pengaturan'))}
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  navigation: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 7,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    zIndex: 10,
  },
  item: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  centerItem: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  scanButton: {
    marginTop: -22,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  label: {
    fontSize: 9,
  },
  scanLabel: {
    fontSize: 9,
    fontWeight: '700',
  },
});