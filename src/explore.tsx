import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Animated, Easing, Platform } from 'react-native';
import { Nav } from './nav';
import { colors, radius } from './theme';
import { categories, artisans, Artisan } from './data';
import { Row, Muted, Badge, Avatar, Stars, Chip } from './ui';

const ND = Platform.OS !== 'web';
const PERIOD = 3000;
const SLOTS = [{ a: 38, d: 0.55 }, { a: 118, d: 0.78 }, { a: 205, d: 0.42 }, { a: 285, d: 0.72 }, { a: 330, d: 0.34 }, { a: 80, d: 0.3 }];

const Pin = ({ a, x, y, onPress }: { a: Artisan; x: number; y: number; onPress: () => void }) => {
  const sc = useRef(new Animated.Value(0)).current;
  const ping = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(sc, { toValue: 1, friction: 4, tension: 120, useNativeDriver: ND }).start();
    Animated.loop(Animated.timing(ping, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: ND })).start();
  }, []);
  return (
    <Animated.View style={{ position: 'absolute', left: x - 22, top: y - 22, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', transform: [{ scale: sc }] }}>
      <Animated.View style={{ position: 'absolute', width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.green, opacity: ping.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }), transform: [{ scale: ping.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.7] }) }] }} />
      <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff', borderWidth: 3, borderColor: a.available ? colors.green : colors.warn, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 11 }}>{a.initials}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

function Radar({ size, scanning, pins, onPin }: { size: number; scanning: boolean; pins: { a: Artisan; slot: number }[]; onPin: (a: Artisan) => void }) {
  const rot = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    if (scanning) {
      rot.setValue(0);
      loop = Animated.loop(Animated.timing(rot, { toValue: 1, duration: PERIOD, easing: Easing.linear, useNativeDriver: ND }));
      loop.start();
    }
    return () => loop?.stop();
  }, [scanning]);
  useEffect(() => {
    const l = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: ND }));
    l.start(); return () => l.stop();
  }, []);
  const R = size / 2;
  const spin = rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const trail = Array.from({ length: 22 }, (_, i) => i);
  return (
    <View style={{ width: size, height: size, borderRadius: R, backgroundColor: '#0A1647', overflow: 'hidden', alignSelf: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.12)' }}>
      {[1, 0.75, 0.5, 0.25].map(f => (
        <View key={f} style={{ position: 'absolute', left: R - R * f, top: R - R * f, width: size * f, height: size * f, borderRadius: R * f, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }} />
      ))}
      <View style={{ position: 'absolute', left: R, top: 0, width: 1, height: size, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      <View style={{ position: 'absolute', top: R, left: 0, height: 1, width: size, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      {/* sweep */}
      {scanning && (
        <Animated.View style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: spin }] }}>
          {trail.map(i => (
            <View key={i} style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: `${-i * 2.4}deg` }] }}>
              <View style={{ position: 'absolute', left: R - (i === 0 ? 1.5 : 4), top: 0, width: i === 0 ? 3 : 8, height: R, backgroundColor: colors.green, opacity: i === 0 ? 0.95 : 0.34 * (1 - i / 22) }} />
            </View>
          ))}
        </Animated.View>
      )}
      {/* pulse from centre */}
      <Animated.View style={{ position: 'absolute', left: R - 18, top: R - 18, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blue, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 3.4] }) }] }} />
      {pins.map(({ a, slot }) => {
        const s = SLOTS[slot % SLOTS.length]; const th = (s.a * Math.PI) / 180;
        return <Pin key={a.id} a={a} x={R + Math.sin(th) * s.d * (R - 24)} y={R - Math.cos(th) * s.d * (R - 24)} onPress={() => onPin(a)} />;
      })}
      <View style={{ position: 'absolute', left: R - 11, top: R - 11, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.blue, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' }} /></View>
    </View>
  );
}

export function Explore({ nav, cat }: { nav: Nav; cat?: string }) {
  const [q, setQ] = useState('');
  const [activeCat, setActiveCat] = useState<string | undefined>(cat || undefined);
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'results'>('idle');
  const [found, setFound] = useState<Artisan[]>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState('Nearest');
  const timers = useRef<any[]>([]);
  const fade = useRef(new Animated.Value(0)).current;

  const KW: Record<string, string[]> = {
    carpentry: ['carpenter', 'carpentry', 'furniture', 'cabinet', 'wood', 'door', 'wardrobe', 'roof'],
    plumbing: ['plumber', 'plumbing', 'pipe', 'leak', 'water', 'borehole', 'drain', 'heater'],
    electrical: ['electrician', 'electrical', 'electric', 'wiring', 'light', 'inverter', 'solar', 'socket'],
    painting: ['painter', 'painting', 'paint', 'decoration', 'pop'],
    ac: ['ac', 'air condition', 'air-conditioning', 'cooling', 'gas refill'],
    generator: ['generator', 'gen', 'appliance'],
    welding: ['welder', 'welding', 'metal', 'gate', 'fabrication'],
    masonry: ['mason', 'masonry', 'builder', 'building', 'bricklayer'],
    tiling: ['tiler', 'tiling', 'tile', 'floor', 'flooring'],
    cleaning: ['cleaner', 'cleaning', 'clean', 'maintenance'],
    mechanic: ['mechanic', 'car', 'vehicle', 'auto'],
    electronics: ['phone', 'computer', 'laptop', 'electronics', 'repair'],
  };
  const matches = (a: Artisan, s: string) => {
    if (!s) return true;
    const cn = categories.find(c => c.id === a.category)?.name.toLowerCase() || '';
    const hit = (KW[a.category] || []).some(k => s === k || (s.length >= 3 && (k.includes(s) || s.includes(k))));
    return hit || a.name.toLowerCase().includes(s) || cn.includes(s) || a.summary.toLowerCase().includes(s);
  };

  // opts.cat: category id to filter by (or null for all); opts.q: query text override
  const scan = (opts?: { cat?: string | null; q?: string }) => {
    timers.current.forEach(clearTimeout); timers.current = [];
    const s = (opts?.q !== undefined ? opts.q : q).trim().toLowerCase();
    // typing a query overrides category chips; chips override typed text
    const c = opts && 'cat' in opts ? opts.cat || undefined : s ? undefined : activeCat;
    if (!opts || !('cat' in opts)) setActiveCat(c);
    const list = artisans.filter(a => (!c || a.category === c) && matches(a, s));
    setFound([]); setTotal(list.length); fade.setValue(0); setPhase('scanning');
    list.forEach((a, i) => timers.current.push(setTimeout(() => setFound(f => [...f, a]), 700 + (SLOTS[i % SLOTS.length].a / 360) * PERIOD + Math.floor(i / SLOTS.length) * PERIOD)));
    timers.current.push(setTimeout(() => {
      setPhase('results');
      Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: ND }).start();
    }, 700 + PERIOD * 2 + 400));
  };

  useEffect(() => { if (cat) scan({ cat, q: '' }); return () => timers.current.forEach(clearTimeout); }, []);

  const pickCat = (id?: string) => { setActiveCat(id); setQ(''); scan({ cat: id ?? null, q: '' }); };
  const results = found.slice().sort((a, b) => filter === 'Top rated' ? b.rating - a.rating : filter === 'Most jobs' ? b.jobs - a.jobs : parseFloat(a.distance) - parseFloat(b.distance));
  const slotOf = (id: string) => found.findIndex(f => f.id === id);
  const size = phase === 'results' ? 220 : 300;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* header */}
      <View style={{ backgroundColor: colors.navy, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 }}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <Row>
            {cat !== undefined && <Text onPress={nav.pop} style={{ color: '#fff', fontSize: 22, marginRight: 10 }}>←</Text>}
            <View><Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>Find artisans</Text><Text style={{ color: '#A5B4FC', fontSize: 12 }}>📍 Scanning around Bodija, Ibadan</Text></View>
          </Row>
          <View style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>5 km ▾</Text></View>
        </Row>
        <Row style={{ backgroundColor: '#fff', borderRadius: 16, paddingLeft: 14, paddingRight: 6 }}>
          <Text style={{ marginRight: 8 }}>🔍</Text>
          <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => scan()} placeholder="Search carpenter, plumber, AC repair…" placeholderTextColor="#9CA3AF" returnKeyType="search"
            style={{ flex: 1, paddingVertical: 13, color: colors.navy, outlineStyle: 'none' } as any} />
          <TouchableOpacity onPress={() => scan()} style={{ backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Scan</Text></TouchableOpacity>
        </Row>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 14 }}>
          <Chip label="All" active={!activeCat} onPress={() => pickCat(undefined)} />
          {categories.map(c => <Chip key={c.id} label={`${c.icon} ${c.name}`} active={activeCat === c.id} onPress={() => pickCat(c.id)} />)}
        </ScrollView>

        {/* radar */}
        <View style={{ alignItems: 'center', paddingVertical: 4 }}>
          <Radar size={size} scanning={phase === 'scanning'} pins={found.map((a, i) => ({ a, slot: i }))} onPin={a => nav.push('artisanDetail', { id: a.id })} />
          <View style={{ marginTop: 12, alignItems: 'center' }}>
            {phase === 'idle' && (<><Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>Search to scan your area</Text><Muted style={{ textAlign: 'center', marginTop: 2 }}>Pick a service or type what you need, then tap Scan.</Muted></>)}
            {phase === 'scanning' && (<><Row><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.green, marginRight: 8 }} /><Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>Scanning nearby…</Text></Row><Text style={{ color: colors.green, fontWeight: '800', marginTop: 4 }}>{found.length} artisan{found.length === 1 ? '' : 's'} found</Text></>)}
            {phase === 'results' && (<Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>{total === 0 ? 'No artisans found nearby' : `${total} artisan${total === 1 ? '' : 's'} available near you`}</Text>)}
          </View>
        </View>

        {/* results */}
        {phase === 'results' && (
          <Animated.View style={{ opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }], paddingHorizontal: 16, marginTop: 14 }}>
            {total === 0 ? (
              <View style={{ backgroundColor: '#fff', borderRadius: radius.lg, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: colors.border }}>
                <Text style={{ fontSize: 36 }}>🛰️</Text><Text style={{ color: colors.navy, fontWeight: '800', marginTop: 6 }}>Nobody in range yet</Text>
                <Muted style={{ textAlign: 'center', marginVertical: 6 }}>Post a job and we'll notify matching artisans as they come online.</Muted>
                <TouchableOpacity onPress={() => nav.push('postJob')} style={{ backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Post a job</Text></TouchableOpacity>
              </View>
            ) : (<>
              <Row style={{ marginBottom: 10 }}>{['Nearest', 'Top rated', 'Most jobs'].map(f => <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />)}</Row>
              {results.map(a => (
                <TouchableOpacity key={a.id} activeOpacity={0.9} onPress={() => nav.push('artisanDetail', { id: a.id })}
                  style={{ backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border, boxShadow: '0 6px 16px rgba(11,26,87,0.06)' } as any}>
                  <Row style={{ alignItems: 'flex-start' }}>
                    <View><Avatar initials={a.initials} size={54} /><View style={{ position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: a.available ? colors.green : colors.warn, borderWidth: 2, borderColor: '#fff' }} /></View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Text style={{ fontWeight: '800', color: colors.navy, fontSize: 15, flexShrink: 1 }} numberOfLines={1}>{a.name}</Text>
                        <Text style={{ color: colors.green, fontWeight: '800', fontSize: 12 }}>{a.distance}</Text>
                      </Row>
                      <Muted>{categories.find(c => c.id === a.category)?.name} · {a.area} · {a.years} yrs</Muted>
                      <Row style={{ marginTop: 5 }}><Stars rating={a.rating} count={a.reviews} /><Text style={{ color: colors.muted, fontSize: 12 }}>   ·   {a.jobs} jobs</Text></Row>
                    </View>
                  </Row>
                  <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
                    <Row>{a.verified && <Badge text="✓ ID verified" color={colors.blue} />}<View style={{ width: 6 }} /><Badge text={a.available ? 'Available now' : 'Busy'} color={a.available ? colors.green : colors.warn} /></Row>
                    <Text style={{ color: colors.green, fontWeight: '800', fontSize: 13 }}>View →</Text>
                  </Row>
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 8 }}>Why shown: matches {categories.find(c => c.id === a.category)?.name} · serves {a.area}</Text>
                </TouchableOpacity>
              ))}
            </>)}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}
