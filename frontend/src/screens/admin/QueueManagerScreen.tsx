import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

const SAMPLE_WAITING = [
  { id: '1', customer: 'Rahul Sharma', service: 'Haircut', time: '10:00 AM' },
  { id: '2', customer: 'Amit Patel', service: 'Beard Trim', time: '10:30 AM' },
];

const SAMPLE_PROGRESS = [
  { id: '3', customer: 'David Lee', service: 'Haircut & Wash', barber: 'Alex', time: '09:30 AM' },
];

export default function QueueManagerScreen() {
  const [activeTab, setActiveTab] = useState<'waiting' | 'in_progress'>('waiting');
  const currentData = activeTab === 'waiting' ? SAMPLE_WAITING : SAMPLE_PROGRESS;

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Queue Manager 📋</Text>
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'waiting' && styles.tabActive]}
            onPress={() => setActiveTab('waiting')}
          >
            <Text style={[styles.tabText, activeTab === 'waiting' && styles.tabTextActive]}>
              Waiting ({SAMPLE_WAITING.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'in_progress' && styles.tabActive]}
            onPress={() => setActiveTab('in_progress')}
          >
            <Text style={[styles.tabText, activeTab === 'in_progress' && styles.tabTextActive]}>
              In Progress ({SAMPLE_PROGRESS.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={currentData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.customerName}>{item.customer}</Text>
              <Text style={styles.timeText}>{item.time}</Text>
            </View>
            <Text style={styles.serviceText}>{item.service}</Text>

            {activeTab === 'waiting' ? (
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.cancelBtn}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.assignBtn}>
                  <Text style={styles.assignBtnText}>Assign Barber ›</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.progressRow}>
                <Text style={styles.barberLabel}>
                  Barber:{' '}
                  <Text style={styles.barberName}>{(item as any).barber}</Text>
                </Text>
                <TouchableOpacity style={styles.completeBtn}>
                  <Text style={styles.completeBtnText}>Complete ✓</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No customers in this list.</Text>
          </View>
        )}
      />
    </View>
  );
}

const PRIMARY = '#1a1a2e';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0f2f5' },
  header: { backgroundColor: '#fff', padding: 20, paddingBottom: 12, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '800', color: PRIMARY, marginBottom: 16 },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  tabText: { fontWeight: '600', color: '#999' },
  tabTextActive: { color: PRIMARY },
  list: { padding: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  customerName: { fontSize: 16, fontWeight: '700', color: PRIMARY },
  timeText: { fontSize: 13, color: '#999' },
  serviceText: { fontSize: 14, color: '#666', marginBottom: 16 },
  actionRow: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelBtnText: { color: '#666', fontWeight: '700' },
  assignBtn: {
    flex: 2,
    backgroundColor: PRIMARY,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  assignBtnText: { color: '#fff', fontWeight: '700' },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barberLabel: { fontSize: 13, color: '#999' },
  barberName: { color: PRIMARY, fontWeight: '700' },
  completeBtn: {
    backgroundColor: '#1e8e3e',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  completeBtnText: { color: '#fff', fontWeight: '700' },
  emptyBox: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#bbb', fontSize: 15 },
});
