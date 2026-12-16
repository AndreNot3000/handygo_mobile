import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ViewStyle, TextStyle } from 'react-native';
import { resolveMediaUrl } from './api/media';
import { colors, radius } from './theme';

export const Logo = ({ width = 180 }: { width?: number }) => (
  <Image source={require('../assets/logo.png')} style={{ width, height: width * 0.56 }} resizeMode="contain" />
);

export const Btn = ({ title, onPress, kind = 'primary', style, small }: {
  title: string; onPress?: () => void; kind?: 'primary' | 'navy' | 'outline' | 'ghost' | 'danger'; style?: ViewStyle; small?: boolean;
}) => {
  const bg = kind === 'primary' ? colors.green : kind === 'navy' ? colors.navy : kind === 'danger' ? colors.danger : 'transparent';
  const fg = kind === 'outline' ? colors.navy : kind === 'ghost' ? colors.blue : '#fff';
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}
      style={[{ backgroundColor: bg, paddingVertical: small ? 9 : 14, paddingHorizontal: small ? 14 : 20, borderRadius: radius.md, alignItems: 'center' },
        kind === 'outline' && { borderWidth: 1.5, borderColor: colors.navy }, style]}>
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 13 : 15 }}>{title}</Text>
    </TouchableOpacity>
  );
};

export const Card = ({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) => {
  const C: any = onPress ? TouchableOpacity : View;
  return <C onPress={onPress} activeOpacity={0.85} style={[s.card, style]}>{children}</C>;
};

export const Badge = ({ text, color = colors.green, bg }: { text: string; color?: string; bg?: string }) => (
  <View style={{ backgroundColor: bg || color + '1A', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, alignSelf: 'flex-start' }}>
    <Text style={{ color, fontSize: 11, fontWeight: '700' }}>{text}</Text>
  </View>
);

export const Avatar = ({
  initials,
  size = 48,
  photoUrl,
}: {
  initials: string;
  size?: number;
  photoUrl?: string | null;
}) => {
  const uri = resolveMediaUrl(photoUrl);
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.blue }}
      />
    );
  }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size / 2.8 }}>{initials}</Text>
    </View>
  );
};

export const Stars = ({ rating, count }: { rating: number; count?: number }) => (
  <Text style={{ color: colors.warn, fontWeight: '700', fontSize: 13 }}>
    ★ {rating.toFixed(1)}{count !== undefined && <Text style={{ color: colors.muted, fontWeight: '400' }}> ({count})</Text>}
  </Text>
);

export const H1 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[{ fontSize: 24, fontWeight: '800', color: colors.navy }, style]}>{children}</Text>;
export const H2 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[{ fontSize: 17, fontWeight: '800', color: colors.navy }, style]}>{children}</Text>;
export const Muted = ({ children, style, numberOfLines }: { children: React.ReactNode; style?: TextStyle; numberOfLines?: number }) => (
  <Text numberOfLines={numberOfLines} style={[{ fontSize: 13, color: colors.muted, lineHeight: 19 }, style]}>{children}</Text>
);

export const Row = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;

export const Header = ({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) => (
  <Row style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border }}>
    {onBack && <TouchableOpacity onPress={onBack} style={{ paddingRight: 12 }}><Text style={{ fontSize: 22, color: colors.navy }}>←</Text></TouchableOpacity>}
    <Text style={{ flex: 1, fontSize: 18, fontWeight: '800', color: colors.navy }}>{title}</Text>
    {right}
  </Row>
);

export const Chip = ({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) => (
  <TouchableOpacity onPress={onPress} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8, backgroundColor: active ? colors.navy : '#fff', borderWidth: 1, borderColor: active ? colors.navy : colors.border }}>
    <Text style={{ color: active ? '#fff' : colors.navy, fontWeight: '600', fontSize: 13 }}>{label}</Text>
  </TouchableOpacity>
);

export const Field = ({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>{label}</Text>
    <View style={{ borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', borderRadius: radius.sm, padding: 12, minHeight: multiline ? 80 : undefined }}>
      <Text style={{ color: value ? colors.navy : colors.muted }}>{value}</Text>
    </View>
  </View>
);

export const Tabs = ({ items, active, onChange }: { items: { key: string; label: string; icon: string }[]; active: string; onChange: (k: string) => void }) => (
  <Row style={{ backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: 6 }}>
    {items.map(i => (
      <TouchableOpacity key={i.key} onPress={() => onChange(i.key)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}>
        <Text style={{ fontSize: 20, opacity: active === i.key ? 1 : 0.45 }}>{i.icon}</Text>
        <Text style={{ fontSize: 11, fontWeight: '700', color: active === i.key ? colors.green : colors.muted }}>{i.label}</Text>
      </TouchableOpacity>
    ))}
  </Row>
);

export const Timeline = ({ steps, current }: { steps: string[]; current: number }) => (
  <View>
    {steps.map((st, i) => (
      <Row key={st} style={{ alignItems: 'flex-start', marginBottom: 2 }}>
        <View style={{ alignItems: 'center', width: 26 }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: i <= current ? colors.green : colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{i < current ? '✓' : i + 1}</Text>
          </View>
          {i < steps.length - 1 && <View style={{ width: 2, height: 22, backgroundColor: i < current ? colors.green : colors.border }} />}
        </View>
        <Text style={{ marginLeft: 8, color: i <= current ? colors.navy : colors.muted, fontWeight: i === current ? '800' : '500' }}>{st}</Text>
      </Row>
    ))}
  </View>
);

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
});
