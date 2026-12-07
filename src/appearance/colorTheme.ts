export const COLOR_THEME_KEY = 'wandering-barback-color-theme-v1';
export const COLOR_THEMES = [
  { id: 'coffee', label: 'Koffie', description: 'Klassiek crème en bruin', swatches: ['#f8eee2', '#b57c4d', '#4b2c1d'] },
  { id: 'sage', label: 'Salie', description: 'Zachtgroen en olijf', swatches: ['#eef2e8', '#536e42', '#30482c'] },
  { id: 'ocean', label: 'Oceaan', description: 'Fris lichtblauw en marine', swatches: ['#eaf1f8', '#3c6594', '#233f63'] },
  { id: 'aperitivo', label: 'Retro Aperitivo', description: 'Crème, olijf en roestoranje', swatches: ['#f9f5d7', '#282828', '#79740e', '#af3a03'] },
  { id: 'midnight', label: 'Midnight & Gold', description: 'Nachtblauw, ijsblauw en goud', swatches: ['#2e3440', '#eceff4', '#88c0d0', '#ebcb8b'] },
  { id: 'rose', label: 'Rosé Spritz', description: 'Donkerroze, framboos en lichtroze', swatches: ['#401426', '#64233e', '#f69dbb', '#fff0f5'] },
  { id: 'verde', label: 'Verde Amaro', description: 'Vanille, diepgroen en honinggoud', swatches: ['#f7f2d9', '#165a4c', '#fbb954', '#4c3e24'] },
  { id: 'copper', label: 'Koper & Petrol', description: 'Zand, petrolblauw en koper', swatches: ['#fff0de', '#0b5e65', '#cd683d', '#313638'] },
  { id: 'golden-hour', label: 'Golden Hour', description: 'Zacht mosterdgeel, pruim en amber', swatches: ['#f9edc9', '#45293f', '#e6904e', '#4c3e24'] },
] as const;
export type ColorTheme = typeof COLOR_THEMES[number]['id'];
export const DEFAULT_COLOR_THEME: ColorTheme = 'coffee';

export function normalizeColorTheme(value: string | null | undefined): ColorTheme {
  return COLOR_THEMES.find(theme => theme.id === value)?.id ?? DEFAULT_COLOR_THEME;
}

export function readColorTheme(storage?: Pick<Storage, 'getItem'>): ColorTheme {
  try { return normalizeColorTheme((storage ?? window.localStorage).getItem(COLOR_THEME_KEY)); }
  catch { return DEFAULT_COLOR_THEME; }
}

export function applyColorTheme(theme: ColorTheme, page: Document = document) {
  page.documentElement.dataset.barbackTheme = theme;
  const meta = page.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', COLOR_THEMES.find(option => option.id === theme)!.swatches[0]);
}

/** A local appearance preference, independent of the Firebase datasets. */
export function saveColorTheme(theme: ColorTheme, storage?: Pick<Storage, 'setItem'>): boolean {
  try { (storage ?? window.localStorage).setItem(COLOR_THEME_KEY, theme); return true; }
  catch { return false; }
}
