import React from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { Nav } from './nav';
import { colors, radius } from './theme';
import { categories, artisans, naira } from './data';
import { Btn, Badge, Avatar, Stars, H2, Muted, Row } from './ui';
import { session } from './auth';

const tint: Record<string, [string, string]> = {
  carpentry: ['#FEF3C7', '#B45309'], plumbing: ['#DBEAFE', '#1D4ED8'], electrical: ['#FEF9C3', '#A16207'],
  painting: ['#FCE7F3', '#BE185D'], ac: ['#CFFAFE', '#0E7490'], generator: ['#FFEDD5', '#C2410C'],
  welding: ['#FEE2E2', '#B91C1C'], masonry: ['#E7E5E4', '#57534E'],
};

const shadow: any = { shadowColor: '#0B1A57', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3, boxShadow: '0 6px 18px rgba(11,26,87,0.08)' };

const Section = ({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) => (
  <Row style={{ justifyContent: 'space-between', marginTop: 22, marginBottom: 12, paddingHorizontal: 20 }}>
    <H2 style={{ fontSize: 18 }}>{title}</H2>
    {action && <Text onPress={onAction} style={{ color: colors.green, fontWeight: '800', fontSize: 13 }}>{action}</Text>}
  </Row>
);

export function CustomerHome({ nav }: { nav: Nav }) {
  const first = session.name.split(' ')[0];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Fixed Hero */}
      <View style={{ backgroundColor: colors.navy, paddingTop: 16, paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -50, top: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: colors.blue, opacity: 0.35 }} />
        <View style={{ position: 'absolute', left: -60, bottom: -70, width: 170, height: 170, borderRadius: 85, backgroundColor: colors.green, opacity: 0.22 }} />
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: '#CBD5E1', fontSize: 12, fontWeight: '600' }}>Hi {first} 👋</Text>
            <Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '800', marginTop: 2 }}>📍 {session.preferredAreaName || 'Bodija'}, Ibadan  ▾</Text>
          </View>
          <Row>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
              <Text style={{ fontSize: 18 }}>🔔</Text>
              <View style={{ position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.green, borderWidth: 1.5, borderColor: colors.navy }} />
            </View>
            <Avatar initials={first.slice(0, 2).toUpperCase()} photoUrl={session.photoUrl} size={40} />
          </Row>
        </Row>

        <TouchableOpacity activeOpacity={0.9} onPress={() => nav.push('explore', {})} style={{ marginTop: 14 }}>
          <Row style={{ backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 11 }}>
            <Text style={{ fontSize: 15, marginRight: 10 }}>🔍</Text>
            <Text style={{ flex: 1, color: colors.muted, fontSize: 13.5 }}>Search plumber, electrician, carpenter…</Text>
            <View style={{ backgroundColor: colors.green, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Filter</Text></View>
          </Row>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 24 }}>
        {/* Active job */}
        <TouchableOpacity activeOpacity={0.9} onPress={() => nav.push('jobDetail')} style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 18, padding: 16, ...shadow }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Badge text="● ACTIVE REQUEST" color={colors.green} />
          <Text style={{ color: colors.muted, fontSize: 12 }}>1h ago</Text>
        </Row>
        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 10 }}>Fix damaged kitchen cabinet</Text>
        <Muted>Carpentry · Bodija</Muted>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: '#E5E7EB', marginTop: 12 }}><View style={{ width: '35%', height: 6, borderRadius: 3, backgroundColor: colors.green }} /></View>
        <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
          <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 13 }}>2 quotes received</Text>
          <Text style={{ color: colors.green, fontWeight: '800', fontSize: 13 }}>Compare quotes →</Text>
        </Row>
      </TouchableOpacity>

      {/* Categories */}
      <Section title="Popular services" action="See all" onAction={() => nav.push('explore', {})} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 }}>
        {categories.slice(0, 8).map(c => {
          const [bg, fg] = tint[c.id] || ['#EEF2FF', colors.blue];
          return (
            <TouchableOpacity key={c.id} onPress={() => nav.push('explore', { cat: c.id })} style={{ width: '25%', alignItems: 'center', paddingVertical: 8 }}>
              <View style={{ width: 62, height: 62, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 28 }}>{c.icon}</Text>
              </View>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginTop: 6 }}>{c.name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Promo banner */}
      <TouchableOpacity activeOpacity={0.92} onPress={() => nav.push('postJob')} style={{ marginHorizontal: 20, marginTop: 14, borderRadius: 22, backgroundColor: colors.green, padding: 20, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -30, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.18)' }} />
        <View style={{ position: 'absolute', right: 26, bottom: -34, width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255,255,255,0.14)' }} />
        <Text style={{ color: '#fff', fontSize: 19, fontWeight: '800', width: '70%' }}>Not sure who to hire?</Text>
        <Text style={{ color: '#DCFCE7', marginTop: 4, width: '68%', lineHeight: 19 }}>Post your job once and receive quotes from verified artisans nearby.</Text>
        <View style={{ backgroundColor: '#fff', alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 9, marginTop: 14 }}><Text style={{ color: colors.greenDark, fontWeight: '800' }}>Post a job</Text></View>
        <Text style={{ position: 'absolute', right: 18, top: 34, fontSize: 56 }}>🛠️</Text>
      </TouchableOpacity>

      {/* How it works */}
      <Section title="How handygo works" />
      <Row style={{ paddingHorizontal: 20, alignItems: 'flex-start' }}>
        {[['📝', 'Post', 'Describe the job'], ['💬', 'Compare', 'Get quotes'], ['🤝', 'Hire', 'Pick your artisan'], ['⭐', 'Done', 'Pay & review']].map(([i, t, d], k) => (
          <View key={t} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22 }}>{i}</Text></View>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 12, marginTop: 6 }}>{k + 1}. {t}</Text>
            <Text style={{ color: colors.muted, fontSize: 10.5, textAlign: 'center' }}>{d}</Text>
          </View>
        ))}
      </Row>

      {/* Top rated carousel */}
      <Section title="Top rated near you" action="View all" onAction={() => nav.push('explore', {})} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
        {artisans.map(a => (
          <TouchableOpacity key={a.id} activeOpacity={0.9} onPress={() => nav.push('artisanDetail', { id: a.id })} style={{ width: 200, backgroundColor: '#fff', borderRadius: 20, padding: 14, marginRight: 12, marginBottom: 10, ...shadow }}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Avatar initials={a.initials} size={54} />
              {a.verified && <Badge text="✓ Verified" color={colors.blue} />}
            </Row>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 10 }} numberOfLines={1}>{a.name}</Text>
            <Muted>{categories.find(c => c.id === a.category)?.name} · {a.distance}</Muted>
            <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
              <Stars rating={a.rating} count={a.reviews} />
              <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: a.available ? colors.green : colors.warn }} />
            </Row>
            <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6 }}>{a.jobs} jobs completed</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Trust strip */}
      <View style={{ marginHorizontal: 20, marginTop: 8, backgroundColor: '#EEF2FF', borderRadius: 18, padding: 16 }}>
        <Text style={{ color: colors.navy, fontWeight: '800', marginBottom: 8 }}>🛡️ Hire with confidence</Text>
        {['ID-verified artisans', 'Clear quotes before you commit', 'In-app chat, tracking and reviews', 'Support if something goes wrong'].map(t => (
          <Text key={t} style={{ color: colors.navy, fontSize: 13, marginTop: 3 }}><Text style={{ color: colors.green, fontWeight: '800' }}>✓  </Text>{t}</Text>
        ))}
      </View>
      </ScrollView>
    </View>
  );
}
