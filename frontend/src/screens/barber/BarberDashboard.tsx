import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { useFocusEffect } from '@react-navigation/native';
import { API_URL } from '../../utils/config';

export default function BarberDashboard() {
  const { user, token } = useSelector((state: RootState) => state.auth);

  const [seats, setSeats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [occupyingSeatId, setOccupyingSeatId] = useState<string | null>(null);

  const [workingBarberProfile, setWorkingBarberProfile] = useState<any>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // We need to fetch the shop and seats
      // Wait, since we are a barber, we need to know the shop ID first.
      const barberRes = await fetch(`${API_URL}/api/barbers/profile?t=${Date.now()}`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      if (barberRes.ok) {
        const profileData = await barberRes.json();
        const profile = profileData.profile;
        setWorkingBarberProfile(profile);

        // Fetch Seats for that shop
        if (profile?.shopId) {
            const seatsRes = await fetch(`${API_URL}/api/shops/${profile.shopId}/seats?t=${Date.now()}`, {
                 headers: { 
                   Authorization: `Bearer ${token}`,
                   'Cache-Control': 'no-cache',
                   'Pragma': 'no-cache'
                 }
            });
            if (seatsRes.ok) {
                const sData = await seatsRes.json();
                setSeats(sData.seats || []);

                // Find if any seat is occupied by ME
                const mySeat = sData.seats.find((s: any) => s.assignedBarberId === profile.id);
                if (mySeat) {
                    setOccupyingSeatId(mySeat.id);
                } else {
                    setOccupyingSeatId(null);
                }
            }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
        fetchDashboardData();
    }, [token])
  );

  const handleAllocateSeat = async (seatId: string) => {
    try {
        if (!workingBarberProfile?.shopId) return;
        const res = await fetch(`${API_URL}/api/shops/${workingBarberProfile.shopId}/seats/${seatId}/allocate`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ barberProfileId: workingBarberProfile.id })
        });

        if (res.ok) {
            fetchDashboardData();
        } else {
            const err = await res.json();
            Alert.alert('Error', err.error || 'Failed to claim seat');
        }
    } catch (e) {
        Alert.alert('Error', 'Failed to connect');
    }
  };

  const handleDeallocateSeat = async (seatId: string) => {
      try {
        if (!workingBarberProfile?.shopId) return;
        const res = await fetch(`${API_URL}/api/shops/${workingBarberProfile.shopId}/seats/${seatId}/deallocate`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (res.ok) {
            fetchDashboardData();
        } else {
             const err = await res.json();
            Alert.alert('Error', err.error || 'Failed to release seat');
        }
      } catch (e) {
           Alert.alert('Error', 'Failed to connect');
      }
  };

  const currentCustomer = occupyingSeatId ? {
    name: 'David Lee',
    service: 'Haircut & Wash',
    duration: '45 mins',
    earnings: '₹200'
  } : null;

  return (
    <View style={styles.root}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerGreeting}>Hello Barber,</Text>
          <Text style={styles.headerName}>{user?.name || 'Alex'} ✂️</Text>
          
          <View style={styles.statsCard}>
            <View>
              <Text style={styles.statsLabel}>Total Earnings</Text>
              <Text style={styles.statsValue}>₹1,250</Text>
            </View>
            <View>
              <Text style={styles.statsLabel}>Customers</Text>
              <Text style={styles.statsValue}>5</Text>
            </View>
          </View>
        </View>

        <View style={styles.body}>

          {loading ? (
             <ActivityIndicator size="large" color={PRIMARY} style={{ marginTop: 40 }} />
          ) : !workingBarberProfile?.shopId ? (
              // NO SHOP ALLOCATED
              <View style={styles.alertBox}>
                  <Text style={styles.alertEmoji}>⏳</Text>
                  <Text style={styles.alertText}>You have not been assigned to a shop yet. Please ask your Shop Admin to add you.</Text>
              </View>
          ) : occupyingSeatId ? (
              // HAS A SEAT => SHOW CURRENT CUSTOMER AND RELEASE BTN
              <View>
                  <View style={styles.occupiedBanner}>
                      <Text style={styles.occupiedText}>Currently Occupying: </Text>
                      <Text style={styles.occupiedSeatName}>
                          {seats.find(s => s.id === occupyingSeatId)?.name}
                      </Text>
                      <TouchableOpacity style={styles.releaseBtn} onPress={() => handleDeallocateSeat(occupyingSeatId)}>
                          <Text style={styles.releaseBtnText}>Release Seat</Text>
                      </TouchableOpacity>
                  </View>

                  <Text style={styles.sectionTitle}>Current Customer</Text>
                  {currentCustomer ? (
                      <View style={styles.customerCard}>
                        <View style={styles.customerHeader}>
                          <Text style={styles.customerName}>{currentCustomer.name}</Text>
                          <View style={styles.durationBadge}>
                            <Text style={styles.durationText}>{currentCustomer.duration}</Text>
                          </View>
                        </View>
                        <Text style={styles.customerService}>{currentCustomer.service}</Text>
                        
                        <TouchableOpacity style={styles.completeBtn}>
                          <Text style={styles.completeBtnText}>Complete Service</Text>
                        </TouchableOpacity>
                      </View>
                  ) : (
                      <View style={styles.emptyQueue}>
                          <Text style={styles.emptyQueueText}>Waiting for assignment...</Text>
                      </View>
                  )}

                  <Text style={styles.sectionTitle}>Up Next</Text>
                  <View style={styles.emptyQueue}>
                    <Text style={styles.emptyQueueText}>No customers in queue</Text>
                  </View>
              </View>
          ) : (
              // NO SEAT => SHOW LIST OF AVAILABLE SEATS TO CLAIM
              <View>
                  <View style={styles.alertBox}>
                      <Text style={styles.alertEmoji}>🪑</Text>
                      <Text style={styles.alertText}>Please select an available seat to start serving customers in the queue.</Text>
                  </View>

                  <Text style={styles.sectionTitle}>Available Seats</Text>
                  {seats.map((seat) => (
                      <View key={seat.id} style={styles.seatRow}>
                          <View>
                              <Text style={styles.seatName}>{seat.name}</Text>
                              {seat.assignedBarberId ? (
                                   <Text style={styles.seatStatusOccupied}>Occupied by Barber</Text>
                              ) : (
                                  <Text style={styles.seatStatusFree}>Available</Text>
                              )}
                          </View>
                          
                          {!seat.assignedBarberId && (
                              <TouchableOpacity style={styles.claimBtn} onPress={() => handleAllocateSeat(seat.id)}>
                                  <Text style={styles.claimBtnText}>Claim</Text>
                              </TouchableOpacity>
                          )}
                      </View>
                  ))}
                  {seats.length === 0 && (
                      <Text style={styles.emptyQueueText}>No seats exist in this shop.</Text>
                  )}
              </View>
          )}

        </View>
      </ScrollView>
    </View>
  );
}

const PRIMARY = '#1a1a2e';
const ACCENT = '#e94560';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  header: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerGreeting: { color: '#a0a0b0', fontSize: 16, marginBottom: 4 },
  headerName: { color: '#fff', fontSize: 28, fontWeight: 'bold', marginBottom: 24 },
  statsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 16,
    borderRadius: 16,
  },
  statsLabel: { color: '#a0a0b0', fontSize: 13, marginBottom: 4 },
  statsValue: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  body: { paddingHorizontal: 20, paddingTop: 30 },
  
  alertBox: {
      backgroundColor: '#fffbe6',
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#ffe58f',
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 30
  },
  alertEmoji: { fontSize: 24, marginRight: 12 },
  alertText: { flex: 1, color: '#d48806', fontSize: 14, fontWeight: '500' },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: PRIMARY, marginBottom: 16 },

  seatRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#f8f9fa',
      padding: 16,
      borderRadius: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: '#e9ecef',
  },
  seatName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  seatStatusFree: { fontSize: 13, color: '#28a745', marginTop: 4, fontWeight: '600' },
  seatStatusOccupied: { fontSize: 13, color: '#dc3545', marginTop: 4, fontWeight: '600' },
  
  claimBtn: {
      backgroundColor: PRIMARY,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 8,
  },
  claimBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  occupiedBanner: {
      backgroundColor: '#f0f4ff',
      borderWidth: 1,
      borderColor: '#d6e4ff',
      padding: 16,
      borderRadius: 12,
      marginBottom: 30,
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap'
  },
  occupiedText: { color: '#597ef7', fontSize: 15 },
  occupiedSeatName: { color: '#2f54eb', fontSize: 15, fontWeight: 'bold', marginRight: 'auto' },
  releaseBtn: {
      backgroundColor: '#fff',
      borderWidth: 1,
      borderColor: '#ff4d4f',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
  },
  releaseBtnText: { color: '#ff4d4f', fontWeight: '600', fontSize: 13 },

  customerCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    marginBottom: 30,
  },
  customerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  customerName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  durationBadge: {
    backgroundColor: '#e6f0fa',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  durationText: { color: '#0066cc', fontWeight: 'bold', fontSize: 12 },
  customerService: { color: '#666', fontSize: 14, marginBottom: 24 },
  completeBtn: {
    backgroundColor: PRIMARY,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  completeBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  emptyQueue: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    alignItems: 'center',
    marginBottom: 30,
  },
  emptyQueueText: { color: '#888', fontSize: 14 },
});
