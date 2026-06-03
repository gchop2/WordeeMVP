import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

const AG = Animated.createAnimatedComponent(G);

/** Loutre vue de profil avec un cycle de marche (pattes alternées, queue, rebond). */
export default function OtterWalking({ size = 170 }: { size?: number }) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(t, { toValue: 1, duration: 720, easing: Easing.linear, useNativeDriver: false })
    ).start();
  }, []);

  const backLeg = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [24, -24, 24] });
  const frontLeg = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-24, 24, -24] });
  const arm = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [18, -18, 18] });
  const tail = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-12, 12, -12] });
  const bobY = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -5, 0, -5, 0] });

  return (
    <Animated.View style={{ transform: [{ translateY: bobY }] }}>
      <Svg width={size} height={size * 0.86} viewBox="0 0 220 190">
        {/* Ombre au sol */}
        <Ellipse cx={108} cy={178} rx={62} ry={9} fill="#000000" opacity={0.12} />

        {/* Queue (derrière le corps) */}
        <AG rotation={tail} originX={55} originY={104}>
          <Path d="M58 96 Q18 92 6 122 Q24 110 58 110 Z" fill="#9c6c43" />
        </AG>

        {/* Pattes (derrière le corps) */}
        <AG rotation={backLeg} originX={78} originY={128}>
          <Ellipse cx={78} cy={149} rx={9} ry={21} fill="#9c6c43" />
          <Ellipse cx={80} cy={171} rx={13} ry={7} fill="#8a5f3a" />
        </AG>
        <AG rotation={frontLeg} originX={140} originY={132}>
          <Ellipse cx={140} cy={153} rx={9} ry={21} fill="#a8794f" />
          <Ellipse cx={142} cy={175} rx={13} ry={7} fill="#9c6c43" />
        </AG>

        {/* Corps */}
        <Ellipse cx={105} cy={96} rx={72} ry={44} fill="#b3835a" />
        <Ellipse cx={118} cy={110} rx={52} ry={29} fill="#f1e0c6" />

        {/* Tête */}
        <Circle cx={180} cy={72} r={30} fill="#b3835a" />
        <Ellipse cx={171} cy={46} rx={9} ry={11} fill="#9c6c43" />
        <Ellipse cx={203} cy={80} rx={14} ry={11} fill="#f1e0c6" />
        <Circle cx={213} cy={76} r={4} fill="#3a2a1c" />
        <Circle cx={186} cy={66} r={4.5} fill="#3a2a1c" />
        <Circle cx={187.6} cy={64.4} r={1.6} fill="#ffffff" />
        {/* petite joue */}
        <Ellipse cx={192} cy={84} rx={6} ry={4} fill="#e76f51" opacity={0.3} />

        {/* Bras avant (devant le corps) */}
        <AG rotation={arm} originX={158} originY={106}>
          <Ellipse cx={158} cy={122} rx={7.5} ry={15} fill="#b3835a" />
          <Ellipse cx={159} cy={137} rx={9} ry={7} fill="#f1e0c6" />
        </AG>
      </Svg>
    </Animated.View>
  );
}
