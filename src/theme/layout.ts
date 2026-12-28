import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isCompact = width < 380;
  const isWide = width >= 720;
  const isDesktop = width >= 1024;
  const gutter = isCompact ? 16 : isWide ? 28 : 20;
  const maxContentWidth = isDesktop ? 760 : isWide ? 660 : 580;

  return {
    width,
    height,
    isCompact,
    isWide,
    isDesktop,
    gutter,
    maxContentWidth,
  };
}
