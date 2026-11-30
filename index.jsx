
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert, Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STORAGE_KEY = '@expense_tracker_transactions';

const expenseCategories = [
  { name: 'Food', icon: '🍔' },
  { name: 'Shopping', icon: '🛍️' },
  { name: 'Transport', icon: '🚌' },
  { name: 'Education', icon: '📚' },
  { name: 'Bills', icon: '🧾' },
  { name: 'Healthcare', icon: '💊' },
  { name: 'Entertainment', icon: '🎬' },
  { name: 'Other', icon: '📦' }
];

const incomeCategories = [
  { name: 'Salary', icon: '💼' },
  { name: 'Freelance', icon: '💻' },
  { name: 'Business', icon: '🏪' },
  { name: 'Gift', icon: '🎁' },
  { name: 'Investment', icon: '📈' },
  { name: 'Other', icon: '💰' }
];

const sampleTransactions = [
  {
    id: '1', title: 'Grocery Shopping', category: 'Food',
    date: 'Today', amount: 850, icon: '🍔', type: 'expense'
  },
  {
    id: '2', title: 'Monthly Salary', category: 'Salary',
    date: 'Today', amount: 15000, icon: '💼', type: 'income'
  },
  {
    id: '3', title: 'College Travel', category: 'Transport',
    date: 'Yesterday', amount: 120, icon: '🚌', type: 'expense'
  },
  {
    id: '4', title: 'Shopping', category: 'Shopping',
    date: 'Yesterday', amount: 650, icon: '🛍️', type: 'expense'
  }
];

export default function HomeScreen() {
  const router = useRouter();

  const [transactions, setTransactions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [transactionType, setTransactionType] = useState('expense');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadData = async () => {
        try {
          const saved = await AsyncStorage.getItem(STORAGE_KEY);

          if (!active) return;

          if (saved !== null) {
            const parsed = JSON.parse(saved);
            setTransactions(Array.isArray(parsed) ? parsed : []);
          } else {
            setTransactions(sampleTransactions);
          }
        } catch (error) {
          Alert.alert('Error', 'Unable to load transactions.');
        } finally {
          if (active) setLoaded(true);
        }
      };

      loadData();

      return () => {
        active = false;
      };
    }, [])
  );

  const income = transactions
    .filter(item => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);

  const expenses = transactions
    .filter(item => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  const balance = income - expenses;

  const money = value =>
    '₹' + value.toLocaleString('en-IN', {
      maximumFractionDigits: 2
    });

  const openForm = type => {
    setTransactionType(type);
    setName('');
    setAmount('');
    setDescription('');
    setCategory(type === 'expense' ? 'Food' : 'Salary');
    setModalVisible(true);
  };

  const saveTransaction = async () => {
    const cleanName = name.trim();
    const numericAmount = Number(amount);

    if (!cleanName) {
      Alert.alert('Required', 'Please enter a name.');
      return;
    }

    if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert('Invalid amount', 'Enter an amount greater than zero.');
      return;
    }

    const list = transactionType === 'expense'
      ? expenseCategories
      : incomeCategories;

    const selected = list.find(item => item.name === category);

    const newItem = {
      id: Date.now().toString(),
      title: cleanName,
      category,
      date: new Date().toLocaleDateString('en-IN'),
      amount: numericAmount,
      icon: selected ? selected.icon : '📦',
      type: transactionType,
      description: description.trim()
    };

    const updated = [newItem, ...transactions];

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setTransactions(updated);
      setModalVisible(false);
      setName('');
      setAmount('');
      setDescription('');
      Alert.alert('Success', 'Transaction saved successfully.');
    } catch (error) {
      Alert.alert('Error', 'Could not save your transaction.');
    }
  };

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

  const categories = transactionType === 'expense'
    ? expenseCategories
    : incomeCategories;

  if (!loaded) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loading}>Loading transactions...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>WELCOME BACK 👋</Text>
            <Text style={styles.heading}>My Expenses</Text>
          </View>
          <View style={styles.profile}>
            <Text style={styles.profileText}>S</Text>
          </View>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>TOTAL BALANCE</Text>
          <Text style={styles.balanceAmount}>{money(balance)}</Text>
          <Text style={styles.balanceNote}>Your available balance</Text>

          <View style={styles.cardBottom}>
            <View>
              <Text style={styles.cardSmallLabel}>Income</Text>
              <Text style={styles.cardMoney}>↑ {money(income)}</Text>
            </View>
            <View>
              <Text style={styles.cardSmallLabel}>Expenses</Text>
              <Text style={styles.cardMoney}>↓ {money(expenses)}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionButton} onPress={() => openForm('expense')}>
            <Text style={styles.actionIcon}>➖</Text>
            <Text style={styles.actionText}>Add Expense</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={() => openForm('income')}>
            <Text style={styles.actionIcon}>➕</Text>
            <Text style={styles.actionText}>Add Income</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/statistics')}>
            <Text style={styles.actionIcon}>📊</Text>
            <Text style={styles.actionText}>Statistics</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => router.push('/history')}>
            <Text style={styles.seeAll}>See all →</Text>
          </TouchableOpacity>
        </View>

        {transactions.slice(0, 5).map(item => (
          <TouchableOpacity
            key={item.id}
            style={styles.transaction}
            onLongPress={() => deleteTransaction(item.id)}
          >
            <View style={styles.transactionLeft}>
              <View style={styles.transactionIcon}>
                <Text style={styles.emoji}>{item.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.transactionTitle}>{item.title}</Text>
                <Text style={styles.transactionCategory}>
                  {item.category} • {item.date}
                </Text>
              </View>
            </View>

            <Text style={[
              styles.transactionAmount,
              item.type === 'income' ? styles.incomeColor : styles.expenseColor
            ]}>
              {item.type === 'income' ? '+' : '-'}{money(item.amount)}
            </Text>
          </TouchableOpacity>
        ))}

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Spending Overview</Text>
          <Text style={styles.summarySubtitle}>Recorded expenses</Text>
          <View style={styles.progressBackground}>
            <View style={[
              styles.progressFill,
              {
                width: `${income + expenses === 0 ? 0 : expenses / (income + expenses) * 100}%`
              }
            ]} />
          </View>
          <Text style={styles.summaryAmount}>{money(expenses)} spent</Text>
        </View>

        <View style={{ height: 25 }} />
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {transactionType === 'expense' ? 'Add Expense' : 'Add Income'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>
                {transactionType === 'expense' ? 'Expense Name' : 'Income Source'}
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Enter name"
                placeholderTextColor="#999"
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.inputLabel}>Amount (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter amount"
                placeholderTextColor="#999"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />

              <Text style={styles.inputLabel}>Select Category</Text>
              <View style={styles.categoryContainer}>
                {categories.map(item => (
                  <TouchableOpacity
                    key={item.name}
                    style={[
                      styles.categoryButton,
                      category === item.name && styles.selectedCategory
                    ]}
                    onPress={() => setCategory(item.name)}
                  >
                    <Text style={styles.categoryIcon}>{item.icon}</Text>
                    <Text style={[
                      styles.categoryText,
                      category === item.name && styles.selectedCategoryText
                    ]}>
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Description (Optional)</Text>
              <TextInput
                style={[styles.input, styles.descriptionInput]}
                placeholder="Add a note..."
                placeholderTextColor="#999"
                value={description}
                onChangeText={setDescription}
                multiline
              />

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  transactionType === 'income' && styles.incomeSaveButton
                ]}
                onPress={saveTransaction}
              >
                <Text style={styles.saveButtonText}>
                  Save {transactionType === 'expense' ? 'Expense' : 'Income'}
                </Text>
              </TouchableOpacity>
              <View style={{ height: 20 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F8F3' },
  loading: { padding: 30, color: '#214D38' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 22,
    paddingTop: 15, paddingBottom: 22
  },
  greeting: { fontSize: 11, color: '#829084', fontWeight: '700', letterSpacing: 1.5 },
  heading: { fontSize: 27, fontWeight: 'bold', color: '#1C3027', marginTop: 5 },
  profile: {
    width: 45, height: 45, borderRadius: 25,
    backgroundColor: '#DDE9D9', justifyContent: 'center', alignItems: 'center'
  },
  profileText: { color: '#24533A', fontSize: 20, fontWeight: 'bold' },
  balanceCard: {
    backgroundColor: '#214D38', marginHorizontal: 20,
    borderRadius: 22, padding: 23, elevation: 5
  },
  balanceLabel: { color: '#C5D9CA', fontSize: 12, fontWeight: '600', letterSpacing: 1.5 },
  balanceAmount: { color: '#FFFFFF', fontSize: 35, fontWeight: 'bold', marginTop: 12 },
  balanceNote: { color: '#C5D9CA', fontSize: 12, marginTop: 5 },
  cardBottom: {
    flexDirection: 'row', justifyContent: 'space-between',
    borderTopWidth: 1, borderTopColor: '#52705E',
    marginTop: 25, paddingTop: 18, paddingRight: 35
  },
  cardSmallLabel: { color: '#C5D9CA', fontSize: 12, marginBottom: 7 },
  cardMoney: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  sectionTitle: {
    color: '#1C3027', fontSize: 19, fontWeight: 'bold',
    marginLeft: 22, marginTop: 28, marginBottom: 16
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
  actionButton: {
    backgroundColor: '#FFFFFF', width: '31%', borderRadius: 15,
    alignItems: 'center', paddingVertical: 17, elevation: 2
  },
  actionIcon: { fontSize: 25, marginBottom: 8 },
  actionText: { fontSize: 11, fontWeight: '600', color: '#334A3C' },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginRight: 22
  },
  seeAll: { color: '#47835B', fontSize: 12, fontWeight: 'bold', marginTop: 12 },
  transaction: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', backgroundColor: '#FFFFFF',
    marginHorizontal: 20, marginBottom: 11, padding: 13, borderRadius: 15
  },
  transactionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  transactionIcon: {
    width: 43, height: 43, borderRadius: 13, backgroundColor: '#EFF3EB',
    justifyContent: 'center', alignItems: 'center', marginRight: 12
  },
  emoji: { fontSize: 21 },
  transactionTitle: { fontSize: 13, fontWeight: 'bold', color: '#25392D' },
  transactionCategory: { fontSize: 10, color: '#89958C', marginTop: 5 },
  transactionAmount: { fontSize: 13, fontWeight: 'bold' },
  incomeColor: { color: '#29965C' },
  expenseColor: { color: '#D65B54' },
  summaryCard: {
    backgroundColor: '#FFFFFF', marginHorizontal: 20,
    marginTop: 15, padding: 18, borderRadius: 17
  },
  summaryTitle: { fontSize: 16, fontWeight: 'bold', color: '#25392D' },
  summarySubtitle: { color: '#89958C', fontSize: 12, marginTop: 5 },
  progressBackground: {
    height: 9, backgroundColor: '#E8EEE6',
    borderRadius: 10, marginTop: 17, overflow: 'hidden'
  },
  progressFill: { height: 9, backgroundColor: '#4A9364', borderRadius: 10 },
  summaryAmount: { fontSize: 12, fontWeight: 'bold', color: '#47835B', marginTop: 10 },
  modalBackground: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContainer: {
    backgroundColor: '#F7F8F3', borderTopLeftRadius: 25,
    borderTopRightRadius: 25, padding: 22, maxHeight: '90%'
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 23, fontWeight: 'bold', color: '#214D38' },
  closeButton: { fontSize: 23, color: '#214D38', padding: 5 },
  inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#25392D', marginBottom: 9, marginTop: 12 },
  input: {
    backgroundColor: '#FFFFFF', borderRadius: 12,
    paddingHorizontal: 15, paddingVertical: 13, fontSize: 15,
    color: '#25392D', borderWidth: 1, borderColor: '#E3E9DF'
  },
  categoryContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  categoryButton: {
    width: '23%', minHeight: 75, backgroundColor: '#FFFFFF',
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#E3E9DF', padding: 5
  },
  selectedCategory: { backgroundColor: '#214D38', borderColor: '#214D38' },
  categoryIcon: { fontSize: 21, marginBottom: 5 },
  categoryText: { fontSize: 10, color: '#334A3C', fontWeight: '600', textAlign: 'center' },
  selectedCategoryText: { color: '#FFFFFF' },
  descriptionInput: { height: 75, textAlignVertical: 'top' },
  saveButton: { backgroundColor: '#214D38', padding: 16, borderRadius: 13, alignItems: 'center', marginTop: 23 },
  incomeSaveButton: { backgroundColor: '#29965C' },
  saveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }
});
