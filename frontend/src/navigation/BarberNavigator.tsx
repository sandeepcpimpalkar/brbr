import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import BarberDashboard from '../screens/barber/BarberDashboard';
import ProfileScreen from '../screens/shared/ProfileScreen';

const Tab = createBottomTabNavigator();

export default function BarberNavigator() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Dashboard" component={BarberDashboard} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
