import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { colors, borderRadius, typography, spacing } from '../theme';

interface AvatarProps {
  url?: string | null;
  name: string;
  size?: number;
  style?: any;
}

export function Avatar({ url, name, size = 48, style }: AvatarProps) {
  const initial = (name || '?')[0].toUpperCase();
  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        style,
      ]}
    >
      {url ? (
        <Image
          source={{ uri: url }}
          style={[
            styles.image,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
          ]}
        />
      ) : (
        <Text style={[styles.text, { fontSize: size * 0.4 }]}>{initial}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.card,
  },
  image: {
    resizeMode: 'cover',
  },
  text: {
    color: '#fff',
    fontWeight: '700',
  },
});
