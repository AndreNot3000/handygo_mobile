import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ApiCustomerRequest,
  ApiDiscoveredArtisan,
  discoveryApi,
  requestsApi,
} from './api/discovery';
import { notificationsApi } from './api/notifications';
import { ApiCategory, taxonomyApi } from './api/profiles';
import { hydrateProfile, session } from './auth';
import { Nav } from './nav';
import { colors } from './theme';
import { Avatar, Badge, H2, Muted, Row, Stars } from './ui';

const tint: Record<string, [string, string]> = {
  carpentry: ['#FEF3C7', '#B45309'],
  plumbing: ['#DBEAFE', '#1D4ED8'],
  electrical: ['#FEF9C3', '#A16207'],
  painting: ['#FCE7F3', '#BE185D'],
  ac: ['#CFFAFE', '#0E7490'],
  generator: ['#FFEDD5', '#C2410C'],
  welding: ['#FEE2E2', '#B91C1C'],
  masonry: ['#E7E5E4', '#57534E'],
  tiling: ['#E0E7FF', '#3730A3'],
  cleaning: ['#DCFCE7', '#15803D'],
  mechanic: ['#F3E8FF', '#6B21A8'],
  electronics: ['#E0F2FE', '#0369A1'],
};

const shadow: any = {
  shadowColor: '#0B1A57',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
  boxShadow: '0 6px 18px rgba(11,26,87,0.08)',
};

const Section = ({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) => (
  <Row
    style={{
      justifyContent: 'space-between',
      marginTop: 22,
      marginBottom: 12,
      paddingHorizontal: 20,
    }}
  >
    <H2 style={{ fontSize: 18 }}>{title}</H2>
    {action && (
      <Text
        onPress={onAction}
        style={{ color: colors.green, fontWeight: '800', fontSize: 13 }}
      >
        {action}
      </Text>
    )}
  </Row>
);

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'HG';

const timeAgo = (iso: string) => {
  const diffMins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMins < 60) return `${diffMins}m ago`;
  const hrs = Math.floor(diffMins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export function CustomerHome({ nav }: { nav: Nav }) {
  const [areaName, setAreaName] = useState(session.preferredAreaName || 'Bodija');
  const [photoUrl, setPhotoUrl] = useState<string | null>(session.photoUrl);
  const [cats, setCats] = useState<ApiCategory[]>([]);
  const [topArtisans, setTopArtisans] = useState<ApiDiscoveredArtisan[]>([]);
  const [activeRequest, setActiveRequest] = useState<ApiCustomerRequest | null>(null);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [loading, setLoading] = useState(true);

  const first = (session.name || 'Customer').split(' ')[0];

  useEffect(() => {
    let alive = true;
    Promise.all([
      hydrateProfile(),
      taxonomyApi.getCategories().catch(() => [] as ApiCategory[]),
      discoveryApi
        .searchArtisans({ sort: 'rating', limit: 8 })
        .then(r => r.artisans)
        .catch(() => [] as ApiDiscoveredArtisan[]),
      requestsApi
        .listMine({ limit: 5 })
        .then(r => r.requests)
        .catch(() => [] as ApiCustomerRequest[]),
      notificationsApi
        .list({ unreadOnly: true, limit: 1 })
        .then(r => r.unreadCount)
        .catch(() => 0),
    ])
      .then(([prof, liveCats, liveArtisans, myRequests, unreadCount]) => {
        if (!alive) return;
        if (prof) {
          setAreaName(prof.preferredArea?.name || 'Bodija');
          setPhotoUrl(prof.photoUrl);
        }
        setCats(liveCats);
        setTopArtisans(liveArtisans);
        setUnreadNotifs(unreadCount);
        const open = myRequests.find(
          r => r.status !== 'CANCELLED' && r.status !== 'CLOSED' && r.status !== 'EXPIRED',
        );
        setActiveRequest(open ?? null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Fixed Hero */}
      <View
        style={{
          backgroundColor: colors.navy,
          paddingTop: 16,
          paddingHorizontal: 20,
          paddingBottom: 16,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            right: -50,
            top: -40,
            width: 190,
            height: 190,
            borderRadius: 95,
            backgroundColor: colors.blue,
            opacity: 0.35,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: -60,
            bottom: -70,
            width: 170,
            height: 170,
            borderRadius: 85,
            backgroundColor: colors.green,
            opacity: 0.22,
          }}
        />
        <Row style={{ justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => nav.push('location')}>
            <Text style={{ color: '#CBD5E1', fontSize: 12, fontWeight: '600' }}>
              Hi {first} 👋
            </Text>
            <Text
              style={{
                color: '#fff',
                fontSize: 15.5,
                fontWeight: '800',
                marginTop: 2,
              }}
            >
              📍 {areaName}, Ibadan ▾
            </Text>
          </TouchableOpacity>
          <Row>
            <TouchableOpacity
              onPress={() => nav.push('notifications')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.14)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
              }}
            >
              <Text style={{ fontSize: 18 }}>🔔</Text>
              {unreadNotifs > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: 5,
                    right: 6,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: colors.green,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 3,
                    borderWidth: 1.5,
                    borderColor: colors.navy,
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 9.5, fontWeight: '800' }}>
                    {unreadNotifs > 9 ? '9+' : unreadNotifs}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <Avatar initials={initialsOf(session.name)} photoUrl={photoUrl} size={40} />
          </Row>
        </Row>

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => nav.push('explore', {})}
          style={{ marginTop: 14 }}
        >
          <Row
            style={{
              backgroundColor: '#fff',
              borderRadius: 16,
              paddingHorizontal: 14,
              paddingVertical: 11,
            }}
          >
            <Text style={{ fontSize: 15, marginRight: 10 }}>🔍</Text>
            <Text style={{ flex: 1, color: colors.muted, fontSize: 13.5 }}>
              Search plumber, electrician, carpenter…
            </Text>
            <View
              style={{
                backgroundColor: colors.green,
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>
                Scan
              </Text>
            </View>
          </Row>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 14, paddingBottom: 24 }}
      >
        {/* Active request card (live from GET /api/v1/requests/mine) */}
        {activeRequest ? (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => nav.push('jobDetail', { requestId: activeRequest.id })}
            style={{
              marginHorizontal: 20,
              backgroundColor: '#fff',
              borderRadius: 18,
              padding: 16,
              ...shadow,
            }}
          >
            <Row style={{ justifyContent: 'space-between' }}>
              <Badge
                text={`● ${activeRequest.status.replace(/_/g, ' ')}`}
                color={colors.green}
              />
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {timeAgo(activeRequest.createdAt)}
              </Text>
            </Row>
            <Text
              style={{
                color: colors.navy,
                fontWeight: '800',
                fontSize: 16,
                marginTop: 10,
              }}
              numberOfLines={1}
            >
              {activeRequest.title}
            </Text>
            <Muted>
              {activeRequest.category.name} · {activeRequest.area.name}
            </Muted>
            <View
              style={{
                height: 6,
                borderRadius: 3,
                backgroundColor: '#E5E7EB',
                marginTop: 12,
              }}
            >
              <View
                style={{
                  width: activeRequest.quoteCount > 0 ? '50%' : '22%',
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: colors.green,
                }}
              />
            </View>
            <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
              <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 13 }}>
                {activeRequest.quoteCount === 0
                  ? 'Waiting for artisan quotes'
                  : `${activeRequest.quoteCount} quote${activeRequest.quoteCount === 1 ? '' : 's'} received`}
              </Text>
              <Text style={{ color: colors.green, fontWeight: '800', fontSize: 13 }}>
                View request →
              </Text>
            </Row>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => nav.push('postJob')}
            style={{
              marginHorizontal: 20,
              backgroundColor: '#fff',
              borderRadius: 18,
              padding: 16,
              ...shadow,
            }}
          >
            <Row style={{ justifyContent: 'space-between' }}>
              <Badge text="READY TO BOOK" color={colors.blue} />
              <Text style={{ color: colors.green, fontWeight: '800', fontSize: 12 }}>
                Post now →
              </Text>
            </Row>
            <Text
              style={{
                color: colors.navy,
                fontWeight: '800',
                fontSize: 15.5,
                marginTop: 8,
              }}
            >
              Need something fixed around {areaName}?
            </Text>
            <Muted style={{ marginTop: 3 }}>
              Post a job request to receive structured quotes from approved Ibadan artisans.
            </Muted>
          </TouchableOpacity>
        )}

        {/* Live Categories */}
        <Section
          title="Popular services"
          action="See all"
          onAction={() => nav.push('explore', {})}
        />
        {loading && cats.length === 0 ? (
          <ActivityIndicator color={colors.green} style={{ marginVertical: 16 }} />
        ) : (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              paddingHorizontal: 14,
            }}
          >
            {cats.slice(0, 8).map(c => {
              const [bg] = tint[c.slug] || ['#EEF2FF', colors.blue];
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => nav.push('explore', { cat: c.slug })}
                  style={{ width: '25%', alignItems: 'center', paddingVertical: 8 }}
                >
                  <View
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: 20,
                      backgroundColor: bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 28 }}>{c.icon || '🛠️'}</Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: colors.navy,
                      marginTop: 6,
                      textAlign: 'center',
                    }}
                    numberOfLines={1}
                  >
                    {c.name.split('&')[0].trim()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Promo banner */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => nav.push('postJob')}
          style={{
            marginHorizontal: 20,
            marginTop: 14,
            borderRadius: 22,
            backgroundColor: colors.green,
            padding: 20,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              position: 'absolute',
              right: -30,
              top: -30,
              width: 140,
              height: 140,
              borderRadius: 70,
              backgroundColor: 'rgba(255,255,255,0.18)',
            }}
          />
          <View
            style={{
              position: 'absolute',
              right: 26,
              bottom: -34,
              width: 90,
              height: 90,
              borderRadius: 45,
              backgroundColor: 'rgba(255,255,255,0.14)',
            }}
          />
          <Text style={{ color: '#fff', fontSize: 19, fontWeight: '800', width: '70%' }}>
            Not sure who to hire?
          </Text>
          <Text
            style={{
              color: '#DCFCE7',
              marginTop: 4,
              width: '68%',
              lineHeight: 19,
            }}
          >
            Post your job once and receive quotes from approved artisans nearby.
          </Text>
          <View
            style={{
              backgroundColor: '#fff',
              alignSelf: 'flex-start',
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 9,
              marginTop: 14,
            }}
          >
            <Text style={{ color: colors.greenDark, fontWeight: '800' }}>
              Post a job
            </Text>
          </View>
          <Text style={{ position: 'absolute', right: 18, top: 34, fontSize: 56 }}>
            🛠️
          </Text>
        </TouchableOpacity>

        {/* How it works */}
        <Section title="How handygo works" />
        <Row style={{ paddingHorizontal: 20, alignItems: 'flex-start' }}>
          {[
            ['📝', 'Post', 'Describe the job'],
            ['💬', 'Compare', 'Get quotes'],
            ['🤝', 'Hire', 'Pick your artisan'],
            ['⭐', 'Done', 'Pay & review'],
          ].map(([i, t, d], k) => (
            <View key={t} style={{ flex: 1, alignItems: 'center' }}>
              <View
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  backgroundColor: '#EEF2FF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 22 }}>{i}</Text>
              </View>
              <Text
                style={{
                  color: colors.navy,
                  fontWeight: '800',
                  fontSize: 12,
                  marginTop: 6,
                }}
              >
                {k + 1}. {t}
              </Text>
              <Text
                style={{
                  color: colors.muted,
                  fontSize: 10.5,
                  textAlign: 'center',
                }}
              >
                {d}
              </Text>
            </View>
          ))}
        </Row>

        {/* Top rated carousel (live from GET /api/v1/discovery/artisans) */}
        <Section
          title="Top rated near you"
          action="View all"
          onAction={() => nav.push('explore', {})}
        />
        {loading && topArtisans.length === 0 ? (
          <ActivityIndicator color={colors.green} style={{ marginVertical: 16 }} />
        ) : topArtisans.length === 0 ? (
          <View
            style={{
              marginHorizontal: 20,
              backgroundColor: '#fff',
              borderRadius: 18,
              padding: 16,
              marginBottom: 10,
              ...shadow,
            }}
          >
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14 }}>
              No approved artisans listed yet
            </Text>
            <Muted style={{ marginTop: 4 }}>
              Use Radar Explore or Post a Job to reach Ibadan artisans as they get approved.
            </Muted>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20 }}
          >
            {topArtisans.map(a => (
              <TouchableOpacity
                key={a.id}
                activeOpacity={0.9}
                onPress={() => nav.push('artisanDetail', { id: a.id })}
                style={{
                  width: 210,
                  backgroundColor: '#fff',
                  borderRadius: 20,
                  padding: 14,
                  marginRight: 12,
                  marginBottom: 10,
                  ...shadow,
                }}
              >
                <Row
                  style={{
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <Avatar
                    initials={initialsOf(a.displayName)}
                    photoUrl={a.photoUrl}
                    size={54}
                  />
                  {a.approved && <Badge text="✓ Approved" color={colors.blue} />}
                </Row>
                <Text
                  style={{
                    color: colors.navy,
                    fontWeight: '800',
                    fontSize: 15,
                    marginTop: 10,
                  }}
                  numberOfLines={1}
                >
                  {a.displayName}
                </Text>
                <Muted numberOfLines={1}>
                  {a.categories[0]?.name.split('&')[0].trim() || 'Artisan'} ·{' '}
                  {a.areas[0]?.name || 'Ibadan'}
                </Muted>
                <Row
                  style={{
                    justifyContent: 'space-between',
                    marginTop: 8,
                  }}
                >
                  <Stars rating={a.ratingAvg || 5} count={a.ratingCount} />
                  <View
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 5,
                      backgroundColor: a.available ? colors.green : colors.warn,
                    }}
                  />
                </Row>
                <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6 }}>
                  {a.completedJobs} job{a.completedJobs === 1 ? '' : 's'} completed
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Trust strip */}
        <View
          style={{
            marginHorizontal: 20,
            marginTop: 8,
            backgroundColor: '#EEF2FF',
            borderRadius: 18,
            padding: 16,
          }}
        >
          <Text style={{ color: colors.navy, fontWeight: '800', marginBottom: 8 }}>
            🛡️ Hire with confidence
          </Text>
          {[
            'Admin-reviewed artisans in Ibadan',
            'Clear quotes before you commit',
            'Your exact address stays hidden until you choose an artisan',
            'Support & dispute resolution if something goes wrong',
          ].map(t => (
            <Text key={t} style={{ color: colors.navy, fontSize: 13, marginTop: 3 }}>
              <Text style={{ color: colors.green, fontWeight: '800' }}>✓ </Text>
              {t}
            </Text>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
