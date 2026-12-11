
import { Stack, router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { setDoc, doc, serverTimestamp } from 'firebase/firestore';

import { PasswordVisibilityIcon } from '../src/components/password-visibility-icon';
import { auth } from '../config/firebase.config';
import db from '../config/firestore.config';
import { getFirebaseAuthErrorMessage } from '../src/lib/firebase-auth-error';
import {
  hasPasswordRequirements,
  isGmailAddress,
} from '../src/lib/local-auth';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

export default function RegisterScreen() {
  const usernameInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleRegister() {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim();

    // Validasi input
    if (!normalizedEmail || !normalizedUsername || !password || !confirmPassword) {
      setError('Semua field wajib diisi.');
      return;
    }

    if (!isGmailAddress(normalizedEmail)) {
      setError('Gunakan alamat email dengan domain @gmail.com.');
      return;
    }

    if (!hasPasswordRequirements(password)) {
      setError(
        'Password minimal 8 karakter, harus mengandung angka, dan 1 karakter unik.',
      );
      return;
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak sama.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    let accountCreated = false;

    try {
      // 1. Membuat akun Firebase Authentication
      const { user } = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        password,
      );

      accountCreated = true;

      // 2. Menyimpan username ke Firebase Authentication
      await updateProfile(user, {
        displayName: normalizedUsername,
      });

      // 3. Menyimpan profil pengguna ke Cloud Firestore
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        username: normalizedUsername,
        email: normalizedEmail,
        photoURL: user.photoURL ?? null,
        createdAt: serverTimestamp(),
      });

      // 4. Registrasi berhasil
      Alert.alert(
        'Registrasi Berhasil',
        'Akun NapasAI kamu berhasil dibuat.',
        [
          {
            text: 'Lanjutkan',
            onPress: () => router.replace('/home'),
          },
        ],
      );
    } catch (requestError) {
      if (accountCreated) {
        // Akun Auth sudah terbentuk, tetapi proses profil gagal.
        Alert.alert(
          'Akun berhasil dibuat',
          'Akun Firebase sudah terdaftar, tetapi profil belum berhasil disimpan. Silakan hubungi pengelola aplikasi.',
          [
            {
              text: 'Lanjutkan',
              onPress: () => router.replace('/home'),
            },
          ],
        );
      } else {
        setError(
          getFirebaseAuthErrorMessage(requestError, 'registrasi'),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 items-center justify-center bg-[#f7f9fc]"
    >
      <Stack.Screen options={{ title: 'Register' }} />

      <ScrollView
        alwaysBounceVertical
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 24,
          paddingBottom: 48,
          width: '100%',
        }}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        showsVerticalScrollIndicator
      >
        <View className="self-center w-full max-w-[420px]">
          <Text className="text-[#172033] text-3xl font-bold mb-2">
            Buat akun
          </Text>

          <Text className="text-[#667085] text-base mb-8">
            Daftar untuk mulai menggunakan aplikasi.
          </Text>

          <Text className="text-[#344054] text-sm font-semibold mb-2">
            Email
          </Text>

          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            editable={!isSubmitting}
            keyboardType="email-address"
            onChangeText={setEmail}
            onSubmitEditing={() => usernameInputRef.current?.focus()}
            placeholder="Masukkan email"
            placeholderTextColor="#8a94a6"
            returnKeyType="next"
            className="bg-white border border-[#d0d5dd] rounded-[10px] text-[#172033] text-base mb-5 px-[14px] py-[13px]"
            textContentType="emailAddress"
            value={email}
          />

          <Text className="text-[#344054] text-sm font-semibold mb-2">
            Username
          </Text>

          <TextInput
            ref={usernameInputRef}
            autoCapitalize="none"
            autoComplete="username"
            autoCorrect={false}
            editable={!isSubmitting}
            onChangeText={setUsername}
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            placeholder="Masukkan username"
            placeholderTextColor="#8a94a6"
            returnKeyType="next"
            className="bg-white border border-[#d0d5dd] rounded-[10px] text-[#172033] text-base mb-5 px-[14px] py-[13px]"
            textContentType="username"
            value={username}
          />

          <Text className="text-[#344054] text-sm font-semibold mb-2">
            Password
          </Text>

          <View className="flex-row items-center bg-white border border-[#d0d5dd] rounded-[10px] mb-5">
            <TextInput
              ref={passwordInputRef}
              autoCapitalize="none"
              autoComplete="new-password"
              editable={!isSubmitting}
              onChangeText={setPassword}
              onSubmitEditing={() => void handleRegister()}
              placeholder="Masukkan password"
              placeholderTextColor="#8a94a6"
              returnKeyType="next"
              secureTextEntry={!isPasswordVisible}
              className="flex-1 text-[#172033] text-base px-[14px] py-[13px]"
              textContentType="newPassword"
              value={password}
            />

            <Pressable
              accessibilityLabel={
                isPasswordVisible
                  ? 'Sembunyikan password'
                  : 'Tampilkan password'
              }
              accessibilityRole="button"
              accessibilityState={{ selected: isPasswordVisible }}
              onPress={() => setIsPasswordVisible((visible) => !visible)}
              className="px-3 py-3"
            >
              <PasswordVisibilityIcon visible={isPasswordVisible} />
            </Pressable>
          </View>

          <Text className="text-[#344054] text-sm font-semibold mb-2">
            Konfirmasi password
          </Text>

          <View className="flex-row items-center bg-white border border-[#d0d5dd] rounded-[10px] mb-5">
            <TextInput
              autoCapitalize="none"
              autoComplete="new-password"
              editable={!isSubmitting}
              onChangeText={setConfirmPassword}
              onSubmitEditing={() => void handleRegister()}
              placeholder="Ulangi password"
              placeholderTextColor="#8a94a6"
              returnKeyType="go"
              secureTextEntry={!isConfirmPasswordVisible}
              className="flex-1 text-[#172033] text-base px-[14px] py-[13px]"
              textContentType="newPassword"
              value={confirmPassword}
            />

            <Pressable
              accessibilityLabel={
                isConfirmPasswordVisible
                  ? 'Sembunyikan konfirmasi password'
                  : 'Tampilkan konfirmasi password'
              }
              accessibilityRole="button"
              accessibilityState={{ selected: isConfirmPasswordVisible }}
              onPress={() =>
                setIsConfirmPasswordVisible((visible) => !visible)
              }
              className="px-3 py-3"
            >
              <PasswordVisibilityIcon visible={isConfirmPasswordVisible} />
            </Pressable>
          </View>

          {error ? (
            <Text className="text-[#b42318] text-sm mb-3">
              {error}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isSubmitting }}
            disabled={isSubmitting}
            onPress={() => void handleRegister()}
            className={`min-h-[50px] items-center justify-center bg-blue-600 rounded-[10px] px-[18px] py-3 ${
              isSubmitting ? 'opacity-60' : 'active:opacity-85'
            }`}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-white text-base font-semibold">
                Register
              </Text>
            )}
          </Pressable>

          <Pressable
            disabled={isSubmitting}
            onPress={() => router.replace('/login')}
            className="items-center mt-5 p-2"
          >
            <Text className="text-blue-600 text-[15px] font-semibold">
              Sudah punya akun? Login
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
