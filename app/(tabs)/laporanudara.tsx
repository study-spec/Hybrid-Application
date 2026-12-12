import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'expo-router';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import * as Location from 'expo-location';

type AirData = {
  lokasi: string;
  aqi: number;
  pm25: number;
  pm10: number;
  suhu: number;
  kelembaban: number;
  waktu: string;
};

type ChartPoint = {
  time: string;
  value: number;
};

const getAirStatus = (aqi: number) => {
  if (aqi <= 50) {
    return {
      status: 'Baik',
      color: '#287A48',
      background: '#E5F2E8',
      icon: '🌿',
      description:
        'Kualitas udara tergolong baik. Aktivitas di luar ruangan umumnya dapat dilakukan.',
    };
  }

  if (aqi <= 100) {
    return {
      status: 'Sedang',
      color: '#9A7800',
      background: '#FFF5D6',
      icon: '🌤️',
      description:
        'Kualitas udara masih dapat diterima, tetapi kelompok yang sangat sensitif perlu memperhatikan kondisi kesehatan.',
    };
  }

  if (aqi <= 150) {
    return {
      status: 'Tidak Sehat bagi Kelompok Sensitif',
      color: '#C47720',
      background: '#FFF0DF',
      icon: '😷',
      description:
        'Kelompok sensitif seperti anak-anak, lansia, dan penderita gangguan pernapasan sebaiknya membatasi aktivitas di luar.',
    };
  }

  if (aqi <= 200) {
    return {
      status: 'Tidak Sehat',
      color: '#C64B43',
      background: '#FCE9E7',
      icon: '⚠️',
      description:
        'Setiap orang dapat mulai mengalami dampak kesehatan. Batasi aktivitas di luar ruangan.',
    };
  }

  if (aqi <= 300) {
    return {
      status: 'Sangat Tidak Sehat',
      color: '#8B4A91',
      background: '#F3E8F5',
      icon: '🚨',
      description:
        'Risiko kesehatan meningkat. Hindari aktivitas luar ruangan yang tidak diperlukan.',
    };
  }

  return {
    status: 'Berbahaya',
    color: '#8B2929',
    background: '#F9E2E2',
    icon: '⛔',
    description:
      'Kondisi udara berbahaya. Sebisa mungkin tetap berada di dalam ruangan.',
  };
};

const LaporanUdaraScreen = () => {
  const [periode, setPeriode] = useState('Hari ini');
  const [data, setData] = useState<AirData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartError, setChartError] = useState('');

  const fetchChartData = useCallback(
    async (latitude: number, longitude: number) => {
      try {
        setChartLoading(true);
        setChartError('');

        const url =
          `https://air-quality-api.open-meteo.com/v1/air-quality` +
          `?latitude=${latitude}` +
          `&longitude=${longitude}` +
          `&hourly=pm2_5` +
          `&past_days=1` +
          `&forecast_days=1` +
          `&timezone=auto`;

        const response = await fetch(url);

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`API Error ${response.status}: ${errorText}`);
        }

        const result = await response.json();
        const times: string[] = result.hourly?.time ?? [];
        const values: (number | null)[] =
          result.hourly?.pm2_5 ?? [];

        const now = new Date();
        const points: ChartPoint[] = times
          .map((time, index) => {
            const value = values[index];

            return {
              time,
              value: value ?? Number.NaN,
            };
          })
          .filter((item) => {
            const date = new Date(item.time);

            return (
              Number.isFinite(item.value) &&
              Number.isFinite(date.getTime()) &&
              date <= now
            );
          });

        if (points.length === 0) {
          throw new Error(
            'API berhasil diakses, tetapi belum menyediakan data PM2.5 untuk lokasi ini.'
          );
        }

        setChartData(points);
      } catch (error: unknown) {
        console.error('Chart Error:', error);
        setChartData([]);
        setChartError(
          error instanceof Error
            ? error.message
            : 'Gagal memuat grafik PM2.5.'
        );
      } finally {
        setChartLoading(false);
      }
    },
    []
  );


  const fetchAirQuality = useCallback(async () => {
    try {
      setErrorMessage('');

      // Meminta izin lokasi
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        throw new Error(
          'Izin lokasi belum diberikan. Aktifkan izin lokasi untuk melihat kualitas udara di sekitarmu.'
        );
      }

      // Mengambil koordinat perangkat
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      // Mengambil nama lokasi
      let locationName = 'Lokasi saat ini';

      try {
        const addresses = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        if (addresses.length > 0) {
          const address = addresses[0];

          locationName =
            address.city ||
            address.subregion ||
            address.region ||
            'Lokasi saat ini';
        }
      } catch (error) {
        console.log('Gagal mendapatkan nama lokasi:', error);
      }

      // Mengambil data kualitas udara
      const airUrl =
        `https://air-quality-api.open-meteo.com/v1/air-quality` +
        `?latitude=${latitude}` +
        `&longitude=${longitude}` +
        `&current=us_aqi,pm2_5,pm10` +
        `&timezone=auto`;

      // Mengambil data cuaca
      const weatherUrl =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${latitude}` +
        `&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m` +
        `&timezone=auto`;

      const [airResponse, weatherResponse] = await Promise.all([
        fetch(airUrl),
        fetch(weatherUrl),
      ]);

      if (!airResponse.ok || !weatherResponse.ok) {
        throw new Error('Gagal mengambil data dari server.');
      }

      const airResult = await airResponse.json();
      const weatherResult = await weatherResponse.json();

      const aqi = airResult.current?.us_aqi;
      const pm25 = airResult.current?.pm2_5;
      const pm10 = airResult.current?.pm10;
      const temperature = weatherResult.current?.temperature_2m;
      const humidity =
        weatherResult.current?.relative_humidity_2m;

      if (
        aqi == null ||
        pm25 == null ||
        pm10 == null ||
        temperature == null ||
        humidity == null
      ) {
        throw new Error(
          'Data kualitas udara belum tersedia untuk lokasi ini.'
        );
      }

      setData({
        lokasi: locationName,
        aqi: Math.round(aqi),
        pm25: Number(pm25),
        pm10: Number(pm10),
        suhu: Number(temperature),
        kelembaban: Number(humidity),
        waktu: airResult.current.time || new Date().toISOString(),
      });
      await fetchChartData(latitude, longitude);
    } catch (error: unknown) {
      console.error('Air Quality Error:', error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan saat mengambil data kualitas udara.'
      );
    }
  }, [fetchChartData]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchAirQuality();
      setLoading(false);
    };

    loadData();
  }, [fetchAirQuality]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAirQuality();
    setRefreshing(false);
  };

  const kelompok = [
    {
      icon: '👶',
      nama: 'Balita dan Anak-anak',
      deskripsi:
        'Kelompok ini lebih rentan terhadap polusi udara karena sistem pernapasan mereka masih berkembang.',
    },
    {
      icon: '👵',
      nama: 'Lansia',
      deskripsi:
        'Lansia memiliki risiko lebih tinggi terhadap dampak polusi udara.',
    },
    {
      icon: '🤰',
      nama: 'Ibu Hamil',
      deskripsi:
        'Ibu hamil perlu memperhatikan paparan polusi udara untuk menjaga kesehatan.',
    },
    {
      icon: '🤧',
      nama: 'Penderita Asma',
      deskripsi:
        'Hindari pemicu dan ikuti rencana penanganan medis.',
    },
  ];

  const tips = [
    'Gunakan masker yang sesuai saat berada di luar ruangan.',
    'Hindari aktivitas fisik berat saat kualitas udara buruk.',
    'Tutup jendela ketika udara di luar tercemar.',
    'Gunakan penyaring udara jika tersedia.',
    'Segera kurangi paparan jika mengalami gangguan pernapasan.',
  ];

  const airStatus = data ? getAirStatus(data.aqi) : null;

  const parameter = data
    ? [
        {
          icon: '🌫️',
          name: 'PM2.5',
          nilai: `${data.pm25.toFixed(1)} µg/m³`,
        },
        {
          icon: '🌫️',
          name: 'PM10',
          nilai: `${data.pm10.toFixed(1)} µg/m³`,
        },
        {
          icon: '🌡️',
          name: 'Suhu',
          nilai: `${data.suhu}°C`,
        },
        {
          icon: '💧',
          name: 'Kelembapan',
          nilai: `${data.kelembaban}%`,
        },
      ]
    : [];

  return (
    <ScrollView
      className="flex-1 bg-[#F7F8F3]"
      showsVerticalScrollIndicator={false}
    >
      <View className="px-5 pt-6 pb-10">

        {/* HEADER */}
        <View className="mb-6">
          <Text className="text-2xl font-bold text-[#26382E]">
            Pantauan Udara
          </Text>

          <Text className="mt-1 text-sm text-gray-500">
            Pantau kondisi udara dan risiko paparan asap.
          </Text>

          <View className="mt-4 flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center">
              <Text className="text-base">📍</Text>
              <Text className="ml-2 text-sm font-medium text-gray-600">
                {data?.lokasi || 'Mendeteksi lokasi...'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleRefresh}
              disabled={refreshing || loading}
              className="rounded-xl bg-[#EAF3EC] px-3 py-2"
            >
              <Text className="text-xs font-bold text-[#287A48]">
                {refreshing ? 'Memuat...' : '↻ Perbarui'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* LOADING */}
        {loading && (
          <View className="mb-6 items-center rounded-3xl bg-white p-8">
            <ActivityIndicator size="large" color="#287A48" />
            <Text className="mt-3 text-sm text-gray-500">
              Mengambil data kualitas udara...
            </Text>
          </View>
        )}

        {/* ERROR */}
        {!loading && errorMessage !== '' && (
          <View className="mb-6 rounded-2xl border border-red-100 bg-red-50 p-5">
            <Text className="text-base font-bold text-red-700">
              Gagal Memuat Data
            </Text>

            <Text className="mt-2 text-sm leading-5 text-red-600">
              {errorMessage}
            </Text>

            <TouchableOpacity
              onPress={handleRefresh}
              className="mt-4 items-center rounded-xl bg-[#287A48] p-3"
            >
              <Text className="font-bold text-white">
                Coba Lagi
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* DATA KUALITAS UDARA */}
        {!loading && data && airStatus && (
          <>
            <View
              className="mb-7 rounded-3xl p-5"
              style={{ backgroundColor: airStatus.background }}
            >
              <Text className="text-xs font-bold tracking-widest text-[#64836D]">
                KUALITAS UDARA SAAT INI
              </Text>

              <View className="mt-4 flex-row items-center justify-between">
                <View className="flex-1">
                  <Text
                    className="text-2xl font-bold"
                    style={{ color: airStatus.color }}
                  >
                    {airStatus.status}
                  </Text>

                  <Text className="mt-1 text-sm text-gray-500">
                    US Air Quality Index
                  </Text>
                </View>

                <View className="ml-2 h-16 w-16 items-center justify-center rounded-2xl bg-white">
                  <Text className="text-3xl">
                    {airStatus.icon}
                  </Text>
                </View>
              </View>

              <View className="mt-5">
                <Text
                  className="text-5xl font-bold"
                  style={{ color: airStatus.color }}
                >
                  {data.aqi}
                </Text>

                <Text className="mt-1 text-sm text-gray-500">
                  Indeks kualitas udara (AQI)
                </Text>
              </View>

              <View className="mt-4 rounded-xl bg-white/70 p-3">
                <Text className="text-sm leading-5 text-[#496352]">
                  {airStatus.description}
                </Text>
              </View>
            </View>

            {/* PARAMETER */}
            <View className="mb-7">
              <Text className="mb-4 text-lg font-bold text-[#26382E]">
                Detail Parameter Udara
              </Text>

              <View className="flex-row flex-wrap justify-between">
                {parameter.map((item, index) => (
                  <View
                    key={index}
                    className="mb-3 w-[48%] rounded-2xl border border-gray-100 bg-white p-4"
                  >
                    <Text className="text-2xl">
                      {item.icon}
                    </Text>

                    <Text className="mt-3 text-sm text-gray-500">
                      {item.name}
                    </Text>

                    <Text className="mt-1 text-lg font-bold text-[#26382E]">
                      {item.nilai}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* RIWAYAT */}
            <View className="mb-7">
              <Text className="text-lg font-bold text-[#26382E]">
                Riwayat Kualitas Udara
              </Text>

              <Text className="mt-1 text-sm text-gray-500">
                Perubahan konsentrasi PM2.5 berdasarkan waktu.
              </Text>

              <View className="mt-4 flex-row rounded-xl bg-gray-100 p-1">
                {['Hari ini', '7 Hari', '30 Hari'].map((item) => (
                  <TouchableOpacity
                    key={item}
                    onPress={() => setPeriode(item)}
                    className={`flex-1 items-center rounded-lg py-2 ${
                      periode === item
                        ? 'bg-[#287A48]'
                        : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        periode === item
                          ? 'text-white'
                          : 'text-gray-500'
                      }`}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View className="mt-3 rounded-2xl bg-white p-4">
                <Text className="font-bold text-[#26382E]">
                  Grafik PM2.5
                </Text>

                <Text className="mt-1 text-xs text-gray-400">
                  Konsentrasi partikel PM2.5 (µg/m³)
                </Text>

                {chartLoading ? (
                  <View className="items-center py-10">
                    <ActivityIndicator color="#287A48" />
                    <Text className="mt-2 text-xs text-gray-400">
                      Memuat grafik...
                    </Text>
                  </View>
                ) : chartError !== '' ? (
                  <Text className="py-8 text-center text-sm text-red-500">
                    {chartError}
                  </Text>
                ) : chartData.length > 0 ? (
                  <>
                    <View className="mt-5 flex-row items-end">
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                      >
                        {(() => {
                          const maxValue = Math.max(
                            ...chartData.map((item) => item.value),
                            1
                          );

                          return chartData.map((item, index) => {
                            const barHeight = Math.max(
                              (item.value / maxValue) * 125,
                              4
                            );
                            const hour = item.time.slice(11, 16);

                            return (
                              <View
                                key={`${item.time}-${index}`}
                                className="mr-2 w-9 items-center"
                              >
                                <Text className="mb-2 text-[9px] text-gray-500">
                                  {index % 3 === 0
                                    ? item.value.toFixed(0)
                                    : ''}
                                </Text>

                                <View
                                  className="w-5 justify-end overflow-hidden rounded-t-md bg-[#EAF3EC]"
                                  style={{ height: 130 }}
                                >
                                  <View
                                    className="w-full rounded-t-md bg-[#287A48]"
                                    style={{ height: barHeight }}
                                  />
                                </View>

                                <Text className="mt-2 text-[9px] text-gray-400">
                                  {index % 3 === 0 ? hour : ''}
                                </Text>
                              </View>
                            );
                          });
                        })()}
                      </ScrollView>
                    </View>

                    <View className="mt-4 rounded-xl bg-[#EAF3EC] p-3">
                      <Text className="text-xs text-[#496352]">
                        Rata-rata PM2.5:{' '}
                        <Text className="font-bold">
                          {(
                            chartData.reduce(
                              (total, item) => total + item.value,
                              0
                            ) / chartData.length
                          ).toFixed(1)}{' '}
                          µg/m³
                        </Text>
                      </Text>
                    </View>

                    <Text className="mt-3 text-center text-[10px] text-gray-400">
                      Data historis per jam dari Open-Meteo.
                    </Text>
                  </>
                ) : (
                  <Text className="py-8 text-center text-sm text-gray-400">
                    Belum ada data grafik.
                  </Text>
                )}
              </View>
            </View>

            {/* KELOMPOK RENTAN */}
            <View className="mb-7">
              <Text className="mb-4 text-lg font-bold text-[#26382E]">
                Dampak terhadap Kelompok Rentan
              </Text>

              {kelompok.map((item, index) => (
                <View
                  key={index}
                  className="mb-3 flex-row items-start rounded-2xl border border-gray-100 bg-white p-4"
                >
                  <View className="mr-3 h-12 w-12 items-center justify-center rounded-xl bg-[#EAF3EC]">
                    <Text className="text-2xl">
                      {item.icon}
                    </Text>
                  </View>

                  <View className="flex-1">
                    <Text className="font-bold text-[#26382E]">
                      {item.nama}
                    </Text>

                    <Text className="mt-1 text-sm leading-5 text-gray-500">
                      {item.deskripsi}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* TIPS */}
            <View className="mb-5">
              <Text className="mb-4 text-lg font-bold text-[#26382E]">
                Tips Perlindungan
              </Text>

              <View className="rounded-2xl bg-[#EAF3EC] p-4">
                {tips.map((tip, index) => (
                  <View
                    key={index}
                    className="mb-3 flex-row items-start"
                  >
                    <Text className="mr-3 font-bold text-[#287A48]">
                      ✓
                    </Text>

                    <Text className="flex-1 text-sm leading-5 text-[#496352]">
                      {tip}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* INFORMASI LANJUTAN */}
            <View className="mb-5 rounded-2xl bg-white p-4">
              <Text className="text-base font-bold text-[#26382E]">
                Butuh informasi atau bantuan lebih lanjut?
              </Text>

              <Text className="mt-1 text-sm leading-5 text-gray-500">
                Pelajari dampak polusi udara atau bicarakan gejala dengan NapasAI.
              </Text>

              <View className="mt-4 flex-row">
                <Link href="/edukasi" asChild>
                  <TouchableOpacity className="mr-2 flex-1 items-center rounded-xl bg-[#EAF3EC] px-3 py-3">
                    <Text className="text-center text-xs font-bold text-[#287A48]">
                      Buka Edukasi
                    </Text>
                  </TouchableOpacity>
                </Link>

                <Link href="/konsultasi" asChild>
                  <TouchableOpacity className="ml-2 flex-1 items-center rounded-xl bg-[#287A48] px-3 py-3">
                    <Text className="text-center text-xs font-bold text-white">
                      Konsultasi
                    </Text>
                  </TouchableOpacity>
                </Link>
              </View>
            </View>

            <Text className="text-center text-xs leading-5 text-gray-400">
              Data kualitas udara menggunakan Open-Meteo.
              Data merupakan estimasi model dan bukan pengukuran langsung
              dari sensor di perangkat.
            </Text>

            <Text className="mt-1 text-center text-xs text-gray-400">
              Pembaruan data: {data.waktu.replace('T', ' ')}
            </Text>
          </>
        )}
      </View>
    </ScrollView>
  );
};

export default LaporanUdaraScreen;