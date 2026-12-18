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
import {
  ApiArtisanMatchingRequest,
  ApiCustomerRequest,
  requestsApi,
} from './api/discovery';
import { disputesApi } from './api/disputes';
import { pickAndUploadImage, resolveMediaUrl } from './api/media';
import {
  ApiJob,
  ApiQuote,
  formatKobo,
  formatSignedDeltaKobo,
  jobsApi,
  nairaToKoboString,
  quotesApi,
} from './api/quotes';
import { session } from './auth';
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
   1. CUSTOMER — MY JOBS (LIVE API)
   ============================================================ */

function initialsFromName(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'HG'
  );
}

function customerJobProgress(status: string): { stage: string; pct: string; color: string; badge: string } {
  switch (status) {
    case 'AWAITING_ARTISAN_CONFIRMATION':
      return { stage: 'Stage 3 of 6 · Waiting for artisan confirmation', pct: '45%', color: colors.warn, badge: '⏳ AWAITING CONFIRM' };
    case 'CONFIRMED':
    case 'SCHEDULED':
      return { stage: 'Stage 4 of 6 · Appointment confirmed', pct: '65%', color: colors.blue, badge: '📅 SCHEDULED' };
    case 'IN_PROGRESS':
      return { stage: 'Stage 5 of 6 · Work in progress', pct: '78%', color: colors.green, badge: '● IN PROGRESS' };
    case 'COMPLETION_SUBMITTED':
      return { stage: 'Stage 6 of 6 · Review & confirm completion', pct: '92%', color: colors.purple, badge: '📸 REVIEW WORK' };
    case 'COMPLETED':
    case 'CLOSED':
    case 'CONFIRMED_COMPLETE':
      return { stage: 'Completed', pct: '100%', color: colors.greenDark, badge: '✓ COMPLETED' };
    case 'DISPUTED':
      return { stage: 'Under review', pct: '80%', color: colors.danger, badge: '⚖️ DISPUTED' };
    default:
      return { stage: status.replace(/_/g, ' '), pct: '30%', color: colors.muted, badge: status.replace(/_/g, ' ') };
  }
}

export function CustomerMyJobs({ nav }: { nav: Nav }) {
  const [tab, setTab] = useState<'active' | 'completed' | 'cancelled'>('active');
  const [jobs, setJobs] = useState<ApiJob[]>([]);
  const [requestsList, setRequestsList] = useState<ApiCustomerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [jobsRes, reqsRes] = await Promise.all([
        jobsApi.listMine({ limit: 50 }),
        requestsApi.listMine({ limit: 50 }),
      ]);
      setJobs(jobsRes.jobs);
      setRequestsList(reqsRes.requests);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not load your jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const activeJobs = jobs.filter(j =>
    [
      'QUOTE_SELECTED',
      'AWAITING_ARTISAN_CONFIRMATION',
      'CONFIRMED',
      'SCHEDULED',
      'IN_PROGRESS',
      'COMPLETION_SUBMITTED',
      'DISPUTED',
    ].includes(j.status),
  );
  const openRequests = requestsList.filter(
    r =>
      !r.jobId &&
      (r.status === 'OPEN_FOR_QUOTES' || r.status === 'QUOTES_RECEIVED'),
  );
  const completedJobs = jobs.filter(j =>
    ['COMPLETED', 'CLOSED', 'CONFIRMED_COMPLETE', 'DISPUTE_RESOLVED'].includes(j.status),
  );
  const cancelledJobs = jobs.filter(j =>
    ['CANCELLED', 'EXPIRED'].includes(j.status),
  );
  const cancelledRequests = requestsList.filter(
    r => !r.jobId && ['CANCELLED', 'EXPIRED'].includes(r.status),
  );

  const activeTotal = activeJobs.length + openRequests.length;
  const cancelledTotal = cancelledJobs.length + cancelledRequests.length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="My Jobs"
        subtitle="Live requests, quotes & bookings"
        bottomPad={18}
        right={
          <Row>
            <TouchableOpacity
              onPress={loadAll}
              style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 9, marginRight: 8 }}
            >
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>↻</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => nav.push('postJob')}
              activeOpacity={0.85}
              style={{ backgroundColor: colors.green, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 9 }}
            >
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>+ Post job</Text>
            </TouchableOpacity>
          </Row>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Summary strip */}
        <Row style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
          {[
            [String(activeTotal), 'Active', colors.green],
            [String(completedJobs.length), 'Completed', colors.blue],
            [String(cancelledTotal), 'Cancelled', colors.muted],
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
            { key: 'active', label: 'Active', count: activeTotal },
            { key: 'completed', label: 'Done', count: completedJobs.length },
            { key: 'cancelled', label: 'Cancelled', count: cancelledTotal },
          ]}
        />

        {errorMsg && (
          <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 16, padding: 14 }}>
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13 }}>⚠ {errorMsg}</Text>
            <TouchableOpacity onPress={loadAll} style={{ marginTop: 8 }}>
              <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5 }}>↻ Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && (
          <ActivityIndicator color={colors.green} style={{ marginVertical: 28 }} />
        )}

        {!loading && (
          <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
            {tab === 'active' && (
              <>
                {activeTotal === 0 ? (
                  <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                    <Text style={{ fontSize: 36 }}>🛠️</Text>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                      No active jobs or requests
                    </Text>
                    <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                      Post a job request to compare transparent quotes from verified Ibadan artisans.
                    </Muted>
                    <Btn title="+ Post a job" small style={{ marginTop: 14 }} onPress={() => nav.push('postJob')} />
                  </View>
                ) : (
                  <>
                    {/* Active locked Jobs */}
                    {activeJobs.map(j => {
                      const prog = customerJobProgress(j.status);
                      const bg = slugTint[j.request.category.slug] || '#EEF2FF';
                      const pendingCO = j.changeOrders.filter(
                        co => co.status === 'PENDING' && co.proposedById !== session.id,
                      ).length;
                      return (
                        <TouchableOpacity
                          key={j.id}
                          activeOpacity={0.92}
                          onPress={() => nav.push('jobDetail', { jobId: j.id })}
                          style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}
                        >
                          <Row style={{ alignItems: 'flex-start' }}>
                            <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                              <Text style={{ fontSize: 22 }}>{j.request.category.icon || '🛠️'}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                                <Badge text={prog.badge} color={prog.color} />
                                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>
                                  {formatKobo(j.agreedTotalKobo)}
                                </Text>
                              </Row>
                              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 6 }}>
                                {j.request.title}
                              </Text>
                              <Muted>
                                {j.request.category.name.split('&')[0].trim()} · {j.serviceAddress.area.name}
                              </Muted>
                            </View>
                          </Row>

                          {pendingCO > 0 && (
                            <View style={{ marginTop: 10, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
                              <Text style={{ color: '#B45309', fontWeight: '800', fontSize: 11.5 }}>
                                🔔 {pendingCO} pending change order awaiting your approval
                              </Text>
                            </View>
                          )}

                          <View style={{ marginTop: 12 }}>
                            <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy }}>{prog.stage}</Text>
                              <Text style={{ fontSize: 11.5, fontWeight: '800', color: prog.color }}>{prog.pct}</Text>
                            </Row>
                            <View style={{ height: 6, borderRadius: 3, backgroundColor: '#E5E7EB' }}>
                              <View style={{ width: prog.pct as any, height: 6, borderRadius: 3, backgroundColor: prog.color }} />
                            </View>
                          </View>

                          <Row style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                            <Row style={{ flex: 1, marginRight: 8 }}>
                              <Avatar
                                initials={initialsFromName(j.artisan.displayName)}
                                photoUrl={j.artisan.photoUrl}
                                size={32}
                              />
                              <View style={{ marginLeft: 8, flex: 1 }}>
                                <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12.5 }} numberOfLines={1}>
                                  {j.artisan.displayName}
                                </Text>
                                <Stars rating={j.artisan.ratingAvg || 5} count={j.artisan.ratingCount || 0} />
                              </View>
                            </Row>
                            <View style={{ backgroundColor: colors.navy, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
                              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>
                                {j.status === 'COMPLETION_SUBMITTED' || pendingCO > 0 ? 'Review →' : 'Track →'}
                              </Text>
                            </View>
                          </Row>
                        </TouchableOpacity>
                      );
                    })}

                    {/* Open Requests awaiting quote selection */}
                    {openRequests.map(r => {
                      const bg = slugTint[r.category.slug] || '#FEF3C7';
                      const hasQuotes = r.quoteCount > 0;
                      return (
                        <TouchableOpacity
                          key={r.id}
                          activeOpacity={0.92}
                          onPress={() => nav.push('jobDetail', { requestId: r.id })}
                          style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}
                        >
                          <Row style={{ alignItems: 'flex-start' }}>
                            <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                              <Text style={{ fontSize: 22 }}>{r.category.icon || '🛠️'}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Badge
                                text={
                                  hasQuotes
                                    ? `● ${r.quoteCount} QUOTE${r.quoteCount === 1 ? '' : 'S'} READY`
                                    : '⏳ OPEN FOR QUOTES'
                                }
                                color={hasQuotes ? colors.green : colors.blue}
                              />
                              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 6 }}>
                                {r.title}
                              </Text>
                              <Muted>
                                {r.category.name.split('&')[0].trim()} · {r.area.name} · Posted {timeAgo(r.createdAt)}
                              </Muted>
                            </View>
                          </Row>

                          <View style={{ marginTop: 12 }}>
                            <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy }}>
                                {hasQuotes ? 'Stage 2 of 6 · Reviewing quotes' : 'Stage 1 of 6 · Waiting for quotes'}
                              </Text>
                              <Text style={{ fontSize: 11.5, fontWeight: '800', color: hasQuotes ? colors.green : colors.blue }}>
                                {hasQuotes ? '35%' : '18%'}
                              </Text>
                            </Row>
                            <View style={{ height: 6, borderRadius: 3, backgroundColor: '#E5E7EB' }}>
                              <View style={{ width: hasQuotes ? '35%' : '18%', height: 6, borderRadius: 3, backgroundColor: hasQuotes ? colors.green : colors.blue }} />
                            </View>
                          </View>

                          <Row style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                            <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>
                              {hasQuotes
                                ? `${r.quoteCount} artisan${r.quoteCount === 1 ? '' : 's'} quoted`
                                : 'Exact address stays hidden until hired'}
                            </Text>
                            <View style={{ backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
                              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>
                                {hasQuotes ? 'Compare →' : 'View →'}
                              </Text>
                            </View>
                          </Row>
                        </TouchableOpacity>
                      );
                    })}
                  </>
                )}
              </>
            )}

            {tab === 'completed' && (
              <>
                {completedJobs.length === 0 ? (
                  <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                    <Text style={{ fontSize: 34 }}>✅</Text>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                      No completed jobs yet
                    </Text>
                    <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                      Once you confirm an artisan's completed work, your job receipt and history appear here.
                    </Muted>
                  </View>
                ) : (
                  completedJobs.map(j => {
                    const bg = slugTint[j.request.category.slug] || '#EEF2FF';
                    return (
                      <TouchableOpacity
                        key={j.id}
                        activeOpacity={0.92}
                        onPress={() => nav.push('jobDetail', { jobId: j.id })}
                        style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}
                      >
                        <Row style={{ alignItems: 'flex-start' }}>
                          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                            <Text style={{ fontSize: 20 }}>{j.request.category.icon || '🛠️'}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Row style={{ justifyContent: 'space-between' }}>
                              <Badge text="✓ COMPLETED" color={colors.greenDark} />
                              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>
                                {formatKobo(j.agreedTotalKobo)}
                              </Text>
                            </Row>
                            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5, marginTop: 6 }}>
                              {j.request.title}
                            </Text>
                            <Muted>
                              {j.request.category.name.split('&')[0].trim()} · {j.serviceAddress.area.name}
                            </Muted>
                          </View>
                        </Row>
                        <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginTop: 12 }}>
                          <Row style={{ justifyContent: 'space-between' }}>
                            <Row>
                              <Avatar
                                initials={initialsFromName(j.artisan.displayName)}
                                photoUrl={j.artisan.photoUrl}
                                size={26}
                              />
                              <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12.5, marginLeft: 8 }}>
                                {j.artisan.displayName}
                              </Text>
                            </Row>
                            <Stars rating={j.artisan.ratingAvg || 5} />
                          </Row>
                          {j.completionNote ? (
                            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }} numberOfLines={2}>
                              "{j.completionNote}"
                            </Text>
                          ) : null}
                        </View>
                        <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
                          <TouchableOpacity onPress={() => nav.push('artisanDetail', { id: j.artisan.id })}>
                            <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5 }}>View profile</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => nav.push('postJob')}
                            style={{ backgroundColor: '#EEF2FF', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 7 }}
                          >
                            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 12 }}>Book again</Text>
                          </TouchableOpacity>
                        </Row>
                      </TouchableOpacity>
                    );
                  })
                )}
              </>
            )}

            {tab === 'cancelled' && (
              <>
                {cancelledTotal === 0 ? (
                  <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                    <Text style={{ fontSize: 34 }}>🗂️</Text>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 8 }}>
                      No cancelled jobs
                    </Text>
                    <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                      Cancelled or expired job requests will appear here if you ever want to repost them.
                    </Muted>
                  </View>
                ) : (
                  <>
                    {cancelledJobs.map(j => (
                      <View key={j.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                        <Row style={{ justifyContent: 'space-between' }}>
                          <Badge text={j.status} color={colors.muted} />
                          <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 13 }}>
                            {formatKobo(j.agreedTotalKobo)}
                          </Text>
                        </Row>
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5, marginTop: 6 }}>
                          {j.request.title}
                        </Text>
                        <Muted>{j.request.category.name.split('&')[0].trim()} · {j.serviceAddress.area.name}</Muted>
                        {j.cancelReason ? (
                          <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginTop: 10 }}>
                            <Text style={{ color: colors.muted, fontSize: 12 }}>Reason: {j.cancelReason}</Text>
                          </View>
                        ) : null}
                        <TouchableOpacity
                          onPress={() => nav.push('postJob')}
                          style={{ marginTop: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.navy, paddingVertical: 10, alignItems: 'center' }}
                        >
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13 }}>Repost this job</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                    {cancelledRequests.map(r => (
                      <View key={r.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                        <Badge text={r.status} color={colors.muted} />
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5, marginTop: 6 }}>
                          {r.title}
                        </Text>
                        <Muted>{r.category.name.split('&')[0].trim()} · {r.area.name}</Muted>
                        <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginTop: 10 }}>
                          <Text style={{ color: colors.muted, fontSize: 12 }}>
                            {r.cancelReason || 'Closed before artisan selection · No fee charged.'}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => nav.push('postJob')}
                          style={{ marginTop: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.navy, paddingVertical: 10, alignItems: 'center' }}
                        >
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13 }}>Repost this job</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </>
                )}
              </>
            )}
          </View>
        )}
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
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<string | null>(null);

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
      setConfirmWithdrawId(null);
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

                    {canModify && confirmWithdrawId === q.id ? (
                      <View style={{ marginTop: 12, backgroundColor: '#FEF2F2', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#FECACA' }}>
                        <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12 }}>
                          Withdraw this quotation? You cannot re-activate it after withdrawal.
                        </Text>
                        <Row style={{ marginTop: 8 }}>
                          <Btn
                            title="Keep quote"
                            kind="outline"
                            small
                            style={{ flex: 1, marginRight: 8 }}
                            onPress={() => setConfirmWithdrawId(null)}
                          />
                          <Btn
                            title={busyId === q.id ? 'Withdrawing…' : 'Confirm withdraw'}
                            kind="danger"
                            small
                            style={{ flex: 1.3 }}
                            onPress={() => handleWithdrawQuote(q)}
                          />
                        </Row>
                      </View>
                    ) : canModify ? (
                      <Row style={{ marginTop: 12 }}>
                        <Btn
                          title="Withdraw"
                          kind="outline"
                          small
                          style={{ flex: 1, marginRight: 8 }}
                          onPress={() => setConfirmWithdrawId(q.id)}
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
                    ) : null}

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
   3. ARTISAN — MY JOBS (LIVE API)
   ============================================================ */

function artisanTimelineStep(status: string): number {
  switch (status) {
    case 'QUOTE_SELECTED':
    case 'AWAITING_ARTISAN_CONFIRMATION':
      return 1;
    case 'CONFIRMED':
    case 'SCHEDULED':
      return 2;
    case 'IN_PROGRESS':
      return 3;
    case 'COMPLETION_SUBMITTED':
      return 4;
    case 'COMPLETED':
    case 'CLOSED':
    case 'CONFIRMED_COMPLETE':
      return 6;
    default:
      return 0;
  }
}

export function ArtisanMyJobs({ nav }: { nav: Nav }) {
  const [tab, setTab] = useState<'active' | 'upcoming' | 'completed'>('active');
  const [jobs, setJobs] = useState<ApiJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);

  // Per-job interactive states (completion form & change order form)
  const [completionNotes, setCompletionNotes] = useState<Record<string, string>>({});
  const [completionUploads, setCompletionUploads] = useState<
    Record<string, Array<{ id: string; previewUrl: string }>>
  >({});
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  const [changeOpenFor, setChangeOpenFor] = useState<string | null>(null);
  const [changeDeltaNaira, setChangeDeltaNaira] = useState('5000');
  const [changeDesc, setChangeDesc] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [disputeReplyDrafts, setDisputeReplyDrafts] = useState<Record<string, string>>({});
  const [disputeOpenFor, setDisputeOpenFor] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('Customer unavailable / access issue');
  const [disputeDesc, setDisputeDesc] = useState('');

  const loadJobs = async (autoPickTab = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await jobsApi.listMine({ limit: 50 });
      setJobs(res.jobs);
      if (autoPickTab) {
        const hasActive = res.jobs.some(j =>
          ['IN_PROGRESS', 'COMPLETION_SUBMITTED', 'DISPUTED'].includes(j.status),
        );
        const hasUpcoming = res.jobs.some(j =>
          ['QUOTE_SELECTED', 'AWAITING_ARTISAN_CONFIRMATION', 'CONFIRMED', 'SCHEDULED'].includes(
            j.status,
          ),
        );
        if (!hasActive && hasUpcoming) {
          setTab('upcoming');
        }
      }
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not load your jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs(true);
  }, []);

  const replaceJob = (updated: ApiJob) => {
    setJobs(prev => prev.map(j => (j.id === updated.id ? updated : j)));
  };

  const handleConfirmSlot = async (job: ApiJob) => {
    if (busyJobId) return;
    setBusyJobId(job.id);
    setErrorMsg(null);
    try {
      const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      const updated = await jobsApi.confirm(job.id, {
        scheduledAt: job.scheduledAt || tomorrow,
        note: 'Appointment confirmed by artisan',
      });
      replaceJob(updated);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not confirm appointment.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleDeclineSlot = async (job: ApiJob) => {
    if (busyJobId) return;
    setBusyJobId(job.id);
    setErrorMsg(null);
    try {
      const updated = await jobsApi.decline(
        job.id,
        'Artisan unavailable for this slot',
      );
      replaceJob(updated);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not decline booking.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleStartJob = async (job: ApiJob) => {
    if (busyJobId) return;
    setBusyJobId(job.id);
    setErrorMsg(null);
    try {
      const updated = await jobsApi.start(job.id, 'Artisan arrived and started work');
      replaceJob(updated);
      setTab('active');
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not start job.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleAddCompletionPhoto = async (jobId: string) => {
    if (uploadingFor) return;
    setUploadingFor(jobId);
    setErrorMsg(null);
    try {
      const uploaded = await pickAndUploadImage('JOB_COMPLETION');
      if (uploaded) {
        setCompletionUploads(prev => ({
          ...prev,
          [jobId]: [
            ...(prev[jobId] ?? []),
            { id: uploaded.id, previewUrl: uploaded.signedUrl || uploaded.url },
          ],
        }));
      }
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not upload completion photo.');
    } finally {
      setUploadingFor(null);
    }
  };

  const handleSubmitCompletion = async (job: ApiJob) => {
    if (busyJobId) return;
    setBusyJobId(job.id);
    setErrorMsg(null);
    try {
      const note =
        (completionNotes[job.id] || '').trim() ||
        'All agreed work completed cleanly and tested.';
      const mediaIds = (completionUploads[job.id] ?? []).map(p => p.id);
      const updated = await jobsApi.submitCompletion(job.id, {
        note,
        completionMediaIds: mediaIds.length > 0 ? mediaIds : undefined,
      });
      replaceJob(updated);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not submit completion.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleProposeChangeOrder = async (job: ApiJob) => {
    if (busyJobId) return;
    const rawNum = parseInt(changeDeltaNaira.replace(/[^-\d]/g, ''), 10);
    if (!Number.isFinite(rawNum) || rawNum === 0) {
      setErrorMsg('Enter a non-zero Naira adjustment amount (e.g. 5000).');
      return;
    }
    if (changeDesc.trim().length < 5) {
      setErrorMsg('Describe the extra work in at least 5 characters.');
      return;
    }
    setBusyJobId(job.id);
    setErrorMsg(null);
    try {
      const sign = rawNum < 0 ? '-' : '';
      const deltaKobo = `${sign}${nairaToKoboString(Math.abs(rawNum))}`;
      await jobsApi.createChangeOrder(job.id, {
        deltaKobo,
        description: changeDesc.trim(),
        reason: changeReason.trim() || undefined,
      });
      const refreshed = await jobsApi.getById(job.id);
      replaceJob(refreshed);
      setChangeDesc('');
      setChangeReason('');
      setChangeOpenFor(null);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not send change order.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleRespondChangeOrder = async (
    jobId: string,
    coId: string,
    decision: 'APPROVE' | 'REJECT',
  ) => {
    if (busyJobId) return;
    setBusyJobId(coId);
    setErrorMsg(null);
    try {
      const res = await jobsApi.respondChangeOrder(coId, decision);
      replaceJob(res.job);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not respond to change order.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleRespondDispute = async (jobId: string, disputeId: string) => {
    if (busyJobId) return;
    const text = (disputeReplyDrafts[disputeId] ?? '').trim();
    if (text.length < 5) {
      setErrorMsg('Please enter at least 5 characters for your dispute response.');
      return;
    }
    setBusyJobId(disputeId);
    setErrorMsg(null);
    try {
      await disputesApi.respond(disputeId, { responseText: text });
      setDisputeReplyDrafts(prev => ({ ...prev, [disputeId]: '' }));
      const refreshed = await jobsApi.getById(jobId);
      replaceJob(refreshed);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not submit dispute response.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleOpenArtisanDispute = async (job: ApiJob) => {
    if (busyJobId) return;
    if (disputeDesc.trim().length < 10) {
      setErrorMsg('Please describe the dispute issue in at least 10 characters.');
      return;
    }
    setBusyJobId(`dispute_${job.id}`);
    setErrorMsg(null);
    try {
      await disputesApi.open(job.id, {
        reason: disputeReason,
        description: disputeDesc.trim(),
      });
      setDisputeOpenFor(null);
      setDisputeDesc('');
      const refreshed = await jobsApi.getById(job.id);
      replaceJob(refreshed);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not open dispute.');
    } finally {
      setBusyJobId(null);
    }
  };

  const activeJobs = jobs.filter(j =>
    ['IN_PROGRESS', 'COMPLETION_SUBMITTED', 'DISPUTED'].includes(j.status),
  );
  const upcomingJobs = jobs.filter(j =>
    [
      'QUOTE_SELECTED',
      'AWAITING_ARTISAN_CONFIRMATION',
      'CONFIRMED',
      'SCHEDULED',
    ].includes(j.status),
  );
  const doneJobs = jobs.filter(j =>
    ['COMPLETED', 'CLOSED', 'CONFIRMED_COMPLETE', 'CANCELLED', 'EXPIRED', 'DISPUTE_RESOLVED'].includes(
      j.status,
    ),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="My Jobs"
        subtitle="Manage active work & upcoming Ibadan bookings"
        bottomPad={18}
        right={
          <TouchableOpacity
            onPress={() => loadJobs(false)}
            style={{ backgroundColor: 'rgba(29,185,84,0.22)', borderWidth: 1, borderColor: 'rgba(29,185,84,0.6)', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 7 }}
          >
            <Text style={{ color: '#86EFAC', fontWeight: '800', fontSize: 12 }}>↻ Refresh</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Stats */}
        <Row style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
          {[
            [String(activeJobs.length), 'Active', colors.green],
            [String(upcomingJobs.length), 'Upcoming', colors.blue],
            [String(doneJobs.length), 'Done', colors.navy],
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
            { key: 'active', label: 'Active', count: activeJobs.length },
            { key: 'upcoming', label: 'Upcoming', count: upcomingJobs.length },
            { key: 'completed', label: 'Done', count: doneJobs.length },
          ]}
        />

        {errorMsg && (
          <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 16, padding: 14 }}>
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13 }}>⚠ {errorMsg}</Text>
          </View>
        )}

        {loading && (
          <ActivityIndicator color={colors.green} style={{ marginVertical: 28 }} />
        )}

        {!loading && (
          <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
            {tab === 'active' && (
              <>
                {activeJobs.length === 0 ? (
                  <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                    <Text style={{ fontSize: 36 }}>🔧</Text>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                      No jobs in progress
                    </Text>
                    <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                      {upcomingJobs.length > 0
                        ? `You have ${upcomingJobs.length} upcoming booking${upcomingJobs.length === 1 ? '' : 's'}. Open Upcoming to confirm and start work.`
                        : 'Once a customer accepts your quote and you start the job, it will appear here.'}
                    </Muted>
                    {upcomingJobs.length > 0 && (
                      <Btn title="View Upcoming bookings" small style={{ marginTop: 14 }} onPress={() => setTab('upcoming')} />
                    )}
                  </View>
                ) : (
                  activeJobs.map(job => {
                    const stepNum = artisanTimelineStep(job.status);
                    const pct = job.status === 'COMPLETION_SUBMITTED' ? '85%' : '68%';
                    const isBusy = busyJobId === job.id;
                    const uploads = completionUploads[job.id] ?? [];
                    const isChangeOpen = changeOpenFor === job.id;

                    return (
                      <View key={job.id} style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, marginBottom: 14, ...shadow }}>
                        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Badge
                            text={
                              job.status === 'IN_PROGRESS'
                                ? '● IN PROGRESS'
                                : job.status === 'COMPLETION_SUBMITTED'
                                ? '⏳ COMPLETION SUBMITTED'
                                : job.status === 'DISPUTED'
                                ? '⚖️ DISPUTED'
                                : job.status
                            }
                            color={
                              job.status === 'DISPUTED'
                                ? colors.danger
                                : job.status === 'IN_PROGRESS'
                                ? colors.green
                                : colors.blue
                            }
                          />
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 17 }}>
                            {formatKobo(job.agreedTotalKobo)}
                          </Text>
                        </Row>

                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 18, marginTop: 10 }}>
                          {job.request.title}
                        </Text>
                        <Muted>
                          {job.request.category.name.split('&')[0].trim()} · Net payout est.{' '}
                          {formatKobo(job.artisanNetKobo)}
                        </Muted>

                        {/* Progress bar */}
                        <View style={{ marginTop: 14 }}>
                          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                            <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12 }}>
                              {job.status === 'DISPUTED'
                                ? 'Flagged for Handygo operations review'
                                : job.status === 'IN_PROGRESS'
                                ? 'Work underway'
                                : 'Waiting for customer confirmation'}
                            </Text>
                            <Text style={{ color: job.status === 'DISPUTED' ? colors.danger : colors.green, fontWeight: '800', fontSize: 12 }}>{pct}</Text>
                          </Row>
                          <View style={{ height: 7, borderRadius: 4, backgroundColor: '#E5E7EB' }}>
                            <View style={{ width: pct as any, height: 7, borderRadius: 4, backgroundColor: job.status === 'DISPUTED' ? colors.danger : colors.green }} />
                          </View>
                        </View>

                        {/* Customer + UNLOCKED exact service address */}
                        <View style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, marginTop: 14 }}>
                          <Row style={{ justifyContent: 'space-between' }}>
                            <Row style={{ flex: 1 }}>
                              <Avatar
                                initials={initialsFromName(job.customer.fullName)}
                                photoUrl={job.customer.photoUrl}
                                size={38}
                              />
                              <View style={{ marginLeft: 10, flex: 1 }}>
                                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14 }}>
                                  {job.customer.fullName}
                                </Text>
                                <Text style={{ color: colors.muted, fontSize: 12 }}>
                                  Customer{job.customer.contactVerified ? ' · Verified' : ''}
                                </Text>
                              </View>
                            </Row>
                            <TouchableOpacity
                              onPress={() =>
                                nav.push('chat', {
                                  jobId: job.id,
                                  who: job.customer.fullName,
                                })
                              }
                              style={{ backgroundColor: '#EEF2FF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}
                            >
                              <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12 }}>💬 Chat</Text>
                            </TouchableOpacity>
                          </Row>
                          <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' }}>
                            {job.serviceAddress.addressMasked || !job.serviceAddress.addressLine ? (
                              <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>
                                🔒 Exact service address hidden ({job.serviceAddress.area.name})
                              </Text>
                            ) : (
                              <>
                                <Text style={{ color: colors.navy, fontSize: 12.5, fontWeight: '700' }}>
                                  📍 {job.serviceAddress.addressLine} ({job.serviceAddress.area.name})
                                </Text>
                                <Text style={{ color: colors.greenDark, fontSize: 11, fontWeight: '600', marginTop: 2 }}>
                                  ✓ Exact service address unlocked after quote selection
                                </Text>
                              </>
                            )}
                          </View>
                        </View>

                        {/* Superseded completion notice (if approved ChangeOrder returned job to IN_PROGRESS) */}
                        {job.status === 'IN_PROGRESS' &&
                          (job.completions ?? []).some(c => Boolean(c.supersededAt)) && (
                            <View style={{ marginTop: 12, backgroundColor: '#EFF6FF', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#BFDBFE' }}>
                              <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12 }}>
                                🔄 Scope updated via Change Order — please submit fresh completion evidence once the updated work is done.
                              </Text>
                            </View>
                          )}

                        {/* Existing Change Orders on this job */}
                        {job.changeOrders.length > 0 && (
                          <View style={{ marginTop: 12 }}>
                            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 12.5, marginBottom: 6 }}>
                              Change orders ({job.changeOrders.length})
                            </Text>
                            {job.changeOrders.map(co => {
                              const formattedDelta = formatSignedDeltaKobo(co.deltaKobo);
                              const canRespond =
                                co.status === 'PENDING' && co.proposedById !== session.id;
                              return (
                                <View
                                  key={co.id}
                                  style={{ backgroundColor: '#FFFBEB', borderRadius: 12, padding: 10, marginBottom: 6, borderWidth: 1, borderColor: '#FDE68A' }}
                                >
                                  <Row style={{ justifyContent: 'space-between' }}>
                                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13 }}>
                                      {formattedDelta}
                                    </Text>
                                    <Badge
                                      text={co.status}
                                      color={
                                        co.status === 'APPROVED'
                                          ? colors.greenDark
                                          : co.status === 'REJECTED'
                                          ? colors.danger
                                          : colors.warn
                                      }
                                    />
                                  </Row>
                                  <Text style={{ color: colors.navy, fontSize: 12, marginTop: 3 }}>
                                    {co.description}
                                  </Text>
                                  {canRespond && (
                                    <Row style={{ marginTop: 8 }}>
                                      <Btn
                                        title="Reject"
                                        kind="outline"
                                        small
                                        style={{ flex: 1, marginRight: 8 }}
                                        onPress={() => handleRespondChangeOrder(job.id, co.id, 'REJECT')}
                                      />
                                      <Btn
                                        title="Approve"
                                        small
                                        style={{ flex: 1.2 }}
                                        onPress={() => handleRespondChangeOrder(job.id, co.id, 'APPROVE')}
                                      />
                                    </Row>
                                  )}
                                </View>
                              );
                            })}
                          </View>
                        )}

                        {/* Timeline */}
                        <View style={{ marginTop: 16 }}>
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5, marginBottom: 10 }}>
                            Job timeline
                          </Text>
                          <Timeline
                            steps={[
                              'Quote selected',
                              'Appointment confirmed',
                              'Scheduled',
                              'In progress',
                              'Completion submitted',
                              'Customer confirmed & settled',
                            ]}
                            current={stepNum}
                          />
                        </View>

                        {/* Completion submission controls (IN_PROGRESS only) */}
                        {job.status === 'IN_PROGRESS' ? (
                          <View style={{ marginTop: 14, backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12 }}>
                            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13, marginBottom: 6 }}>
                              Submit completion & proof photos
                            </Text>
                            <TextInput
                              value={completionNotes[job.id] ?? ''}
                              onChangeText={v =>
                                setCompletionNotes(prev => ({ ...prev, [job.id]: v }))
                              }
                              placeholder="Summary of completed work (e.g. replaced hinges, aligned doors & cleaned up)"
                              placeholderTextColor="#94A3B8"
                              multiline
                              style={{
                                backgroundColor: '#fff',
                                borderRadius: 10,
                                borderWidth: 1,
                                borderColor: colors.border,
                                padding: 10,
                                color: colors.navy,
                                fontSize: 12.5,
                                marginBottom: 8,
                              }}
                            />
                            <Row style={{ flexWrap: 'wrap', marginBottom: 10 }}>
                              {uploads.map((p, idx) => (
                                <TouchableOpacity
                                  key={p.id}
                                  onPress={() =>
                                    setCompletionUploads(prev => ({
                                      ...prev,
                                      [job.id]: (prev[job.id] ?? []).filter((_, i) => i !== idx),
                                    }))
                                  }
                                  style={{ width: 62, height: 62, borderRadius: 12, overflow: 'hidden', marginRight: 8, marginBottom: 6, backgroundColor: '#EEF2FF' }}
                                >
                                  <Image
                                    source={{ uri: resolveMediaUrl(p.previewUrl) || p.previewUrl }}
                                    style={{ width: '100%', height: '100%' }}
                                  />
                                </TouchableOpacity>
                              ))}
                              <TouchableOpacity
                                disabled={uploadingFor === job.id}
                                onPress={() => handleAddCompletionPhoto(job.id)}
                                style={{
                                  height: 62,
                                  paddingHorizontal: 12,
                                  borderRadius: 12,
                                  borderWidth: 1.5,
                                  borderStyle: 'dashed',
                                  borderColor: colors.blue,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 11.5 }}>
                                  {uploadingFor === job.id ? 'Uploading…' : '📷 + Add photo'}
                                </Text>
                              </TouchableOpacity>
                            </Row>
                            <Btn
                              title={isBusy ? 'Submitting completion…' : '✓ Submit completion & photos'}
                              onPress={() => handleSubmitCompletion(job)}
                            />
                          </View>
                        ) : job.status === 'COMPLETION_SUBMITTED' ? (
                          <View style={{ marginTop: 14, backgroundColor: '#EEF2FF', borderRadius: 14, padding: 12 }}>
                            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13 }}>
                              ⏳ Awaiting customer confirmation
                            </Text>
                            {job.completionNote ? (
                              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                                Note sent: "{job.completionNote}"
                              </Text>
                            ) : null}
                            {job.completionMedia.length > 0 && (
                              <Row style={{ flexWrap: 'wrap', marginTop: 8 }}>
                                {job.completionMedia.map(m => (
                                  <View
                                    key={m.mediaAssetId}
                                    style={{ width: 64, height: 64, borderRadius: 12, overflow: 'hidden', marginRight: 8, backgroundColor: '#fff' }}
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
                        ) : null}

                        {/* Live Dispute case card on this job */}
                        {(job.disputes ?? []).length > 0 && (
                          <View style={{ marginTop: 14, backgroundColor: '#FEF2F2', borderRadius: 14, padding: 12, borderWidth: 1.5, borderColor: '#FECACA' }}>
                            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13.5, marginBottom: 8 }}>
                              ⚖️ Dispute Case ({job.disputes!.length})
                            </Text>
                            {job.disputes!.map(d => {
                              const canRespond =
                                d.openedById !== session.id &&
                                !d.respondedAt &&
                                (d.status === 'OPEN' || d.status === 'UNDER_REVIEW');
                              return (
                                <View
                                  key={d.id}
                                  style={{ backgroundColor: '#fff', borderRadius: 12, padding: 11, marginBottom: 6, borderWidth: 1, borderColor: '#FEE2E2' }}
                                >
                                  <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13, flex: 1, marginRight: 6 }}>
                                      {d.reason}
                                    </Text>
                                    <Badge
                                      text={d.status.replace(/_/g, ' ')}
                                      color={
                                        d.status === 'RESOLVED'
                                          ? colors.greenDark
                                          : d.status === 'UNDER_REVIEW'
                                          ? colors.warn
                                          : colors.danger
                                      }
                                    />
                                  </Row>
                                  <Text style={{ color: colors.navy, fontSize: 12, lineHeight: 17, marginTop: 5 }}>
                                    {d.description}
                                  </Text>
                                  {d.responseText ? (
                                    <View style={{ marginTop: 8, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                                      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 10.5 }}>
                                        YOUR SUBMITTED RESPONSE
                                      </Text>
                                      <Text style={{ color: colors.navy, fontSize: 12, marginTop: 2 }}>
                                        "{d.responseText}"
                                      </Text>
                                    </View>
                                  ) : null}
                                  {d.outcome ? (
                                    <View style={{ marginTop: 8, backgroundColor: '#F0FDF4', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#BBF7D0' }}>
                                      <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 10.5 }}>
                                        ADMIN RESOLUTION
                                      </Text>
                                      <Text style={{ color: colors.navy, fontSize: 12, marginTop: 2 }}>
                                        {d.outcome}
                                      </Text>
                                    </View>
                                  ) : null}
                                  {canRespond && (
                                    <View style={{ marginTop: 10 }}>
                                      <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 11.5, marginBottom: 4 }}>
                                        Submit your response for admin review
                                      </Text>
                                      <TextInput
                                        value={disputeReplyDrafts[d.id] ?? ''}
                                        onChangeText={v =>
                                          setDisputeReplyDrafts(prev => ({ ...prev, [d.id]: v }))
                                        }
                                        placeholder="Share your side & resolution offer (min 5 chars)…"
                                        placeholderTextColor="#94A3B8"
                                        multiline
                                        style={{
                                          backgroundColor: '#F8FAFC',
                                          borderRadius: 10,
                                          borderWidth: 1,
                                          borderColor: colors.border,
                                          padding: 9,
                                          color: colors.navy,
                                          fontSize: 12,
                                          marginBottom: 8,
                                        }}
                                      />
                                      <Btn
                                        title={
                                          busyJobId === d.id
                                            ? 'Submitting response…'
                                            : 'Submit dispute response'
                                        }
                                        small
                                        onPress={() => handleRespondDispute(job.id, d.id)}
                                      />
                                    </View>
                                  )}
                                </View>
                              );
                            })}
                          </View>
                        )}

                        {/* Scope / price change order form (IN_PROGRESS only) */}
                        {job.status === 'IN_PROGRESS' && (
                          <>
                            <TouchableOpacity
                              onPress={() => setChangeOpenFor(isChangeOpen ? null : job.id)}
                              style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', alignItems: 'center' }}
                            >
                              <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 13 }}>
                                {isChangeOpen ? 'Hide scope change form ▲' : 'Need extra work? Request a change order ▾'}
                              </Text>
                            </TouchableOpacity>

                            {isChangeOpen && (
                              <View style={{ marginTop: 12, backgroundColor: '#FFFBEB', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#FDE68A' }}>
                                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13 }}>
                                  Propose scope / price change order
                                </Text>
                                <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 2 }}>
                                  Accepted prices are locked. The customer must approve any additions before the agreed total updates.
                                </Text>

                                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.navy, marginTop: 8, marginBottom: 4 }}>
                                  Price adjustment (₦, e.g. 8000 or -2000)
                                </Text>
                                <TextInput
                                  value={changeDeltaNaira}
                                  onChangeText={setChangeDeltaNaira}
                                  keyboardType="numbers-and-punctuation"
                                  style={{ backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 9, color: colors.navy, fontWeight: '800', fontSize: 13 }}
                                />

                                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.navy, marginTop: 8, marginBottom: 4 }}>
                                  Extra work description
                                </Text>
                                <TextInput
                                  value={changeDesc}
                                  onChangeText={setChangeDesc}
                                  placeholder="e.g. Replace water-damaged wardrobe back panel"
                                  placeholderTextColor="#94A3B8"
                                  multiline
                                  style={{ backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 9, color: colors.navy, fontSize: 12.5 }}
                                />

                                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.navy, marginTop: 8, marginBottom: 4 }}>
                                  Reason (optional)
                                </Text>
                                <TextInput
                                  value={changeReason}
                                  onChangeText={setChangeReason}
                                  placeholder="e.g. Discovered after removing loose door"
                                  placeholderTextColor="#94A3B8"
                                  style={{ backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 9, color: colors.navy, fontSize: 12.5 }}
                                />

                                <TouchableOpacity
                                  disabled={isBusy}
                                  onPress={() => handleProposeChangeOrder(job)}
                                  style={{ backgroundColor: colors.navy, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 10 }}
                                >
                                  <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>
                                    {isBusy ? 'Sending…' : 'Send change order'}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </>
                        )}

                        {/* Open dispute accordion for artisan (IN_PROGRESS / COMPLETION_SUBMITTED without open dispute) */}
                        {['IN_PROGRESS', 'COMPLETION_SUBMITTED'].includes(job.status) &&
                          !(job.disputes ?? []).some(
                            d => d.status === 'OPEN' || d.status === 'UNDER_REVIEW',
                          ) && (
                            <>
                              <TouchableOpacity
                                onPress={() =>
                                  setDisputeOpenFor(disputeOpenFor === job.id ? null : job.id)
                                }
                                style={{ marginTop: 10, alignItems: 'center', paddingVertical: 6 }}
                              >
                                <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12.5 }}>
                                  {disputeOpenFor === job.id ? 'Hide dispute form ▲' : '⚖️ Report an issue / open dispute'}
                                </Text>
                              </TouchableOpacity>
                              {disputeOpenFor === job.id && (
                                <View style={{ marginTop: 8, backgroundColor: '#FEF2F2', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#FECACA' }}>
                                  <Row style={{ flexWrap: 'wrap', marginBottom: 8 }}>
                                    {[
                                      'Customer unavailable / access issue',
                                      'Scope disagreement',
                                      'Safety concern',
                                    ].map(r => (
                                      <View key={r} style={{ marginBottom: 6 }}>
                                        <Chip
                                          label={r}
                                          active={disputeReason === r}
                                          onPress={() => setDisputeReason(r)}
                                        />
                                      </View>
                                    ))}
                                  </Row>
                                  <TextInput
                                    value={disputeDesc}
                                    onChangeText={setDisputeDesc}
                                    placeholder="Describe what happened (min 10 characters)…"
                                    placeholderTextColor="#94A3B8"
                                    multiline
                                    style={{
                                      backgroundColor: '#fff',
                                      borderRadius: 10,
                                      borderWidth: 1,
                                      borderColor: '#FECACA',
                                      padding: 9,
                                      color: colors.navy,
                                      fontSize: 12,
                                      marginBottom: 8,
                                    }}
                                  />
                                  <Btn
                                    title={
                                      busyJobId === `dispute_${job.id}`
                                        ? 'Submitting dispute…'
                                        : 'Submit dispute'
                                    }
                                    kind="danger"
                                    small
                                    onPress={() => handleOpenArtisanDispute(job)}
                                  />
                                </View>
                              )}
                            </>
                          )}
                      </View>
                    );
                  })
                )}
              </>
            )}

            {tab === 'upcoming' && (
              <>
                {upcomingJobs.length === 0 ? (
                  <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                    <Text style={{ fontSize: 34 }}>📅</Text>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                      No upcoming bookings
                    </Text>
                    <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                      Accepted quotes awaiting your appointment confirmation or start will appear here.
                    </Muted>
                  </View>
                ) : (
                  upcomingJobs.map(job => {
                    const needsConfirm = job.status === 'AWAITING_ARTISAN_CONFIRMATION';
                    const isBusy = busyJobId === job.id;
                    return (
                      <View key={job.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Badge
                            text={needsConfirm ? '⏳ CONFIRM SLOT' : '📅 SCHEDULED'}
                            color={needsConfirm ? colors.warn : colors.blue}
                          />
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>
                            {formatKobo(job.agreedTotalKobo)}
                          </Text>
                        </Row>

                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                          {job.request.title}
                        </Text>
                        <Muted>
                          {job.request.category.name.split('&')[0].trim()} · Net payout est.{' '}
                          {formatKobo(job.artisanNetKobo)}
                        </Muted>

                        {/* Unlocked exact service address */}
                        <View style={{ backgroundColor: '#F0FDF4', borderRadius: 12, padding: 10, marginTop: 10 }}>
                          <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12.5 }}>
                            📍 {job.serviceAddress.addressLine} ({job.serviceAddress.area.name})
                          </Text>
                          <Text style={{ color: colors.greenDark, fontSize: 11, fontWeight: '600', marginTop: 2 }}>
                            🔓 Exact address unlocked — customer selected your quote
                          </Text>
                        </View>

                        <Row style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                          <Row style={{ flex: 1, marginRight: 8 }}>
                            <Avatar
                              initials={initialsFromName(job.customer.fullName)}
                              photoUrl={job.customer.photoUrl}
                              size={32}
                            />
                            <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 13, marginLeft: 8 }} numberOfLines={1}>
                              {job.customer.fullName}
                            </Text>
                          </Row>
                          <Row>
                            {needsConfirm ? (
                              <>
                                <TouchableOpacity
                                  disabled={isBusy}
                                  onPress={() => handleDeclineSlot(job)}
                                  style={{ backgroundColor: '#FEF2F2', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, marginRight: 6 }}
                                >
                                  <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12 }}>Decline</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  disabled={isBusy}
                                  onPress={() => handleConfirmSlot(job)}
                                  style={{ backgroundColor: colors.green, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 }}
                                >
                                  <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>
                                    {isBusy ? 'Saving…' : '✓ Confirm'}
                                  </Text>
                                </TouchableOpacity>
                              </>
                            ) : (
                              <TouchableOpacity
                                disabled={isBusy}
                                onPress={() => handleStartJob(job)}
                                style={{ backgroundColor: colors.navy, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 }}
                              >
                                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>
                                  {isBusy ? 'Starting…' : '▶ Start job'}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </Row>
                        </Row>
                      </View>
                    );
                  })
                )}
              </>
            )}

            {tab === 'completed' && (
              <>
                {doneJobs.length === 0 ? (
                  <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', ...shadow }}>
                    <Text style={{ fontSize: 34 }}>🏆</Text>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                      No completed jobs yet
                    </Text>
                    <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                      Completed jobs confirmed by customers will appear here with your net payout breakdown.
                    </Muted>
                  </View>
                ) : (
                  doneJobs.map(job => {
                    const isComplete =
                      job.status === 'COMPLETED' ||
                      job.status === 'CLOSED' ||
                      job.status === 'CONFIRMED_COMPLETE';
                    return (
                      <View key={job.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
                        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Badge
                            text={isComplete ? '✓ COMPLETED' : job.status}
                            color={isComplete ? colors.greenDark : colors.muted}
                          />
                          <Text style={{ color: colors.muted, fontSize: 11.5 }}>
                            {timeAgo(job.completedAt || job.updatedAt)}
                          </Text>
                        </Row>
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5, marginTop: 8 }}>
                          {job.request.title}
                        </Text>
                        <Muted>
                          {job.customer.fullName} · {job.serviceAddress.area.name}
                        </Muted>
                        {job.completionNote ? (
                          <Text style={{ color: colors.muted, fontSize: 12, fontStyle: 'italic', marginTop: 6 }}>
                            "{job.completionNote}"
                          </Text>
                        ) : null}
                        <Row style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                          <Text style={{ color: colors.muted, fontSize: 12 }}>
                            Gross {formatKobo(job.agreedTotalKobo)} · 10% fee
                          </Text>
                          <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 14 }}>
                            Net {formatKobo(job.artisanNetKobo)}
                          </Text>
                        </Row>
                      </View>
                    );
                  })
                )}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
