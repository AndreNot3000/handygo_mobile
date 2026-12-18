import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ApiNotification, notificationsApi } from './api/notifications';
import { session } from './auth';
import { Nav } from './nav';
import { colors } from './theme';
import { Badge, Chip, Muted, Row } from './ui';

const shadow: any = {
  shadowColor: '#0B1A57',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 5 },
  elevation: 3,
  boxShadow: '0 6px 18px rgba(11,26,87,0.08)',
};

function iconForType(type: string): { icon: string; bg: string } {
  switch (type) {
    case 'NEW_MATCHING_REQUEST':
      return { icon: '📥', bg: '#DCFCE7' };
    case 'QUOTE_RECEIVED':
    case 'QUOTE_REVISED':
      return { icon: '📝', bg: '#DBEAFE' };
    case 'QUOTE_ACCEPTED':
    case 'JOB_CONFIRMED':
    case 'COMPLETION_CONFIRMED':
      return { icon: '✅', bg: '#DCFCE7' };
    case 'QUOTE_DECLINED':
    case 'JOB_DECLINED':
    case 'JOB_CANCELLED':
      return { icon: '⚠️', bg: '#FEE2E2' };
    case 'JOB_STARTED':
    case 'COMPLETION_SUBMITTED':
      return { icon: '🛠️', bg: '#EDE9FE' };
    case 'CHANGE_ORDER_PROPOSED':
    case 'CHANGE_ORDER_RESPONDED':
      return { icon: '⚖️', bg: '#FEF3C7' };
    case 'NEW_MESSAGE':
      return { icon: '💬', bg: '#E0F2FE' };
    case 'REVIEW_RECEIVED':
      return { icon: '⭐', bg: '#FEF3C7' };
    case 'DISPUTE_UPDATED':
      return { icon: '⚖️', bg: '#FEE2E2' };
    default:
      return { icon: '🔔', bg: '#EEF2FF' };
  }
}

function timeAgo(iso: string): string {
  const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function NotificationsScreen({ nav }: { nav: Nav }) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadFeed = async (onlyUnread = filter === 'unread') => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await notificationsApi.list({
        unreadOnly: onlyUnread,
        limit: 40,
      });
      setItems(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed(filter === 'unread');
  }, [filter]);

  const handleMarkAll = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await notificationsApi.markAllRead();
      const now = new Date().toISOString();
      setItems(prev =>
        filter === 'unread' ? [] : prev.map(n => ({ ...n, readAt: n.readAt || now })),
      );
      setUnreadCount(0);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not mark notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpen = async (n: ApiNotification) => {
    if (!n.readAt) {
      const now = new Date().toISOString();
      setItems(prev => prev.map(x => (x.id === n.id ? { ...x, readAt: now } : x)));
      setUnreadCount(c => Math.max(0, c - 1));
      notificationsApi.markRead(n.id).catch(() => {});
    }

    if (n.entityType === 'MESSAGE' && n.entityId) {
      nav.push('chat', {
        jobId: n.entityId,
        who: String(n.metadata?.senderName || 'Conversation'),
      });
      return;
    }
    if (n.entityType === 'REQUEST' && n.entityId) {
      if (session.role === 'artisan') {
        nav.push('requestDetail', { id: n.entityId });
      } else {
        nav.push('jobDetail', { requestId: n.entityId });
      }
      return;
    }
    if (n.entityType === 'JOB' && n.entityId) {
      if (session.role === 'customer') {
        nav.push('jobDetail', { jobId: n.entityId });
      } else {
        nav.reset('artisanTabs');
      }
      return;
    }
    if (n.entityType === 'DISPUTE') {
      const linkedJobId =
        typeof n.metadata?.jobId === 'string' ? n.metadata.jobId : undefined;
      if (session.role === 'customer' && linkedJobId) {
        nav.push('jobDetail', { jobId: linkedJobId });
      } else if (session.role === 'artisan') {
        nav.reset('artisanTabs');
      }
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{
          backgroundColor: colors.navy,
          paddingTop: 18,
          paddingHorizontal: 20,
          paddingBottom: 18,
          borderBottomLeftRadius: 30,
          borderBottomRightRadius: 30,
          overflow: 'hidden',
        }}
      >
        <View style={{ position: 'absolute', right: -45, top: -45, width: 175, height: 175, borderRadius: 88, backgroundColor: colors.blue, opacity: 0.32 }} />
        <View style={{ position: 'absolute', left: -55, bottom: -65, width: 155, height: 155, borderRadius: 78, backgroundColor: colors.green, opacity: 0.22 }} />
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Row style={{ flex: 1 }}>
            <TouchableOpacity
              onPress={nav.pop}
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
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>
                Notifications
              </Text>
              <Text style={{ color: '#A5B4FC', fontSize: 12.5, marginTop: 2 }}>
                {unreadCount > 0
                  ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`
                  : 'All caught up'}
              </Text>
            </View>
          </Row>
          {unreadCount > 0 && (
            <TouchableOpacity
              disabled={markingAll}
              onPress={handleMarkAll}
              style={{ backgroundColor: 'rgba(29,185,84,0.22)', borderWidth: 1, borderColor: 'rgba(29,185,84,0.6)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}
            >
              <Text style={{ color: '#86EFAC', fontWeight: '800', fontSize: 11.5 }}>
                {markingAll ? '…' : 'Mark all read'}
              </Text>
            </TouchableOpacity>
          )}
        </Row>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
        <Row style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 }}>
          <Chip label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip
            label={`Unread (${unreadCount})`}
            active={filter === 'unread'}
            onPress={() => setFilter('unread')}
          />
        </Row>

        <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
          {errorMsg && (
            <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 16, padding: 14, marginBottom: 12 }}>
              <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13 }}>⚠ {errorMsg}</Text>
            </View>
          )}

          {loading ? (
            <ActivityIndicator color={colors.green} style={{ marginVertical: 28 }} />
          ) : items.length === 0 ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 26, alignItems: 'center', ...shadow }}>
              <Text style={{ fontSize: 36 }}>🔔</Text>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              </Text>
              <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                Updates on new leads, quotes, bookings, change orders, and messages will appear here in real time.
              </Muted>
            </View>
          ) : (
            items.map(n => {
              const meta = iconForType(n.type);
              const isUnread = !n.readAt;
              return (
                <TouchableOpacity
                  key={n.id}
                  activeOpacity={0.9}
                  onPress={() => handleOpen(n)}
                  style={{
                    backgroundColor: isUnread ? '#F8FAFF' : '#fff',
                    borderRadius: 18,
                    padding: 14,
                    marginBottom: 10,
                    borderWidth: isUnread ? 1.5 : 0,
                    borderColor: isUnread ? '#BFDBFE' : 'transparent',
                    ...shadow,
                  }}
                >
                  <Row style={{ alignItems: 'flex-start' }}>
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 13,
                        backgroundColor: meta.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}
                    >
                      <Text style={{ fontSize: 19 }}>{meta.icon}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text
                          style={{
                            color: colors.navy,
                            fontWeight: '800',
                            fontSize: 14,
                            flex: 1,
                            marginRight: 8,
                          }}
                          numberOfLines={1}
                        >
                          {n.title}
                        </Text>
                        <Text style={{ color: colors.muted, fontSize: 11 }}>
                          {timeAgo(n.createdAt)}
                        </Text>
                      </Row>
                      <Text style={{ color: colors.muted, fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>
                        {n.body}
                      </Text>
                      {isUnread && (
                        <View style={{ marginTop: 6 }}>
                          <Badge text="● NEW" color={colors.blue} />
                        </View>
                      )}
                    </View>
                  </Row>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}
