import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ApiArtisanMatchingRequest, requestsApi } from './api/discovery';
import { resolveMediaUrl } from './api/media';
import { ApiQuote, formatKobo, quotesApi } from './api/quotes';
import { Nav } from './nav';
import { colors, radius } from './theme';
import { naira } from './data';
import { Avatar, Badge, Btn, Chip, Muted, Row, Stars, Timeline } from './ui';

const shadow: any = {
  shadowColor: '#0B1A57',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 5 },
  elevation: 3,
  boxShadow: '0 6px 18px rgba(11,26,87,0.08)',
};

const catMeta: Record<string, { icon: string; bg: string; fg: string }> = {
  Carpentry: { icon: '🪚', bg: '#FEF3C7', fg: '#B45309' },
  Plumbing: { icon: '🚰', bg: '#DBEAFE', fg: '#1D4ED8' },
  Electrical: { icon: '💡', bg: '#FEF9C3', fg: '#A16207' },
  Painting: { icon: '🎨', bg: '#FCE7F3', fg: '#BE185D' },
  'AC Repair': { icon: '❄️', bg: '#CFFAFE', fg: '#0E7490' },
};

const SegmentedTabs = ({
  items,
  active,
  onChange,
}: {
  items: { key: string; label: string; count?: number }[];
  active: string;
  onChange: (k: string) => void;
}) => (
  <Row
    style={{
      backgroundColor: '#E5E7EB',
      borderRadius: 16,
      padding: 4,
      marginHorizontal: 20,
      marginTop: 16,
    }}
  >
    {items.map(it => {
      const isAct = active === it.key;
      return (
        <TouchableOpacity
          key={it.key}
          activeOpacity={0.85}
          onPress={() => onChange(it.key)}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: isAct ? '#fff' : 'transparent',
            ...(isAct ? { boxShadow: '0 2px 8px rgba(11,26,87,0.08)' } : {}),
          } as any}
        >
          <Text style={{ fontWeight: '800', fontSize: 13, color: isAct ? colors.navy : colors.muted }}>
            {it.label}
          </Text>
          {it.count !== undefined && (
            <View
              style={{
                marginLeft: 6,
                minWidth: 20,
                height: 20,
                borderRadius: 10,
                paddingHorizontal: 5,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isAct ? colors.green : 'rgba(107,114,128,0.18)',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: isAct ? '#fff' : colors.muted }}>
                {it.count}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      );
    })}
  </Row>
);

const Hero = ({
  title,
  subtitle,
  right,
  onBack,
  bottomPad = 56,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  bottomPad?: number;
}) => (
  <View
    style={{
      backgroundColor: colors.navy,
      paddingTop: 18,
      paddingHorizontal: 20,
      paddingBottom: bottomPad,
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
      overflow: 'hidden',
    }}
  >
    <View style={{ position: 'absolute', right: -45, top: -45, width: 175, height: 175, borderRadius: 88, backgroundColor: colors.blue, opacity: 0.32 }} />
    <View style={{ position: 'absolute', left: -55, bottom: -65, width: 155, height: 155, borderRadius: 78, backgroundColor: colors.green, opacity: 0.22 }} />
    <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
      <Row style={{ flex: 1 }}>
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: 'rgba(255,255,255,0.14)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>←</Text>
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 23, fontWeight: '800' }}>{title}</Text>
          {subtitle && <Text style={{ color: '#A5B4FC', fontSize: 12.5, marginTop: 3 }}>{subtitle}</Text>}
        </View>
      </Row>
      {right}
    </Row>
  </View>
);

/* ============================================================
   1. CUSTOMER — MY JOBS
   ============================================================ */

export function CustomerMyJobs({ nav }: { nav: Nav }) {
  const [tab, setTab] = useState<'active' | 'completed' | 'cancelled'>('active');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="My Jobs"
        subtitle="Track requests, quotes & bookings"
        bottomPad={18}
        right={
          <TouchableOpacity
            onPress={() => nav.push('postJob')}
            activeOpacity={0.85}
            style={{ backgroundColor: colors.green, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 9 }}
          >
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>+ Post job</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Summary strip */}
        <Row style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
          {[
            ['2', 'Active', colors.green],
            ['2', 'Completed', colors.blue],
            ['1', 'Cancelled', colors.muted],
          ].map(([v, l, c], i) => (
            <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: '#EEF2F7' }}>
              <Text style={{ color: c, fontSize: 20, fontWeight: '800' }}>{v}</Text>
              <Text style={{ color: colors.muted, fontSize: 11.5, fontWeight: '600', marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </Row>

        <SegmentedTabs
          active={tab}
          onChange={k => setTab(k as any)}
          items={[
            { key: 'active', label: 'Active', count: 2 },
            { key: 'completed', label: 'Done', count: 2 },
            { key: 'cancelled', label: 'Cancelled', count: 1 },
          ]}
        />

        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          {tab === 'active' && (
            <>
              {/* Active Job 1: Quoting */}
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => nav.push('jobDetail')}
                style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}
              >
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Row style={{ flex: 1, alignItems: 'flex-start' }}>
                    <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                      <Text style={{ fontSize: 22 }}>🪚</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Badge text="● 2 QUOTES READY" color={colors.green} />
                      <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 6 }}>Fix damaged kitchen cabinet</Text>
                      <Muted>Carpentry · Bodija · Posted 1h ago</Muted>
                    </View>
                  </Row>
                </Row>

                {/* Progress bar */}
                <View style={{ marginTop: 14 }}>
                  <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy }}>Stage 2 of 6 · Reviewing quotes</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.green }}>35%</Text>
                  </Row>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: '#E5E7EB' }}>
                    <View style={{ width: '35%', height: 6, borderRadius: 3, backgroundColor: colors.green }} />
                  </View>
                </View>

                {/* Quoting artisans preview */}
                <Row style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                  <Row>
                    <View style={{ flexDirection: 'row' }}>
                      <View style={{ borderWidth: 2, borderColor: '#fff', borderRadius: 16 }}><Avatar initials="AO" size={28} /></View>
                      <View style={{ marginLeft: -8, borderWidth: 2, borderColor: '#fff', borderRadius: 16 }}><Avatar initials="IL" size={28} /></View>
                    </View>
                    <View style={{ marginLeft: 8 }}>
                      <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12 }}>₦38,000 – ₦45,000</Text>
                      <Text style={{ color: colors.muted, fontSize: 11 }}>2 verified artisans quoted</Text>
                    </View>
                  </Row>
                  <View style={{ backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
                    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Compare →</Text>
                  </View>
                </Row>
              </TouchableOpacity>

              {/* Active Job 2: Scheduled */}
              <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: '#CFFAFE', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <Text style={{ fontSize: 22 }}>❄️</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Badge text="📅 SCHEDULED" color={colors.blue} />
                      <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>{naira(18000)}</Text>
                    </Row>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 6 }}>Service living room AC unit</Text>
                    <Muted>AC Repair · Thu, 09:00 · Bodija</Muted>
                  </View>
                </Row>

                <View style={{ marginTop: 14 }}>
                  <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy }}>Stage 4 of 6 · Appointment confirmed</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.blue }}>65%</Text>
                  </Row>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: '#E5E7EB' }}>
                    <View style={{ width: '65%', height: 6, borderRadius: 3, backgroundColor: colors.blue }} />
                  </View>
                </View>

                <Row style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                  <Row>
                    <Avatar initials="IL" size={32} />
                    <View style={{ marginLeft: 8 }}>
                      <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12.5 }}>Ibrahim Lawal</Text>
                      <Stars rating={4.5} count={19} />
                    </View>
                  </Row>
                  <Row>
                    <TouchableOpacity
                      onPress={() => nav.push('chat', { who: 'Ibrahim Lawal' })}
                      style={{ backgroundColor: '#EEF2FF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginRight: 6 }}
                    >
                      <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12 }}>💬 Chat</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => nav.push('jobDetail')}
                      style={{ backgroundColor: colors.navy, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Track</Text>
                    </TouchableOpacity>
                  </Row>
                </Row>
              </View>
            </>
          )}

          {tab === 'completed' && (
            <>
              {[
                {
                  id: 'c1',
                  title: 'Replace socket and wiring',
                  cat: 'Electrical',
                  artisan: 'Chukwuemeka Obi',
                  artisanId: 'a2',
                  initials: 'CO',
                  price: 18000,
                  rating: 5.0,
                  date: '28 Nov 2026',
                  note: 'Neat finish, tested all breakers before leaving.',
                },
                {
                  id: 'c2',
                  title: 'Fix leaking kitchen sink',
                  cat: 'Plumbing',
                  artisan: 'Tunde Balogun',
                  artisanId: 'a3',
                  initials: 'TB',
                  price: 12500,
                  rating: 4.8,
                  date: '14 Nov 2026',
                  note: 'Replaced trap and sealed pipe joints cleanly.',
                },
              ].map(j => {
                const m = catMeta[j.cat] || { icon: '🛠️', bg: '#EEF2FF', fg: colors.blue };
                return (
                  <View key={j.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                    <Row style={{ alignItems: 'flex-start' }}>
                      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: m.bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                        <Text style={{ fontSize: 20 }}>{m.icon}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Row style={{ justifyContent: 'space-between' }}>
                          <Badge text="✓ COMPLETED" color={colors.greenDark} />
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>{naira(j.price)}</Text>
                        </Row>
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5, marginTop: 6 }}>{j.title}</Text>
                        <Muted>{j.cat} · {j.date}</Muted>
                      </View>
                    </Row>
                    <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginTop: 12 }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Row>
                          <Avatar initials={j.initials} size={26} />
                          <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12.5, marginLeft: 8 }}>{j.artisan}</Text>
                        </Row>
                        <Stars rating={j.rating} />
                      </Row>
                      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>"{j.note}"</Text>
                    </View>
                    <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
                      <TouchableOpacity onPress={() => nav.push('artisanDetail', { id: j.artisanId })}>
                        <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5 }}>View profile</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => nav.push('postJob')}
                        style={{ backgroundColor: '#EEF2FF', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 7 }}
                      >
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 12 }}>Book again</Text>
                      </TouchableOpacity>
                    </Row>
                  </View>
                );
              })}
            </>
          )}

          {tab === 'cancelled' && (
            <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: '#FCE7F3', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                  <Text style={{ fontSize: 20 }}>🎨</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Badge text="CANCELLED" color={colors.muted} />
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5, marginTop: 6 }}>Paint guest bedroom</Text>
                  <Muted>Painting · Bodija · 02 Nov 2026</Muted>
                </View>
              </Row>
              <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginTop: 12 }}>
                <Text style={{ color: colors.muted, fontSize: 12 }}>Cancelled before artisan selection · No fee charged.</Text>
              </View>
              <TouchableOpacity
                onPress={() => nav.push('postJob')}
                style={{ marginTop: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.navy, paddingVertical: 10, alignItems: 'center' }}
              >
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13 }}>Repost this job</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================
   2. ARTISAN — REQUESTS CARD, INBOX & DETAIL (LIVE API)
   ============================================================ */

const slugTint: Record<string, string> = {
  carpentry: '#FEF3C7',
  plumbing: '#DBEAFE',
  electrical: '#FEF9C3',
  painting: '#FCE7F3',
  ac: '#CFFAFE',
  generator: '#FFEDD5',
  welding: '#FEE2E2',
  masonry: '#E7E5E4',
  tiling: '#E0E7FF',
  cleaning: '#DCFCE7',
  mechanic: '#F3E8FF',
  electronics: '#E0F2FE',
};

const timeAgo = (iso: string) => {
  const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const expiresLabel = (iso: string | null) => {
  if (!iso) return 'Open';
  const hrs = Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 3600000));
  if (hrs === 0) return 'Expiring soon';
  if (hrs < 24) return `Expires in ${hrs}h`;
  return `Expires in ${Math.ceil(hrs / 24)}d`;
};

export function ArtisanRequestCard({
  r,
  nav,
  onSkip,
}: {
  r: ApiArtisanMatchingRequest;
  nav: Nav;
  onSkip?: () => void;
}) {
  const isUrgent = r.urgency === 'URGENT';
  const bg = slugTint[r.category.slug] || '#EEF2FF';

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={() => nav.push('requestDetail', { id: r.id })}
      style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}
    >
      {/* Top row: icon + title + expiry */}
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <Text style={{ fontSize: 22 }}>{r.category.icon || '🛠️'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Badge
              text={
                isUrgent
                  ? `⚡ URGENT · ${expiresLabel(r.expiresAt)}`
                  : `⏱ ${expiresLabel(r.expiresAt)}`
              }
              color={isUrgent ? colors.danger : colors.warn}
            />
            <Text style={{ color: colors.muted, fontSize: 11.5 }}>{timeAgo(r.createdAt)}</Text>
          </Row>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 6 }}>{r.title}</Text>
          <Muted numberOfLines={2} style={{ marginTop: 3 }}>{r.description}</Muted>
        </View>
      </Row>

      {/* Meta chips (address strictly masked to neighbourhood!) */}
      <Row style={{ marginTop: 12, flexWrap: 'wrap' }}>
        <View style={{ backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6, marginBottom: 4 }}>
          <Text style={{ color: colors.navy, fontSize: 11.5, fontWeight: '700' }}>
            📍 {r.area.name}, {r.area.city}
          </Text>
        </View>
        <View style={{ backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6, marginBottom: 4 }}>
          <Text style={{ color: colors.navy, fontSize: 11.5, fontWeight: '700' }}>
            👤 {r.customer.firstName}
          </Text>
        </View>
        <View style={{ backgroundColor: '#EEF2FF', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginBottom: 4 }}>
          <Text style={{ color: colors.blue, fontSize: 11.5, fontWeight: '700' }}>
            📷 {r.media.length} photo{r.media.length === 1 ? '' : 's'}
          </Text>
        </View>
        {r.isDirectRequest && (
          <View style={{ backgroundColor: '#DCFCE7', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginLeft: 6, marginBottom: 4 }}>
            <Text style={{ color: colors.greenDark, fontSize: 11.5, fontWeight: '800' }}>
              ★ Direct request
            </Text>
          </View>
        )}
      </Row>

      {/* Footer: quote competition + Skip / CTA */}
      <Row style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '600' }}>
            {r.category.name.split('&')[0].trim()}
          </Text>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5 }}>
            {r.quoteCount} quote{r.quoteCount === 1 ? '' : 's'} submitted
          </Text>
          <Text style={{ color: colors.muted, fontSize: 11 }}>🔒 Exact address hidden</Text>
        </View>
        <Row>
          {onSkip && (
            <TouchableOpacity
              onPress={onSkip}
              style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 11, paddingVertical: 9, marginRight: 8 }}
            >
              <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 12 }}>Skip</Text>
            </TouchableOpacity>
          )}
          <View style={{ backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>View & quote →</Text>
          </View>
        </Row>
      </Row>
    </TouchableOpacity>
  );
}

function quoteStatusMeta(status: ApiQuote['status']): { label: string; color: string } {
  switch (status) {
    case 'ACCEPTED':
      return { label: '✓ ACCEPTED', color: colors.greenDark };
    case 'UPDATED':
      return { label: 'REVISED', color: colors.purple };
    case 'SUBMITTED':
      return { label: 'SUBMITTED', color: colors.blue };
    case 'DECLINED':
      return { label: 'CLOSED · NOT SELECTED', color: colors.danger };
    case 'WITHDRAWN':
      return { label: 'WITHDRAWN', color: colors.muted };
    case 'EXPIRED':
      return { label: 'EXPIRED', color: colors.warn };
    default:
      return { label: status, color: colors.muted };
  }
}

export function ArtisanRequests({ nav }: { nav: Nav }) {
  const [tab, setTab] = useState<'new' | 'quoted' | 'skipped'>('new');
  const [sort, setSort] = useState<'newest' | 'urgent' | 'expiring'>('newest');
  const [newList, setNewList] = useState<ApiArtisanMatchingRequest[]>([]);
  const [myQuotes, setMyQuotes] = useState<ApiQuote[]>([]);
  const [skippedList, setSkippedList] = useState<ApiArtisanMatchingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = async (sortOrder: typeof sort = sort) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const [newRes, quotesRes, skippedRes] = await Promise.all([
        requestsApi.listMatching({ tab: 'new', sort: sortOrder }),
        quotesApi.listMine(),
        requestsApi.listMatching({ tab: 'skipped', sort: sortOrder }),
      ]);
      setNewList(newRes.requests);
      setMyQuotes(quotesRes);
      setSkippedList(skippedRes.requests);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not load matching job requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(sort);
  }, [sort]);

  const handleWithdrawQuote = async (quote: ApiQuote) => {
    if (busyId) return;
    setBusyId(quote.id);
    setErrorMsg(null);
    try {
      const updated = await quotesApi.withdraw(quote.id, 'Withdrawn by artisan');
      setMyQuotes(prev => prev.map(q => (q.id === quote.id ? updated : q)));
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not withdraw quotation');
    } finally {
      setBusyId(null);
    }
  };

  const handleSkip = async (item: ApiArtisanMatchingRequest) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      await requestsApi.skip(item.id, 'Skipped from inbox');
      setNewList(prev => prev.filter(x => x.id !== item.id));
      setSkippedList(prev => [{ ...item, skipped: true }, ...prev]);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not skip request');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (item: ApiArtisanMatchingRequest) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      await requestsApi.restoreSkipped(item.id);
      setSkippedList(prev => prev.filter(x => x.id !== item.id));
      setNewList(prev => [{ ...item, skipped: false }, ...prev]);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not restore request');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="Job Requests"
        subtitle="Live matching leads in your Ibadan service areas"
        bottomPad={18}
        right={
          <TouchableOpacity
            onPress={() => loadAll(sort)}
            style={{ backgroundColor: 'rgba(29,185,84,0.22)', borderWidth: 1, borderColor: 'rgba(29,185,84,0.6)', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 6 }}
          >
            <Text style={{ color: '#86EFAC', fontWeight: '800', fontSize: 11.5 }}>↻ Refresh</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Stats */}
        <Row style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
          {[
            [String(newList.length), 'New leads', colors.green],
            [String(myQuotes.length), 'Quoted', colors.blue],
            [String(skippedList.length), 'Skipped', colors.purple],
          ].map(([v, l, c], i) => (
            <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: '#EEF2F7' }}>
              <Text style={{ color: c, fontSize: 20, fontWeight: '800' }}>{v}</Text>
              <Text style={{ color: colors.muted, fontSize: 11.5, fontWeight: '600', marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </Row>

        <SegmentedTabs
          active={tab}
          onChange={k => setTab(k as any)}
          items={[
            { key: 'new', label: 'New', count: newList.length },
            { key: 'quoted', label: 'Quoted', count: myQuotes.length },
            { key: 'skipped', label: 'Skipped', count: skippedList.length },
          ]}
        />

        {errorMsg && (
          <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 16, padding: 14 }}>
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13 }}>⚠ {errorMsg}</Text>
            <TouchableOpacity onPress={() => loadAll(sort)} style={{ marginTop: 8 }}>
              <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5 }}>↻ Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && (
          <ActivityIndicator color={colors.green} style={{ marginVertical: 24 }} />
        )}

        {!loading && tab === 'new' && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 4 }}>
              {(
                [
                  ['newest', 'Newest'],
                  ['urgent', 'Urgent first'],
                  ['expiring', 'Expiring soon'],
                ] as const
              ).map(([val, label]) => (
                <Chip key={val} label={label} active={sort === val} onPress={() => setSort(val)} />
              ))}
            </ScrollView>

            <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
              <View style={{ backgroundColor: '#EEF2FF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 14 }}>
                <Text style={{ color: colors.navy, fontSize: 12, fontWeight: '600' }}>
                  🔒 Customer exact addresses stay hidden until your quote is accepted.
                </Text>
              </View>

              {newList.length === 0 ? (
                <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                  <Text style={{ fontSize: 36 }}>📥</Text>
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>You're all caught up</Text>
                  <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                    New matching requests in your approved Ibadan categories and service areas will appear here.
                  </Muted>
                </View>
              ) : (
                newList.map(r => (
                  <ArtisanRequestCard
                    key={r.id}
                    r={r}
                    nav={nav}
                    onSkip={() => handleSkip(r)}
                  />
                ))
              )}
            </View>
          </>
        )}

        {!loading && tab === 'quoted' && (
          <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
            {myQuotes.length === 0 ? (
              <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                <Text style={{ fontSize: 36 }}>📝</Text>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>No quotes sent yet</Text>
                <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                  Requests you quote will move here so you can track customer responses or revise before selection.
                </Muted>
              </View>
            ) : (
              myQuotes.map(q => {
                const st = quoteStatusMeta(q.status);
                const latest = q.latestVersion;
                const canModify = q.status === 'SUBMITTED' || q.status === 'UPDATED';
                return (
                  <View
                    key={q.id}
                    style={{
                      backgroundColor: '#fff',
                      borderRadius: 20,
                      padding: 15,
                      marginBottom: 14,
                      borderWidth: q.status === 'ACCEPTED' ? 1.5 : 0,
                      borderColor: q.status === 'ACCEPTED' ? colors.green : 'transparent',
                      opacity: q.status === 'DECLINED' || q.status === 'WITHDRAWN' ? 0.85 : 1,
                      ...shadow,
                    }}
                  >
                    <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Badge text={st.label} color={st.color} />
                      <Badge text={`v${q.currentVersion}`} color={colors.navy} />
                    </Row>

                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                      {q.request?.title || 'Job Request'}
                    </Text>
                    <Muted style={{ marginTop: 2 }}>
                      📍 {q.request?.area?.name || 'Ibadan'}, {q.request?.area?.city || 'Ibadan'} ·{' '}
                      {q.request?.category?.name?.split('&')[0].trim() || 'Service'}
                    </Muted>

                    <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 11, marginTop: 10 }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>Quoted total</Text>
                        <Text style={{ color: colors.navy, fontSize: 16, fontWeight: '800' }}>
                          {formatKobo(latest?.totalKobo)}
                        </Text>
                      </Row>
                      <Row style={{ justifyContent: 'space-between', marginTop: 3 }}>
                        <Text style={{ color: colors.muted, fontSize: 11.5 }}>Estimated payout (after 10%)</Text>
                        <Text style={{ color: colors.greenDark, fontSize: 12.5, fontWeight: '800' }}>
                          {formatKobo(q.estimatedArtisanNetKobo)}
                        </Text>
                      </Row>
                      {latest?.scope ? (
                        <Text style={{ color: colors.navy, fontSize: 12, marginTop: 7, lineHeight: 17 }} numberOfLines={2}>
                          {latest.scope}
                        </Text>
                      ) : null}
                      {latest?.reason ? (
                        <Text style={{ color: colors.purple, fontSize: 11.5, fontWeight: '700', marginTop: 4 }}>
                          Revision note: {latest.reason}
                        </Text>
                      ) : null}
                    </View>

                    {canModify && (
                      <Row style={{ marginTop: 12 }}>
                        <Btn
                          title={busyId === q.id ? 'Withdrawing…' : 'Withdraw'}
                          kind="outline"
                          small
                          style={{ flex: 1, marginRight: 8 }}
                          onPress={() => handleWithdrawQuote(q)}
                        />
                        <Btn
                          title="Revise quote"
                          small
                          style={{ flex: 1.4 }}
                          onPress={() =>
                            nav.push('quoteForm', {
                              requestId: q.requestId,
                              quoteId: q.id,
                              requestTitle: q.request?.title,
                              areaName: q.request?.area?.name,
                              existingQuote: q,
                            })
                          }
                        />
                      </Row>
                    )}

                    {q.status === 'ACCEPTED' && (
                      <View style={{ backgroundColor: '#F0FDF4', borderRadius: 10, padding: 9, marginTop: 10 }}>
                        <Text style={{ color: colors.greenDark, fontWeight: '700', fontSize: 12 }}>
                          🎉 Selected by customer! Open My Jobs to confirm your appointment and view the unlocked service address.
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </View>
        )}

        {!loading && tab === 'skipped' && (
          <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
            {skippedList.length === 0 ? (
              <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                <Text style={{ fontSize: 34 }}>✅</Text>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 6 }}>No skipped requests</Text>
                <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                  Requests you skip can always be restored from here before they expire.
                </Muted>
              </View>
            ) : (
              skippedList.map(r => (
                <View key={r.id} style={{ backgroundColor: '#fff', borderRadius: 18, padding: 15, marginBottom: 12, ...shadow }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, flex: 1, marginRight: 8 }}>
                      {r.title}
                    </Text>
                    <Badge text="SKIPPED" color={colors.muted} />
                  </Row>
                  <Muted style={{ marginTop: 3 }}>
                    📍 {r.area.name}, {r.area.city} · {r.category.name.split('&')[0].trim()}
                  </Muted>
                  <TouchableOpacity
                    disabled={busyId === r.id}
                    onPress={() => handleRestore(r)}
                    style={{ marginTop: 10 }}
                  >
                    <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5 }}>
                      {busyId === r.id ? 'Restoring…' : 'Restore to New →'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

export function ArtisanRequestDetail({ nav, id }: { nav: Nav; id: string }) {
  const [req, setReq] = useState<ApiArtisanMatchingRequest | null>(null);
  const [myExistingQuote, setMyExistingQuote] = useState<ApiQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [skipping, setSkipping] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErrorMsg(null);
    Promise.all([
      requestsApi.getById(id),
      quotesApi.listMine().catch(() => [] as ApiQuote[]),
    ])
      .then(([data, myQuotes]) => {
        if (!alive) return;
        const detail = data as ApiArtisanMatchingRequest;
        setReq(detail);
        const match = myQuotes.find(q => q.requestId === detail.id) ?? null;
        setMyExistingQuote(match);
      })
      .catch((e: any) => {
        if (alive) setErrorMsg(e?.message || 'Could not load job request details.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id]);

  const handleSkip = async () => {
    if (!req || skipping) return;
    setSkipping(true);
    try {
      await requestsApi.skip(req.id, 'Not interested');
      nav.pop();
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not skip request');
      setSkipping(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Hero title="Request Details" onBack={nav.pop} bottomPad={18} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.green} size="large" />
        </View>
      </View>
    );
  }

  if (errorMsg || !req) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Hero title="Request Details" onBack={nav.pop} bottomPad={18} />
        <View style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ color: colors.danger, fontWeight: '800', textAlign: 'center' }}>
            ⚠ {errorMsg || 'Request not found'}
          </Text>
          <Btn title="Back to inbox" kind="outline" style={{ marginTop: 16 }} onPress={nav.pop} />
        </View>
      </View>
    );
  }

  const isUrgent = req.urgency === 'URGENT';
  const snapshotLabels = new Map(
    (req.categoryQuestionSnapshot ?? []).map(q => [q.fieldKey, q.label]),
  );
  const answerEntries =
    req.categoryAnswers && typeof req.categoryAnswers === 'object'
      ? Object.entries(req.categoryAnswers).map(([k, v]) => ({
          key: k,
          label: snapshotLabels.get(k) || k,
          value: v,
        }))
      : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="Request Details"
        subtitle={`${req.category.name.split('&')[0].trim()} · Posted ${timeAgo(req.createdAt)}`}
        onBack={nav.pop}
        bottomPad={18}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Main overview card */}
        <View style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge
              text={
                isUrgent
                  ? `⚡ URGENT · ${expiresLabel(req.expiresAt)}`
                  : `⏱ ${expiresLabel(req.expiresAt)}`
              }
              color={isUrgent ? colors.danger : colors.warn}
            />
            <Badge text={req.urgency} color={colors.blue} />
          </Row>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 19, marginTop: 10 }}>
            {req.title}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 13.5, lineHeight: 20, marginTop: 6 }}>
            {req.description}
          </Text>

          {answerEntries.length > 0 && (
            <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 12.5, marginBottom: 6 }}>
                Job specifications
              </Text>
              {answerEntries.map(entry => (
                <Text key={entry.key} style={{ color: colors.muted, fontSize: 12.5, marginBottom: 3 }}>
                  • <Text style={{ fontWeight: '700', color: colors.navy }}>{entry.label}:</Text>{' '}
                  {typeof entry.value === 'boolean' ? (entry.value ? 'Yes' : 'No') : String(entry.value)}
                </Text>
              ))}
            </View>
          )}

          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13, marginTop: 14, marginBottom: 8 }}>
            Customer photos ({req.media.length})
          </Text>
          {req.media.length === 0 ? (
            <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12 }}>
              <Muted>No photos attached to this request.</Muted>
            </View>
          ) : (
            <Row style={{ flexWrap: 'wrap' }}>
              {req.media.map(m => (
                <View
                  key={m.id}
                  style={{
                    width: '47%',
                    height: 110,
                    marginRight: '3%',
                    marginBottom: 8,
                    borderRadius: 16,
                    overflow: 'hidden',
                    backgroundColor: '#EEF2FF',
                  }}
                >
                  <Image
                    source={{ uri: resolveMediaUrl(m.signedUrl || m.url) || m.url }}
                    style={{ width: '100%', height: '100%' }}
                  />
                </View>
              ))}
            </Row>
          )}
        </View>

        {/* Location & schedule cards */}
        <View style={{ paddingHorizontal: 20, marginTop: 14 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 15, marginBottom: 12, ...shadow }}>
            <Text style={{ color: colors.muted, fontSize: 11.5, fontWeight: '700' }}>
              {req.addressMasked ? 'APPROXIMATE AREA' : 'UNLOCKED SERVICE ADDRESS'}
            </Text>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 3 }}>
              📍 {req.addressMasked ? `${req.area.name}, ${req.area.city}` : req.addressLine}
            </Text>
            <View style={{ backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, marginTop: 8 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {req.addressMasked
                  ? '🔒 Exact street address is shared only after the customer selects your quote.'
                  : '✓ Address unlocked for your accepted booking.'}
              </Text>
            </View>
          </View>

          <Row style={{ marginBottom: 16 }}>
            <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14, marginRight: 10, ...shadow }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>CUSTOMER</Text>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 4 }}>
                👤 {req.customer?.firstName || 'Customer'}
              </Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14, ...shadow }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>COMPETITION</Text>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 4 }}>
                📝 {req.quoteCount} quote{req.quoteCount === 1 ? '' : 's'}
              </Text>
            </View>
          </Row>

          {myExistingQuote &&
          (myExistingQuote.status === 'SUBMITTED' || myExistingQuote.status === 'UPDATED') ? (
            <Btn
              title={`Revise my quotation (v${myExistingQuote.currentVersion} · ${formatKobo(myExistingQuote.latestVersion?.totalKobo)})`}
              onPress={() =>
                nav.push('quoteForm', {
                  requestId: req.id,
                  quoteId: myExistingQuote.id,
                  requestTitle: req.title,
                  areaName: req.area.name,
                  existingQuote: myExistingQuote,
                })
              }
            />
          ) : myExistingQuote ? (
            <View style={{ backgroundColor: '#F1F5F9', borderRadius: 14, padding: 13 }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13, textAlign: 'center' }}>
                Your quote status: {quoteStatusMeta(myExistingQuote.status).label}
              </Text>
            </View>
          ) : (
            <Btn
              title="Submit a quotation"
              onPress={() =>
                nav.push('quoteForm', {
                  requestId: req.id,
                  requestTitle: req.title,
                  areaName: req.area.name,
                })
              }
            />
          )}
          <Btn
            title={skipping ? 'Skipping…' : 'Skip / Not interested'}
            kind="ghost"
            style={{ marginTop: 6 }}
            onPress={handleSkip}
          />
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================
   3. ARTISAN — MY JOBS
   ============================================================ */

export function ArtisanMyJobs({ nav }: { nav: Nav }) {
  const [tab, setTab] = useState<'active' | 'upcoming' | 'completed'>('active');
  const [step, setStep] = useState(3); // 3 = In progress, 4 = Completion submitted
  const [changeOpen, setChangeOpen] = useState(false);
  const [changeSent, setChangeSent] = useState(false);
  const [changeNote, setChangeNote] = useState('Replace hidden water-damaged back panel (+₦8,000)');
  const [confirmedIds, setConfirmedIds] = useState<string[]>(['u1']);

  const pct = step >= 4 ? '82%' : '65%';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="My Jobs"
        subtitle="Manage active work & upcoming schedule"
        bottomPad={18}
        right={
          <View style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 7 }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>📅 Today</Text>
          </View>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Stats */}
        <Row style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
          {[
            ['1', 'Active', colors.green],
            ['2', 'Upcoming', colors.blue],
            ['57', 'Completed', colors.navy],
          ].map(([v, l, c], i) => (
            <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: '#EEF2F7' }}>
              <Text style={{ color: c, fontSize: 20, fontWeight: '800' }}>{v}</Text>
              <Text style={{ color: colors.muted, fontSize: 11.5, fontWeight: '600', marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </Row>

        <SegmentedTabs
          active={tab}
          onChange={k => setTab(k as any)}
          items={[
            { key: 'active', label: 'Active', count: 1 },
            { key: 'upcoming', label: 'Upcoming', count: 2 },
            { key: 'completed', label: 'Done', count: 3 },
          ]}
        />

        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          {tab === 'active' && (
            <>
              <View style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, marginBottom: 14, ...shadow }}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Badge
                    text={step < 4 ? '● IN PROGRESS' : '⏳ COMPLETION SUBMITTED'}
                    color={step < 4 ? colors.green : colors.blue}
                  />
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 17 }}>{naira(45000)}</Text>
                </Row>

                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 18, marginTop: 10 }}>Fix damaged kitchen cabinet</Text>
                <Muted>Carpentry · Accepted quote v1 · Net est. {naira(40500)}</Muted>

                {/* Progress bar */}
                <View style={{ marginTop: 14 }}>
                  <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12 }}>
                      {step < 4 ? 'Work underway' : 'Waiting for customer confirmation'}
                    </Text>
                    <Text style={{ color: colors.green, fontWeight: '800', fontSize: 12 }}>{pct}</Text>
                  </Row>
                  <View style={{ height: 7, borderRadius: 4, backgroundColor: '#E5E7EB' }}>
                    <View style={{ width: pct as any, height: 7, borderRadius: 4, backgroundColor: colors.green }} />
                  </View>
                </View>

                {/* Customer + unlocked address */}
                <View style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, marginTop: 14 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Row>
                      <Avatar initials="TK" size={38} />
                      <View style={{ marginLeft: 10 }}>
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14 }}>Tola Kareem</Text>
                        <Text style={{ color: colors.muted, fontSize: 12 }}>Customer · Phone verified</Text>
                      </View>
                    </Row>
                    <TouchableOpacity
                      onPress={() => nav.push('chat', { who: 'Tola Kareem' })}
                      style={{ backgroundColor: '#EEF2FF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}
                    >
                      <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12 }}>💬 Chat</Text>
                    </TouchableOpacity>
                  </Row>
                  <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' }}>
                    <Text style={{ color: colors.navy, fontSize: 12.5, fontWeight: '700' }}>📍 12 Bodija Estate Road, Ibadan</Text>
                    <Text style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>Unlocked because your quote was selected</Text>
                  </View>
                </View>

                {/* Timeline */}
                <View style={{ marginTop: 16 }}>
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5, marginBottom: 10 }}>Job timeline</Text>
                  <Timeline
                    steps={[
                      'Quote selected',
                      'Appointment confirmed',
                      'Scheduled (Today, 10:00)',
                      'In progress',
                      'Completion submitted',
                      'Customer confirmed & settled',
                    ]}
                    current={step}
                  />
                </View>

                {/* Primary actions */}
                <Row style={{ marginTop: 14 }}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setStep(4)}
                    style={{
                      flex: 1,
                      backgroundColor: step < 4 ? colors.green : '#E2E8F0',
                      borderRadius: 14,
                      paddingVertical: 13,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: step < 4 ? '#fff' : colors.muted, fontWeight: '800', fontSize: 14 }}>
                      {step < 4 ? '✓ Submit completion & photos' : 'Awaiting customer confirmation'}
                    </Text>
                  </TouchableOpacity>
                </Row>

                {/* Scope change order card */}
                <TouchableOpacity
                  onPress={() => setChangeOpen(!changeOpen)}
                  style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', alignItems: 'center' }}
                >
                  <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 13 }}>
                    {changeOpen ? 'Hide scope change form ▲' : 'Need extra work? Request a change order ▾'}
                  </Text>
                </TouchableOpacity>

                {changeOpen && (
                  <View style={{ marginTop: 12, backgroundColor: '#FFFBEB', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#FDE68A' }}>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13 }}>Scope / price change request</Text>
                    <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 2 }}>
                      Accepted prices are locked. The customer must approve any additions.
                    </Text>
                    <TextInput
                      value={changeNote}
                      onChangeText={setChangeNote}
                      multiline
                      style={{
                        backgroundColor: '#fff',
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: colors.border,
                        padding: 10,
                        marginTop: 8,
                        color: colors.navy,
                        fontSize: 12.5,
                      }}
                    />
                    {changeSent ? (
                      <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 12.5, marginTop: 8 }}>
                        ✓ Sent to Tola Kareem for approval.
                      </Text>
                    ) : (
                      <TouchableOpacity
                        onPress={() => setChangeSent(true)}
                        style={{ backgroundColor: colors.navy, borderRadius: 10, paddingVertical: 9, alignItems: 'center', marginTop: 10 }}
                      >
                        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>Send change order</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </>
          )}

          {tab === 'upcoming' && (
            <>
              {[
                {
                  id: 'u1',
                  title: 'Install ceiling fan & bracket',
                  customer: 'Kunle Adewale',
                  initials: 'KA',
                  when: 'Fri, 09:00 AM',
                  area: 'Agodi, Ibadan',
                  price: 15000,
                },
                {
                  id: 'u2',
                  title: 'Reinforce 4 dining chairs',
                  customer: 'Damilola Ojo',
                  initials: 'DO',
                  when: 'Mon, 11:00 AM',
                  area: 'Ring Road, Ibadan',
                  price: 22000,
                },
              ].map(u => {
                const ok = confirmedIds.includes(u.id);
                return (
                  <View key={u.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Badge text={ok ? '📅 CONFIRMED' : '⏳ CONFIRM SLOT'} color={ok ? colors.blue : colors.warn} />
                      <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>{naira(u.price)}</Text>
                    </Row>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>{u.title}</Text>
                    <Row style={{ marginTop: 6 }}>
                      <View style={{ backgroundColor: '#EEF2FF', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6 }}>
                        <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 11.5 }}>🕒 {u.when}</Text>
                      </View>
                      <View style={{ backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 }}>
                        <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 11.5 }}>📍 {u.area}</Text>
                      </View>
                    </Row>
                    <Row style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                      <Row>
                        <Avatar initials={u.initials} size={32} />
                        <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 13, marginLeft: 8 }}>{u.customer}</Text>
                      </Row>
                      <Row>
                        <TouchableOpacity
                          onPress={() => nav.push('chat', { who: u.customer })}
                          style={{ backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, marginRight: 6 }}
                        >
                          <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12 }}>💬</Text>
                        </TouchableOpacity>
                        {!ok ? (
                          <TouchableOpacity
                            onPress={() => setConfirmedIds(prev => [...prev, u.id])}
                            style={{ backgroundColor: colors.green, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 }}
                          >
                            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Confirm</Text>
                          </TouchableOpacity>
                        ) : (
                          <View style={{ backgroundColor: '#DCFCE7', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8 }}>
                            <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 12 }}>Ready ✓</Text>
                          </View>
                        )}
                      </Row>
                    </Row>
                  </View>
                );
              })}
            </>
          )}

          {tab === 'completed' && (
            <>
              {[
                { id: 'd1', title: 'Wardrobe sliding track repair', customer: 'Ngozi E.', gross: 50000, rating: 5.0, date: '26 Nov 2026', review: 'Very neat carpentry work and polite.' },
                { id: 'd2', title: 'Door lock replacement', customer: 'Kehinde O.', gross: 12000, rating: 5.0, date: '19 Nov 2026', review: 'Arrived on time and finished quickly.' },
                { id: 'd3', title: 'Floating shelf installation', customer: 'Yemi B.', gross: 28000, rating: 4.5, date: '10 Nov 2026', review: 'Solid mounting and clean walls.' },
              ].map(d => {
                const net = Math.round(d.gross * 0.9);
                return (
                  <View key={d.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Badge text="✓ PAID OUT" color={colors.greenDark} />
                      <Stars rating={d.rating} />
                    </Row>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5, marginTop: 8 }}>{d.title}</Text>
                    <Muted>{d.customer} · {d.date}</Muted>
                    <Text style={{ color: colors.muted, fontSize: 12, fontStyle: 'italic', marginTop: 6 }}>"{d.review}"</Text>
                    <Row style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>Gross {naira(d.gross)} · 10% fee</Text>
                      <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 14 }}>Net {naira(net)}</Text>
                    </Row>
                  </View>
                );
              })}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
