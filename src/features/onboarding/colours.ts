import type { Skia } from '@shopify/react-native-skia';
import type { SceneColours } from './scene';

const light = {
  wall: '#F7F5F0', floor: '#E9E4D9', ink: '#121214', soft: '#5C5952', iron: '#1C1C20', steel: '#A5A29B', steelLight: '#E9E6DF', steelDark: '#6E6B65',
  red: '#D92D20', redDark: '#A91F14', blue: '#1D4ED8', blueDark: '#1539A6', yellow: '#F5B700', yellowDark: '#C48F00', white: '#FFFFFF', black: '#000000', progress: '#1D4ED8', flood: '#121214',
};
/** The bar and plates are real objects, so they keep their colours in dark mode. Only the room changes. */
const dark: typeof light = {
  ...light, wall: '#121214', floor: '#1D1D21', ink: '#F7F5F0', soft: '#B5B1A8', iron: '#050506', steel: '#A9A69F', steelLight: '#F2EFE8', steelDark: '#5F5C57',
  red: '#E5402F', redDark: '#A82416', blue: '#3766EE', blueDark: '#2347B5', progress: '#7397FF', flood: '#F7F5F0',
};
/** The colour that the lift leaves behind, for the top of the login screen. */
export const floodColour = (isDark: boolean): string => (isDark ? dark : light).flood;

export function sceneColours(skia: typeof Skia, isDark: boolean): SceneColours {
  const chosen = isDark ? dark : light;
  return Object.fromEntries(Object.entries(chosen).map(([name, value]) => [name, skia.Color(value)])) as unknown as SceneColours;
}
