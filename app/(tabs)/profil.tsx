
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  onAuthStateChanged,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore';

import { auth } from '../../config/firebase.config';
import db from '../../config/firestore.config';

export default function ProfilScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [photoURL, setPhotoURL] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Mengambil data akun Firebase dan Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setLoading(false);
        router.replace('/login');
        return;
      }

      setUser(currentUser);
      setEmail(currentUser.email ?? '');
      setPhotoURL(currentUser.photoURL);

      try {
        const userRef = doc(db, 'users', currentUser.uid);
        const snapshot = await getDoc(userRef);

        if (snapshot.exists()) {
          const data = snapshot.data();

          setUsername(
            data.username ?? currentUser.displayName ?? ''
          );

          setPhotoURL(
            data.photoURL ?? currentUser.photoURL
          );
        } else {
          setUsername(currentUser.displayName ?? '');
        }
      } catch (error) {
        console.error('Gagal mengambil profil:', error);
        setUsername(currentUser.displayName ?? '');
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Menyimpan perubahan username
  const handleSave = async () => {
    if (!user) return;

    const normalizedUsername = username.trim();

    if (!normalizedUsername) {
      Alert.alert('Perhatian', 'Nama pengguna tidak boleh kosong.');
      return;
    }

    setSaving(true);

    try {
      await updateProfile(user, {
        displayName: normalizedUsername,
      });

      await setDoc(
        doc(db, 'users', user.uid),
        {
          username: normalizedUsername,
        },
        { merge: true }
      );

      setUsername(normalizedUsername);
      setEditing(false);

      Alert.alert('Berhasil', 'Profil berhasil diperbarui.');
    } catch (error) {
      console.error('Gagal memperbarui profil:', error);
      Alert.alert('Gagal', 'Profil belum berhasil diperbarui.');
    } finally {
      setSaving(false);
    }
  };

  // Logout Firebase
  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await signOut(auth);

      // Auth listener juga akan mendeteksi user null.
      router.replace('/login');
    } catch (error) {
      console.error('Logout error:', error);

      Alert.alert(
        'Logout Gagal',
        'Terjadi kesalahan saat keluar dari akun. Silakan coba lagi.'
      );

      setLoggingOut(false);
    }
  };

  // Tampilan loading
  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f7f8f3]">
        <ActivityIndicator size="large" color="#54765c" />
        <Text className="mt-3 text-[#647267]">
          Memuat profil...
        </Text>
      </View>
    );
  }

  // Jika pengguna belum login
  if (!user) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f7f8f3]">
        <ActivityIndicator size="large" color="#54765c" />
        <Text className="mt-3 text-[#647267]">
          Mengarahkan ke halaman login...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-[#f7f8f3]"
      showsVerticalScrollIndicator={false}
    >
      <View className="px-6 pt-12 pb-10">

        {/* Header */}
        <Text className="text-2xl font-bold text-[#263d2d]">
          Profil Saya
        </Text>

        <Text className="mt-1 text-sm text-[#7c897d]">
          Kelola informasi akun NapasAI kamu
        </Text>

        {/* Profile Card */}
        <View className="mt-7 items-center rounded-3xl bg-white p-6">

          <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#e5eee3]">
            {photoURL ? (
              <Image
                source={{ uri: photoURL }}
                className="h-full w-full"
              />
            ) : (
              <Text className="text-4xl font-bold text-[#54765c]">
                {username
                  ? username.charAt(0).toUpperCase()
                  : 'N'}
              </Text>
            )}
          </View>

          <Text className="mt-4 text-xl font-bold text-[#263d2d]">
            {username || 'Pengguna NapasAI'}
          </Text>

          <Text className="mt-1 text-sm text-[#89948a]">
            {email}
          </Text>

          <View className="mt-4 rounded-full bg-[#e8f1e6] px-4 py-2">
            <Text className="text-xs font-semibold text-[#54765c]">
              Anggota NapasAI
            </Text>
          </View>
        </View>

        {/* Account Information */}
        <View className="mt-6 rounded-3xl bg-white p-5">

          <Text className="text-lg font-bold text-[#263d2d]">
            Informasi Akun
          </Text>

          <Text className="mb-2 mt-5 text-xs font-semibold text-[#89948a]">
            NAMA PENGGUNA
          </Text>

          {editing ? (
            <TextInput
              value={username}
              onChangeText={setUsername}
              placeholder="Masukkan nama pengguna"
              placeholderTextColor="#a0aaa0"
              className="rounded-xl border border-[#dce6da] bg-[#f7f8f3] px-4 py-3 text-[#263d2d]"
            />
          ) : (
            <Text className="text-base font-medium text-[#344b38]">
              {username || '-'}
            </Text>
          )}

          <View className="my-5 h-px bg-[#edf0eb]" />

          <Text className="mb-2 text-xs font-semibold text-[#89948a]">
            EMAIL
          </Text>

          <Text className="text-base font-medium text-[#344b38]">
            {email || '-'}
          </Text>

          <TouchableOpacity
            onPress={() => {
              if (editing) {
                handleSave();
              } else {
                setEditing(true);
              }
            }}
            disabled={saving}
            className="mt-6 items-center rounded-xl bg-[#54765c] py-3"
          >
            <Text className="font-semibold text-white">
              {saving
                ? 'Menyimpan...'
                : editing
                  ? 'Simpan Perubahan'
                  : 'Edit Profil'}
            </Text>
          </TouchableOpacity>

          {editing && (
            <TouchableOpacity
              onPress={() => {
                setUsername(user.displayName ?? '');
                setEditing(false);
              }}
              className="mt-3 items-center py-2"
            >
              <Text className="font-medium text-[#7c897d]">
                Batal
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* About */}
        <View className="mt-6 rounded-3xl bg-white p-5">

          <Text className="text-lg font-bold text-[#263d2d]">
            Tentang NapasAI
          </Text>

          <Text className="mt-2 text-sm leading-6 text-[#7c897d]">
            NapasAI membantu kamu mendapatkan informasi,
            edukasi, dan layanan kesehatan pernapasan.
          </Text>

          <Text className="mt-3 text-xs text-[#a0aaa0]">
            Versi aplikasi 1.0.0
          </Text>
        </View>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          disabled={loggingOut}
          className={`mt-7 items-center rounded-2xl border border-red-200 bg-white py-4 ${
            loggingOut ? 'opacity-50' : ''
          }`}
        >
          {loggingOut ? (
            <ActivityIndicator color="#ef4444" />
          ) : (
            <Text className="font-bold text-red-500">
              Keluar dari Akun
            </Text>
          )}
        </TouchableOpacity>

        <Text className="mt-6 text-center text-xs text-[#a0aaa0]">
          NapasAI © 2026
        </Text>

      </View>
    </ScrollView>
  );
}
