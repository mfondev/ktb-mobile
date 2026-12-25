import createQrCode from 'qrcode-generator';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { cameraColours } from '@/theme';

const quiet = 4;
/** A QR code. It stays black on white in dark mode, because some cameras cannot read the reverse. */
export function QrCode({ value, label, size = 248 }: { value: string; label: string; size?: number }) {
  const { path, cells } = useMemo(() => {
    const code = createQrCode(0, 'M');
    code.addData(value);
    code.make();
    const count = code.getModuleCount();
    let squares = '';
    for (let row = 0; row < count; row += 1) for (let column = 0; column < count; column += 1) if (code.isDark(row, column)) squares += `M${column + quiet} ${row + quiet}h1v1h-1z`;
    return { path: squares, cells: count + quiet * 2 };
  }, [value]);
  return <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.paper}><Svg width={size} height={size} viewBox={`0 0 ${cells} ${cells}`}><Path d={path} fill={cameraColours.black} /></Svg></View>;
}
const styles = StyleSheet.create({ paper: { backgroundColor: cameraColours.white, borderRadius: 20, alignSelf: 'center', overflow: 'hidden' } });
