
import { Feather } from '@expo/vector-icons';
import { TabList, TabTrigger } from 'expo-router/ui';
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';

import { useAppSettings } from '@/contexts/app-settings-context';

type MenuItemProps = {
  name: string;
  href: '/' | '/panduan' | '/identifikasi' | '/riwayat' | '/pengaturan';
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active: boolean;
  center?: boolean;
};

function MenuItem({
  name,
  href,
  icon,
  label,
  active,
  center = false,
}: MenuItemProps) {
  const { colors } = useAppSettings();
  const { width } = useWindowDimensions();

  const iconSize = width < 360 ? 19 : 21;

  if (center) {
    return (
      <TabTrigger
        name={name}
        href={href}
        style={styles.centerItem}
      >
        <View
          style={[
            styles.scanButton,
            {
              width: width < 360 ? 50 : 56,
              height: width < 360 ? 50 : 56,
              borderRadius: width < 360 ? 25 : 28,
              backgroundColor: active
                ? colors.accentDark
                : colors.accent,
              borderColor: colors.background,
            },
          ]}
        >
          <Feather
            name={icon}
            size={24}
            color="#FFFFFF"
          />
        </View>

        <Text
          numberOfLines={1}
          style={[
            styles.scanLabel,
            {
              color: active
                ? colors.accent
                : colors.tabInactive,
            },
          ]}
        >
          {label}
        </Text>
      </TabTrigger>
    );
  }

  return (
    <TabTrigger
      name={name}
      href={href}
      style={styles.item}
    >
      <Feather
        name={icon}
        size={iconSize}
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
}

export default function RiloFooter() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { colors, t } = useAppSettings();
  const { width } = useWindowDimensions();

  const isHome = pathname === '/' || pathname === '/(tabs)';
  const isGuide = pathname.includes('/panduan');
  const isIdentification = pathname.includes('/identifikasi');
  const isHistory = pathname.includes('/riwayat');
  const isSettings = pathname.includes('/pengaturan');

  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <TabList
        style={[
            styles.navigation,
            {
            minHeight: 66 + bottomPadding,
            paddingBottom: bottomPadding,
            paddingHorizontal: width < 360 ? 1 : 4,
            backgroundColor: colors.tabBar,
            borderTopColor: colors.border,
            zIndex: 100,
            elevation: 10,
            },
        ]}
    >
      <MenuItem
        name="index"
        href="/"
        icon="home"
        label={t('home')}
        active={isHome}
      />

      <MenuItem
        name="panduan"
        href="/panduan"
        icon="book-open"
        label={t('guide')}
        active={isGuide}
      />

      <MenuItem
        name="identifikasi"
        href="/identifikasi"
        icon="camera"
        label={t('identification')}
        active={isIdentification}
        center
      />

      <MenuItem
        name="riwayat"
        href="/riwayat"
        icon="clock"
        label={t('history')}
        active={isHistory}
      />

      <MenuItem
        name="pengaturan"
        href="/pengaturan"
        icon="settings"
        label={t('settings')}
        active={isSettings}
      />
    </TabList>
  );
}

const styles = StyleSheet.create({
  navigation: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 7,
    borderTopWidth: 1,
    position: 'relative',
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
