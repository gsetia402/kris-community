import React from 'react';
import { View, Image, Text, StyleSheet, ImageStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, borderRadius, typography } from '../theme';

const PRESET_BACKGROUNDS: Record<string, string> = {
  travel: '#2A9D8F',
  sports: '#E76F51',
  music: '#9B59B6',
  food: '#F39C12',
  technology: '#3498DB',
  photography: '#1ABC9C',
  gaming: '#E74C3C',
  learning: '#3498DB',
  social: '#FF5A5F',
  volunteering: '#27AE60',
  default: '#FF5A5F',
};

interface CoverImageProps {
  url?: string | null;
  label?: string;
  fallback?: string;
  height?: number;
  style?: ImageStyle;
  children?: React.ReactNode;
  gradientOverlay?: boolean;
}

export function CoverImage({
  url,
  label = '',
  fallback = 'default',
  height = 180,
  style,
  children,
  gradientOverlay,
}: CoverImageProps) {
  const initial = (label || '?')[0].toUpperCase();
  const bg = PRESET_BACKGROUNDS[fallback.toLowerCase()] || PRESET_BACKGROUNDS.default;

  return (
    <View style={[styles.wrapper, { height, backgroundColor: bg }, style]}>
      {url ? (
        <>
          <Image source={{ uri: url }} style={[styles.image, { height }]} resizeMode="cover" />
          {gradientOverlay && (
            <LinearGradient colors={['transparent', 'rgba(0,0,0,0.55)']} style={styles.gradient} />
          )}
        </>
      ) : (
        <View style={[styles.fallback, { height, backgroundColor: bg }]}>
          <Text style={styles.fallbackText}>{initial}</Text>
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
  },
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  fallback: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 56,
    fontWeight: '800',
  },
});
