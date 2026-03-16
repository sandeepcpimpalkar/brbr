import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CustomerDashboard() {
  const navigation = useNavigation<any>();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="px-5 pt-6">
        <View className="flex-row justify-between items-center mb-8">
          <View>
            <Text className="text-gray-500 text-lg">Welcome back,</Text>
            <Text className="text-3xl font-bold text-primary">Alex ✂️</Text>
          </View>
          <View className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
             <Text className="text-xl">🏆</Text>
          </View>
        </View>

        {/* Action Cards */}
        <Text className="text-xl font-bold mb-4 text-primary">What do you need today?</Text>
        <View className="flex-row justify-between mb-8">
            <TouchableOpacity 
              className="bg-accent rounded-2xl p-4 w-[48%] shadow-sm"
              onPress={() => navigation.navigate('Search')}
            >
                <Text className="text-3xl mb-2">💈</Text>
                <Text className="text-white font-bold text-lg">In-Shop</Text>
                <Text className="text-blue-100 text-sm">Book a seat</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              className="bg-secondary rounded-2xl p-4 w-[48%] shadow-sm"
              onPress={() => navigation.navigate('Search', { homeVisit: true })}
            >
                <Text className="text-3xl mb-2">🏠</Text>
                <Text className="text-white font-bold text-lg">Home Visit</Text>
                <Text className="text-gray-300 text-sm">Barber to you</Text>
            </TouchableOpacity>
        </View>

        {/* Appointments Queue Banner Placeholder */}
        <Text className="text-xl font-bold mb-4 text-primary">Upcoming Appointments</Text>
        <View className="bg-gray-50 rounded-2xl p-5 border border-gray-100 mb-6">
            <Text className="text-gray-500 text-center py-4">No upcoming appointments</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}
