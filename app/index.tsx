import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

type Destination = '/(onboarding)' | '/(auth)/register' | '/(tabs)';

export default function Index() {
  const [destination, setDestination] = useState<Destination | null>(null);

  useEffect(() => {
    async function resolve() {
      const [onboarding, token] = await AsyncStorage.multiGet([
        'onboarding_completed',
        'auth_access_token',
      ]);

      if (!onboarding[1]) return setDestination('/(onboarding)');
      if (!token[1]) return setDestination('/(auth)/login');
      setDestination('/(tabs)');
    }
    resolve();
  }, []);

  if (!destination) return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />;

  return <Redirect href={destination} />;
}
