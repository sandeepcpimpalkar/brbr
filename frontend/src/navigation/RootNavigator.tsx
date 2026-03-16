import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import AuthNavigator from './AuthNavigator';
import CustomerNavigator from './CustomerNavigator';
import AdminNavigator from './AdminNavigator';
import BarberNavigator from './BarberNavigator';
import EditProfileScreen from '../screens/shared/EditProfileScreen';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { token, user } = useSelector((state: RootState) => state.auth);

  if (!token || !user) {
    return (
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    );
  }

  // Determine which tab navigator to show based on Role
  const RoleTabs = () => {
    if (user.role === 'SUPER_ADMIN' || user.role === 'SHOP_ADMIN') {
      return <AdminNavigator />;
    } else if (user.role === 'BARBER') {
      return <BarberNavigator />;
    } else {
      return <CustomerNavigator />;
    }
  };

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {/* Main Tabs for the specific role */}
        <Stack.Screen name="MainTabs" component={RoleTabs} />
        
        {/* Shared Screens that overlay the tabs */}
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
