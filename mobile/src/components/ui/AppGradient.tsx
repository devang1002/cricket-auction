import React, { useState } from 'react';
import { View, StyleSheet, LayoutChangeEvent, ViewStyle, StyleProp } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect } from 'react-native-svg';

export interface AppGradientProps {
  colors: string[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  locations?: number[];
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

let gradientIdCounter = 0;

export const AppGradient: React.FC<AppGradientProps> = ({
  colors,
  start = { x: 0, y: 0 },
  end = { x: 1, y: 1 },
  locations,
  borderRadius = 0,
  style,
  children,
}) => {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [gradientId] = useState(() => `app_gradient_${++gradientIdCounter}`);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width !== dimensions.width || height !== dimensions.height) {
      setDimensions({ width, height });
    }
  };

  const safeColors = colors && colors.length > 0 ? colors : ['#0F172A', '#1E293B'];

  return (
    <View style={[styles.container, { borderRadius, overflow: 'hidden' }, style]} onLayout={onLayout}>
      {dimensions.width > 0 && dimensions.height > 0 && (
        <Svg
          width={dimensions.width}
          height={dimensions.height}
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <SvgLinearGradient
              id={gradientId}
              x1={`${start.x * 100}%`}
              y1={`${start.y * 100}%`}
              x2={`${end.x * 100}%`}
              y2={`${end.y * 100}%`}
            >
              {safeColors.map((color, idx) => {
                const offset = locations && locations[idx] !== undefined
                  ? `${locations[idx] * 100}%`
                  : `${(idx / Math.max(safeColors.length - 1, 1)) * 100}%`;

                return <Stop key={idx} offset={offset} stopColor={color} stopOpacity={1} />;
              })}
            </SvgLinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width={dimensions.width}
            height={dimensions.height}
            rx={borderRadius}
            ry={borderRadius}
            fill={`url(#${gradientId})`}
          />
        </Svg>
      )}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
});
