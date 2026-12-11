
import "../global.css";
import { Stack, router, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../config/firebase.config";

export default function RootLayout() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(auth.currentUser);
  const segments = useSegments();

  // Memantau perubahan status login Firebase.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  // Mengatur akses halaman berdasarkan status login.
  useEffect(() => {
    if (!authReady) return;

    const firstSegment = segments[0];
    const isAuthScreen =
      firstSegment === "login" ||
      firstSegment === "register";

    if (user && isAuthScreen) {
      router.replace("/home");
    } else if (!user && !isAuthScreen) {
      router.replace("/login");
    }
  }, [user, segments, authReady]);

  // Tunggu Firebase memeriksa sesi login.
  if (!authReady) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#f7f8f3",
        }}
      >
        <ActivityIndicator size="large" color="#07866f" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
