import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, Switch, TouchableOpacity, TextInput } from 'react-native';
import { Nav } from './nav';
import { colors, radius } from './theme';
import { requests, naira } from './data';
import { ApiArtisanMatchingRequest, requestsApi } from './api/discovery';
import { messagesApi } from './api/messages';
import { notificationsApi } from './api/notifications';
import { profilesApi } from './api/profiles';
import {
  ApiJob,
  ApiQuote,
  computeCommissionPreviewKobo,
  formatKobo,
  jobsApi,
  parseNairaInputToKobo,
  quotesApi,
} from './api/quotes';
import { Avatar, Badge, Btn, Chip, Muted, Row } from './ui';
import { hydrateProfile, session } from './auth';
import { ArtisanRequestCard } from './jobs';

const shadow: any = {
  shadowColor: '#0B1A57',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 5 },
  elevation: 3,
  boxShadow: '0 6px 18px rgba(11,26,87,0.08)',
};

const ArtisanHero = ({
  title,
  subtitle,
  onBack,
  right,
  bottomPad = 56,
  children,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  bottomPad?: number;
  children?: React.ReactNode;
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
    <View style={{ position: 'absolute', right: -45, top: -45, width: 185, height: 185, borderRadius: 93, backgroundColor: colors.blue, opacity: 0.32 }} />
    <View style={{ position: 'absolute', left: -55, bottom: -65, width: 165, height: 165, borderRadius: 83, backgroundColor: colors.green, opacity: 0.22 }} />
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
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{title}</Text>
          {subtitle && <Text style={{ color: '#A5B4FC', fontSize: 12.5, marginTop: 2 }}>{subtitle}</Text>}
        </View>
      </Row>
      {right}
    </Row>
    {children}
  </View>
);

export function ArtisanHome({ nav }: { nav: Nav }) {
  const [on, setOn] = useState(session.artisanAvailable);
  const [savingAvail, setSavingAvail] = useState(false);
  const [availErr, setAvailErr] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState(session.artisanStatus || 'DRAFT');
  const [rejectionReason, setRejectionReason] = useState<string | null>(
    session.artisanRejectionReason,
  );
  const [areasText, setAreasText] = useState(
    session.artisanAreas.length > 0 ? session.artisanAreas.join(', ') : 'Ibadan',
  );
  const [liveLeads, setLiveLeads] = useState<ApiArtisanMatchingRequest[]>([]);
  const [quotesSentCount, setQuotesSentCount] = useState(0);
  const [activeJobsCount, setActiveJobsCount] = useState(0);
  const [unreadMsgsCount, setUnreadMsgsCount] = useState(0);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);
  const [nextActiveJob, setNextActiveJob] = useState<ApiJob | null>(null);
  const first = (session.name || 'Adebayo').split(' ')[0];
  const initials = (session.name || 'AO').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => {
    hydrateProfile().then(prof => {
      if (prof?.artisan) {
        setOn(prof.artisan.available);
        setStatusLabel(prof.artisan.status);
        setRejectionReason(prof.artisan.rejectionReason ?? null);
        if (prof.artisan.areas.length > 0) {
          setAreasText(prof.artisan.areas.map(a => a.name).join(', '));
        }
        if (prof.artisan.status === 'ACTIVE') {
          requestsApi
            .listMatching({ tab: 'new', limit: 5 })
            .then(r => setLiveLeads(r.requests))
            .catch(() => {});
          quotesApi
            .listMine()
            .then(qs =>
              setQuotesSentCount(
                qs.filter(q => q.status !== 'WITHDRAWN').length,
              ),
            )
            .catch(() => {});
          messagesApi
            .listConversations()
            .then(r => setUnreadMsgsCount(r.totalUnread))
            .catch(() => {});
          notificationsApi
            .list({ unreadOnly: true, limit: 1 })
            .then(r => setUnreadNotifsCount(r.unreadCount))
            .catch(() => {});
          jobsApi
            .listMine({ limit: 20 })
            .then(res => {
              const active = res.jobs.filter(
                j =>
                  ![
                    'COMPLETED',
                    'CLOSED',
                    'CONFIRMED_COMPLETE',
                    'CANCELLED',
                    'EXPIRED',
                    'DISPUTE_RESOLVED',
                  ].includes(j.status),
              );
              setActiveJobsCount(active.length);
              setNextActiveJob(active[0] ?? null);
            })
            .catch(() => {});
        }
      }
    });
  }, []);

  const isApproved = statusLabel === 'ACTIVE';

  const toggleAvailability = async (nextVal: boolean) => {
    setAvailErr(null);
    if (nextVal && !isApproved) {
      setAvailErr('Your profile must be approved by an admin before going available.');
      return;
    }
    setOn(nextVal);
    setSavingAvail(true);
    try {
      const updated = await profilesApi.updateAvailability({ available: nextVal });
      session.artisanAvailable = updated.available;
      setOn(updated.available);
      setStatusLabel(updated.status);
    } catch (e: any) {
      setOn(!nextVal);
      setAvailErr(e?.message || 'Could not update availability');
    } finally {
      setSavingAvail(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ArtisanHero
        title={`${first} 👋`}
        subtitle={areasText}
        bottomPad={16}
        right={
          <Row>
            <TouchableOpacity
              onPress={() => nav.push('messages')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.14)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 8,
              }}
            >
              <Text style={{ fontSize: 17 }}>💬</Text>
              {unreadMsgsCount > 0 && (
                <View style={{ position: 'absolute', top: 5, right: 6, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: colors.navy }}>
                  <Text style={{ color: '#fff', fontSize: 9.5, fontWeight: '800' }}>
                    {unreadMsgsCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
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
              {unreadNotifsCount > 0 && (
                <View style={{ position: 'absolute', top: 5, right: 6, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: colors.navy }}>
                  <Text style={{ color: '#fff', fontSize: 9.5, fontWeight: '800' }}>
                    {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <Avatar initials={initials} photoUrl={session.photoUrl} size={40} />
          </Row>
        }
      >
        <Row style={{ marginTop: 12 }}>
          <View
            style={{
              backgroundColor: statusLabel === 'ACTIVE' ? 'rgba(29,185,84,0.22)' : 'rgba(245,158,11,0.25)',
              borderWidth: 1,
              borderColor: statusLabel === 'ACTIVE' ? 'rgba(29,185,84,0.55)' : 'rgba(245,158,11,0.7)',
              borderRadius: 20,
              paddingHorizontal: 11,
              paddingVertical: 5,
              marginRight: 8,
            }}
          >
            <Text style={{ color: statusLabel === 'ACTIVE' ? '#86EFAC' : '#FDE68A', fontSize: 11.5, fontWeight: '800' }}>
              {statusLabel === 'ACTIVE' ? '✓ Profile active' : `⏳ ${statusLabel.replace(/_/g, ' ')}`}
            </Text>
          </View>
          <View style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5 }}>
            <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>★ 4.8 (42 reviews)</Text>
          </View>
        </Row>
      </ArtisanHero>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Rejection notice banner */}
        {statusLabel === 'REJECTED' && (
          <View style={{ marginHorizontal: 20, marginBottom: 12, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FCA5A5', borderRadius: 18, padding: 14 }}>
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13 }}>
              ⚠ Profile changes requested
            </Text>
            {rejectionReason && (
              <Text style={{ color: '#991B1B', fontSize: 12.5, marginTop: 4 }}>
                {rejectionReason}
              </Text>
            )}
            <Btn
              title="Edit & resubmit profile"
              small
              style={{ marginTop: 10 }}
              onPress={() => nav.push('artisanOnboard')}
            />
          </View>
        )}

        {/* Availability card */}
        <View style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, padding: 15, ...shadow }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row style={{ flex: 1 }}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: on && isApproved ? '#DCFCE7' : '#FEF3C7', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Text style={{ fontSize: 20 }}>{on && isApproved ? '🟢' : isApproved ? '⏸️' : '🔒'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>
                  {!isApproved
                    ? 'Awaiting approval'
                    : on
                    ? "You're open for jobs"
                    : 'Availability paused'}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>
                  {savingAvail
                    ? 'Saving availability…'
                    : !isApproved
                    ? 'Available toggle unlocks after admin approval'
                    : on
                    ? 'Receiving matching Ibadan requests'
                    : 'Paused — hidden from new searches'}
                </Text>
              </View>
            </Row>
            <Switch
              value={on && isApproved}
              disabled={savingAvail || !isApproved}
              onValueChange={toggleAvailability}
              trackColor={{ true: colors.green, false: '#D1D5DB' }}
            />
          </Row>
          {availErr && (
            <Text style={{ color: colors.danger, fontSize: 11.5, fontWeight: '700', marginTop: 8 }}>
              ⚠ {availErr}
            </Text>
          )}
        </View>

        {/* 3-col metrics */}
        <Row style={{ marginTop: 14, marginHorizontal: 20 }}>
          {[
            [String(liveLeads.length), 'New leads', colors.green],
            [String(quotesSentCount), 'Quotes sent', colors.blue],
            [String(activeJobsCount), 'Active job', colors.purple],
          ].map(([v, l, c], i) => (
            <View
              key={l}
              style={{
                flex: 1,
                backgroundColor: '#fff',
                borderRadius: 18,
                paddingVertical: 14,
                alignItems: 'center',
                marginLeft: i ? 8 : 0,
                ...shadow,
              }}
            >
              <Text style={{ color: c, fontSize: 22, fontWeight: '800' }}>{v}</Text>
              <Text style={{ color: colors.muted, fontSize: 11.5, fontWeight: '600', marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </Row>

        {/* Monthly earnings card */}
        <View
          style={{
            marginHorizontal: 20,
            marginTop: 16,
            borderRadius: 22,
            backgroundColor: colors.navy,
            padding: 18,
            overflow: 'hidden',
            ...shadow,
          }}
        >
          <View style={{ position: 'absolute', right: -30, top: -30, width: 130, height: 130, borderRadius: 65, backgroundColor: colors.green, opacity: 0.2 }} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: '#A5B4FC', fontSize: 12.5, fontWeight: '700' }}>THIS MONTH'S EARNINGS</Text>
            <View style={{ backgroundColor: 'rgba(29,185,84,0.22)', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text style={{ color: '#86EFAC', fontWeight: '800', fontSize: 11 }}>+18% vs Nov</Text>
            </View>
          </Row>
          <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 6 }}>{naira(162000)}</Text>
          <Row style={{ justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' }}>
            <View>
              <Text style={{ color: '#94A3B8', fontSize: 11 }}>Pending payout</Text>
              <Text style={{ color: '#86EFAC', fontWeight: '800', fontSize: 14, marginTop: 2 }}>{naira(40500)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: '#94A3B8', fontSize: 11 }}>Completed jobs</Text>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14, marginTop: 2 }}>6 this month</Text>
            </View>
          </Row>
        </View>

        {/* Live active/upcoming job banner */}
        {nextActiveJob && (
          <View style={{ marginHorizontal: 20, marginTop: 16, backgroundColor: '#EEF2FF', borderRadius: 18, padding: 14 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 11.5 }}>
                  {nextActiveJob.status.replace(/_/g, ' ')}
                </Text>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginTop: 2 }}>
                  {nextActiveJob.request.title}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  {nextActiveJob.customer.fullName} · {nextActiveJob.serviceAddress.addressLine}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  nav.push('chat', {
                    jobId: nextActiveJob.id,
                    who: nextActiveJob.customer.fullName,
                  })
                }
                style={{ backgroundColor: colors.navy, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}
              >
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>💬 Chat</Text>
              </TouchableOpacity>
            </Row>
          </View>
        )}

        {/* New matching requests (live from GET /api/v1/requests/matching) */}
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 22, marginBottom: 12 }}>
          <Text style={{ color: colors.navy, fontSize: 18, fontWeight: '800' }}>New requests near you</Text>
          <Badge text={`${liveLeads.length} matching`} color={colors.green} />
        </Row>
        <View style={{ paddingHorizontal: 20 }}>
          {!isApproved ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 16, ...shadow }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14 }}>
                🔒 Requests inbox unlocks after approval
              </Text>
              <Muted style={{ marginTop: 4 }}>
                Once an admin approves your artisan profile, matching Ibadan job requests will stream here automatically.
              </Muted>
            </View>
          ) : liveLeads.length === 0 ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 16, ...shadow }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14 }}>
                No new matching requests right now
              </Text>
              <Muted style={{ marginTop: 4 }}>
                Stay available to receive matching customer leads in {areasText}.
              </Muted>
            </View>
          ) : (
            liveLeads.map(r => (
              <ArtisanRequestCard
                key={r.id}
                r={r}
                nav={nav}
                onSkip={async () => {
                  await requestsApi.skip(r.id).catch(() => {});
                  setLiveLeads(prev => prev.filter(x => x.id !== r.id));
                }}
              />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

export interface QuoteFormParams {
  requestId?: string;
  id?: string;
  quoteId?: string;
  requestTitle?: string;
  areaName?: string;
  existingQuote?: ApiQuote;
}

function koboToNairaInput(kobo?: string | null): string {
  if (!kobo) return '0';
  try {
    return (BigInt(kobo) / 100n).toString();
  } catch {
    return '0';
  }
}

function daysToChip(days?: number | null): string {
  if (!days || days <= 1) return '1 day';
  if (days === 2) return '2 days';
  return '3–5 days';
}

function chipToDays(chip: string): number {
  if (chip === 'Same day' || chip === '1 day') return 1;
  if (chip === '2 days') return 2;
  return 4;
}

function chipToValidHours(chip: string): number {
  if (chip === '24 hours') return 24;
  if (chip === '5 days') return 120;
  return 48;
}

function chipToStartIso(chip: string): string {
  const now = new Date();
  const daysAhead = chip.startsWith('Tomorrow') ? 1 : chip.startsWith('In 2') ? 2 : 3;
  const hour = chip.includes('14:00') ? 14 : chip.includes('09:00') ? 9 : 10;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead, hour, 0, 0);
  return d.toISOString();
}

export function QuoteForm({ nav, params }: { nav: Nav; params?: QuoteFormParams }) {
  const existing = params?.existingQuote;
  const latest = existing?.latestVersion ?? null;
  const isRevision = Boolean(existing?.id || params?.quoteId);
  const requestId = params?.requestId || params?.id || existing?.requestId || '';
  const quoteId = existing?.id || params?.quoteId || '';

  const [labour, setLabour] = useState(
    latest?.breakdown?.labourKobo
      ? koboToNairaInput(latest.breakdown.labourKobo)
      : latest?.totalKobo
      ? koboToNairaInput(latest.totalKobo)
      : '25000',
  );
  const [materials, setMaterials] = useState(
    latest?.breakdown?.materialsKobo
      ? koboToNairaInput(latest.breakdown.materialsKobo)
      : latest
      ? '0'
      : '20000',
  );
  const [scope, setScope] = useState(
    latest?.scope ||
      'Inspect issue, supply required replacement parts, complete repair cleanly and test before handover.',
  );
  const [exclusions, setExclusions] = useState(latest?.exclusions || '');
  const [inspect, setInspect] = useState(Boolean(latest?.needsInspection));
  const [inspectFee, setInspectFee] = useState(
    latest?.inspectionFeeKobo ? koboToNairaInput(latest.inspectionFeeKobo) : '3000',
  );
  const [duration, setDuration] = useState(daysToChip(latest?.estimatedDays ?? 2));
  const [start, setStart] = useState('Tomorrow, 10:00');
  const [validity, setValidity] = useState('48 hours');
  const [revisionReason, setRevisionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const labourKobo = parseNairaInputToKobo(labour);
  const materialsKobo = parseNairaInputToKobo(materials);
  const inspKobo = inspect ? parseNairaInputToKobo(inspectFee) : 0n;
  const totalKobo = labourKobo + materialsKobo;
  const { commissionKobo, artisanNetKobo } = computeCommissionPreviewKobo(
    totalKobo,
    existing?.commissionBps ?? 1000,
  );

  const titleLine =
    params?.requestTitle || existing?.request?.title || 'Job Request Quotation';
  const areaLine = params?.areaName || existing?.request?.area?.name || 'Ibadan';
  const nextVersionLabel = isRevision
    ? `v${(existing?.currentVersion ?? 1) + 1} Revision`
    : 'v1 Draft';

  const handleSubmit = async () => {
    if (submitting) return;
    setErrorMsg(null);

    if (!isRevision && !requestId) {
      setErrorMsg('Missing job request reference. Go back and open a request first.');
      return;
    }
    if (totalKobo < 10_000n) {
      setErrorMsg('Total quote amount must be at least ₦100.');
      return;
    }
    if (scope.trim().length < 10) {
      setErrorMsg('Please describe the included scope in at least 10 characters.');
      return;
    }
    if (isRevision && revisionReason.trim().length < 3) {
      setErrorMsg('Please explain what changed (at least 3 characters) for this revision.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        totalKobo: totalKobo.toString(),
        labourKobo: labourKobo.toString(),
        materialsKobo: materialsKobo.toString(),
        materialsIncluded: materialsKobo > 0n,
        scope: scope.trim(),
        exclusions: exclusions.trim() || undefined,
        needsInspection: inspect,
        inspectionFeeKobo: inspect && inspKobo > 0n ? inspKobo.toString() : undefined,
        estimatedDays: chipToDays(duration),
        startAt: chipToStartIso(start),
        validHours: chipToValidHours(validity),
      };

      if (isRevision && quoteId) {
        await quotesApi.revise(quoteId, {
          ...payload,
          reason: revisionReason.trim(),
        });
      } else {
        await quotesApi.create(requestId, payload);
      }

      nav.reset('artisanTabs');
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not submit quotation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ArtisanHero
        title={isRevision ? 'Revise Quotation' : 'Submit Quotation'}
        subtitle={`${titleLine} · ${areaLine}`}
        onBack={nav.pop}
        bottomPad={18}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 30 }}>
        {errorMsg && (
          <View
            style={{
              marginHorizontal: 20,
              marginBottom: 12,
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FCA5A5',
              borderRadius: 16,
              padding: 13,
            }}
          >
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12.5 }}>
              ⚠ {errorMsg}
            </Text>
          </View>
        )}

        {/* Pricing card */}
        <View style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>Price breakdown</Text>
            <Badge text={nextVersionLabel} color={isRevision ? colors.purple : colors.blue} />
          </Row>

          <Row style={{ marginBottom: 12 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>Labour (₦)</Text>
              <TextInput
                value={labour}
                onChangeText={setLabour}
                keyboardType="number-pad"
                placeholder="25000"
                style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 11, color: colors.navy, fontWeight: '800', fontSize: 15 }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>Materials (₦)</Text>
              <TextInput
                value={materials}
                onChangeText={setMaterials}
                keyboardType="number-pad"
                placeholder="0"
                style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 11, color: colors.navy, fontWeight: '800', fontSize: 15 }}
              />
            </View>
          </Row>

          {/* Live commission breakdown (pure BigInt kobo preview) */}
          <View style={{ backgroundColor: '#F0FDF4', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#BBF7D0' }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 13 }}>Customer total</Text>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>{formatKobo(totalKobo)}</Text>
            </Row>
            <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Handygo commission preview (10%)</Text>
              <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 12 }}>−{formatKobo(commissionKobo)}</Text>
            </Row>
            <View style={{ height: 1, backgroundColor: '#BBF7D0', marginVertical: 8 }} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 13 }}>Estimated payout</Text>
              <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 17 }}>{formatKobo(artisanNetKobo)}</Text>
            </Row>
          </View>
        </View>

        {/* Previous version summary + required revision reason (only when revising) */}
        {isRevision && (
          <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
            {latest && (
              <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginBottom: 12 }}>
                <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>
                  PREVIOUS VERSION (v{latest.version}) — PRESERVED IN HISTORY
                </Text>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14, marginTop: 3 }}>
                  {formatKobo(latest.totalKobo)} · {latest.scope}
                </Text>
              </View>
            )}
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginBottom: 8 }}>
              Reason for revision *
            </Text>
            <TextInput
              value={revisionReason}
              onChangeText={setRevisionReason}
              placeholder="Required: explain what changed (e.g. Discounted materials)"
              placeholderTextColor="#94A3B8"
              style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 11, color: colors.navy, fontSize: 13.5 }}
            />
          </View>
        )}

        {/* Scope & conditions */}
        <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginBottom: 12 }}>Scope & exclusions</Text>

          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>What's included</Text>
          <TextInput
            value={scope}
            onChangeText={setScope}
            multiline
            placeholder="Describe exactly what you will do..."
            placeholderTextColor="#94A3B8"
            style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 11, minHeight: 74, color: colors.navy, fontSize: 13.5, marginBottom: 12 }}
          />

          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>Exclusions / assumptions</Text>
          <TextInput
            value={exclusions}
            onChangeText={setExclusions}
            placeholder="e.g. Decorative handles, extra paint tins"
            placeholderTextColor="#94A3B8"
            style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 11, color: colors.navy, fontSize: 13.5, marginBottom: 14 }}
          />

          <Row style={{ justifyContent: 'space-between', backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12 }}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 13.5 }}>On-site inspection needed?</Text>
              <Text style={{ color: colors.muted, fontSize: 11.5 }}>Inspect before confirming final price</Text>
            </View>
            <Switch value={inspect} onValueChange={setInspect} trackColor={{ true: colors.green, false: '#D1D5DB' }} />
          </Row>
          {inspect && (
            <View style={{ marginTop: 10 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>Inspection fee (₦, optional)</Text>
              <TextInput
                value={inspectFee}
                onChangeText={setInspectFee}
                keyboardType="number-pad"
                style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 10, color: colors.navy, fontWeight: '700' }}
              />
            </View>
          )}
        </View>

        {/* Schedule & validity */}
        <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginBottom: 10 }}>Schedule & validity</Text>
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.muted, marginBottom: 6 }}>Estimated duration</Text>
          <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
            {['Same day', '1 day', '2 days', '3–5 days'].map(d => (
              <Chip key={d} label={d} active={duration === d} onPress={() => setDuration(d)} />
            ))}
          </Row>
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.muted, marginBottom: 6 }}>Earliest start</Text>
          <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
            {['Tomorrow, 10:00', 'In 2 days, 09:00', 'In 3 days, 14:00'].map(s => (
              <Chip key={s} label={s} active={start === s} onPress={() => setStart(s)} />
            ))}
          </Row>
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.muted, marginBottom: 6 }}>Quote valid for</Text>
          <Row>
            {['24 hours', '48 hours', '5 days'].map(v => (
              <Chip key={v} label={v} active={validity === v} onPress={() => setValidity(v)} />
            ))}
          </Row>
        </View>

        <View style={{ paddingHorizontal: 20, marginTop: 18 }}>
          <Btn
            title={
              submitting
                ? isRevision
                  ? 'Saving revision…'
                  : 'Sending quotation…'
                : isRevision
                ? `Save ${nextVersionLabel} · ${formatKobo(totalKobo)}`
                : `Send quotation · ${formatKobo(totalKobo)}`
            }
            style={{ opacity: submitting ? 0.65 : 1 }}
            onPress={handleSubmit}
          />
          <Muted style={{ textAlign: 'center', marginTop: 8 }}>
            You can revise your quote anytime before the customer accepts it.
          </Muted>
        </View>
      </ScrollView>
    </View>
  );
}

export function Earnings() {
  const [period, setPeriod] = useState<'This month' | 'Last 3 months' | 'All time'>('This month');
  const chartData = {
    'This month': { total: 162000, title: 'Weekly net earnings', bars: [{ label: 'W1', val: 32000, pct: 55 }, { label: 'W2', val: 48000, pct: 80 }, { label: 'W3', val: 28000, pct: 48 }, { label: 'W4', val: 54000, pct: 95 }] },
    'Last 3 months': { total: 428000, title: 'Monthly net earnings', bars: [{ label: 'Sep', val: 112000, pct: 64 }, { label: 'Oct', val: 154000, pct: 86 }, { label: 'Nov', val: 162000, pct: 95 }] },
    'All time': { total: 607500, title: 'Quarterly net earnings', bars: [{ label: 'Q1', val: 95000, pct: 42 }, { label: 'Q2', val: 142000, pct: 62 }, { label: 'Q3', val: 185000, pct: 82 }, { label: 'Q4', val: 185500, pct: 95 }] },
  }[period];
  const bars = chartData.bars;
  const tx = [
    { id: 't1', title: 'Wardrobe sliding track repair', date: '26 Nov · Ngozi E.', gross: 50000, status: 'PAID' },
    { id: 't2', title: 'Fix damaged kitchen cabinet', date: 'In progress · Tola K.', gross: 45000, status: 'PENDING' },
    { id: 't3', title: 'Floating shelf installation', date: '19 Nov · Yemi B.', gross: 28000, status: 'PAID' },
    { id: 't4', title: 'Door lock replacement', date: '10 Nov · Kehinde O.', gross: 12000, status: 'PAID' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ArtisanHero
        title="Earnings"
        subtitle="Clear breakdown of jobs, fees & payouts"
        bottomPad={18}
        right={
          <View style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}>
            <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>10% fee</Text>
          </View>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
        {/* Balance card */}
        <View style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 22, padding: 18, ...shadow }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>AVAILABLE TO WITHDRAW</Text>
              <Text style={{ color: colors.navy, fontSize: 32, fontWeight: '800', marginTop: 4 }}>{naira(121500)}</Text>
            </View>
            <View style={{ backgroundColor: '#DCFCE7', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9 }}>
              <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 12 }}>Withdraw</Text>
              <Text style={{ color: colors.muted, fontSize: 9.5, textAlign: 'center' }}>Soon</Text>
            </View>
          </Row>

          <Row style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
            {[
              ['Pending', naira(40500), colors.warn],
              ['Processing', naira(0), colors.blue],
              ['Total paid', naira(486000), colors.greenDark],
            ].map(([l, v, c], i) => (
              <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: '#EEF2F7' }}>
                <Text style={{ color: colors.muted, fontSize: 11 }}>{l}</Text>
                <Text style={{ color: c, fontWeight: '800', fontSize: 14.5, marginTop: 3 }}>{v}</Text>
              </View>
            ))}
          </Row>
        </View>

        {/* Period chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 }}>
          {(['This month', 'Last 3 months', 'All time'] as const).map(p => (
            <Chip key={p} label={p} active={period === p} onPress={() => setPeriod(p)} />
          ))}
        </ScrollView>

        {/* Weekly earnings mini chart */}
        <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 14 }}>
            <View>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>{chartData.title}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>After 10% platform commission</Text>
            </View>
            <Text style={{ color: colors.green, fontWeight: '800', fontSize: 15 }}>{naira(chartData.total)}</Text>
          </Row>
          <Row style={{ height: 110, alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 8 }}>
            {bars.map((b, idx) => (
              <View key={b.label} style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: colors.muted, fontSize: 10, fontWeight: '700', marginBottom: 4 }}>₦{Math.round(b.val / 1000)}k</Text>
                <View style={{ width: 32, height: (b.pct / 100) * 74, borderRadius: 10, backgroundColor: idx === bars.length - 1 ? colors.green : '#DBEAFE' }} />
                <Text style={{ color: colors.navy, fontSize: 11.5, fontWeight: '700', marginTop: 6 }}>{b.label}</Text>
              </View>
            ))}
          </Row>
        </View>

        {/* Ledger */}
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 20, marginBottom: 10 }}>
          <Text style={{ color: colors.navy, fontSize: 17, fontWeight: '800' }}>Recent ledger</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>4 entries</Text>
        </Row>

        <View style={{ paddingHorizontal: 20 }}>
          {tx.map(item => {
            const fee = Math.round(item.gross * 0.1);
            const net = item.gross - fee;
            const paid = item.status === 'PAID';
            return (
              <View key={item.id} style={{ backgroundColor: '#fff', borderRadius: 18, padding: 15, marginBottom: 12, ...shadow }}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14.5 }}>{item.title}</Text>
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{item.date}</Text>
                  </View>
                  <Badge text={item.status} color={paid ? colors.greenDark : colors.warn} />
                </Row>
                <Row style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9', justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>Gross {naira(item.gross)} · Fee −{naira(fee)}</Text>
                  <Text style={{ color: paid ? colors.greenDark : colors.navy, fontWeight: '800', fontSize: 15 }}>+{naira(net)}</Text>
                </Row>
              </View>
            );
          })}
          <View style={{ backgroundColor: '#EEF2FF', borderRadius: 14, padding: 12, marginTop: 4 }}>
            <Text style={{ color: colors.navy, fontSize: 12 }}>
              ℹ️ Demo figures shown. Live payouts and bank reconciliation will connect when the payment provider is configured.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
