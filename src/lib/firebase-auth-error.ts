import { FirebaseError } from 'firebase/app';

type AuthAction = 'login' | 'registrasi';

export function getFirebaseAuthErrorMessage(
  error: unknown,
  action: AuthAction,
) {
  if (!(error instanceof FirebaseError)) {
    return `Terjadi kesalahan saat ${action}.`;
  }

  switch (error.code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Email atau password salah.';
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/user-disabled':
      return 'Akun ini telah dinonaktifkan.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Coba lagi beberapa saat.';
    case 'auth/network-request-failed':
      return 'Tidak dapat terhubung. Periksa koneksi internet Anda.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar.';
    case 'auth/weak-password':
      return 'Password terlalu lemah.';
    case 'auth/operation-not-allowed':
      return 'Login email dan password belum diaktifkan di Firebase.';
    default:
      return error.message;
  }
}
