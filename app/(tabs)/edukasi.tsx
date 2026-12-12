import React, { useCallback, useEffect, useState } from "react";
import { Link } from "expo-router";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Image,
  StatusBar,
} from "react-native";
import { collection, getDocs } from "firebase/firestore";
import db from "../../config/firestore.config";

type Category =
  | "Semua"
  | "ISPA"
  | "Karhutla"
  | "Obat-obatan"
  | "Kesehatan Mata";

type FactStatus =
  | "Didukung Bukti"
  | "Belum Cukup Bukti"
  | "Menyesatkan"
  | "Hoax";

type Article = {
  id: string;
  title: string;
  description: string;
  category: Category;
  image: string;
  readTime: string;
  content: string[];
  source: string;
};

type Fact = {
  id: string;
  title: string;
  category: Category;
  status: FactStatus;
  date: string;
  summary: string;
  explanation: string;
  impact: string[];
  solution: string[];
  source: string[];
  doctor: string;
};

const categories: Category[] = [
  "Semua",
  "ISPA",
  "Karhutla",
  "Obat-obatan",
  "Kesehatan Mata",
];

const statusStyle = (status: FactStatus) => {
  switch (status) {
    case "Didukung Bukti":
      return { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" };
    case "Belum Cukup Bukti":
      return { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" };
    case "Menyesatkan":
      return { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500" };
    default:
      return { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" };
  }
};

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

const validCategories: Category[] = ["ISPA", "Karhutla", "Obat-obatan", "Kesehatan Mata"];
const normalizeCategory = (value: unknown): Category =>
  validCategories.includes(value as Category) ? (value as Category) : "ISPA";

const validStatuses: FactStatus[] = [
  "Didukung Bukti",
  "Belum Cukup Bukti",
  "Menyesatkan",
  "Hoax",
];
const normalizeStatus = (value: unknown): FactStatus =>
  validStatuses.includes(value as FactStatus) ? (value as FactStatus) : "Belum Cukup Bukti";

export default function EdukasiScreen() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("Semua");
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [selectedFact, setSelectedFact] = useState<Fact | null>(null);
  const [showDoctor, setShowDoctor] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const fetchEducationData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const [articleSnapshot, factSnapshot] = await Promise.all([
        getDocs(collection(db, "articles")),
        getDocs(collection(db, "factChecks")),
      ]);

      const articleData: Article[] = articleSnapshot.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          title: typeof data.title === "string" ? data.title : "",
          description: typeof data.description === "string" ? data.description : "",
          category: normalizeCategory(data.category),
          image: typeof data.image === "string" ? data.image : "",
          readTime: typeof data.readTime === "string" ? data.readTime : "",
          content: asStringArray(data.content),
          source: typeof data.source === "string" ? data.source : "",
        };
      });

      const factData: Fact[] = factSnapshot.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          title: typeof data.title === "string" ? data.title : "",
          category: normalizeCategory(data.category),
          status: normalizeStatus(data.status),
          date: typeof data.date === "string" ? data.date : "",
          summary: typeof data.summary === "string" ? data.summary : "",
          explanation: typeof data.explanation === "string" ? data.explanation : "",
          impact: asStringArray(data.impact),
          solution: asStringArray(data.solution),
          source: asStringArray(data.source),
          doctor: typeof data.doctor === "string" ? data.doctor : "",
        };
      });

      setArticles(articleData);
      setFacts(factData);
    } catch (error) {
      console.error("Gagal mengambil data edukasi:", error);
      setErrorMessage(
        "Gagal memuat data edukasi. Periksa koneksi internet dan pengaturan Firebase."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEducationData();
  }, [fetchEducationData]);

  const query = searchQuery.trim().toLowerCase();

  const filteredArticles = articles.filter((item) => {
    const matchesCategory = selectedCategory === "Semua" || item.category === selectedCategory;
    const searchableText = [
      item.title,
      item.description,
      item.category,
      ...item.content,
    ].join(" ").toLowerCase();
    return matchesCategory && searchableText.includes(query);
  });

  const filteredFacts = facts.filter((item) => {
    const matchesCategory = selectedCategory === "Semua" || item.category === selectedCategory;
    const searchableText = [
      item.title,
      item.summary,
      item.explanation,
      item.category,
      ...item.impact,
      ...item.solution,
    ].join(" ").toLowerCase();
    return matchesCategory && searchableText.includes(query);
  });

  const openArticle = (article: Article) => {
    setSelectedArticle(article);
    setSelectedFact(null);
    setShowDoctor(false);
    setShowSolution(false);
  };

  const openFact = (fact: Fact) => {
    setSelectedFact(fact);
    setSelectedArticle(null);
    setShowDoctor(false);
    setShowSolution(false);
  };

  const goBack = () => {
    setSelectedArticle(null);
    setSelectedFact(null);
    setShowDoctor(false);
    setShowSolution(false);
  };

  const CategoryChip = ({ item }: { item: Category }) => {
    const active = selectedCategory === item;
    return (
      <Pressable
        onPress={() => setSelectedCategory(item)}
        className={`px-4 py-2.5 rounded-full mr-2 border ${
          active ? "bg-emerald-600 border-emerald-600" : "bg-white border-gray-200"
        }`}
      >
        <Text className={`text-xs font-semibold ${active ? "text-white" : "text-gray-600"}`}>
          {item}
        </Text>
      </Pressable>
    );
  };

  const StatusBadge = ({ status }: { status: FactStatus }) => {
    const style = statusStyle(status);
    return (
      <View className={`${style.bg} self-start px-3 py-1.5 rounded-full flex-row items-center`}>
        <View className={`w-2 h-2 rounded-full mr-2 ${style.dot}`} />
        <Text className={`${style.text} text-xs font-bold`}>{status}</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View className="flex-1 bg-[#F6F9F7] items-center justify-center px-6">
        <StatusBar barStyle="dark-content" backgroundColor="#F6F9F7" />
        <Text className="text-emerald-700 font-bold text-base">Memuat informasi edukasi...</Text>
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View className="flex-1 bg-[#F6F9F7] items-center justify-center px-6">
        <StatusBar barStyle="dark-content" backgroundColor="#F6F9F7" />
        <Text className="text-red-600 font-bold text-base text-center">{errorMessage}</Text>
        <Pressable onPress={fetchEducationData} className="bg-emerald-600 px-5 py-3 rounded-xl mt-4">
          <Text className="text-white font-bold">Coba Lagi</Text>
        </Pressable>
      </View>
    );
  }

  if (selectedFact) {
    return (
      <View className="flex-1 bg-[#F6F9F7]">
        <StatusBar barStyle="dark-content" backgroundColor="#F6F9F7" />
        <ScrollView showsVerticalScrollIndicator={false}>
          <View className="px-5 pt-12 pb-10">
            <Pressable onPress={goBack} className="flex-row items-center mb-6">
              <Text className="text-emerald-700 text-base font-bold">← Kembali ke Edukasi</Text>
            </Pressable>

            <Text className="text-emerald-700 text-xs font-bold tracking-widest mb-2">FACT CHECKING</Text>
            <Text className="text-gray-900 text-2xl font-extrabold leading-9 mb-4">Pemeriksaan Informasi</Text>

            <View className="bg-white p-5 rounded-3xl border border-gray-100 mb-4">
              <Text className="text-gray-400 text-xs font-semibold mb-3">KLAIM YANG DIPERIKSA</Text>
              <Text className="text-gray-900 text-lg font-bold leading-7 mb-4">"{selectedFact.title}"</Text>
              <View className="flex-row items-center justify-between flex-wrap gap-2">
                <StatusBadge status={selectedFact.status} />
                <Text className="text-gray-400 text-xs">{selectedFact.date}</Text>
              </View>
            </View>

            <View className="bg-white rounded-3xl p-5 mb-4 border border-gray-100">
              <Text className="text-gray-900 font-bold text-base mb-2">Hasil Pemeriksaan</Text>
              <Text className="text-gray-600 text-sm leading-6">{selectedFact.summary}</Text>
              <View className="h-px bg-gray-100 my-4" />
              <Text className="text-gray-900 font-bold text-base mb-2">Mengapa demikian?</Text>
              <Text className="text-gray-600 text-sm leading-6">{selectedFact.explanation}</Text>
            </View>

            <View className="bg-white rounded-3xl p-5 mb-4 border border-gray-100">
              <Text className="text-gray-900 font-bold text-base mb-4">Dampak bagi Kesehatan</Text>
              {selectedFact.impact.map((item, index) => (
                <View key={index} className="flex-row mb-3">
                  <View className="w-7 h-7 bg-orange-50 rounded-full items-center justify-center mr-3">
                    <Text className="text-orange-600 font-bold text-xs">{index + 1}</Text>
                  </View>
                  <Text className="text-gray-600 text-sm leading-6 flex-1">{item}</Text>
                </View>
              ))}
            </View>

            <Pressable onPress={() => setShowSolution(!showSolution)} className="bg-emerald-600 rounded-2xl p-5 mb-3">
              <View className="flex-row justify-between items-center">
                <View className="flex-row items-center flex-1">
                  <Text className="text-2xl mr-3">🩺</Text>
                  <View className="flex-1">
                    <Text className="text-white font-bold text-base">Solusi dan Pencegahan</Text>
                    <Text className="text-emerald-100 text-xs mt-1">Langkah yang dapat dilakukan</Text>
                  </View>
                </View>
                <Text className="text-white text-xl">{showSolution ? "−" : "+"}</Text>
              </View>
              {showSolution && (
                <View className="mt-5 pt-4 border-t border-emerald-400">
                  {selectedFact.solution.map((item, index) => (
                    <View key={index} className="flex-row mb-3">
                      <Text className="text-white mr-2">✓</Text>
                      <Text className="text-white text-sm leading-6 flex-1">{item}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Pressable>

            <View className="bg-white rounded-2xl p-5 mb-4 border border-emerald-100">
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showDoctor }}
                onPress={() => setShowDoctor(!showDoctor)}
              >
                <View className="flex-row items-center">
                  <View className="w-12 h-12 rounded-2xl bg-emerald-50 items-center justify-center mr-3">
                    <Text className="text-2xl">👨‍⚕️</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-gray-900 font-bold text-base">Penjelasan Medis</Text>
                    <Text className="text-gray-400 text-xs mt-1">Informasi dan arahan kesehatan</Text>
                  </View>
                  <Text className="text-emerald-600 text-xl">{showDoctor ? "−" : "+"}</Text>
                </View>
              </Pressable>
              {showDoctor && (
                <View className="mt-4 pt-4 border-t border-gray-100">
                  <Text className="text-gray-600 text-sm leading-7">{selectedFact.doctor}</Text>
                  <View className="bg-amber-50 p-3 rounded-xl mt-4">
                    <Text className="text-amber-800 text-xs leading-5">
                      Catatan: Ini merupakan contoh konten edukasi simulasi, bukan diagnosis atau pernyataan dokter sungguhan.
                    </Text>
                  </View>
                  <Link href="/konsultasi" asChild>
                    <Pressable className="bg-emerald-600 rounded-xl py-3 mt-4 items-center">
                      <Text className="text-white font-bold text-sm">Konsultasi dengan Dokter</Text>
                    </Pressable>
                  </Link>
                </View>
              )}
            </View>

            <View className="bg-white rounded-3xl p-5 border border-gray-100">
              <Text className="text-gray-900 font-bold text-base mb-3">Referensi Pemeriksaan</Text>
              {selectedFact.source.map((item, index) => (
                <View key={index} className="flex-row mb-2">
                  <Text className="text-emerald-600 mr-2">•</Text>
                  <Text className="text-gray-600 text-sm flex-1">{item}</Text>
                </View>
              ))}
              <Text className="text-gray-400 text-xs mt-3 leading-5">
                Referensi di atas merupakan contoh sumber yang perlu diverifikasi dan dilengkapi dengan tautan penelitian saat implementasi nyata.
              </Text>
            </View>

            <View className="mt-5 p-4 bg-blue-50 rounded-2xl">
              <Text className="text-blue-800 text-xs leading-5">
                Informasi ini bertujuan untuk edukasi. Status validasi bukan pengganti konsultasi medis. Diagnosis dan pengobatan harus disesuaikan dengan kondisi masing-masing pasien.
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // DETAIL ARTIKEL
  if (selectedArticle) {
    return (
      <View className="flex-1 bg-[#F6F9F7]">
        <StatusBar barStyle="dark-content" backgroundColor="#F6F9F7" />
        {selectedArticle.image ? (
          <Image source={{ uri: selectedArticle.image }} className="w-full h-64" resizeMode="cover" />
        ) : (
          <View className="w-full h-64 bg-emerald-50 items-center justify-center">
            <Text className="text-emerald-700">Gambar tidak tersedia</Text>
          </View>
        )}
        <ScrollView showsVerticalScrollIndicator={false}>
          <View className="px-5 pt-5 pb-10">
            <Pressable onPress={goBack} className="mb-5">
              <Text className="text-emerald-700 font-bold">← Kembali ke Edukasi</Text>
            </Pressable>
            <View className="flex-row items-center mb-3">
              <View className="bg-emerald-50 rounded-full px-3 py-1.5">
                <Text className="text-emerald-700 text-xs font-bold">{selectedArticle.category}</Text>
              </View>
              <Text className="text-gray-400 text-xs ml-3">{selectedArticle.readTime} membaca</Text>
            </View>
            <Text className="text-gray-900 text-2xl font-extrabold leading-9 mb-3">{selectedArticle.title}</Text>
            <Text className="text-gray-500 text-sm leading-6 mb-6">{selectedArticle.description}</Text>
            <View className="bg-white p-5 rounded-3xl border border-gray-100">
              <Text className="text-gray-900 font-bold text-lg mb-4">Ringkasan Artikel</Text>
              {selectedArticle.content.map((paragraph, index) => (
                <Text key={index} className="text-gray-600 text-sm leading-7 mb-4">{paragraph}</Text>
              ))}
            </View>
            <View className="bg-white rounded-2xl p-5 mt-4 border border-gray-100">
              <Text className="text-gray-900 font-bold mb-2">Sumber Informasi</Text>
              <Text className="text-gray-500 text-sm leading-6">{selectedArticle.source}</Text>
            </View>
            <View className="bg-emerald-50 p-4 rounded-2xl mt-4">
              <Text className="text-emerald-800 text-sm font-semibold mb-1">Ingin memeriksa kebenaran informasi?</Text>
              <Text className="text-emerald-700 text-xs leading-5">
                Gunakan fitur Fact or Hoax untuk melihat pemeriksaan klaim kesehatan berdasarkan bukti.
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // HALAMAN UTAMA EDUKASI
  return (
    <View className="flex-1 bg-[#F6F9F7]">
      <StatusBar barStyle="dark-content" backgroundColor="#F6F9F7" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 35 }}>
        {/* HEADER */}
        <View className="bg-[#E8F6EF] px-5 pt-14 pb-7 rounded-b-[32px]">
          <View className="flex-row justify-between items-center mb-6">
            <View>
              <Text className="text-emerald-800 text-xs font-bold tracking-widest">NAPASAI</Text>
              <Text className="text-gray-900 text-2xl font-extrabold mt-1">Pusat Edukasi</Text>
            </View>
            <View className="w-12 h-12 bg-white rounded-2xl items-center justify-center">
              <Text className="text-2xl">📚</Text>
            </View>
          </View>
          <Text className="text-gray-700 text-sm leading-6">
            Tingkatkan pengetahuan kesehatanmu. Temukan informasi terpercaya dan kenali fakta di balik berbagai informasi kesehatan.
          </Text>
          <View className="bg-white rounded-2xl px-4 py-3 flex-row items-center mt-5">
            <Text className="text-lg mr-3">🔎</Text>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari artikel atau informasi kesehatan"
              placeholderTextColor="#9CA3AF"
              className="flex-1 text-sm text-gray-700 p-0 border-0 outline-none"
              style={{ borderWidth: 0 }}
              underlineColorAndroid="transparent"
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
          </View>
        </View>

        {/* FACT OR HOAX HERO */}
        <View className="px-5 mt-6">
          <View className="bg-[#087E68] rounded-3xl p-5 overflow-hidden">
            <View className="flex-row justify-between items-start">
              <View className="flex-1 pr-2">
                <View className="bg-white/20 self-start rounded-full px-3 py-1 mb-3">
                  <Text className="text-white text-[10px] font-bold tracking-wider">FITUR UNGGULAN</Text>
                </View>
                <Text className="text-white text-2xl font-extrabold leading-8">Fact or Hoax</Text>
                <Text className="text-emerald-50 text-xs leading-5 mt-2">
                  Jangan mudah percaya! Periksa kebenaran informasi kesehatan berdasarkan bukti ilmiah.
                </Text>
              </View>
              <View className="w-16 h-16 rounded-2xl bg-white/20 items-center justify-center">
                <Text className="text-4xl">🔍</Text>
              </View>
            </View>
            <View className="flex-row mt-5">
              <View className="flex-1 bg-white/15 rounded-xl p-3 mr-2">
                <Text className="text-white text-lg font-extrabold">{facts.length}</Text>
                <Text className="text-emerald-50 text-[10px]">Contoh pemeriksaan</Text>
              </View>
              <View className="flex-1 bg-white/15 rounded-xl p-3">
                <Text className="text-white text-lg font-extrabold">4</Text>
                <Text className="text-emerald-50 text-[10px]">Status informasi</Text>
              </View>
            </View>
            <Pressable
              disabled={facts.length === 0}
              onPress={() => facts[0] && openFact(facts[0])}
              className={`bg-white rounded-xl py-3 mt-4 items-center ${facts.length === 0 ? "opacity-50" : ""}`}
            >
              <Text className="text-emerald-800 font-bold text-sm">Lihat Contoh Pemeriksaan →</Text>
            </Pressable>
          </View>
        </View>

        {/* STATUS LEGEND */}
        <View className="px-5 mt-7">
          <Text className="text-gray-900 text-base font-extrabold mb-3">Indikator Validasi</Text>
          <View className="flex-row flex-wrap gap-2">
            <View className="bg-emerald-50 px-3 py-2 rounded-full"><Text className="text-emerald-700 text-[10px] font-bold">● Didukung Bukti</Text></View>
            <View className="bg-amber-50 px-3 py-2 rounded-full"><Text className="text-amber-700 text-[10px] font-bold">● Belum Cukup Bukti</Text></View>
            <View className="bg-orange-50 px-3 py-2 rounded-full"><Text className="text-orange-700 text-[10px] font-bold">● Menyesatkan</Text></View>
            <View className="bg-red-50 px-3 py-2 rounded-full"><Text className="text-red-700 text-[10px] font-bold">● Hoax</Text></View>
          </View>
        </View>

        {/* CATEGORY */}
        <View className="mt-7">
          <View className="px-5 mb-3">
            <Text className="text-gray-900 text-base font-extrabold">Kategori Edukasi</Text>
            <Text className="text-gray-400 text-xs mt-1">Pilih topik yang ingin kamu pelajari</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
            {categories.map((item) => <CategoryChip key={item} item={item} />)}
          </ScrollView>
        </View>

        {/* FACT CHECK LIST */}
        <View className="px-5 mt-7">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-gray-900 text-lg font-extrabold">Pemeriksaan Fakta</Text>
              <Text className="text-gray-400 text-xs mt-1">Kenali informasi yang beredar</Text>
            </View>
            <View className="bg-emerald-50 rounded-full px-3 py-1.5">
              <Text className="text-emerald-700 text-xs font-bold">{filteredFacts.length} Informasi</Text>
            </View>
          </View>
          {filteredFacts.length === 0 ? (
            <View className="bg-white p-6 rounded-2xl items-center">
              <Text className="text-3xl mb-2">🔎</Text>
              <Text className="text-gray-500 text-sm">Belum ada informasi pada kategori ini.</Text>
            </View>
          ) : (
            filteredFacts.map((fact) => (
              <Pressable key={fact.id} onPress={() => openFact(fact)} className="bg-white rounded-2xl p-4 mb-3 border border-gray-100">
                <View className="flex-row justify-between items-center mb-3">
                  <Text className="text-emerald-700 text-xs font-bold">{fact.category}</Text>
                  <Text className="text-gray-400 text-[10px]">{fact.date}</Text>
                </View>
                <Text className="text-gray-900 text-sm font-bold leading-6 mb-3">{fact.title}</Text>
                <Text className="text-gray-500 text-xs leading-5 mb-4">{fact.summary}</Text>
                <View className="flex-row justify-between items-center">
                  <StatusBadge status={fact.status} />
                  <Text className="text-emerald-700 text-xs font-bold">Lihat Analisis →</Text>
                </View>
              </Pressable>
            ))
          )}
        </View>

        {/* ARTICLE SECTION */}
        <View className="px-5 mt-7">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-gray-900 text-lg font-extrabold">Artikel Kesehatan</Text>
              <Text className="text-gray-400 text-xs mt-1">Informasi dan wawasan untuk kesehatanmu</Text>
            </View>
            <Text className="text-emerald-700 text-xs font-bold">{filteredArticles.length} Artikel</Text>
          </View>
          {filteredArticles.length === 0 ? (
            <View className="bg-white p-6 rounded-2xl items-center">
              <Text className="text-3xl mb-2">📖</Text>
              <Text className="text-gray-500 text-sm">Belum ada artikel pada kategori ini.</Text>
            </View>
          ) : (
            filteredArticles.map((article) => (
              <Pressable key={article.id} onPress={() => openArticle(article)} className="bg-white rounded-2xl overflow-hidden mb-4 border border-gray-100">
                {article.image ? (
                  <Image source={{ uri: article.image }} className="w-full h-44" resizeMode="cover" />
                ) : (
                  <View className="w-full h-44 bg-emerald-50 items-center justify-center"><Text className="text-emerald-700">Gambar tidak tersedia</Text></View>
                )}
                <View className="p-4">
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-emerald-700 text-xs font-bold">{article.category}</Text>
                    <Text className="text-gray-400 text-[10px]">{article.readTime} membaca</Text>
                  </View>
                  <Text className="text-gray-900 font-bold text-base leading-6 mb-2">{article.title}</Text>
                  <Text className="text-gray-500 text-xs leading-5">{article.description}</Text>
                  <View className="flex-row justify-end mt-4"><Text className="text-emerald-700 text-xs font-bold">Baca Selengkapnya →</Text></View>
                </View>
              </Pressable>
            ))
          )}
        </View>

        {/* DOCTOR INFORMATION */}
        <View className="px-5 mt-4">
          <View className="bg-[#E8F6EF] rounded-3xl p-5">
            <View className="flex-row items-center mb-3">
              <View className="w-12 h-12 rounded-2xl bg-white items-center justify-center mr-3"><Text className="text-2xl">👩‍⚕️</Text></View>
              <View className="flex-1">
                <Text className="text-gray-900 font-extrabold text-base">Butuh Penjelasan Medis?</Text>
                <Text className="text-gray-500 text-xs mt-1">Jangan ragu untuk berkonsultasi.</Text>
              </View>
            </View>
            <Text className="text-gray-600 text-xs leading-5 mb-4">
              Informasi edukasi membantu kamu memahami kesehatan. Dokter dapat membantu mengevaluasi gejala dan menentukan penanganan sesuai kondisi.
            </Text>
            <Link href="/konsultasi" asChild>
              <Pressable className="bg-emerald-600 rounded-xl py-3 items-center">
                <Text className="text-white font-bold text-sm">Konsultasi dengan Dokter</Text>
                <Text className="text-emerald-100 text-[10px] mt-1">Mulai konsultasi sekarang →</Text>
              </Pressable>
            </Link>
          </View>
        </View>

        {/* DISCLAIMER */}
        <View className="px-5 mt-6">
          <Text className="text-gray-400 text-[10px] leading-5 text-center">
            Konten Edukasi NapasAI merupakan informasi kesehatan umum dan bukan pengganti diagnosis atau pengobatan dari tenaga medis profesional. Periksa sumber dan tanggal pembaruan setiap informasi sebelum mengambil keputusan kesehatan.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
