import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, TextInput } from 'react-native';
import { Nav } from './nav';
import { colors, radius } from './theme';
import { requests as initialRequests, naira } from './data';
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
   2. ARTISAN — REQUESTS CARD, INBOX & DETAIL
   ============================================================ */

export type ReqItem = (typeof initialRequests)[number] & {
  urgent?: boolean;
  photos?: number;
  customer?: string;
  posted?: string;
};

const enrichedRequests: ReqItem[] = [
  { ...initialRequests[0], urgent: true, photos: 2, customer: 'Tola K.', posted: '1h ago' },
  { ...initialRequests[1], urgent: false, photos: 3, customer: 'Seyi M.', posted: '3h ago' },
  { ...initialRequests[2], urgent: false, photos: 1, customer: 'Bimpe A.', posted: '6h ago' },
];

export function ArtisanRequestCard({ r, nav, onDecline }: { r: ReqItem; nav: Nav; onDecline?: () => void }) {
  const m = catMeta[r.category] || { icon: '🪚', bg: '#FEF3C7', fg: '#B45309' };
  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={() => nav.push('requestDetail', { id: r.id })}
      style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}
    >
      {/* Top row: icon + title + expiry */}
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: m.bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <Text style={{ fontSize: 22 }}>{m.icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Badge
              text={r.urgent ? `⚡ URGENT · ${r.expires}` : `⏱ ${r.expires}`}
              color={r.urgent ? colors.danger : colors.warn}
            />
            <Text style={{ color: colors.muted, fontSize: 11.5 }}>{r.posted || '1h ago'}</Text>
          </Row>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 6 }}>{r.title}</Text>
          <Muted numberOfLines={2} style={{ marginTop: 3 }}>{r.desc}</Muted>
        </View>
      </Row>

      {/* Meta chips */}
      <Row style={{ marginTop: 12, flexWrap: 'wrap' }}>
        <View style={{ backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6, marginBottom: 4 }}>
          <Text style={{ color: colors.navy, fontSize: 11.5, fontWeight: '700' }}>📍 {r.area} · {r.distance}</Text>
        </View>
        <View style={{ backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6, marginBottom: 4 }}>
          <Text style={{ color: colors.navy, fontSize: 11.5, fontWeight: '700' }}>📅 {r.time}</Text>
        </View>
        <View style={{ backgroundColor: '#EEF2FF', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginBottom: 4 }}>
          <Text style={{ color: colors.blue, fontSize: 11.5, fontWeight: '700' }}>📷 {r.photos ?? 2} photo{(r.photos ?? 2) === 1 ? '' : 's'}</Text>
        </View>
      </Row>

      {/* Footer: budget + quote competition + CTA */}
      <Row style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '600' }}>Est. budget</Text>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>{r.budget}</Text>
          <Text style={{ color: colors.muted, fontSize: 11 }}>{r.quotes} quote{r.quotes === 1 ? '' : 's'} submitted</Text>
        </View>
        <Row>
          {onDecline && (
            <TouchableOpacity
              onPress={onDecline}
              style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 11, paddingVertical: 9, marginRight: 8 }}
            >
              <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 12 }}>Skip</Text>
            </TouchableOpacity>
          )}
          <View style={{ backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>Send quote →</Text>
          </View>
        </Row>
      </Row>
    </TouchableOpacity>
  );
}

export function ArtisanRequests({ nav }: { nav: Nav }) {
  const [tab, setTab] = useState<'new' | 'quoted' | 'declined'>('new');
  const [sort, setSort] = useState<'Nearest' | 'Urgent' | 'Least quotes'>('Nearest');
  const [declinedIds, setDeclinedIds] = useState<string[]>([]);

  const activeNew = enrichedRequests
    .filter(r => !declinedIds.includes(r.id))
    .slice()
    .sort((a, b) =>
      sort === 'Urgent'
        ? Number(!!b.urgent) - Number(!!a.urgent)
        : sort === 'Least quotes'
        ? a.quotes - b.quotes
        : parseFloat(a.distance) - parseFloat(b.distance)
    );

  const declinedList = enrichedRequests.filter(r => declinedIds.includes(r.id));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="Job Requests"
        subtitle="Matching carpentry jobs around Ibadan"
        bottomPad={18}
        right={
          <View style={{ backgroundColor: 'rgba(29,185,84,0.22)', borderWidth: 1, borderColor: 'rgba(29,185,84,0.6)', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 6 }}>
            <Text style={{ color: '#86EFAC', fontWeight: '800', fontSize: 11.5 }}>● Online</Text>
          </View>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Stats */}
        <Row style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
          {[
            [String(activeNew.length), 'New leads', colors.green],
            ['2', 'Quoted', colors.blue],
            ['84%', 'Win rate', colors.purple],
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
            { key: 'new', label: 'New', count: activeNew.length },
            { key: 'quoted', label: 'Quoted', count: 2 },
            { key: 'declined', label: 'Skipped', count: declinedList.length + 1 },
          ]}
        />

        {tab === 'new' && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 4 }}>
              {(['Nearest', 'Urgent', 'Least quotes'] as const).map(s => (
                <Chip key={s} label={s} active={sort === s} onPress={() => setSort(s)} />
              ))}
            </ScrollView>

            <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
              <View style={{ backgroundColor: '#EEF2FF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 14 }}>
                <Text style={{ color: colors.navy, fontSize: 12, fontWeight: '600' }}>
                  🔒 Customer exact addresses stay hidden until your quote is accepted.
                </Text>
              </View>

              {activeNew.length === 0 ? (
                <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                  <Text style={{ fontSize: 36 }}>📥</Text>
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>You're all caught up</Text>
                  <Muted style={{ textAlign: 'center', marginTop: 4 }}>New matching requests in Bodija, Agodi and Ring Road will appear here.</Muted>
                </View>
              ) : (
                activeNew.map(r => (
                  <ArtisanRequestCard
                    key={r.id}
                    r={r}
                    nav={nav}
                    onDecline={() => setDeclinedIds(prev => [...prev, r.id])}
                  />
                ))
              )}
            </View>
          </>
        )}

        {tab === 'quoted' && (
          <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
            {[
              {
                id: 'qt1',
                title: 'Replace roof fascia boards',
                area: 'Ring Road · 2.4 km',
                amount: 120000,
                version: 'v1',
                status: 'VIEWED BY CUSTOMER',
                statusColor: colors.blue,
                valid: 'Expires in 18h',
                scope: 'Supply & fit treated timber fascia boards along front gable.',
              },
              {
                id: 'qt2',
                title: 'Custom TV wall console',
                area: 'Iyaganku · 2.8 km',
                amount: 85000,
                version: 'v2 (revised)',
                status: 'AWAITING RESPONSE',
                statusColor: colors.warn,
                valid: 'Expires in 2d',
                scope: 'Floating HDF TV unit with LED channel and 3 drawers.',
              },
            ].map(qt => (
              <View key={qt.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Badge text={qt.status} color={qt.statusColor} />
                  <Text style={{ color: colors.muted, fontSize: 11.5, fontWeight: '700' }}>{qt.version}</Text>
                </Row>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>{qt.title}</Text>
                <Muted>📍 {qt.area} · {qt.valid}</Muted>
                <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 6 }}>{qt.scope}</Text>

                <View style={{ backgroundColor: '#F0FDF4', borderRadius: 12, padding: 10, marginTop: 12 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <View>
                      <Text style={{ color: colors.muted, fontSize: 11 }}>Your quote</Text>
                      <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 17 }}>{naira(qt.amount)}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: colors.muted, fontSize: 11 }}>Est. net (after 10%)</Text>
                      <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 15 }}>{naira(Math.round(qt.amount * 0.9))}</Text>
                    </View>
                  </Row>
                </View>

                <Row style={{ marginTop: 12 }}>
                  <TouchableOpacity
                    onPress={() => nav.push('quoteForm', { id: 'r1' })}
                    style={{ flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: colors.navy, paddingVertical: 9, alignItems: 'center', marginRight: 8 }}
                  >
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 12.5 }}>Revise quote</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => nav.push('chat', { who: 'Customer' })}
                    style={{ flex: 1, borderRadius: 12, backgroundColor: '#EEF2FF', paddingVertical: 9, alignItems: 'center' }}
                  >
                    <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5 }}>💬 Message</Text>
                  </TouchableOpacity>
                </Row>
              </View>
            ))}
          </View>
        )}

        {tab === 'declined' && (
          <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
            {declinedList.map(r => (
              <View key={r.id} style={{ backgroundColor: '#fff', borderRadius: 18, padding: 15, marginBottom: 12, ...shadow }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>{r.title}</Text>
                  <Badge text="SKIPPED" color={colors.muted} />
                </Row>
                <Muted style={{ marginTop: 3 }}>{r.area} · {r.budget}</Muted>
                <TouchableOpacity onPress={() => setDeclinedIds(prev => prev.filter(x => x !== r.id))} style={{ marginTop: 10 }}>
                  <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5 }}>Restore to New →</Text>
                </TouchableOpacity>
              </View>
            ))}
            <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 15, ...shadow }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>Build security house frame</Text>
                <Badge text="DECLINED" color={colors.muted} />
              </Row>
              <Muted style={{ marginTop: 3 }}>Apata · 11.4 km · Reason: Outside service area</Muted>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

export function ArtisanRequestDetail({ nav, id }: { nav: Nav; id: string }) {
  const r = enrichedRequests.find(x => x.id === id) || enrichedRequests[0];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="Request Details"
        subtitle={`${r.category} · Posted ${r.posted || '1h ago'}`}
        onBack={nav.pop}
        bottomPad={18}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Main overview card */}
        <View style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge text={r.urgent ? `⚡ URGENT · ${r.expires}` : `⏱ ${r.expires}`} color={r.urgent ? colors.danger : colors.warn} />
            <Badge text={r.budget} color={colors.blue} />
          </Row>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 19, marginTop: 10 }}>{r.title}</Text>
          <Text style={{ color: colors.muted, fontSize: 13.5, lineHeight: 20, marginTop: 6 }}>{r.desc}</Text>

          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13, marginTop: 14, marginBottom: 8 }}>Customer photos ({r.photos ?? 2})</Text>
          <Row>
            {['🪑', '🚪'].map((e, i) => (
              <View key={i} style={{ flex: 1, height: 92, marginRight: i === 0 ? 10 : 0, borderRadius: 16, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 36 }}>{e}</Text>
                <Text style={{ color: colors.muted, fontSize: 10.5, marginTop: 4 }}>Photo {i + 1}</Text>
              </View>
            ))}
          </Row>
        </View>

        {/* Location & schedule cards */}
        <View style={{ paddingHorizontal: 20, marginTop: 14 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 15, marginBottom: 12, ...shadow }}>
            <Text style={{ color: colors.muted, fontSize: 11.5, fontWeight: '700' }}>APPROXIMATE AREA</Text>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 3 }}>📍 {r.area}, Ibadan ({r.distance})</Text>
            <View style={{ backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, marginTop: 8 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>🔒 Exact street address is shared only after the customer selects your quote.</Text>
            </View>
          </View>

          <Row style={{ marginBottom: 16 }}>
            <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14, marginRight: 10, ...shadow }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>PREFERRED TIME</Text>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 4 }}>📅 {r.time}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14, ...shadow }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>COMPETITION</Text>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 4 }}>📝 {r.quotes} quote{r.quotes === 1 ? '' : 's'}</Text>
            </View>
          </Row>

          <Btn title="Submit a quotation" onPress={() => nav.push('quoteForm', { id: r.id })} />
          <Btn title="Not interested" kind="ghost" style={{ marginTop: 6 }} onPress={nav.pop} />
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
