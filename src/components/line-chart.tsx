import { useMemo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { Text } from '@/components/ui/text';
import { feel } from '@/lib/haptics';
import { fonts, useColours } from '@/theme';

export interface ChartPoint {
  /** When, in milliseconds. */
  at: number;
  value: number;
}
interface LineChartProps {
  points: ChartPoint[];
  format: (value: number) => string;
  formatDate: (at: number) => string;
  /** What the line shows, for a screen reader, such as "Your weight". */
  title: string;
  height?: number;
  /** Without numbers and touch, for a small trend. */
  plain?: boolean;
}

/** Round steps for the lines behind a chart. */
function ticks(low: number, high: number): number[] {
  const rough = Math.max((high - low) / 3, 0.1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((size) => size * power).find((size) => size >= rough) ?? rough;
  const first = Math.floor(low / step) * step;
  return Array.from({ length: Math.ceil((high - first) / step) + 1 }, (_, index) => first + index * step);
}

/** One line over time. Slide a finger across it to read each day. */
export function LineChart({ points, format, formatDate, title, height = 200, plain = false }: LineChartProps) {
  const colours = useColours();
  const [width, setWidth] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const shape = useMemo(() => {
    const values = points.map((point) => point.value);
    const marks = plain ? [Math.min(...values), Math.max(...values)] : ticks(Math.min(...values), Math.max(...values));
    const [low = 0, high = 1] = [marks[0], marks.at(-1)];
    const [first = 0, last = 1] = [points[0]?.at, points.at(-1)?.at];
    const pad = { left: plain ? 5 : 42, right: plain ? 7 : 12, top: 10, bottom: plain ? 8 : 26 };
    const x = (at: number) => pad.left + (last === first ? 0.5 : (at - first) / (last - first)) * (width - pad.left - pad.right);
    const y = (value: number) => pad.top + (1 - (value - low) / (high - low || 1)) * (height - pad.top - pad.bottom);
    const dots = points.map((point) => ({ x: x(point.at), y: y(point.value) }));
    return { marks, dots, y, pad, path: dots.map((dot, index) => `${index ? 'L' : 'M'}${dot.x.toFixed(1)} ${dot.y.toFixed(1)}`).join('') };
  }, [height, plain, points, width]);
  if (points.length === 0) return null;

  const pick = (x: number) => {
    const nearest = shape.dots.reduce((best, dot, index) => (Math.abs(dot.x - x) < Math.abs((shape.dots[best]?.x ?? 0) - x) ? index : best), 0);
    if (nearest !== chosen) feel.tick();
    setChosen(nearest);
  };
  const clear = () => setChosen(null);
  const slide = Gesture.Pan().activeOffsetX([-8, 8]).failOffsetY([-12, 12]).enabled(!plain)
    .onStart(({ x }) => scheduleOnRN(pick, x)).onUpdate(({ x }) => scheduleOnRN(pick, x)).onFinalize(() => scheduleOnRN(clear));

  const [firstPoint, lastPoint] = [points[0], points.at(-1)];
  const shown = chosen === null ? points.length - 1 : chosen;
  const [point, dot] = [points[shown], shape.dots[shown]];
  const words = firstPoint && lastPoint ? `${title}. From ${format(firstPoint.value)} on ${formatDate(firstPoint.at)} to ${format(lastPoint.value)} on ${formatDate(lastPoint.at)}. ${points.length} entries.` : title;
  const chart = (
    <View accessible accessibilityRole="image" accessibilityLabel={words} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {plain ? null : shape.marks.map((mark) => <Line key={mark} x1={shape.pad.left} x2={width} y1={shape.y(mark)} y2={shape.y(mark)} stroke={colours.line} strokeWidth={1} />)}
          <Path d={shape.path} stroke={colours.progress} strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {chosen !== null && dot ? <Line x1={dot.x} x2={dot.x} y1={0} y2={height - shape.pad.bottom} stroke={colours.ink} strokeWidth={1.5} /> : null}
          {dot ? <Circle cx={dot.x} cy={dot.y} r={plain ? 4.5 : 6} fill={colours.progress} stroke={colours.chalk} strokeWidth={2} /> : null}
        </Svg>
      ) : null}
      {plain ? null : shape.marks.map((mark) => <Text key={mark} style={[styles.axis, { top: shape.y(mark) - 8 }]} shade="soft" allowFontScaling={false}>{format(mark).replace(/ .*/, '')}</Text>)}
      {plain || !firstPoint || !lastPoint ? null : <View style={styles.dates}><Text style={styles.date} shade="soft" allowFontScaling={false}>{formatDate(firstPoint.at)}</Text><Text style={styles.date} shade="soft" allowFontScaling={false}>{formatDate(lastPoint.at)}</Text></View>}
    </View>
  );
  if (plain) return chart;
  return (
    <View style={styles.wrap}>
      <View style={styles.reading} accessible={false}>
        <Text look="figure">{point ? format(point.value) : ''}</Text>
        <Text look="label" shade="soft">{point ? formatDate(point.at) : ''}</Text>
      </View>
      <GestureDetector gesture={slide}>{chart}</GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  reading: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  axis: { position: 'absolute', left: 0, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  dates: { position: 'absolute', bottom: 0, left: 42, right: 0, flexDirection: 'row', justifyContent: 'space-between' },
  date: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
});
