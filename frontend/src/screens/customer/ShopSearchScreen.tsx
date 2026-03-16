import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

export default function ShopSearchScreen() {
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState('');

  // Dummy Shop Data
  const shops = [
    { id: '1', name: 'Elite Cuts', address: '123 Main St, Central City', rating: 4.8 },
    { id: '2', name: 'The Grooming Lounge', address: '45 West Ave, Downtown', rating: 4.5 },
  ];

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-5 pt-6 pb-4 border-b border-gray-100">
        <Text className="text-2xl font-bold text-primary mb-4">Find a Barber</Text>
        <TextInput 
          className="bg-gray-100 px-4 py-3 rounded-xl text-lg"
          placeholder="Search by shop name or location..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>
      <FlatList 
        data={shops}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
            <TouchableOpacity 
                className="p-5 border-b border-gray-100 flex-row justify-between items-center"
                onPress={() => console.log('Navigate to Shop Details', item.id)}
            >
                <View>
                    <Text className="text-xl font-bold text-primary mb-1">{item.name}</Text>
                    <Text className="text-gray-500">{item.address}</Text>
                </View>
                <View className="bg-yellow-50 px-2 py-1 rounded-lg">
                    <Text className="text-yellow-600 font-bold">★ {item.rating}</Text>
                </View>
            </TouchableOpacity>
        )}
        ListEmptyComponent={() => (
            <View className="p-10 items-center">
                <Text className="text-gray-400">No shops found matching your search.</Text>
            </View>
        )}
      />
    </SafeAreaView>
  );
}
