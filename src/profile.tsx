import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Switch, TextInput } from 'react-native';
import { Nav } from './nav';
import { colors } from './theme';
import { pickAndUploadImage } from './api/media';
import { ApiJobDispute, ApiSafetyReport, disputesApi } from './api/disputes';
import { notificationsApi } from './api/notifications';
import { ApiServiceArea, profilesApi, taxonomyApi } from './api/profiles';
import { Avatar, Badge, Btn, Chip, Row } from './ui';
import { hydrateProfile, logoutSession, session, syncProfile } from './auth';

const shadow: any = { boxShadow: '0 6px 18px rgba(11,26,87,0.07)', elevation: 2 };

type Item = {
  icon: string;
  bg: string;
  label: string;
  sub?: string;
  tag?: string;
  toggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (val: boolean) => void;
  onPress?: () => void;
};

const Group = ({ title, items }: { title: string; items: Item[] }) => {
  const [on, setOn] = useState<Record<string, boolean>>({ 'Push notifications': true });
  return (
    <View style={{ marginTop: 20, paddingHorizontal: 20 }}>
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '800', letterSpacing: 0.8, marginBottom: 8 }}>{title.toUpperCase()}</Text>
      <View style={{ backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden', ...shadow }}>
        {items.map((it, i) => (
          <TouchableOpacity
            key={it.label}
            activeOpacity={it.toggle ? 1 : 0.7}
            onPress={it.toggle ? undefined : it.onPress}
            style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: '#F1F5F9' }}
          >
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: it.bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ fontSize: 18 }}>{it.icon}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 14.5 }}>{it.label}</Text>
              {it.sub && <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>{it.sub}</Text>}
            </View>
            {it.tag && <View style={{ marginRight: 8 }}><Badge text={it.tag} color={it.tag === 'ACTIVE' || it.tag === 'Verified' ? colors.green : colors.warn} /></View>}
            {it.toggle
              ? <Switch
                  value={it.toggleValue !== undefined ? it.toggleValue : !!on[it.label]}
                  onValueChange={v => {
                    if (it.onToggle) it.onToggle(v);
                    else setOn({ ...on, [it.label]: v });
                  }}
                  trackColor={{ true: colors.green, false: '#D1D5DB' }}
                />
              : <Text style={{ color: '#9CA3AF', fontSize: 20 }}>›</Text>}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export function ProfileScreen({ nav, role }: { nav: Nav; role: 'customer' | 'artisan' }) {
  const isC = role === 'customer';
  const [name, setName] = useState(session.name || (isC ? 'Customer' : 'Artisan'));
  const [photoUrl, setPhotoUrl] = useState<string | null>(session.photoUrl);
  const [areaName, setAreaName] = useState<string | null>(session.preferredAreaName);
  const [areaId, setAreaId] = useState<string | null>(session.preferredAreaId);
  const [artisanStatus, setArtisanStatus] = useState<string | null>(session.artisanStatus);
  const [artisanRejectionReason, setArtisanRejectionReason] = useState<string | null>(
    session.artisanRejectionReason,
  );
  const [artisanAreas, setArtisanAreas] = useState<string[]>(session.artisanAreas);
  const [areasList, setAreasList] = useState<ApiServiceArea[]>([]);

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [draftAreaId, setDraftAreaId] = useState<string | null>(areaId);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusErr, setStatusErr] = useState<string | null>(null);

  const [safetyOpen, setSafetyOpen] = useState(false);
  const [myDisputes, setMyDisputes] = useState<ApiJobDispute[]>([]);
  const [myReports, setMyReports] = useState<ApiSafetyReport[]>([]);
  const [reportTargetType, setReportTargetType] = useState<'USER' | 'JOB' | 'MESSAGE' | 'REVIEW'>('USER');
  const [reportTargetId, setReportTargetId] = useState('');
  const [reportReason, setReportReason] = useState('Harassment / abusive behaviour');
  const [reportDesc, setReportDesc] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [reviewRemindersEnabled, setReviewRemindersEnabled] = useState(true);

  useEffect(() => {
    hydrateProfile().then(prof => {
      if (!prof) return;
      setName(prof.fullName);
      setDraftName(prof.fullName);
      setPhotoUrl(prof.photoUrl);
      setAreaName(prof.preferredArea?.name ?? null);
      setAreaId(prof.preferredArea?.id ?? null);
      setDraftAreaId(prof.preferredArea?.id ?? null);
      setArtisanStatus(prof.artisan?.status ?? null);
      setArtisanRejectionReason(prof.artisan?.rejectionReason ?? null);
      setArtisanAreas(prof.artisan?.areas.map(a => a.name) ?? []);
    });
    taxonomyApi.getServiceAreas('Ibadan').then(setAreasList).catch(() => {});
    disputesApi.listMine().then(setMyDisputes).catch(() => {});
    disputesApi.listMySafetyReports().then(setMyReports).catch(() => {});
    notificationsApi
      .getPreferences()
      .then(res => {
        setPushEnabled(res.preferences.pushEnabled);
        setReviewRemindersEnabled(res.preferences.reviewRemindersEnabled);
      })
      .catch(() => {});
  }, []);

  const handleTogglePush = async (val: boolean) => {
    setPushEnabled(val);
    try {
      await notificationsApi.updatePreferences({ pushEnabled: val });
    } catch {
      setPushEnabled(!val);
    }
  };

  const handleToggleReviewReminders = async (val: boolean) => {
    setReviewRemindersEnabled(val);
    try {
      await notificationsApi.updatePreferences({ reviewRemindersEnabled: val });
    } catch {
      setReviewRemindersEnabled(!val);
    }
  };

  const handleSubmitSafetyReport = async () => {
    if (reportBusy) return;
    if (reportTargetId.trim().length < 2) {
      setStatusErr('Enter the user, job, message, or review reference you are reporting.');
      return;
    }
    if (reportDesc.trim().length < 10) {
      setStatusErr('Please describe the safety issue in at least 10 characters.');
      return;
    }
    setReportBusy(true);
    setStatusMsg(null);
    setStatusErr(null);
    try {
      const created = await disputesApi.submitSafetyReport({
        targetType: reportTargetType,
        targetId: reportTargetId.trim(),
        reason: reportReason,
        description: reportDesc.trim(),
      });
      setMyReports(prev => [created, ...prev]);
      setReportTargetId('');
      setReportDesc('');
      setStatusMsg('✓ Safety report submitted to Handygo Trust & Safety.');
    } catch (e: any) {
      setStatusErr(e?.message || 'Could not submit safety report.');
    } finally {
      setReportBusy(false);
    }
  };

  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'HG';
  const stats = isC ? [['3', 'Jobs posted'], ['2', 'Completed'], ['4', 'Saved']] : [['4.8 ★', 'Rating'], ['57', 'Jobs done'], ['96%', 'Response']];

  const handleAvatarUpload = async () => {
    setStatusMsg(null);
    setStatusErr(null);
    setUploading(true);
    try {
      const uploaded = await pickAndUploadImage('PROFILE_AVATAR');
      if (!uploaded) return;
      const updated = await profilesApi.updateMe({ photoMediaId: uploaded.id });
      syncProfile(updated);
      setPhotoUrl(updated.photoUrl);
      setStatusMsg('✓ Profile photo updated');
    } catch (e: any) {
      setStatusErr(e?.message || 'Could not upload photo');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveEdit = async () => {
    if (draftName.trim().length < 2) {
      setStatusErr('Name must be at least 2 characters');
      return;
    }
    setStatusMsg(null);
    setStatusErr(null);
    setSaving(true);
    try {
      const updated = await profilesApi.updateMe({
        fullName: draftName.trim(),
        ...(isC && draftAreaId ? { preferredAreaId: draftAreaId } : {}),
      });
      syncProfile(updated);
      setName(updated.fullName);
      setAreaName(updated.preferredArea?.name ?? null);
      setAreaId(updated.preferredArea?.id ?? null);
      setEditing(false);
      setStatusMsg('✓ Profile saved');
    } catch (e: any) {
      setStatusErr(e?.message || 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Fixed top bar */}
      <View style={{ backgroundColor: colors.navy, paddingTop: 16, paddingBottom: 16, paddingHorizontal: 20, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -40, top: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: colors.blue, opacity: 0.32 }} />
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800' }}>Profile</Text>
            <Text style={{ color: '#CBD5E1', fontSize: 12, marginTop: 2 }}>{isC ? 'Customer account' : 'Artisan account'}</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setDraftName(name);
              setDraftAreaId(areaId);
              setEditing(!editing);
            }}
            style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 }}
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{editing ? 'Cancel' : '✎ Edit'}</Text>
          </TouchableOpacity>
        </Row>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 30 }}>
        {/* Identity banner card */}
        <View style={{ marginHorizontal: 20, backgroundColor: colors.navy, borderRadius: 24, padding: 20, alignItems: 'center', overflow: 'hidden', ...shadow }}>
          <View style={{ position: 'absolute', right: -45, top: -45, width: 150, height: 150, borderRadius: 75, backgroundColor: colors.blue, opacity: 0.3 }} />
          <View style={{ position: 'absolute', left: -50, bottom: -55, width: 140, height: 140, borderRadius: 70, backgroundColor: colors.green, opacity: 0.22 }} />
          <TouchableOpacity activeOpacity={0.85} onPress={handleAvatarUpload} disabled={uploading} style={{ padding: 4, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.25)' }}>
            <View style={{ padding: 3, borderRadius: 48, backgroundColor: '#fff' }}><Avatar initials={initials} photoUrl={photoUrl} size={78} /></View>
            <View style={{ position: 'absolute', right: 4, bottom: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.green, borderWidth: 3, borderColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 11 }}>{uploading ? '…' : '📷'}</Text></View>
          </TouchableOpacity>
          {statusMsg && <Text style={{ color: '#86EFAC', fontSize: 11.5, fontWeight: '700', marginTop: 6 }}>{statusMsg}</Text>}
          {statusErr && <Text style={{ color: '#FCA5A5', fontSize: 11.5, fontWeight: '700', marginTop: 6 }}>⚠ {statusErr}</Text>}
          <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 10 }}>{name}</Text>
          <Text style={{ color: '#CBD5E1', marginTop: 2 }}>{session.contact || 'Ibadan'}</Text>
          <Row style={{ marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <View style={{ backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6 }}>
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{isC ? '🏠 Customer' : '🛠️ Artisan'}</Text>
            </View>
            <View style={{ backgroundColor: session.verified ? 'rgba(29,185,84,0.9)' : 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }}>
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{session.verified ? '✓ Verified' : 'Unverified'}</Text>
            </View>
            {!isC && artisanStatus && (
              <View style={{ backgroundColor: artisanStatus === 'ACTIVE' ? 'rgba(37,99,235,0.85)' : 'rgba(245,158,11,0.9)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginLeft: 6 }}>
                <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '800' }}>{artisanStatus.replace(/_/g, ' ')}</Text>
              </View>
            )}
          </Row>
        </View>

        {/* Artisan rejection feedback banner */}
        {!isC && artisanStatus === 'REJECTED' && (
          <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FCA5A5', borderRadius: 18, padding: 14 }}>
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13 }}>
              ⚠ Artisan profile rejected
            </Text>
            {artisanRejectionReason && (
              <Text style={{ color: '#991B1B', fontSize: 12.5, marginTop: 4 }}>
                {artisanRejectionReason}
              </Text>
            )}
            <Btn
              title="Edit & resubmit onboarding"
              small
              style={{ marginTop: 10 }}
              onPress={() => nav.push('artisanOnboard')}
            />
          </View>
        )}

        {/* Inline Edit Card */}
        {editing && (
          <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#fff', borderRadius: 20, padding: 16, ...shadow }}>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginBottom: 10 }}>Edit profile</Text>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>Full name</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 11, color: colors.navy, marginBottom: 12 }}
            />
            {isC && areasList.length > 0 && (
              <>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 6 }}>Preferred Ibadan area</Text>
                <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
                  {areasList.map(a => (
                    <View key={a.id} style={{ marginBottom: 6 }}>
                      <Chip label={a.name} active={draftAreaId === a.id} onPress={() => setDraftAreaId(a.id)} />
                    </View>
                  ))}
                </Row>
              </>
            )}
            <Btn title={saving ? 'Saving…' : 'Save changes'} small onPress={handleSaveEdit} />
          </View>
        )}

        {/* Stats */}
        <Row style={{ marginTop: 14, marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
          {stats.map(([v, l], i) => (
            <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: '#EEF2F7' }}>
              <Text style={{ color: colors.navy, fontSize: 19, fontWeight: '800' }}>{v}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </Row>

        {isC ? (
          <>
            <Group title="Account" items={[
              { icon: '👤', bg: '#DBEAFE', label: 'Personal details', sub: name },
              { icon: '📍', bg: '#DCFCE7', label: 'Preferred neighbourhood', sub: `${areaName || 'Bodija'}, Ibadan` },
              { icon: '🪪', bg: '#EDE9FE', label: 'Identity verification', tag: 'Phase 7' },
              { icon: '⭐', bg: '#FEF3C7', label: 'Saved artisans', sub: '4 artisans' },
            ]} />
            <Group title="Payments" items={[
              { icon: '💳', bg: '#FCE7F3', label: 'Payment methods', sub: 'Coming soon' },
              { icon: '🧾', bg: '#E0F2FE', label: 'Receipts & history' },
            ]} />
          </>
        ) : (
          <>
            <Group title="Business" items={[
              { icon: '🛠️', bg: '#DBEAFE', label: 'Professional profile', sub: session.artisanCategories.join(', ') || 'Complete onboarding' },
              { icon: '🗺️', bg: '#DCFCE7', label: 'Service areas', sub: artisanAreas.join(', ') || 'Ibadan' },
              { icon: '🪪', bg: '#EDE9FE', label: 'Approval status', tag: (artisanStatus || 'DRAFT').replace(/_/g, ' ') },
            ]} />
            <Group title="Earnings" items={[
              { icon: '🏦', bg: '#FEF3C7', label: 'Payout details', sub: 'Coming soon' },
              { icon: '💬', bg: '#E0F2FE', label: 'Ratings & reviews', sub: '42 reviews' },
            ]} />
          </>
        )}

        <Group title="Preferences" items={[
          {
            icon: '🔔',
            bg: '#FEE2E2',
            label: 'Push notifications',
            sub: 'Critical job & dispute alerts stay active',
            toggle: true,
            toggleValue: pushEnabled,
            onToggle: handleTogglePush,
          },
          {
            icon: '⭐',
            bg: '#FEF3C7',
            label: 'Review reminders',
            toggle: true,
            toggleValue: reviewRemindersEnabled,
            onToggle: handleToggleReviewReminders,
          },
          { icon: '🌍', bg: '#E0F2FE', label: 'Language', sub: 'English (Nigeria)' },
          { icon: '🔒', bg: '#E5E7EB', label: 'Privacy & consent' },
        ]} />
        <Group title="Support" items={[
          { icon: '🛟', bg: '#DCFCE7', label: 'Help centre' },
          {
            icon: '⚖️',
            bg: '#FEF3C7',
            label: 'Disputes & reports',
            sub: `${myDisputes.length} dispute${myDisputes.length === 1 ? '' : 's'} · ${myReports.length} report${myReports.length === 1 ? '' : 's'}`,
            tag: myDisputes.some(d => d.status === 'OPEN' || d.status === 'UNDER_REVIEW')
              ? 'OPEN'
              : undefined,
            onPress: () => setSafetyOpen(v => !v),
          },
          { icon: '📄', bg: '#E5E7EB', label: 'Terms & policies' },
        ]} />

        {safetyOpen && (
          <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: '#fff', borderRadius: 20, padding: 16, borderWidth: 1.5, borderColor: '#FDE68A', ...shadow }}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15 }}>
                🛡️ Disputes & Safety Reports
              </Text>
              <TouchableOpacity onPress={() => setSafetyOpen(false)}>
                <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12 }}>Close ✕</Text>
              </TouchableOpacity>
            </Row>

            <Text style={{ color: colors.muted, fontSize: 11.5, fontWeight: '800', marginBottom: 6 }}>
              MY JOB DISPUTES ({myDisputes.length})
            </Text>
            {myDisputes.length === 0 ? (
              <Text style={{ color: colors.muted, fontSize: 12.5, marginBottom: 12 }}>
                No disputes opened yet. You can open a dispute directly from any active job.
              </Text>
            ) : (
              myDisputes.map(d => (
                <View
                  key={d.id}
                  style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 11, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' }}
                >
                  <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13, flex: 1, marginRight: 6 }}>
                      {d.job?.title || 'Job dispute'}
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
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>
                    {d.reason} — {d.description}
                  </Text>
                  {d.outcome ? (
                    <Text style={{ color: colors.greenDark, fontSize: 11.5, fontWeight: '700', marginTop: 4 }}>
                      Resolution: {d.outcome}
                    </Text>
                  ) : null}
                </View>
              ))
            )}

            <View style={{ marginTop: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5, marginBottom: 8 }}>
                Report a safety or conduct issue
              </Text>
              <Row style={{ flexWrap: 'wrap', marginBottom: 8 }}>
                {(['USER', 'JOB', 'MESSAGE', 'REVIEW'] as const).map(t => (
                  <View key={t} style={{ marginBottom: 6 }}>
                    <Chip
                      label={t}
                      active={reportTargetType === t}
                      onPress={() => setReportTargetType(t)}
                    />
                  </View>
                ))}
              </Row>
              <Row style={{ flexWrap: 'wrap', marginBottom: 8 }}>
                {[
                  'Harassment / abusive behaviour',
                  'Fraud / off-platform scam',
                  'Safety hazard',
                  'Spam / fake review',
                ].map(r => (
                  <View key={r} style={{ marginBottom: 6 }}>
                    <Chip
                      label={r}
                      active={reportReason === r}
                      onPress={() => setReportReason(r)}
                    />
                  </View>
                ))}
              </Row>
              <TextInput
                value={reportTargetId}
                onChangeText={setReportTargetId}
                placeholder="Reference (e.g. artisan name, job ID, or message ref)"
                placeholderTextColor="#94A3B8"
                style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, color: colors.navy, fontSize: 12.5, marginBottom: 8 }}
              />
              <TextInput
                value={reportDesc}
                onChangeText={setReportDesc}
                placeholder="Describe what happened (min 10 characters)…"
                placeholderTextColor="#94A3B8"
                multiline
                style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, color: colors.navy, fontSize: 12.5, minHeight: 64, textAlignVertical: 'top', marginBottom: 10 }}
              />
              <Btn
                title={reportBusy ? 'Submitting report…' : 'Submit safety report'}
                kind="danger"
                small
                onPress={handleSubmitSafetyReport}
              />
            </View>

            {myReports.length > 0 && (
              <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800', marginBottom: 6 }}>
                  MY SAFETY REPORTS ({myReports.length})
                </Text>
                {myReports.map(rep => (
                  <View
                    key={rep.id}
                    style={{ backgroundColor: '#FEF2F2', borderRadius: 10, padding: 9, marginBottom: 6 }}
                  >
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12 }}>
                        {rep.targetType} · {rep.reason}
                      </Text>
                      <Badge text={rep.status} color={colors.danger} />
                    </Row>
                    <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 2 }}>
                      {rep.description}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          onPress={async () => {
            await notificationsApi.deactivateAllDeviceTokens();
            await logoutSession();
            nav.reset('welcome');
          }}
          activeOpacity={0.8}
          style={{ marginHorizontal: 20, marginTop: 24, borderRadius: 16, borderWidth: 1.5, borderColor: '#FCA5A5', backgroundColor: '#FEF2F2', paddingVertical: 14, alignItems: 'center' }}
        >
          <Text style={{ color: colors.danger, fontWeight: '800' }}>↪  Log out</Text>
        </TouchableOpacity>
        <Text style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 11, marginTop: 14 }}>handygo · Find. Book. Get It Done · v0.1</Text>
      </ScrollView>
    </View>
  );
}
