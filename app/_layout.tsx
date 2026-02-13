import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ headerShown: true, title: 'Transport Survey' }} />
        <Stack.Screen name="survey" options={{ headerShown: false }} />
        <Stack.Screen name="history" options={{ headerShown: true, title: 'Trip History' }} />
        <Stack.Screen name="completed" options={{ headerShown: true, title: 'Trip Complete' }} />
      </Stack>
    </>
  );
}