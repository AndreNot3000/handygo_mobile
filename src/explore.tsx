import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ApiDiscoveredArtisan, discoveryApi } from './api/discovery';
import { ApiCategory, ApiServiceArea, taxonomyApi } from './api/profiles';
import { session } from './auth';
import { Nav } from './nav';
import { colors, radius } from './theme';
import { Avatar, Badge, Chip, Muted, Row, Stars } from './ui';

const ND = Platform.OS !== 'web';
const PERIOD = 2400;
const SLOTS = [
  { a: 38, d: 0.55 },
  { a: 118, d: 0.78 },
  { a: 205, d: 0.42 },
  { a: 285, d: 0.72 },
  { a: 330, d: 0.34 },
  { a: 80, d: 0.3 },
];

const RADIUS_CHOICES: Array<{ label: string; value?: number }> = [
  { label: '5 km', value: 5 },
  { label: '10 km', value: 10 },
  { label: '25 km', value: 25 },
  { label: 'All Ibadan', value: undefined },
];

const DEFAULT_COORDS = { lat: 7.4342, lng: 3.9136 }; // Bodija, Ibadan

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'HG';

const Pin = ({
  a,
  x,
  y,
  onPress,
}: {
  a: ApiDiscoveredArtisan;
  x: number;
  y: number;
  onPress: () => void;
}) => {
  const sc = useRef(new Animated.Value(0)).current;
  const ping = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(sc, {
      toValue: 1,
      friction: 4,
      tension: 120,
      useNativeDriver: ND,
    }).start();
    Animated.loop(
      Animated.timing(ping, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: ND,
      }),
    ).start();
  }, []);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x - 22,
        top: y - 22,
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: sc }],
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: 44,
          height: 44,
          borderRadius: 22,
          borderWidth: 2,
          borderColor: colors.green,
          opacity: ping.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }),
          transform: [
            { scale: ping.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.7] }) },
          ],
        }}
      />
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.8}
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: '#fff',
          borderWidth: 3,
          borderColor: a.available ? colors.green : colors.warn,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 11 }}>
          {initialsOf(a.displayName)}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

function Radar({
  size,
  scanning,
  pins,
  onPin,
}: {
  size: number;
  scanning: boolean;
  pins: { a: ApiDiscoveredArtisan; slot: number }[];
  onPin: (a: ApiDiscoveredArtisan) => void;
}) {
  const rot = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    if (scanning) {
      rot.setValue(0);
      loop = Animated.loop(
        Animated.timing(rot, {
          toValue: 1,
          duration: PERIOD,
          easing: Easing.linear,
          useNativeDriver: ND,
        }),
      );
      loop.start();
    }
    return () => loop?.stop();
  }, [scanning]);
  useEffect(() => {
    const l = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: ND,
      }),
    );
    l.start();
    return () => l.stop();
  }, []);
  const R = size / 2;
  const spin = rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const trail = Array.from({ length: 22 }, (_, i) => i);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: R,
        backgroundColor: '#0A1647',
        overflow: 'hidden',
        alignSelf: 'center',
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.12)',
      }}
    >
      {[1, 0.75, 0.5, 0.25].map(f => (
        <View
          key={f}
          style={{
            position: 'absolute',
            left: R - R * f,
            top: R - R * f,
            width: size * f,
            height: size * f,
            borderRadius: R * f,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.14)',
          }}
        />
      ))}
      <View
        style={{
          position: 'absolute',
          left: R,
          top: 0,
          width: 1,
          height: size,
          backgroundColor: 'rgba(255,255,255,0.08)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: R,
          left: 0,
          height: 1,
          width: size,
          backgroundColor: 'rgba(255,255,255,0.08)',
        }}
      />
      {/* sweep */}
      {scanning && (
        <Animated.View
          style={{
            position: 'absolute',
            width: size,
            height: size,
            transform: [{ rotate: spin }],
          }}
        >
          {trail.map(i => (
            <View
              key={i}
              style={{
                position: 'absolute',
                width: size,
                height: size,
                transform: [{ rotate: `${-i * 2.4}deg` }],
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  left: R - (i === 0 ? 1.5 : 4),
                  top: 0,
                  width: i === 0 ? 3 : 8,
                  height: R,
                  backgroundColor: colors.green,
                  opacity: i === 0 ? 0.95 : 0.34 * (1 - i / 22),
                }}
              />
            </View>
          ))}
        </Animated.View>
      )}
      {/* pulse from centre */}
      <Animated.View
        style={{
          position: 'absolute',
          left: R - 18,
          top: R - 18,
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: colors.blue,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
          transform: [
            { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 3.4] }) },
          ],
        }}
      />
      {pins.map(({ a, slot }) => {
        const s = SLOTS[slot % SLOTS.length];
        const th = (s.a * Math.PI) / 180;
        return (
          <Pin
            key={a.id}
            a={a}
            x={R + Math.sin(th) * s.d * (R - 24)}
            y={R - Math.cos(th) * s.d * (R - 24)}
            onPress={() => onPin(a)}
          />
        );
      })}
      <View
        style={{
          position: 'absolute',
          left: R - 11,
          top: R - 11,
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: colors.blue,
          borderWidth: 3,
          borderColor: '#fff',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: '#fff',
          }}
        />
      </View>
    </View>
  );
}

export function Explore({ nav, cat }: { nav: Nav; cat?: string }) {
  const [q, setQ] = useState('');
  const [liveCats, setLiveCats] = useState<ApiCategory[]>([]);
  const [areas, setAreas] = useState<ApiServiceArea[]>([]);
  const [activeCat, setActiveCat] = useState<string | undefined>(cat || undefined);
  const [radiusIdx, setRadiusIdx] = useState(1); // default 10 km
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'results'>('idle');
  const [found, setFound] = useState<ApiDiscoveredArtisan[]>([]);
  const [total, setTotal] = useState(0);
  const [scanError, setScanError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'Nearest' | 'Top rated' | 'Most jobs'>('Nearest');
  const timers = useRef<any[]>([]);
  const debounceTimer = useRef<any>(null);
  const scanSeq = useRef(0);
  const fade = useRef(new Animated.Value(0)).current;

  const currentArea =
    areas.find(a => a.id === session.preferredAreaId) ||
    areas.find(
      a => a.name.toLowerCase() === (session.preferredAreaName || 'bodija').toLowerCase(),
    ) ||
    areas[0];
  const scanCoords = gpsCoords ?? {
    lat: currentArea?.lat ?? DEFAULT_COORDS.lat,
    lng: currentArea?.lng ?? DEFAULT_COORDS.lng,
  };
  const activeRadius = RADIUS_CHOICES[radiusIdx];

  useEffect(() => {
    Promise.all([
      taxonomyApi.getCategories().catch(() => [] as ApiCategory[]),
      taxonomyApi.getServiceAreas('Ibadan').catch(() => [] as ApiServiceArea[]),
    ]).then(([c, a]) => {
      setLiveCats(c);
      setAreas(a);
    });
    return () => {
      timers.current.forEach(clearTimeout);
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, []);

  // Debounced live search (500ms) when user types 3+ characters
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    const trimmed = q.trim();
    if (trimmed.length < 3) return;
    debounceTimer.current = setTimeout(() => {
      scan({ q: trimmed });
    }, 500);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [q]);

  const requestGpsLocation = () => {
    setGpsNotice(null);
    if (gpsCoords) {
      setGpsCoords(null);
      setGpsNotice(`Switched back to ${currentArea?.name || 'Bodija'} area centre.`);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNotice(`GPS unavailable on this device — using ${currentArea?.name || 'Bodija'}.`);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const nextCoords = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setGpsCoords(nextCoords);
        setGpsNotice('Using your live GPS coordinates.');
      },
      () => {
        setGpsNotice(
          `Location permission denied — falling back to ${currentArea?.name || 'Bodija'} area centre.`,
        );
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 },
    );
  };

  const sortToApi = (f: typeof filter) =>
    f === 'Top rated' ? 'rating' : f === 'Most jobs' ? 'jobs' : 'distance';

  const scan = async (opts?: {
    cat?: string | null;
    q?: string;
    radiusKm?: number | null;
    sortFilter?: typeof filter;
  }) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const seq = ++scanSeq.current;

    const searchText = (opts?.q !== undefined ? opts.q : q).trim();
    const nextCat =
      opts && 'cat' in opts ? opts.cat || undefined : searchText ? undefined : activeCat;
    if (!opts || !('cat' in opts)) setActiveCat(nextCat);

    const nextRadius =
      opts && 'radiusKm' in opts ? opts.radiusKm ?? undefined : activeRadius.value;
    const nextFilter = opts?.sortFilter ?? filter;

    setScanError(null);
    setFound([]);
    setTotal(0);
    fade.setValue(0);
    setPhase('scanning');

    try {
      const res = await discoveryApi.searchArtisans({
        q: searchText || undefined,
        categorySlug: nextCat,
        lat: scanCoords.lat,
        lng: scanCoords.lng,
        radiusKm: nextRadius,
        sort: sortToApi(nextFilter),
        limit: 20,
      });

      if (seq !== scanSeq.current) return;

      const list = res.artisans;
      setTotal(res.meta.total);

      list.forEach((artisan, i) => {
        const delay =
          350 +
          (SLOTS[i % SLOTS.length].a / 360) * Math.min(PERIOD, 1500) +
          Math.floor(i / SLOTS.length) * 400;
        timers.current.push(
          setTimeout(() => {
            if (seq === scanSeq.current) {
              setFound(prev => [...prev, artisan]);
            }
          }, delay),
        );
      });

      const finishDelay = list.length === 0 ? 1200 : 1900;
      timers.current.push(
        setTimeout(() => {
          if (seq !== scanSeq.current) return;
          setFound(list);
          setPhase('results');
          Animated.timing(fade, {
            toValue: 1,
            duration: 420,
            useNativeDriver: ND,
          }).start();
        }, finishDelay),
      );
    } catch (e: any) {
      if (seq !== scanSeq.current) return;
      setScanError(e?.message || 'Could not scan nearby artisans. Please try again.');
      setPhase('results');
      fade.setValue(1);
    }
  };

  useEffect(() => {
    if (cat) {
      scan({ cat, q: '' });
    }
  }, [cat]);

  const pickCat = (slug?: string) => {
    setActiveCat(slug);
    setQ('');
    scan({ cat: slug ?? null, q: '' });
  };

  const cycleRadius = () => {
    const nextIdx = (radiusIdx + 1) % RADIUS_CHOICES.length;
    setRadiusIdx(nextIdx);
    if (phase !== 'idle') {
      scan({ radiusKm: RADIUS_CHOICES[nextIdx].value ?? null });
    }
  };

  const results = found.slice().sort((a, b) => {
    if (filter === 'Top rated') return b.ratingAvg - a.ratingAvg;
    if (filter === 'Most jobs') return b.completedJobs - a.completedJobs;
    return (
      (a.matchReason.distanceKm ?? 999) - (b.matchReason.distanceKm ?? 999)
    );
  });

  const size = phase === 'results' ? 220 : 290;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* header */}
      <View
        style={{
          backgroundColor: colors.navy,
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: 14,
          borderBottomLeftRadius: 26,
          borderBottomRightRadius: 26,
        }}
      >
        <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <Row>
            {cat !== undefined && (
              <Text
                onPress={nav.pop}
                style={{ color: '#fff', fontSize: 22, marginRight: 10 }}
              >
                ←
              </Text>
            )}
            <View>
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>
                Find artisans
              </Text>
              <Text style={{ color: '#A5B4FC', fontSize: 12 }}>
                {gpsCoords
                  ? '🎯 Scanning around your live GPS'
                  : `📍 Scanning around ${currentArea?.name || session.preferredAreaName || 'Bodija'}, Ibadan`}
              </Text>
            </View>
          </Row>
          <Row>
            <TouchableOpacity
              onPress={requestGpsLocation}
              style={{
                backgroundColor: gpsCoords ? 'rgba(29,185,84,0.28)' : 'rgba(255,255,255,0.14)',
                borderRadius: 14,
                paddingHorizontal: 9,
                paddingVertical: 6,
                marginRight: 6,
              }}
            >
              <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>
                {gpsCoords ? '🎯 GPS on' : '🎯 GPS'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={cycleRadius}
              style={{
                backgroundColor: 'rgba(255,255,255,0.14)',
                borderRadius: 14,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>
                {activeRadius.label} ▾
              </Text>
            </TouchableOpacity>
          </Row>
        </Row>
        {gpsNotice && (
          <Text style={{ color: '#CBD5E1', fontSize: 11, marginBottom: 8 }}>
            {gpsNotice}
          </Text>
        )}
        <Row
          style={{
            backgroundColor: '#fff',
            borderRadius: 16,
            paddingLeft: 14,
            paddingRight: 6,
          }}
        >
          <Text style={{ marginRight: 8 }}>🔍</Text>
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => scan()}
            placeholder="Search carpenter, plumber, AC repair…"
            placeholderTextColor="#9CA3AF"
            returnKeyType="search"
            style={
              {
                flex: 1,
                paddingVertical: 13,
                color: colors.navy,
                outlineStyle: 'none',
              } as any
            }
          />
          <TouchableOpacity
            onPress={() => scan()}
            style={{
              backgroundColor: colors.green,
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 10,
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '800' }}>Scan</Text>
          </TouchableOpacity>
        </Row>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 14 }}
        >
          <Chip label="All" active={!activeCat} onPress={() => pickCat(undefined)} />
          {liveCats.map(c => (
            <Chip
              key={c.id}
              label={`${c.icon || '🛠️'} ${c.name.split('&')[0].trim()}`}
              active={activeCat === c.slug}
              onPress={() => pickCat(c.slug)}
            />
          ))}
        </ScrollView>

        {/* radar */}
        <View style={{ alignItems: 'center', paddingVertical: 4 }}>
          <Radar
            size={size}
            scanning={phase === 'scanning'}
            pins={found.map((a, i) => ({ a, slot: i }))}
            onPin={a => nav.push('artisanDetail', { id: a.id })}
          />
          <View style={{ marginTop: 12, alignItems: 'center' }}>
            {phase === 'idle' && (
              <>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>
                  Search to scan your area
                </Text>
                <Muted style={{ textAlign: 'center', marginTop: 2 }}>
                  Pick a service or type what you need, then tap Scan.
                </Muted>
              </>
            )}
            {phase === 'scanning' && (
              <>
                <Row>
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.green,
                      marginRight: 8,
                    }}
                  />
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>
                    Scanning live Ibadan artisans…
                  </Text>
                </Row>
                <Text style={{ color: colors.green, fontWeight: '800', marginTop: 4 }}>
                  {found.length} artisan{found.length === 1 ? '' : 's'} found
                </Text>
              </>
            )}
            {phase === 'results' && (
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>
                {scanError
                  ? 'Scan error'
                  : total === 0
                  ? 'No approved artisans in range'
                  : `${total} approved artisan${total === 1 ? '' : 's'} matched`}
              </Text>
            )}
          </View>
        </View>

        {/* results */}
        {phase === 'results' && (
          <Animated.View
            style={{
              opacity: fade,
              transform: [
                {
                  translateY: fade.interpolate({
                    inputRange: [0, 1],
                    outputRange: [24, 0],
                  }),
                },
              ],
              paddingHorizontal: 16,
              marginTop: 14,
            }}
          >
            {scanError ? (
              <View
                style={{
                  backgroundColor: '#FEF2F2',
                  borderRadius: radius.lg,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: '#FECACA',
                }}
              >
                <Text style={{ color: colors.danger, fontWeight: '700' }}>
                  ⚠ {scanError}
                </Text>
              </View>
            ) : total === 0 ? (
              <View
                style={{
                  backgroundColor: '#fff',
                  borderRadius: radius.lg,
                  padding: 20,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontSize: 36 }}>🛰️</Text>
                <Text
                  style={{ color: colors.navy, fontWeight: '800', marginTop: 6 }}
                >
                  Nobody in range yet
                </Text>
                <Muted style={{ textAlign: 'center', marginVertical: 6 }}>
                  Try expanding your radius ({activeRadius.label}) or post a job so matching artisans can quote.
                </Muted>
                <Row>
                  <TouchableOpacity
                    onPress={cycleRadius}
                    style={{
                      backgroundColor: '#EEF2FF',
                      borderRadius: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      marginRight: 8,
                    }}
                  >
                    <Text style={{ color: colors.navy, fontWeight: '800' }}>
                      Expand radius
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => nav.push('postJob')}
                    style={{
                      backgroundColor: colors.green,
                      borderRadius: 12,
                      paddingHorizontal: 18,
                      paddingVertical: 10,
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '800' }}>
                      Post a job
                    </Text>
                  </TouchableOpacity>
                </Row>
              </View>
            ) : (
              <>
                <Row style={{ marginBottom: 10 }}>
                  {(['Nearest', 'Top rated', 'Most jobs'] as const).map(f => (
                    <Chip
                      key={f}
                      label={f}
                      active={filter === f}
                      onPress={() => setFilter(f)}
                    />
                  ))}
                </Row>
                {results.map(a => (
                  <TouchableOpacity
                    key={a.id}
                    activeOpacity={0.9}
                    onPress={() => nav.push('artisanDetail', { id: a.id })}
                    style={
                      {
                        backgroundColor: '#fff',
                        borderRadius: 18,
                        padding: 14,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: colors.border,
                        boxShadow: '0 6px 16px rgba(11,26,87,0.06)',
                      } as any
                    }
                  >
                    <Row style={{ alignItems: 'flex-start' }}>
                      <View>
                        <Avatar
                          initials={initialsOf(a.displayName)}
                          photoUrl={a.photoUrl}
                          size={54}
                        />
                        <View
                          style={{
                            position: 'absolute',
                            right: 0,
                            bottom: 0,
                            width: 14,
                            height: 14,
                            borderRadius: 7,
                            backgroundColor: a.available ? colors.green : colors.warn,
                            borderWidth: 2,
                            borderColor: '#fff',
                          }}
                        />
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Row style={{ justifyContent: 'space-between' }}>
                          <Text
                            style={{
                              fontWeight: '800',
                              color: colors.navy,
                              fontSize: 15,
                              flexShrink: 1,
                            }}
                            numberOfLines={1}
                          >
                            {a.displayName}
                          </Text>
                          {a.matchReason.distanceKm !== null && (
                            <Text
                              style={{
                                color: colors.green,
                                fontWeight: '800',
                                fontSize: 12,
                              }}
                            >
                              {a.matchReason.distanceKm} km
                            </Text>
                          )}
                        </Row>
                        <Muted numberOfLines={1}>
                          {a.categories[0]?.name.split('&')[0].trim() || 'Artisan'} ·{' '}
                          {a.matchReason.servedArea?.name || a.areas[0]?.name || 'Ibadan'}
                          {a.yearsExperience ? ` · ${a.yearsExperience} yrs` : ''}
                        </Muted>
                        <Row style={{ marginTop: 5 }}>
                          <Stars rating={a.ratingAvg || 5} count={a.ratingCount} />
                          <Text style={{ color: colors.muted, fontSize: 12 }}>
                            {'   ·   '}
                            {a.completedJobs} jobs
                          </Text>
                        </Row>
                      </View>
                    </Row>
                    <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
                      <Row>
                        {a.approved && <Badge text="✓ Approved" color={colors.blue} />}
                        <View style={{ width: 6 }} />
                        <Badge
                          text={a.available ? 'Available now' : 'Busy'}
                          color={a.available ? colors.green : colors.warn}
                        />
                      </Row>
                      <Text style={{ color: colors.green, fontWeight: '800', fontSize: 13 }}>
                        View →
                      </Text>
                    </Row>
                    <Text style={{ color: colors.muted, fontSize: 11, marginTop: 8 }}>
                      Why shown: {a.matchReason.summary}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}
