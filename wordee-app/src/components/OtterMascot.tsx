import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

const AEllipse = Animated.createAnimatedComponent(Ellipse);
const ACircle = Animated.createAnimatedComponent(Circle);
const APath = Animated.createAnimatedComponent(Path);
const AG = Animated.createAnimatedComponent(G);

export type MascotField = 'email' | 'password' | null;

interface Props {
  size?: number;
  field: MascotField;
  gaze?: number; // -1 .. 1 (regard horizontal)
  success?: boolean;
}

/** Loutre réactive : suit l'email du regard, se cache les yeux au mot de passe. */
export default function OtterMascot({ size = 150, field, gaze = 0, success = false }: Props) {
  const look = useRef(new Animated.Value(0)).current; // regarde vers le bas
  const cover = useRef(new Animated.Value(0)).current; // pattes sur les yeux
  const happy = useRef(new Animated.Value(0)).current; // yeux contents
  const gazeA = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;

  // Bob vertical continu
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // Clignement périodique
  useEffect(() => {
    let active = true;
    const loop = () => {
      if (!active) return;
      const delay = 1800 + Math.random() * 2200;
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(blink, { toValue: 1, duration: 90, useNativeDriver: false }),
        Animated.timing(blink, { toValue: 0, duration: 90, useNativeDriver: false }),
      ]).start(loop);
    };
    loop();
    return () => {
      active = false;
    };
  }, []);

  // Réaction à l'état du champ
  useEffect(() => {
    const target = {
      look: field === 'email' ? 1 : field === 'password' ? 1 : 0,
      cover: field === 'password' && !success ? 1 : 0,
      happy: success ? 1 : 0,
    };
    Animated.parallel([
      Animated.spring(look, { toValue: target.look, friction: 7, tension: 80, useNativeDriver: false }),
      Animated.spring(cover, { toValue: target.cover, friction: 8, tension: 70, useNativeDriver: false }),
      Animated.spring(happy, { toValue: target.happy, friction: 6, useNativeDriver: false }),
    ]).start();
  }, [field, success]);

  useEffect(() => {
    Animated.spring(gazeA, { toValue: gaze, friction: 7, useNativeDriver: false }).start();
  }, [gaze]);

  // Interpolations
  const pupilDX = gazeA.interpolate({ inputRange: [-1, 1], outputRange: [-6, 6] });
  const pupilDY = look.interpolate({ inputRange: [0, 1], outputRange: [0, 7] });
  const lPupilCx = Animated.add(new Animated.Value(72), pupilDX);
  const rPupilCx = Animated.add(new Animated.Value(128), pupilDX);
  const pupilCy = Animated.add(new Animated.Value(84), pupilDY);

  const eyeRy = blink.interpolate({ inputRange: [0, 1], outputRange: [16, 1.5] });
  const eyeOpacity = happy.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const pupilOpacity = Animated.multiply(
    blink.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    eyeOpacity
  );
  const happyOpacity = happy;

  const pawCy = cover.interpolate({ inputRange: [0, 1], outputRange: [235, 86] });
  const padCy = cover.interpolate({ inputRange: [0, 1], outputRange: [223, 74] });

  const bobY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -7] });

  return (
    <Animated.View style={{ transform: [{ translateY: bobY }] }}>
      <Svg width={size} height={size * 0.95} viewBox="0 0 200 190">
        {/* Oreilles */}
        <Ellipse cx={46} cy={42} rx={19} ry={20} fill="#9c6c43" />
        <Ellipse cx={154} cy={42} rx={19} ry={20} fill="#9c6c43" />
        <Ellipse cx={46} cy={44} rx={10} ry={11} fill="#caa074" />
        <Ellipse cx={154} cy={44} rx={10} ry={11} fill="#caa074" />

        {/* Tête */}
        <Ellipse cx={100} cy={92} rx={73} ry={65} fill="#b3835a" />
        {/* Museau / ventre clair */}
        <Ellipse cx={100} cy={114} rx={45} ry={41} fill="#f1e0c6" />

        {/* Joues */}
        <Ellipse cx={56} cy={114} rx={11} ry={7} fill="#e76f51" opacity={0.32} />
        <Ellipse cx={144} cy={114} rx={11} ry={7} fill="#e76f51" opacity={0.32} />

        {/* Yeux (ouverts) */}
        <AEllipse cx={72} cy={84} rx={14} ry={eyeRy} fill="#ffffff" opacity={eyeOpacity} />
        <AEllipse cx={128} cy={84} rx={14} ry={eyeRy} fill="#ffffff" opacity={eyeOpacity} />
        <ACircle cx={lPupilCx} cy={pupilCy} r={7} fill="#3a2a1c" opacity={pupilOpacity} />
        <ACircle cx={rPupilCx} cy={pupilCy} r={7} fill="#3a2a1c" opacity={pupilOpacity} />
        <ACircle cx={Animated.add(lPupilCx, new Animated.Value(2.5))} cy={Animated.add(pupilCy, new Animated.Value(-2.5))} r={2.3} fill="#fff" opacity={pupilOpacity} />
        <ACircle cx={Animated.add(rPupilCx, new Animated.Value(2.5))} cy={Animated.add(pupilCy, new Animated.Value(-2.5))} r={2.3} fill="#fff" opacity={pupilOpacity} />

        {/* Yeux contents (^ ^) */}
        <APath d="M58 88 Q72 74 86 88" stroke="#3a2a1c" strokeWidth={4} strokeLinecap="round" fill="none" opacity={happyOpacity} />
        <APath d="M114 88 Q128 74 142 88" stroke="#3a2a1c" strokeWidth={4} strokeLinecap="round" fill="none" opacity={happyOpacity} />

        {/* Nez + bouche */}
        <Ellipse cx={100} cy={106} rx={8} ry={5.5} fill="#4a3525" />
        <Path d="M100 111 Q100 119 91 121" stroke="#4a3525" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <Path d="M100 111 Q100 119 109 121" stroke="#4a3525" strokeWidth={2.4} strokeLinecap="round" fill="none" />

        {/* Moustaches */}
        <Path d="M40 104 L20 100 M40 110 L19 110 M160 104 L180 100 M160 110 L181 110" stroke="#9c6c43" strokeWidth={1.6} strokeLinecap="round" />

        {/* Pattes (montent couvrir les yeux) */}
        <AEllipse cx={70} cy={pawCy} rx={27} ry={31} fill="#a8794f" />
        <AEllipse cx={130} cy={pawCy} rx={27} ry={31} fill="#a8794f" />
        <AEllipse cx={70} cy={padCy} rx={14} ry={11} fill="#f1e0c6" opacity={0.9} />
        <AEllipse cx={130} cy={padCy} rx={14} ry={11} fill="#f1e0c6" opacity={0.9} />
      </Svg>
    </Animated.View>
  );
}
