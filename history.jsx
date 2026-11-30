
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput, TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STORAGE_KEY = '@expense_tracker_transactions';

export default function HistoryScreen() {
  const router = useRouter();
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [category, setCategory] = useState('All');

  const loadTransactions = useCallback(async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const data = saved ? JSON.parse(saved) : [];
      setTransactions(Array.isArray(data) ? data : []);
    } catch {
      Alert.alert('Error', 'Could not load transactions.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [loadTransactions])
  );

  const deleteTransaction = id => {
    Alert.alert('Delete Transaction', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updated = transactions.filter(item => item.id !== id);
          try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            setTransactions(updated);
          } catch {
            Alert.alert('Error', 'Could not delete transaction.');
          }
        }
      }
    ]);
  };

  const categories = [
    'All',
    ...Array.from(new Set(transactions.map(item => item.category)))
  ];

  const filtered = transactions.filter(item => {
    const query = search.toLowerCase();

    const matchesSearch =
      item.title.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);

    const matchesType =
      filter === 'All' ||
      (filter === 'Income' && item.type === 'income') ||
      (filter === 'Expense' && item.type === 'expense');

    const matchesCategory =
      category === 'All' || item.category === category;

    return matchesSearch && matchesType && matchesCategory;
  });

  const money = value =>
    '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.heading}>Transaction History</Text>
        <Text style={styles.subtitle}>
          {transactions.length} total transactions
        </Text>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Search transactions..."
        placeholderTextColor="#89958C"
        value={search}
        onChangeText={setSearch}
      />

      <View style={styles.filters}>
        {['All', 'Income', 'Expense'].map(item => (
          <TouchableOpacity
            key={item}
            style={[styles.filterButton, filter === item && styles.activeFilter]}
            onPress={() => setFilter(item)}
          >
            <Text style={[
              styles.filterText,
              filter === item && styles.activeFilterText
            ]}>
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.categoryHeading}>Filter by category</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
        {categories.map(item => (
          <TouchableOpacity
            key={item}
            style={[styles.categoryChip, category === item && styles.activeCategory]}
            onPress={() => setCategory(item)}
          >
            <Text style={[
              styles.categoryText,
              category === item && styles.activeFilterText
            ]}>
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No transactions found</Text>
            <Text style={styles.emptySubtitle}>Try another search or filter.</Text>
          </View>
        ) : (
          filtered.map(item => (
            <TouchableOpacity
              key={item.id}
              style={styles.transaction}
              onLongPress={() => deleteTransaction(item.id)}
            >
              <View style={styles.left}>
                <View style={styles.iconBox}>
                  <Text style={styles.icon}>{item.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.detail}>
                    {item.category} • {item.date}
                  </Text>
                  {!!item.description && (
                    <Text style={styles.description}>{item.description}</Text>
                  )}
                </View>
              </View>

              <View style={styles.right}>
                <Text style={[
                  styles.amount,
                  item.type === 'income' ? styles.income : styles.expense
                ]}>
                  {item.type === 'income' ? '+' : '-'}{money(item.amount)}
                </Text>
                <Text style={styles.hint}>Hold to delete</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F8F3' },
  header: { paddingHorizontal: 22, paddingTop: 15, paddingBottom: 15 },
  back: { color: '#47835B', fontSize: 14, fontWeight: 'bold', marginBottom: 15 },
  heading: { color: '#1C3027', fontSize: 25, fontWeight: 'bold' },
  subtitle: { color: '#89958C', fontSize: 12, marginTop: 5 },
  search: {
    backgroundColor: '#FFFFFF', marginHorizontal: 20,
    borderRadius: 13, padding: 15, color: '#25392D',
    borderWidth: 1, borderColor: '#E3E9DF'
  },
  filters: { flexDirection: 'row', gap: 9, paddingHorizontal: 20, marginTop: 17 },
  filterButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: '#FFFFFF' },
  activeFilter: { backgroundColor: '#214D38' },
  filterText: { color: '#334A3C', fontWeight: '600', fontSize: 12 },
  activeFilterText: { color: '#FFFFFF' },
  categoryHeading: { color: '#25392D', fontWeight: 'bold', marginHorizontal: 20, marginTop: 20, marginBottom: 10 },
  categoryScroll: { maxHeight: 43, flexGrow: 0, marginBottom: 10 },
  categoryChip: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, backgroundColor: '#FFFFFF', marginLeft: 10 },
  activeCategory: { backgroundColor: '#4A9364' },
  categoryText: { fontSize: 11, color: '#334A3C', fontWeight: '600' },
  list: { flex: 1 },
  transaction: {
    backgroundColor: '#FFFFFF', marginHorizontal: 20,
    marginBottom: 11, padding: 14, borderRadius: 15,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'
  },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  iconBox: { width: 43, height: 43, backgroundColor: '#EFF3EB', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  icon: { fontSize: 21 },
  title: { color: '#25392D', fontWeight: 'bold', fontSize: 13 },
  detail: { color: '#89958C', fontSize: 10, marginTop: 5 },
  description: { color: '#89958C', fontSize: 10, marginTop: 4 },
  right: { alignItems: 'flex-end' },
  amount: { fontSize: 13, fontWeight: 'bold' },
  income: { color: '#29965C' },
  expense: { color: '#D65B54' },
  hint: { fontSize: 9, color: '#A0A99F', marginTop: 5 },
  empty: { alignItems: 'center', marginTop: 70 },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { color: '#25392D', fontWeight: 'bold', fontSize: 16, marginTop: 12 },
  emptySubtitle: { color: '#89958C', fontSize: 12, marginTop: 5 }
});
