/**
 * Trip history - PBI #26 "see my trip history and last snapshot so that I can
 * review past drives". Backend: GET /api/analytics/history and
 * GET /api/analytics/latest/{sessionId}.
 *
 * The server decides what you can see: a Driver gets only their own trips,
 * an Employee gets every driver's (and each row shows whose trip it is).
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';

import { SnapshotView } from '../../components/SnapshotView';
import { Card, Empty, ErrorText, riskColor, styles } from '../../components/ui';
import { api, ApiError, type ScoreSnapshot, type TripSession } from '../../lib/api';
import { useAuth } from '../../lib/auth';

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export default function HistoryScreen() {
  const { token, user } = useAuth();
  const isEmployee = user?.role === 'Employee';
  const [trips, setTrips] = useState<TripSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<Record<string, ScoreSnapshot | 'loading' | string>>({});
  const [last, setLast] = useState<{ session: TripSession; snapshot: ScoreSnapshot } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // the server returns only this driver's trips (all trips for an Employee)
      const [res, newest] = await Promise.all([
        api.history(token, 50),
        api.myLatest(token).catch((e) => {
          if (e instanceof ApiError && e.status === 404) return null; // no trips yet
          throw e;
        }),
      ]);
      setTrips(res.sessions);
      setLast(newest);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggle = async (trip: TripSession) => {
    const id = trip.sessionId;
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    if (snapshots[id] && snapshots[id] !== 'loading' && typeof snapshots[id] !== 'string') return;
    setSnapshots((m) => ({ ...m, [id]: 'loading' }));
    try {
      const res = await api.latestSnapshot(token, id);
      setSnapshots((m) => ({ ...m, [id]: res.snapshot }));
    } catch (e) {
      setSnapshots((m) => ({ ...m, [id]: (e as Error).message }));
    }
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={trips}
      keyExtractor={(t) => t.sessionId}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 12 }}>
          <ErrorText message={error} />
          {last && (
            <Card>
              <Text style={styles.title}>{isEmployee ? 'Latest snapshot (all drivers)' : 'Your last snapshot'}</Text>
              <Text style={[styles.muted, { marginBottom: 12 }]}>
                {isEmployee ? `${last.session.driverName} · ` : ''}
                {last.session.vehicleLabel ?? 'No vehicle'} · {formatWhen(last.snapshot.recordedAt)}
              </Text>
              <SnapshotView snapshot={last.snapshot} />
            </Card>
          )}
          {trips.length > 0 && <Text style={styles.title}>{isEmployee ? 'All trips' : 'Your trips'}</Text>}
        </View>
      }
      ListEmptyComponent={loading || error ? undefined : <Empty>No trips yet. Record one on the Trip tab.</Empty>}
      renderItem={({ item }) => {
        const snap = snapshots[item.sessionId];
        const score = item.finalScore;
        return (
          <Pressable onPress={() => toggle(item)} accessibilityRole="button" accessibilityState={{ expanded: openId === item.sessionId }}>
            <Card style={{ marginBottom: 12 }}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{formatWhen(item.startedAt)}</Text>
                  <Text style={styles.muted}>
                    {isEmployee ? `${item.driverName} · ` : ''}
                    {item.vehicleLabel ?? 'No vehicle'} · {item.isActive ? 'In progress' : `${Math.round(item.durationSeconds ?? 0)} s`} ·{' '}
                    {item.sampleCount} samples
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.title, { fontSize: 22 }]}>{score == null ? '—' : Math.round(score)}</Text>
                  {item.riskCategory ? (
                    <Text style={{ color: riskColor(item.riskCategory), fontWeight: '600' }}>{item.riskCategory}</Text>
                  ) : null}
                </View>
              </View>
              {openId === item.sessionId && (
                <View style={{ marginTop: 16 }}>
                  {snap === 'loading' || snap === undefined ? (
                    <ActivityIndicator />
                  ) : typeof snap === 'string' ? (
                    <ErrorText message={snap} />
                  ) : (
                    <SnapshotView snapshot={snap} />
                  )}
                </View>
              )}
            </Card>
          </Pressable>
        );
      }}
    />
  );
}
