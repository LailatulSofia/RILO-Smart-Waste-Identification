
export type ThemeColors = {
  background: string;
  surface: string;
  surfaceSecondary: string;
  text: string;
  secondary: string;
  muted: string;
  border: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
  header: string;
  tabBar: string;
  tabInactive: string;
  input: string;
  danger: string;
  overlay: string;
};

export const lightColors: ThemeColors = {
  background: '#F5F8F5',
  surface: '#FFFFFF',
  surfaceSecondary: '#E9F3EC',
  text: '#19392D',
  secondary: '#708077',
  muted: '#94A29A',
  border: '#E2EAE4',
  accent: '#16845B',
  accentDark: '#174F3B',
  accentSoft: '#E9F3EC',
  header: '#FFFFFF',
  tabBar: '#FFFFFF',
  tabInactive: '#849189',
  input: '#FFFFFF',
  danger: '#E53950',
  overlay: 'rgba(0,0,0,0.42)',
};

// System saat perangkat menggunakan Dark Mode:
// Header dan footer gelap, tetapi konten tetap terang.
export const systemDarkColors: ThemeColors = {
  ...lightColors,
  header: '#1A3025',
  tabBar: '#1A3025',
  border: '#344D40',
  accentDark: '#D8EEAE',
  accentSoft: '#304B3C',
  tabInactive: '#A8B9AE',
};

// Dark Mode yang dipilih secara manual:
// Seluruh konten menggunakan tema gelap.
export const darkColors: ThemeColors = {
  background: '#14251D',
  surface: '#20372C',
  surfaceSecondary: '#304B3C',
  text: '#F0F5F1',
  secondary: '#A8B9AE',
  muted: '#82958A',
  border: '#344D40',
  accent: '#62C995',
  accentDark: '#D8EEAE',
  accentSoft: '#304B3C',
  header: '#1A3025',
  tabBar: '#1A3025',
  tabInactive: '#A8B9AE',
  input: '#20372C',
  danger: '#FF7182',
  overlay: 'rgba(0,0,0,0.62)',
};

export const typography = {
  pageTitle: 24,
  sectionTitle: 16,
  cardTitle: 15,
  body: 14,
  secondary: 13,
  caption: 11,
  button: 14,
};