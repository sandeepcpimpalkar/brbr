import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';

export default function AppointmentBookingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { shopId } = route.params || { shopId: '1' };

  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const services = [
    { id: '1', name: 'Haircut', price: '₹150', duration: '30 min' },
    { id: '2', name: 'Beard Trim', price: '₹100', duration: '20 min' },
    { id: '3', name: 'Hair Color', price: '₹400', duration: '60 min' }
  ];

  const timeSlots = ['09:00 AM', '09:30 AM', '10:00 AM', '11:00 AM', '02:00 PM', '04:30 PM'];

  const handleBooking = () => {
    if (!selectedService || !selectedTime) {
        Alert.alert('Incomplete', 'Please select a service and a time slot.');
        return;
    }
    Alert.alert('Success', 'Your appointment has been booked!', [
        { text: 'OK', onPress: () => navigation.navigate('CustomerDashboard') }
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1 px-5 pt-6">
        <View className="mb-8">
            <Text className="text-3xl font-bold text-primary mb-2">Book Appointment</Text>
            <Text className="text-gray-500">Master Cuts Barber Shop</Text>
        </View>

        {/* Services List */}
        <Text className="text-xl font-bold text-gray-800 mb-4">Select Service</Text>
        <View className="mb-8">
            {services.map((service) => (
                <TouchableOpacity 
                    key={service.id}
                    className={`p-4 rounded-xl mb-3 flex-row justify-between items-center border ${selectedService === service.id ? 'border-primary bg-blue-50' : 'border-gray-200 bg-white'}`}
                    onPress={() => setSelectedService(service.id)}
                >
                    <View>
                        <Text className={`text-lg font-bold ${selectedService === service.id ? 'text-primary' : 'text-gray-800'}`}>{service.name}</Text>
                        <Text className="text-gray-500 text-sm">{service.duration}</Text>
                    </View>
                    <Text className={`font-bold ${selectedService === service.id ? 'text-primary' : 'text-gray-600'}`}>{service.price}</Text>
                </TouchableOpacity>
            ))}
        </View>

        {/* Time Slots */}
        <Text className="text-xl font-bold text-gray-800 mb-4">Select Time</Text>
        <View className="flex-row flex-wrap justify-between mb-8">
            {timeSlots.map((time, index) => (
                <TouchableOpacity 
                    key={index}
                    className={`w-[31%] py-3 rounded-lg mb-3 items-center border ${selectedTime === time ? 'bg-primary border-primary' : 'bg-white border-gray-200'}`}
                    onPress={() => setSelectedTime(time)}
                >
                    <Text className={`font-bold ${selectedTime === time ? 'text-white' : 'text-gray-600'}`}>{time}</Text>
                </TouchableOpacity>
            ))}
        </View>
      </ScrollView>

      {/* Checkout Footer */}
      <View className="p-5 bg-white border-t border-gray-100">
          <TouchableOpacity 
            className="bg-primary w-full py-4 rounded-xl items-center shadow-md shadow-blue-200"
            onPress={handleBooking}
          >
              <Text className="text-white font-bold text-lg">Confirm Booking</Text>
          </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
