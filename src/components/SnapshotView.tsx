import { Text, View } from 'react-native';

import type { ScoreSnapshot } from '../lib/api';
import { colors, riskColor, styles } from './ui';

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function SnapshotView({ snapshot }: { snapshot: ScoreSnapshot }) {
  const speed = snapshot.latestGps?.speedKmh;
  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <View>
          <Text style={styles.muted}>Score</Text>
          <Text style={{ fontSize: 44, fontWeight: '700', color: colors.text }}>{Math.round(snapshot.overallScore)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.muted}>Risk</Text>
          <Text style={{ fontSize: 22, fontWeight: '700', color: riskColor(snapshot.riskCategory) }}>
            {snapshot.riskCategory}
          </Text>
        </View>
      </View>

      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Stat label="Time" value={formatDuration(snapshot.elapsedSeconds)} />
        <Stat label="Speed" value={typeof speed === 'number' ? `${Math.round(speed)} km/h` : '—'} />
        <Stat label="Samples" value={String(snapshot.sampleCount)} />
      </View>

      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Stat label="Speeding" value={String(snapshot.speedingEpisodes)} />
        <Stat label="Hard accel" value={String(snapshot.hardAccelEvents)} />
        <Stat label="Hard brake" value={String(snapshot.hardBrakeEvents)} />
      </View>

      {snapshot.dimensions.length > 0 && (
        <View style={{ gap: 6 }}>
          {snapshot.dimensions.map((d) => (
            <View key={d.key} style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={styles.body}>{d.name}</Text>
              <Text style={styles.body}>
                {Math.round(d.score)} <Text style={styles.muted}>({d.eventCount} events)</Text>
              </Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.muted}>Rules {snapshot.ruleVersion}</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={[styles.body, { fontWeight: '600' }]}>{value}</Text>
    </View>
  );
}
