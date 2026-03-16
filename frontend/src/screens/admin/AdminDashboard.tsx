import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert
} from 'react-native';
import { API_URL } from '../../utils/config';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store';
import { logout } from '../../store/authSlice';

// Removed: const API_URL = 'http://localhost:3000';

export default function AdminDashboard() {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const { user, token } = useSelector((state: RootState) => state.auth);

  const [shops, setShops] = useState<any[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [seats, setSeats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Load shops then load seats for the first shop
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/shops/my-shops`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const myShops = data.shops || [];
        setShops(myShops);
        
        if (myShops.length > 0) {
           const shopId = selectedShopId || myShops[0].id;
           setSelectedShopId(shopId);
           await loadSeats(shopId);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadSeats = async (shopId: string) => {
      try {
        const res = await fetch(`${API_URL}/api/shops/${shopId}/seats?t=${Date.now()}`, {
             headers: { 
               Authorization: `Bearer ${token}`,
               'Cache-Control': 'no-cache',
               'Pragma': 'no-cache'
             }
        });
        if (res.ok) {
            const data = await res.json();
            setSeats(data.seats || []);
        }
      } catch (e) {
          console.error(e);
      }
  };

  useFocusEffect(
    useCallback(() => {
        fetchDashboardData();
    }, [token])
  );

  const handleForceRemove = async (seatId: string) => {
      if (!selectedShopId) return;

      Alert.alert(
        "Force Remove",
        "Are you sure you want to unassign the barber from this seat?",
        [
            { text: "Cancel", style: "cancel" },
            { 
                text: "Remove", 
                style: "destructive",
                onPress: async () => {
                    try {
                        const res = await fetch(`${API_URL}/api/shops/${selectedShopId}/seats/${seatId}/deallocate`, {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        if (res.ok) {
                            loadSeats(selectedShopId);
                        } else {
                            Alert.alert('Error', 'Failed to remove allocation');
                        }
                    } catch (e) {
                        Alert.alert('Error', 'Network error');
                    }
                }
            }
        ]
      );
  };

  const stats = [
    { label: 'Total Seats', value: seats.length.toString(), bg: '#e8f0fe', text: '#1a73e8' },
    { label: 'Occupied', value: seats.filter(s => s.assignedBarberId).length.toString(), bg: '#e6f4ea', text: '#1e8e3e' },
    { label: 'Revenue', value: '₹1450', bg: '#fef7e0', text: '#f29900' },
  ];

  const actions = [
    { icon: '📋', label: 'Manage Queue', desc: 'Assign barbers and clear queue', screen: 'Queue' },
    { icon: '🚶', label: 'Add Walk-in', desc: 'Create instant appointment', screen: 'Queue' },
    { icon: '✂️', label: 'Services & Seats', desc: 'Edit your shop services', screen: 'Shop' },
    { icon: '💈', label: 'Barber Management', desc: 'View and add barbers', screen: 'Shop' },
  ];

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Welcome back 👋</Text>
            <Text style={styles.shopName}>{user?.name ?? 'Shop Owner'}</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={() => dispatch(logout())}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {stats.map((s, i) => (
            <View key={i} style={[styles.statCard, { backgroundColor: s.bg }]}>
              <Text style={[styles.statValue, { color: s.text }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Live Monitors (Seats) */}
        <Text style={styles.sectionTitle}>🔴 Live Seat Monitor</Text>
        <View style={styles.actionsCard}>
            {loading ? (
                <ActivityIndicator style={{ padding: 20 }} color={PRIMARY} />
            ) : seats.length === 0 ? (
                <Text style={{ padding: 20, textAlign: 'center', color: '#888' }}>No seats configured. Add them in Shop Settings.</Text>
            ) : (
                seats.map((seat, i) => {
                    const isOccupied = !!seat.assignedBarberId;
                    const barberName = seat.assignedBarber?.user?.name || 'Unknown Barber';

                    return (
                        <View key={seat.id} style={[styles.seatRow, i < seats.length - 1 && styles.actionBorder]}>
                            <View style={styles.seatIconBg}>
                                <Text style={{ fontSize: 20 }}>🪑</Text>
                            </View>
                            <View style={styles.seatInfo}>
                                <Text style={styles.seatName}>{seat.name}</Text>
                                {isOccupied ? (
                                    <Text style={styles.seatOccupiedText}>Occupied by: {barberName}</Text>
                                ) : (
                                    <Text style={styles.seatFreeText}>Available</Text>
                                )}
                            </View>
                            {isOccupied && (
                                <TouchableOpacity 
                                    style={styles.forceRemoveBtn}
                                    onPress={() => handleForceRemove(seat.id)}
                                >
                                    <Text style={styles.forceRemoveText}>Remove</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    );
                })
            )}
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsCard}>
          {actions.map((a, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.actionRow, i < actions.length - 1 && styles.actionBorder]}
              onPress={() => navigation.navigate(a.screen)}
            >
              <View style={styles.actionIcon}>
                <Text style={{ fontSize: 20 }}>{a.icon}</Text>
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionLabel}>{a.label}</Text>
                <Text style={styles.actionDesc}>{a.desc}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Points Banner */}
        <View style={styles.pointsBanner}>
          <Text style={styles.pointsTitle}>💎 Points Balance</Text>
          <Text style={styles.pointsValue}>100 pts</Text>
          <Text style={styles.pointsNote}>1 point used per billing cycle. Top up to keep listing active.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const PRIMARY = '#1a1a2e';
const ACCENT = '#e94560';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0f2f5' },
  scroll: { padding: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  greeting: { fontSize: 14, color: '#888' },
  shopName: { fontSize: 24, fontWeight: '800', color: PRIMARY, marginTop: 2 },
  logoutBtn: { backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#ddd' },
  logoutText: { color: ACCENT, fontWeight: '600', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  statCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  statLabel: { fontSize: 11, color: '#666', fontWeight: '600', textAlign: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: PRIMARY, marginBottom: 12 },
  
  actionsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  actionBorder: { borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  actionIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  actionText: { flex: 1 },
  actionLabel: { fontSize: 15, fontWeight: '700', color: PRIMARY },
  actionDesc: { fontSize: 12, color: '#999', marginTop: 2 },
  chevron: { fontSize: 22, color: '#ccc' },

  seatRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  seatIconBg: { width: 40, height: 40, borderRadius: 8, backgroundColor: '#f0f4ff', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  seatInfo: { flex: 1 },
  seatName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  seatOccupiedText: { fontSize: 13, color: '#d4380d', marginTop: 4, fontWeight: '600' },
  seatFreeText: { fontSize: 13, color: '#389e0d', marginTop: 4, fontWeight: '600' },
  forceRemoveBtn: { backgroundColor: '#fff1f0', borderWidth: 1, borderColor: '#ffa39e', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  forceRemoveText: { color: '#cf1322', fontSize: 12, fontWeight: 'bold' },

  pointsBanner: { backgroundColor: PRIMARY, borderRadius: 16, padding: 20, marginBottom: 20 },
  pointsTitle: { color: '#fff', fontWeight: '700', fontSize: 16, marginBottom: 4 },
  pointsValue: { color: '#f9d342', fontSize: 32, fontWeight: '900', marginBottom: 8 },
  pointsNote: { color: 'rgba(255,255,255,0.6)', fontSize: 12, lineHeight: 18 },
});
