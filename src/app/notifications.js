import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Chip, EmptyState, Header, IconCircle, LoadingState, Screen } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { relativeTime } from '../utils/date';
import useSimulatedLoad from '../utils/useSimulatedLoad';

// 16. Notifications
export default function Notifications() {
  const { notifications, markAllRead, markRead, clearNotifications, restoreNotifications, unreadCount } = useApp();
  const [filter, setFilter] = useState('all');
  const [loading] = useSimulatedLoad(600);
  const list = notifications.filter((n) => filter === 'all' || !n.read);

  return (
    <Screen
      header={<Header title="Notifications" subtitle={unreadCount ? `${unreadCount} unread` : 'All caught up'} />}
    >
      {loading ? <LoadingState label="Loading notifications…" /> : notifications.length === 0 ? (
        <EmptyState icon="notifications-outline" title="No notifications" message="You're all caught up. New updates about attendance, leave and salary will appear here." actionLabel="Restore sample notifications" onAction={restoreNotifications} style={{ marginTop: spacing.xxxl }} />
      ) : (
        <>
          <View style={styles.toolbar}>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
              <Chip label="Unread" selected={filter === 'unread'} onPress={() => setFilter('unread')} />
            </View>
          </View>
          {list.length === 0 ? (
            <EmptyState icon="checkmark-done-outline" tone="success" title="No unread notifications" message="Everything has been read." />
          ) : (
            <View style={{ gap: spacing.md }}>
              {list.map((n) => (
                <Card key={n.id} onPress={() => markRead(n.id)} accessibilityLabel={`${n.title}. ${n.body}. ${n.read ? 'Read' : 'Unread'}`}>
                  <View style={styles.row}>
                    <IconCircle name={n.icon} tone={n.tone} size={40} />
                    <View style={{ flex: 1 }}>
                      <View style={styles.titleRow}>
                        <AppText variant="bodyStrong" style={{ flex: 1 }}>{n.title}</AppText>
                        {!n.read ? <View style={styles.unread} /> : null}
                      </View>
                      <AppText variant="small" style={{ marginTop: 2 }}>{n.body}</AppText>
                      <AppText variant="caption" style={{ marginTop: spacing.sm }}>{relativeTime(n.time)}</AppText>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          )}
          <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
            {unreadCount ? <Button title="Mark all as read" variant="secondary" icon="checkmark-done-outline" onPress={markAllRead} /> : null}
            <Button title="Clear all" variant="ghost" onPress={clearNotifications} />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  unread: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.secondary },
});
