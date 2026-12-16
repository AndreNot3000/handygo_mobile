import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Switch } from 'react-native';
import { Nav } from './nav';
import { colors } from './theme';
import { apiRequest } from './api/client';
import { pickAndUploadImage } from './api/media';
import { Avatar, Badge, Row } from './ui';
import { logoutSession, session } from './auth';

const shadow: any = { boxShadow: '0 6px 18px rgba(11,26,87,0.07)', elevation: 2 };

type Item = { icon: string; bg: string; label: string; sub?: string; tag?: string; toggle?: boolean };

const Group = ({ title, items }: { title: string; items: Item[] }) => {
  const [on, setOn] = useState<Record<string, boolean>>({ 'Push notifications': true });
  return (
    <View style={{ marginTop: 20, paddingHorizontal: 20 }}>
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '800', letterSpacing: 0.8, marginBottom: 8 }}>{title.toUpperCase()}</Text>
      <View style={{ backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden', ...shadow }}>
        {items.map((it, i) => (
          <TouchableOpacity key={it.label} activeOpacity={it.toggle ? 1 : 0.7} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: '#F1F5F9' }}>
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: it.bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ fontSize: 18 }}>{it.icon}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 14.5 }}>{it.label}</Text>
              {it.sub && <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>{it.sub}</Text>}
            </View>
            {it.tag && <View style={{ marginRight: 8 }}><Badge text={it.tag} color={it.tag === 'Verified' ? colors.blue : colors.warn} /></View>}
            {it.toggle
              ? <Switch value={!!on[it.label]} onValueChange={v => setOn({ ...on, [it.label]: v })} trackColor={{ true: colors.green, false: '#D1D5DB' }} />
              : <Text style={{ color: '#9CA3AF', fontSize: 20 }}>›</Text>}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export function ProfileScreen({ nav, role }: { nav: Nav; role: 'customer' | 'artisan' }) {
  const isC = role === 'customer';
  const name = session.name || (isC ? 'Customer' : 'Artisan');
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'HG';
  const [photoUrl, setPhotoUrl] = useState<string | null>(session.photoUrl);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const stats = isC ? [['3', 'Jobs posted'], ['2', 'Completed'], ['4', 'Saved']] : [['4.8 ★', 'Rating'], ['57', 'Jobs done'], ['96%', 'Response']];

  const handleAvatarUpload = async () => {
    setUploadMsg(null);
    setUploading(true);
    try {
      const uploaded = await pickAndUploadImage('avatars');
      if (!uploaded) return;
      await apiRequest('/profiles/me', {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify({ photoUrl: uploaded.url }),
      });
      session.photoUrl = uploaded.url;
      setPhotoUrl(uploaded.url);
      setUploadMsg('✓ Profile photo updated');
    } catch (e: any) {
      setUploadMsg(e?.message || 'Could not upload photo');
    } finally {
      setUploading(false);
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
          <View style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>✎ Edit</Text>
          </View>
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
          {uploadMsg && <Text style={{ color: '#86EFAC', fontSize: 11.5, fontWeight: '700', marginTop: 6 }}>{uploadMsg}</Text>}
          <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 10 }}>{name}</Text>
          <Text style={{ color: '#CBD5E1', marginTop: 2 }}>{session.contact || (isC ? 'Ibadan' : 'Carpenter · Bodija, Ibadan')}</Text>
          <Row style={{ marginTop: 10 }}>
            <View style={{ backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{isC ? '🏠 Customer' : '🛠️ Artisan'}</Text></View>
            <View style={{ width: 8 }} />
            <View style={{ backgroundColor: session.verified ? 'rgba(29,185,84,0.9)' : 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{session.verified ? '✓ Verified' : 'Unverified'}</Text></View>
          </Row>
        </View>

        {/* Stats */}
        <Row style={{ marginTop: 14, marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
        {stats.map(([v, l], i) => (
          <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: '#EEF2F7' }}>
            <Text style={{ color: colors.navy, fontSize: 19, fontWeight: '800' }}>{v}</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{l}</Text>
          </View>
        ))}
      </Row>

      {/* Contextual card */}
      {isC ? (
        <View style={{ marginHorizontal: 20, marginTop: 16, backgroundColor: '#EEF2FF', borderRadius: 18, padding: 16 }}>
          <Text style={{ color: colors.navy, fontWeight: '800' }}>🎁 Invite friends, earn rewards</Text>
          <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 3 }}>Share your code and both of you get a discount on your next job.</Text>
          <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
            <View style={{ backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.blue }}><Text style={{ color: colors.navy, fontWeight: '800', letterSpacing: 1.5 }}>TOLA-2026</Text></View>
            <Text style={{ color: colors.green, fontWeight: '800' }}>Share →</Text>
          </Row>
        </View>
      ) : (
        <View style={{ marginHorizontal: 20, marginTop: 16, backgroundColor: '#fff', borderRadius: 18, padding: 16, ...shadow }}>
          <Row style={{ justifyContent: 'space-between' }}><Text style={{ color: colors.navy, fontWeight: '800' }}>Profile strength</Text><Text style={{ color: colors.green, fontWeight: '800' }}>85%</Text></Row>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: '#E5E7EB', marginTop: 10 }}><View style={{ width: '85%', height: 8, borderRadius: 4, backgroundColor: colors.green }} /></View>
          <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 8 }}>Add 2 more portfolio photos to reach 100% and rank higher in search.</Text>
        </View>
      )}

      {isC ? (<>
        <Group title="Account" items={[
          { icon: '👤', bg: '#DBEAFE', label: 'Personal details', sub: 'Name, phone, email' },
          { icon: '📍', bg: '#DCFCE7', label: 'Saved addresses', sub: 'Bodija, Ibadan' },
          { icon: '🪪', bg: '#EDE9FE', label: 'Identity verification', tag: 'Optional' },
          { icon: '⭐', bg: '#FEF3C7', label: 'Saved artisans', sub: '4 artisans' },
        ]} />
        <Group title="Payments" items={[
          { icon: '💳', bg: '#FCE7F3', label: 'Payment methods', sub: 'Coming soon' },
          { icon: '🧾', bg: '#E0F2FE', label: 'Receipts & history' },
        ]} />
      </>) : (<>
        <Group title="Business" items={[
          { icon: '🛠️', bg: '#DBEAFE', label: 'Professional profile', sub: 'Bio, skills, experience' },
          { icon: '🖼️', bg: '#FCE7F3', label: 'Portfolio', sub: '4 photos' },
          { icon: '🗺️', bg: '#DCFCE7', label: 'Service areas & hours', sub: 'Bodija, Ring Road +2' },
          { icon: '🪪', bg: '#EDE9FE', label: 'Verification', tag: 'Verified' },
        ]} />
        <Group title="Earnings" items={[
          { icon: '🏦', bg: '#FEF3C7', label: 'Payout details', sub: 'Coming soon' },
          { icon: '💬', bg: '#E0F2FE', label: 'Ratings & reviews', sub: '42 reviews' },
        ]} />
      </>)}

      <Group title="Preferences" items={[
        { icon: '🔔', bg: '#FEE2E2', label: 'Push notifications', toggle: true },
        { icon: '🌍', bg: '#E0F2FE', label: 'Language', sub: 'English (Nigeria)' },
        { icon: '🔒', bg: '#E5E7EB', label: 'Privacy & consent' },
      ]} />
      <Group title="Support" items={[
        { icon: '🛟', bg: '#DCFCE7', label: 'Help centre' },
        { icon: '⚖️', bg: '#FEF3C7', label: 'Disputes & reports' },
        { icon: '📄', bg: '#E5E7EB', label: 'Terms & policies' },
      ]} />

      <TouchableOpacity onPress={async () => { await logoutSession(); nav.reset('welcome'); }} activeOpacity={0.8} style={{ marginHorizontal: 20, marginTop: 24, borderRadius: 16, borderWidth: 1.5, borderColor: '#FCA5A5', backgroundColor: '#FEF2F2', paddingVertical: 14, alignItems: 'center' }}>
        <Text style={{ color: colors.danger, fontWeight: '800' }}>↪  Log out</Text>
      </TouchableOpacity>
      <Text style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 11, marginTop: 14 }}>handygo · Find. Book. Get It Done · v0.1 prototype</Text>
      </ScrollView>
    </View>
  );
}
