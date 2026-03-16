import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { logout } from '../../store/authSlice';
import { RootState } from '../../store';

export default function ProfileScreen() {
  const dispatch = useDispatch();
  const navigation = useNavigation<any>();
  const { user } = useSelector((state: RootState) => state.auth);

  const roleLabel = user?.role?.replace('_', ' ') || 'Unknown';

  const menuItems = [
    { icon: '✏️', label: 'Edit Profile', route: 'EditProfile' },
    { icon: '🔔', label: 'Notifications', route: null },
    { icon: '🏪', label: 'Shop Settings', route: user?.role === 'SHOP_ADMIN' || user?.role === 'SUPER_ADMIN' ? 'Shop' : null },
  ];

  return (
    <View style={styles.root}>
      <ScrollView>
        {/* Profile Header */}
        <View style={styles.headerCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarEmoji}>
              {user?.role === 'BARBER' ? '💈' : '🏪'}
            </Text>
          </View>
          <Text style={styles.userName}>{user?.name || 'Guest User'}</Text>
          <Text style={styles.userMobile}>{user?.mobile || ''}</Text>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{roleLabel}</Text>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ACCOUNT</Text>
          <View style={styles.menuCard}>
            {menuItems.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.menuRow, i < menuItems.length - 1 && styles.menuBorder]}
                onPress={() => {
                  if (item.route) {
                    navigation.navigate(item.route);
                  }
                }}
              >
                <Text style={styles.menuIcon}>{item.icon}</Text>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SYSTEM</Text>
          <View style={styles.menuCard}>
            <TouchableOpacity style={styles.menuRow} onPress={() => dispatch(logout())}>
              <Text style={styles.menuIcon}>🚪</Text>
              <Text style={[styles.menuLabel, styles.logoutLabel]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const PRIMARY = '#1a1a2e';
const ACCENT = '#e94560';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0f2f5' },
  headerCard: {
    backgroundColor: PRIMARY,
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 36,
    paddingHorizontal: 24,
  },
  avatarCircle: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 14,
  },
  avatarEmoji: { fontSize: 40 },
  userName: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 4 },
  userMobile: { fontSize: 14, color: 'rgba(255,255,255,0.6)', marginBottom: 14 },
  rolePill: { backgroundColor: ACCENT, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20 },
  roleText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  section: { paddingHorizontal: 20, marginTop: 24 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#aaa', letterSpacing: 1, marginBottom: 10 },
  menuCard: {
    backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  menuIcon: { fontSize: 20, marginRight: 14 },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: PRIMARY },
  logoutLabel: { color: ACCENT },
  chevron: { fontSize: 22, color: '#ccc' },
});
