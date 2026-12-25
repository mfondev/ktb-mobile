import { Canvas, createPicture, Picture, Skia, useFont } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';
import { markPath } from '@/components/logo';
import { fontFiles, fonts, useIsDark } from '@/theme';
import { sceneColours } from './colours';
import { drawDinner } from './dinner';
import { belowScreen, drawScene, type SceneKit, type SceneState, unitOf } from './scene';

const evenOdd = 1;
/** Everything that the drawing needs and that never changes from frame to frame. Null until the fonts are ready. */
export function useSceneKit(): SceneKit | null {
  const { width, height } = useWindowDimensions();
  const dark = useIsDark();
  const unit = unitOf(width, height);
  const large = useFont(fontFiles[fonts.figure], 66 * unit);
  const figure = useFont(fontFiles[fonts.figure], 40 * unit);
  const small = useFont(fontFiles[fonts.semibold], 18 * unit);
  return useMemo(() => {
    const letters = Skia.Path.MakeFromSVGString(markPath);
    if (!large || !figure || !small || !letters) return null;
    return {
      width, height, large, figure, small,
      colours: sceneColours(Skia, dark),
      mark: Skia.PathBuilder.Make().addPath(letters).setFillType(evenOdd).detach(),
      dinner: createPicture((canvas) => drawDinner(Skia, canvas), Skia.XYWHRect(-100, -100, 200, 200)),
    };
  }, [dark, figure, height, large, small, width]);
}

export type SceneValues = { [Name in keyof SceneState]: SharedValue<number> };

/** The drawing on the screen. It is painted again only when one of the values moves, so a still scene costs nothing. */
export function Stage({ kit, values }: { kit: SceneKit; values: SceneValues }) {
  const picture = useDerivedValue(() => {
    const recorder = Skia.PictureRecorder();
    const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, kit.width, kit.height + belowScreen));
    drawScene(Skia, canvas, kit, {
      p: values.p.get(), grow: values.grow.get(), above: values.above.get(), swing: values.swing.get(), lift: values.lift.get(), spin: values.spin.get(), flood: values.flood.get(), chalk: values.chalk.get(),
    });
    return recorder.finishRecordingAsPicture();
  });
  return <Canvas style={styles.canvas} pointerEvents="none" accessible={false}><Picture picture={picture} /></Canvas>;
}

/** The scene at one fixed moment, for the screens that carry on after the lift. */
export function StillScene({ kit, state }: { kit: SceneKit; state: SceneState }) {
  const picture = useMemo(() => createPicture((canvas) => drawScene(Skia, canvas, kit, state), Skia.XYWHRect(0, 0, kit.width, kit.height + belowScreen)), [kit, state]);
  return <Canvas style={styles.canvas} pointerEvents="none" accessible={false}><Picture picture={picture} /></Canvas>;
}
const styles = StyleSheet.create({ canvas: { ...StyleSheet.absoluteFill } });
