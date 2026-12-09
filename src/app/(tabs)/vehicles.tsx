/**
 * My vehicles - PBI #15 "manage my vehicle information".
 * Backend: GET/POST /api/vehicles, PUT /api/vehicles/{id} (Task #57).
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';

import { Button, Card, Empty, ErrorText, Field, styles } from '../../components/ui';
import { api, type Vehicle, type VehicleInput } from '../../lib/api';
import { useToken } from '../../lib/auth';

const BLANK: VehicleInput = { plate: '', make: '', model: '' };

export default function VehiclesScreen() {
  const token = useToken();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // form: editingId null = adding a new vehicle
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VehicleInput>(BLANK);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setVehicles(await api.listVehicles(token));
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openAdd = () => {
    setEditingId(null);
    setForm(BLANK);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditingId(v.vehicleId);
    setForm({ plate: v.plate, make: v.make, model: v.model });
    setFormError(null);
    setFormOpen(true);
  };

  const save = async () => {
    if (!form.plate.trim() || !form.make.trim() || !form.model.trim()) {
      setFormError('Plate, make and model are all required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        const updated = await api.updateVehicle(token, editingId, form);
        setVehicles((list) => list.map((v) => (v.vehicleId === updated.vehicleId ? updated : v)));
      } else {
        const created = await api.addVehicle(token, form);
        setVehicles((list) => [...list, created]);
      }
      setFormOpen(false);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof VehicleInput) => (text: string) => setForm((f) => ({ ...f, [key]: text }));

  const header = (
    <View style={{ gap: 12, marginBottom: 12 }}>
      {formOpen ? (
        <Card>
          <Text style={[styles.title, { marginBottom: 12 }]}>{editingId ? 'Edit vehicle' : 'Add a vehicle'}</Text>
          <Field label="Plate" value={form.plate} onChangeText={set('plate')} autoCapitalize="characters" placeholder="ABCD 123" />
          <Field label="Make" value={form.make} onChangeText={set('make')} placeholder="Toyota" />
          <Field label="Model" value={form.model} onChangeText={set('model')} placeholder="Corolla" />
          <ErrorText message={formError} />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Button title="Cancel" variant="secondary" onPress={() => setFormOpen(false)} disabled={saving} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title={editingId ? 'Save changes' : 'Add vehicle'} onPress={save} busy={saving} />
            </View>
          </View>
        </Card>
      ) : (
        <Button title="+ Add vehicle" onPress={openAdd} />
      )}
      <ErrorText message={loadError} />
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={vehicles}
      keyExtractor={(v) => v.vehicleId}
      ListHeaderComponent={header}
      ListEmptyComponent={loading || loadError ? undefined : <Empty>No vehicles yet. Add one to start recording trips.</Empty>}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      renderItem={({ item }) => (
        <Card style={{ marginBottom: 12 }}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {item.make} {item.model}
              </Text>
              <Text style={styles.muted}>Plate {item.plate}</Text>
            </View>
            <Button title="Edit" variant="secondary" onPress={() => openEdit(item)} />
          </View>
        </Card>
      )}
    />
  );
}
