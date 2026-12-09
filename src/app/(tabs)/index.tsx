/**
 * Start / stop a trip - PBI #16 "start/stop a recording session, so that each
 * trip is scored automatically". Only the driver's own vehicles can be picked
 * (PBI #15 AC7). While recording, polls GET /api/analytics/advance/{id} once a
 * second (PBI #17: one GPS sample per second).
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { SnapshotView } from '../../components/SnapshotView';
import { Button, Card, colors, Empty, ErrorText, styles } from '../../components/ui';
import { api, vehicleLabel, type ScoreSnapshot, type TripSession, type Vehicle } from '../../lib/api';
import { useAuth } from '../../lib/auth';

const POLL_MS = 1000;

export default function TripScreen() {
  const { token, user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [trip, setTrip] = useState<TripSession | null>(null);
  const [snapshot, setSnapshot] = useState<ScoreSnapshot | null>(null);
  const [finished, setFinished] = useState<TripSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const polling = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (trip) return; // don't reload the picker mid-trip
      api
        .listVehicles(token)
        .then((list) => {
          setVehicles(list);
          setSelectedId((cur) => (cur && list.some((v) => v.vehicleId === cur) ? cur : list[0]?.vehicleId ?? null));
        })
        .catch((e) => setError((e as Error).message));
    }, [token, trip]),
  );

  // poll once a second while a trip is active
  useEffect(() => {
    if (!trip) return;
    const id = setInterval(async () => {
      if (polling.current) return;
      polling.current = true;
      try {
        const res = await api.advanceTrip(token, trip.sessionId);
        setSnapshot(res.snapshot);
        if (!res.isActive) await stop();
      } catch (e) {
        setError((e as Error).message);
      } finally {
        polling.current = false;
      }
    }, POLL_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip, token]);

  const start = async () => {
    const vehicle = vehicles.find((v) => v.vehicleId === selectedId);
    if (!vehicle) {
      setError('Add a vehicle on the My vehicles tab first.');
      return;
    }
    setBusy(true);
    setError(null);
    setFinished(null);
    try {
      const res = await api.startTrip(token, {
        driverName: user?.fullName ?? 'Driver',
        vehicleId: vehicle.vehicleId,
        vehicleLabel: vehicleLabel(vehicle),
      });
      setSnapshot(res.latest);
      setTrip(res.session);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    if (!trip) return;
    setBusy(true);
    try {
      const res = await api.endTrip(token, trip.sessionId);
      if (res.latest) setSnapshot(res.latest);
      setFinished(res.session);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTrip(null);
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {!trip && (
        <Card>
          <Text style={[styles.title, { marginBottom: 8 }]}>Vehicle</Text>
          {vehicles.length === 0 ? (
            <Empty>No vehicles yet. Add one on the My vehicles tab.</Empty>
          ) : (
            <View style={{ gap: 8, marginBottom: 12 }}>
              {vehicles.map((v) => {
                const active = v.vehicleId === selectedId;
                return (
                  <Pressable
                    key={v.vehicleId}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedId(v.vehicleId)}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      borderWidth: active ? 2 : 1,
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <Text style={styles.body}>{vehicleLabel(v)}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          <Button title="Start trip" onPress={start} busy={busy} disabled={vehicles.length === 0} />
        </Card>
      )}

      {trip && (
        <Card>
          <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
            <Text style={styles.title}>Recording…</Text>
            <Text style={styles.muted}>{trip.vehicleLabel}</Text>
          </View>
          {snapshot ? <SnapshotView snapshot={snapshot} /> : <Empty>Waiting for first sample…</Empty>}
          <View style={{ marginTop: 16 }}>
            <Button title="Stop trip" variant="danger" onPress={stop} busy={busy} />
          </View>
        </Card>
      )}

      {!trip && finished && snapshot && (
        <Card>
          <Text style={[styles.title, { marginBottom: 12 }]}>Last trip</Text>
          <SnapshotView snapshot={snapshot} />
        </Card>
      )}

      <ErrorText message={error} />
    </ScrollView>
  );
}
