import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Switch,
  Image,
  Alert
} from 'react-native';
import { API_URL } from '../../utils/config';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

// Removed: const API_URL = 'http://localhost:3000';
const TABS = ['Shop', 'Services', 'Seats', 'Barbers'];

const BLANK_SHOP = {
  name: '', mobile: '', address: '', city: '', state: '',
  openTime: '09:00', closeTime: '20:00', numSeats: '2', homeVisit: false,
};

export default function ShopSettingsScreen() {
  const { token } = useSelector((state: RootState) => state.auth);
  const [activeTab, setActiveTab] = useState('Shop');
  const [allShops, setAllShops] = useState<any[]>([]);
  const [selectedShopIdx, setSelectedShopIdx] = useState(0);
  const [creatingNew, setCreatingNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Shop form
  const [shopName, setShopName] = useState('');
  const [shopMobile, setShopMobile] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [shopState, setShopState] = useState('');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('20:00');
  const [numSeats, setNumSeats] = useState('2');
  const [homeVisit, setHomeVisit] = useState(false);

  // Services
  const [services, setServices] = useState<any[]>([]);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [newServiceDuration, setNewServiceDuration] = useState('30');
  const [newServiceIncentive, setNewServiceIncentive] = useState('');
  const [newServiceImage, setNewServiceImage] = useState<string | null>(null);
  // const [newServiceImageFile, setNewServiceImageFile] = useState<File | null>(null); // Web-only
  const fileInputRef = useRef<any>(null);

  // Seats
  const [seats, setSeats] = useState<any[]>([]);
  const [editingSeatId, setEditingSeatId] = useState<string | null>(null);
  const [editSeatName, setEditSeatName] = useState('');

  // Barbers
  const [barbers, setBarbers] = useState<any[]>([]);
  const [unallocatedBarbers, setUnallocatedBarbers] = useState<any[]>([]);

  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  // Derived selected shop
  const selectedShop = !creatingNew && allShops.length > 0 ? allShops[selectedShopIdx] : null;

  useEffect(() => { loadAllShops(); }, []);

  // When selected shop changes, reload services/barbers and populate form
  useEffect(() => {
    if (selectedShop) {
      populateForm(selectedShop);
      loadServices(selectedShop.id);
      loadSeats(selectedShop.id);
      loadBarbers(selectedShop.id);
      loadUnallocatedBarbers();
    } else if (creatingNew) {
      populateForm(null);
      setServices([]);
      setSeats([]);
      setBarbers([]);
      setUnallocatedBarbers([]);
    }
  }, [selectedShopIdx, creatingNew, allShops.length]);

  const loadAllShops = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/shops/my-shops`, { headers });
      const data = await res.json();
      const shops = data.shops || [];
      setAllShops(shops);
      if (shops.length > 0) {
        setCreatingNew(false);
        setSelectedShopIdx(0);
      } else {
        setCreatingNew(true);
      }
    } catch (e) {
      setError('Failed to load shops.');
    } finally {
      setLoading(false);
    }
  };

  const populateForm = (s: any | null) => {
    setShopName(s?.name || '');
    setShopMobile(s?.mobile || '');
    setAddress(s?.address || '');
    setCity(s?.city || '');
    setShopState(s?.state || '');
    setOpenTime(s?.openTime || '09:00');
    setCloseTime(s?.closeTime || '20:00');
    setNumSeats(String(s?.numSeats || 2));
    setHomeVisit(s?.homeVisit || false);
  };

  const loadServices = async (shopId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/shops/${shopId}/services`, { headers });
      const data = await res.json();
      if (data.services) setServices(data.services);
    } catch (e) {}
  };

  const loadSeats = async (shopId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/shops/${shopId}/seats?t=${Date.now()}`, { 
        headers: { ...headers, 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' } 
      });
      const data = await res.json();
      if (data.seats) setSeats(data.seats);
    } catch (e) {}
  };

  const loadBarbers = async (shopId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/shops/${shopId}/barbers?t=${Date.now()}`, { 
        headers: { ...headers, 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' } 
      });
      const data = await res.json();
      if (data.barbers) setBarbers(data.barbers);
    } catch (e) {}
  };

  const loadUnallocatedBarbers = async () => {
    try {
      const res = await fetch(`${API_URL}/api/barbers/unallocated?t=${Date.now()}`, { 
        headers: { ...headers, 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' } 
      });
      const data = await res.json();
      if (data.barbers) setUnallocatedBarbers(data.barbers);
    } catch (e) {}
  };

  const handleAllocateBarber = async (userId: string) => {
    if (!selectedShop) return;
    try {
      // the endpoint needs userId, experience, etc.
      const res = await fetch(`${API_URL}/api/shops/${selectedShop.id}/barbers`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId, status: 'ACTIVE' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to allocate barber');
      
      setSuccess('Barber allocated successfully');
      setError('');
      loadBarbers(selectedShop.id);
      loadUnallocatedBarbers();
    } catch (e: any) {
      setError(e.message);
      setSuccess('');
    }
  };

  const handleUnallocateBarber = async (barberProfileId: string) => {
    if (!selectedShop) return;
    try {
      const res = await fetch(`${API_URL}/api/shops/${selectedShop.id}/barbers/${barberProfileId}`, {
        method: 'DELETE',
        headers,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to unallocate barber');
      
      setSuccess('Barber removed successfully');
      setError('');
      loadBarbers(selectedShop.id);
      loadUnallocatedBarbers();
    } catch (e: any) {
      setError(e.message);
      setSuccess('');
    }
  };

  const handleSaveShop = async () => {
    if (!shopName || !shopMobile || !address || !city || !shopState) {
      setError('Please fill all required fields.'); return;
    }
    setSaving(true); setError(''); setSuccess('');
    try {
      if (creatingNew || !selectedShop) {
        // Create new shop
        const res = await fetch(`${API_URL}/api/shops/onboard`, {
          method: 'POST', headers,
          body: JSON.stringify({ name: shopName, mobile: shopMobile, address, city, state: shopState, openTime, closeTime, numSeats: parseInt(numSeats), homeVisit }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create shop');
        const newShops = [...allShops, data.shop];
        setAllShops(newShops);
        setSelectedShopIdx(newShops.length - 1);
        setCreatingNew(false);
        setSuccess(`Shop "${data.shop.name}" created! 🎉`);
      } else {
        // Future: update shop — for now show message
        setSuccess('Shop details updated locally.');
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddService = async () => {
    if (!newServiceName || !newServicePrice) { setError('Name and price are required.'); return; }
    if (!newServiceImage) { setError('Please select a service image (required).'); return; }
    if (!selectedShop) { setError('Please create or select a shop first.'); return; }
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/shops/${selectedShop.id}/services`, {
        method: 'POST', headers,
        body: JSON.stringify({
          name: newServiceName, price: parseFloat(newServicePrice),
          duration: parseInt(newServiceDuration),
          barberIncentive: newServiceIncentive ? parseFloat(newServiceIncentive) : 0,
          imageBase64: newServiceImage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add service');
      setServices([...services, { ...data.service, imageBase64: newServiceImage }]);
      setNewServiceName(''); setNewServicePrice(''); setNewServiceDuration('30');
      setNewServiceIncentive(''); setNewServiceImage(null); // setNewServiceImageFile(null);
      // if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (e: any) { setError(e.message); }
  };

  const handleAddSeat = async () => {
    if (!selectedShop) return;
    try {
      const res = await fetch(`${API_URL}/api/shops/${selectedShop.id}/seats`, {
        method: 'POST', headers,
        body: JSON.stringify({ name: `Seat ${seats.length + 1}` }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add seat');
      setSeats([...seats, data.seat]);
    } catch (e: any) { setError(e.message); }
  };

  const handleSaveSeatName = async (seatId: string) => {
    if (!selectedShop || !editSeatName.trim()) return;
    try {
      const res = await fetch(`${API_URL}/api/shops/${selectedShop.id}/seats/${seatId}`, {
        method: 'PUT', headers,
        body: JSON.stringify({ name: editSeatName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update seat');
      setSeats(seats.map(s => s.id === seatId ? data.seat : s));
      setEditingSeatId(null);
      setEditSeatName('');
    } catch (e: any) { setError(e.message); }
  };

  const pickImage = () => { 
    // if (fileInputRef.current) fileInputRef.current.click(); 
    Alert.alert('Info', 'Image picking is not yet implemented for Android. Please use web for now.');
  };
  const onFileChange = (e: any) => {
    /*
    const file: File = e.target.files[0];
    if (!file) return;
    setNewServiceImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setNewServiceImage(ev.target?.result as string);
    reader.readAsDataURL(file);
    */
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={{ color: '#888', marginTop: 12 }}>Loading shops...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* ── Header + Tabs ── */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>Shop Settings ⚙️</Text>
          <TouchableOpacity
            style={styles.newShopBtn}
            onPress={() => { setCreatingNew(true); setActiveTab('Shop'); setError(''); setSuccess(''); }}
          >
            <Text style={styles.newShopBtnText}>+ New Shop</Text>
          </TouchableOpacity>
        </View>

        {/* Shop Selector Pills */}
        {allShops.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
            <View style={styles.shopPills}>
              {allShops.map((s, i) => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.shopPill, !creatingNew && selectedShopIdx === i && styles.shopPillActive]}
                  onPress={() => { setSelectedShopIdx(i); setCreatingNew(false); setError(''); setSuccess(''); }}
                >
                  <Text style={[styles.shopPillText, !creatingNew && selectedShopIdx === i && styles.shopPillTextActive]}>
                    🏪 {s.name}
                  </Text>
                </TouchableOpacity>
              ))}
              {creatingNew && (
                <View style={[styles.shopPill, styles.shopPillActive]}>
                  <Text style={[styles.shopPillText, styles.shopPillTextActive]}>✨ New Shop</Text>
                </View>
              )}
            </View>
          </ScrollView>
        )}

        {/* Sub Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
          <View style={styles.tabRow}>
            {TABS.map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.tabActive]}
                onPress={() => { setActiveTab(tab); setError(''); setSuccess(''); }}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
        {success ? <View style={styles.successBox}><Text style={styles.successText}>{success}</Text></View> : null}

        {/* ── SHOP TAB ── */}
        {activeTab === 'Shop' && (
          <View>
            {selectedShop && !creatingNew ? (
              <View style={styles.infoBanner}>
                <Text style={styles.infoBannerTitle}>🏪 {selectedShop.name}</Text>
                <Text style={styles.infoBannerSub}>
                  {selectedShop.city}, {selectedShop.state}  ·  💎 {selectedShop.pointsBalance} pts
                </Text>
              </View>
            ) : (
              <View style={[styles.infoBanner, { backgroundColor: ACCENT }]}>
                <Text style={styles.infoBannerTitle}>✨ Creating New Shop</Text>
                <Text style={styles.infoBannerSub}>Fill in your shop details below</Text>
              </View>
            )}

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Shop Information</Text>
              {[
                { label: 'Shop Name *', value: shopName, setter: setShopName, placeholder: 'e.g. Master Cuts' },
                { label: 'Shop Mobile *', value: shopMobile, setter: setShopMobile, placeholder: '10-digit number' },
                { label: 'Address *', value: address, setter: setAddress, placeholder: 'Street / Area' },
                { label: 'City *', value: city, setter: setCity, placeholder: 'e.g. Mumbai' },
                { label: 'State *', value: shopState, setter: setShopState, placeholder: 'e.g. Maharashtra' },
              ].map((f) => (
                <View key={f.label} style={styles.inputGroup}>
                  <Text style={styles.label}>{f.label}</Text>
                  <TextInput style={styles.input} value={f.value} onChangeText={f.setter} placeholder={f.placeholder} placeholderTextColor="#bbb" />
                </View>
              ))}
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>Open Time</Text>
                  <TextInput style={styles.input} value={openTime} onChangeText={setOpenTime} placeholder="09:00" placeholderTextColor="#bbb" />
                </View>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>Close Time</Text>
                  <TextInput style={styles.input} value={closeTime} onChangeText={setCloseTime} placeholder="20:00" placeholderTextColor="#bbb" />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>No. of Seats</Text>
                  <TextInput style={styles.input} value={numSeats} onChangeText={setNumSeats} keyboardType="number-pad" placeholderTextColor="#bbb" />
                </View>
              </View>
              <View style={styles.switchRow}>
                <View>
                  <Text style={styles.label}>Home Visit Service</Text>
                  <Text style={styles.switchDesc}>Offer barbers who visit customer homes</Text>
                </View>
                <Switch value={homeVisit} onValueChange={setHomeVisit} trackColor={{ true: ACCENT }} />
              </View>
              <TouchableOpacity style={[styles.saveBtn, saving && styles.saveBtnDisabled]} onPress={handleSaveShop} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> :
                  <Text style={styles.saveBtnText}>{(!selectedShop || creatingNew) ? '✨ Create Shop' : '💾 Update Shop'} →</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ── SERVICES TAB ── */}
        {activeTab === 'Services' && (
          <View>
            {!selectedShop && <View style={styles.errorBox}><Text style={styles.errorText}>⚠️ Select or create a shop first.</Text></View>}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Add New Service</Text>
              <Text style={styles.cardDesc}>
                {selectedShop ? `For: 🏪 ${selectedShop.name}` : 'No shop selected'}
              </Text>
              {/* Image */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Service Image <Text style={{ color: ACCENT }}>*</Text></Text>
                {/* <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFileChange} /> */}
                <View style={styles.imagePickerRow}>
                  <TouchableOpacity style={styles.imageThumbBox} onPress={pickImage}>
                    {newServiceImage
                      ? <Image source={{ uri: newServiceImage }} style={styles.imageThumb} resizeMode="cover" />
                      : <View style={styles.imageThumbPlaceholder}><Text style={{ fontSize: 28 }}>📷</Text></View>}
                  </TouchableOpacity>
                  <View style={styles.imagePickerInfo}>
                    <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImage}>
                      <Text style={styles.imagePickerBtnText}>📂 Choose Image</Text>
                    </TouchableOpacity>
                    <Text style={styles.imagePickerHint}>JPG or PNG, max 5MB</Text>
                    {newServiceImage && (
                      <TouchableOpacity onPress={() => { setNewServiceImage(null); setNewServiceImageFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}>
                        <Text style={styles.removeImageText}>✕ Remove</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
              {/* Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Service Name <Text style={{ color: ACCENT }}>*</Text></Text>
                <TextInput style={styles.input} value={newServiceName} onChangeText={setNewServiceName} placeholder="e.g. Haircut" placeholderTextColor="#bbb" />
              </View>
              {/* Price | Duration | Incentive */}
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>Price (₹) <Text style={{ color: ACCENT }}>*</Text></Text>
                  <TextInput style={styles.input} value={newServicePrice} onChangeText={setNewServicePrice} keyboardType="numeric" placeholder="150" placeholderTextColor="#bbb" />
                </View>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>Duration (mins)</Text>
                  <TextInput style={styles.input} value={newServiceDuration} onChangeText={setNewServiceDuration} keyboardType="number-pad" placeholder="30" placeholderTextColor="#bbb" />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>
                    Barber Incentive (₹)
                    {newServicePrice && newServiceIncentive
                      ? <Text style={{ color: '#1e8e3e', fontWeight: '700' }}> · {Math.round((parseFloat(newServiceIncentive) / parseFloat(newServicePrice)) * 100)}%</Text>
                      : null}
                  </Text>
                  <TextInput style={styles.input} value={newServiceIncentive} onChangeText={setNewServiceIncentive} keyboardType="numeric" placeholder="e.g. 100" placeholderTextColor="#bbb" />
                </View>
              </View>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddService}>
                <Text style={styles.saveBtnText}>+ Add Service</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>EXISTING SERVICES — {selectedShop?.name || ''}</Text>
            {services.length === 0
              ? <View style={styles.emptyBox}><Text style={styles.emptyText}>No services for this shop.</Text></View>
              : services.map((s, idx) => (
                <View key={s.id ?? idx} style={styles.listCard}>
                  {(s.imageBase64 || s.image)
                    ? <Image source={{ uri: s.imageBase64 || s.image }} style={styles.listCardImage} />
                    : <View style={styles.listCardImagePlaceholder}><Text>✂️</Text></View>}
                  <View style={styles.listCardLeft}>
                    <Text style={styles.listCardTitle}>{s.name}</Text>
                    <Text style={styles.listCardSub}>{s.duration} min · Incentive: ₹{s.barberIncentive ?? s.costHomeVisit ?? 0}</Text>
                  </View>
                  <Text style={styles.listCardPrice}>₹{s.costInShop ?? s.price}</Text>
                </View>
              ))
            }
          </View>
        )}

        {/* ── SEATS TAB ── */}
        {activeTab === 'Seats' && (
          <View>
            <View style={styles.card}>
              <View style={[styles.headerTop, { marginBottom: 4 }]}>
                <Text style={styles.cardTitle}>Seat Configuration</Text>
                {selectedShop && (
                  <TouchableOpacity style={styles.newShopBtn} onPress={handleAddSeat}>
                    <Text style={styles.newShopBtnText}>+ Add Seat</Text>
                  </TouchableOpacity>
                )}
              </View>
              {selectedShop
                ? <Text style={styles.cardDesc}>
                    Shop: <Text style={{ color: PRIMARY, fontWeight: '700' }}>{selectedShop.name}</Text>
                    {' · '}<Text style={styles.highlight}>{seats.length} seat{seats.length !== 1 ? 's' : ''}</Text> out of {selectedShop.numSeats} physical seats
                  </Text>
                : <Text style={styles.cardDesc}>No shop selected.</Text>}
              
              {seats.length === 0 && selectedShop && (
                <View style={styles.emptyBox}><Text style={styles.emptyText}>No seats configured yet. Add them to allow bookings.</Text></View>
              )}

              {seats.map((seat, i) => (
                <View key={seat.id} style={styles.seatRow}>
                  <View style={styles.seatIcon}><Text>💺</Text></View>
                  
                  {editingSeatId === seat.id ? (
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 10 }}>
                      <TextInput 
                        style={[styles.input, { flex: 1, height: 40, marginBottom: 0 }]} 
                        value={editSeatName} 
                        onChangeText={setEditSeatName} 
                        autoFocus
                      />
                      <TouchableOpacity 
                        style={{ backgroundColor: '#1e8e3e', padding: 8, borderRadius: 8 }}
                        onPress={() => handleSaveSeatName(seat.id)}
                      >
                        <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold' }}>Save</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={{ backgroundColor: '#f0f0f0', padding: 8, borderRadius: 8 }}
                        onPress={() => setEditingSeatId(null)}
                      >
                        <Text style={{ color: '#555', fontSize: 13, fontWeight: 'bold' }}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <>
                      <Text style={styles.seatLabel}>{seat.name}</Text>
                      <TouchableOpacity 
                        style={{ marginRight: 14, padding: 6 }} 
                        onPress={() => {
                          setEditingSeatId(seat.id);
                          setEditSeatName(seat.name);
                        }}
                      >
                        <Text style={{ fontSize: 16 }}>✏️</Text>
                      </TouchableOpacity>
                    </>
                  )}
                  
                  <View style={[styles.seatBadge, seat.assignedBarberId && { backgroundColor: '#fff3e0' }]}>
                    <Text style={[styles.seatBadgeText, seat.assignedBarberId && { color: '#e65100' }]}>
                      {seat.status === 'INACTIVE' ? 'Inactive' : seat.assignedBarberId ? 'Occupied' : 'Available'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── BARBERS TAB ── */}
        {activeTab === 'Barbers' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Barbers Management</Text>
              <Text style={styles.cardDesc}>
                {selectedShop ? `Manage barbers for: ${selectedShop.name}` : 'Select a shop first.'}
              </Text>
              
              <Text style={styles.sectionLabel}>ALLOCATED BARBERS</Text>
              {barbers.length === 0 ? (
                <View style={styles.emptyBox}><Text style={styles.emptyText}>No barbers assigned to this shop yet.</Text></View>
              ) : barbers.map((b) => (
                <View key={b.id} style={styles.listCard}>
                  <View style={styles.listCardIcon}><Text>💈</Text></View>
                  <View style={styles.listCardLeft}>
                    <Text style={styles.listCardTitle}>{b.user?.name || 'Unknown Barber'}</Text>
                    <Text style={styles.listCardSub}>{b.user?.mobile || 'No mobile'}</Text>
                    {b.assignedSeats && b.assignedSeats.length > 0 ? (
                      <View style={{ marginTop: 4, flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{ fontSize: 12, marginRight: 4 }}>🪑</Text>
                        <View style={{ backgroundColor: '#e6f4ea', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                          <Text style={{ fontSize: 11, color: '#1e8e3e', fontWeight: 'bold' }}>
                            {b.assignedSeats[0].name}
                          </Text>
                        </View>
                      </View>
                    ) : (
                      <View style={{ marginTop: 4, flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{ fontSize: 12, marginRight: 4 }}>🪑</Text>
                        <View style={{ backgroundColor: '#f1f3f4', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                          <Text style={{ fontSize: 11, color: '#5f6368', fontWeight: 'bold' }}>
                            No Seat Selected
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity 
                    style={styles.unallocateBtn}
                    onPress={() => handleUnallocateBarber(b.id)}
                  >
                    <Text style={styles.unallocateBtnText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))}

              <Text style={[styles.sectionLabel, { marginTop: 24 }]}>AVAILABLE UNALLOCATED BARBERS</Text>
              {unallocatedBarbers.length === 0 ? (
                <View style={styles.emptyBox}><Text style={styles.emptyText}>No unallocated barbers found on the platform.</Text></View>
              ) : unallocatedBarbers.map((ub) => (
                <View key={ub.id} style={styles.listCard}>
                  <View style={[styles.listCardIcon, { backgroundColor: '#f0f4ff' }]}><Text>👤</Text></View>
                  <View style={styles.listCardLeft}>
                    <Text style={styles.listCardTitle}>{ub.name}</Text>
                    <Text style={styles.listCardSub}>{ub.mobile}</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.allocateBtn}
                    onPress={() => handleAllocateBarber(ub.id)}
                  >
                    <Text style={styles.allocateBtnText}>Allocate</Text>
                  </TouchableOpacity>
                </View>
              ))}

            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const PRIMARY = '#1a1a2e';
const ACCENT = '#e94560';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0f2f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f2f5' },
  header: { backgroundColor: '#fff', paddingTop: 16, paddingHorizontal: 20, paddingBottom: 0, borderBottomWidth: 1, borderBottomColor: '#eee' },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: PRIMARY },
  newShopBtn: { backgroundColor: ACCENT, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  newShopBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  shopPills: { flexDirection: 'row', gap: 8, paddingBottom: 10 },
  shopPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#f0f0f0', borderWidth: 1.5, borderColor: 'transparent' },
  shopPillActive: { backgroundColor: '#fff0f3', borderColor: ACCENT },
  shopPillText: { fontSize: 13, fontWeight: '600', color: '#888' },
  shopPillTextActive: { color: ACCENT },
  tabScroll: { marginHorizontal: -20 },
  tabRow: { flexDirection: 'row', paddingHorizontal: 20 },
  tab: { marginRight: 4, paddingHorizontal: 18, paddingVertical: 10, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: ACCENT },
  tabText: { fontSize: 14, fontWeight: '600', color: '#999' },
  tabTextActive: { color: ACCENT },
  scroll: { padding: 16 },
  errorBox: { backgroundColor: '#fff0f0', borderRadius: 10, padding: 12, marginBottom: 14 },
  errorText: { color: ACCENT, fontSize: 13 },
  successBox: { backgroundColor: '#e6f4ea', borderRadius: 10, padding: 12, marginBottom: 14 },
  successText: { color: '#1e8e3e', fontSize: 13, fontWeight: '600' },
  infoBanner: { backgroundColor: PRIMARY, borderRadius: 14, padding: 16, marginBottom: 16 },
  infoBannerTitle: { color: '#fff', fontWeight: '700', fontSize: 16 },
  infoBannerSub: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 4 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: PRIMARY, marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#888', marginBottom: 16, lineHeight: 20 },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', color: '#555', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 10, paddingHorizontal: 14, height: 46, fontSize: 15, color: '#222', backgroundColor: '#fafafa' },
  row: { flexDirection: 'row' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingVertical: 4 },
  switchDesc: { fontSize: 11, color: '#aaa', marginTop: 2 },
  saveBtn: { backgroundColor: ACCENT, borderRadius: 12, height: 50, justifyContent: 'center', alignItems: 'center', marginTop: 4 },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#aaa', letterSpacing: 1, marginBottom: 10, marginTop: 4 },
  listCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  listCardLeft: { flex: 1 },
  listCardIcon: { width: 48, height: 48, borderRadius: 10, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  listCardImage: { width: 52, height: 52, borderRadius: 10, marginRight: 14, backgroundColor: '#eee' },
  listCardImagePlaceholder: { width: 52, height: 52, borderRadius: 10, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  listCardTitle: { fontSize: 15, fontWeight: '700', color: PRIMARY },
  listCardSub: { fontSize: 12, color: '#999', marginTop: 2 },
  listCardPrice: { fontSize: 18, fontWeight: '800', color: ACCENT },
  emptyBox: { padding: 30, alignItems: 'center' },
  emptyText: { color: '#bbb', fontSize: 14 },
  imagePickerRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  imageThumbBox: { width: 90, height: 90, borderRadius: 12, overflow: 'hidden', backgroundColor: '#f0f0f0', borderWidth: 1.5, borderColor: '#ddd', justifyContent: 'center', alignItems: 'center' },
  imageThumb: { width: 90, height: 90 },
  imageThumbPlaceholder: { width: 90, height: 90, justifyContent: 'center', alignItems: 'center' },
  imagePickerInfo: { flex: 1 },
  imagePickerBtn: { backgroundColor: PRIMARY, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, alignSelf: 'flex-start', marginBottom: 8 },
  imagePickerBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  imagePickerHint: { fontSize: 12, color: '#aaa', marginBottom: 6 },
  removeImageText: { color: ACCENT, fontSize: 13, fontWeight: '600' },
  seatRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  seatIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  seatLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: PRIMARY },
  seatBadge: { backgroundColor: '#e6f4ea', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  seatBadgeText: { color: '#1e8e3e', fontWeight: '700', fontSize: 12 },
  highlight: { color: ACCENT, fontWeight: '700' },
  allocateBtn: { backgroundColor: '#e6f4ea', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#a5d6a7' },
  allocateBtnText: { color: '#1e8e3e', fontWeight: 'bold', fontSize: 13 },
  unallocateBtn: { backgroundColor: '#fff0f0', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#ffcdd2' },
  unallocateBtnText: { color: ACCENT, fontWeight: 'bold', fontSize: 13 },
});
