
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STORAGE_KEY = '@expense_tracker_transactions';
const BUDGET_KEY = '@expense_tracker_monthly_budget';

export default function StatisticsScreen() {
  const router = useRouter();

  const [transactions, setTransactions] = useState([]);
  const [budget, setBudget] = useState(0);
  const [budgetInput, setBudgetInput] = useState('');
  const [showBudgetForm, setShowBudgetForm] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        try {
          const savedTransactions = await AsyncStorage.getItem(STORAGE_KEY);
          const savedBudget = await AsyncStorage.getItem(BUDGET_KEY);

          const data = savedTransactions
            ? JSON.parse(savedTransactions)
            : [];

          setTransactions(Array.isArray(data) ? data : []);

          if (savedBudget !== null) {
            setBudget(Number(savedBudget) || 0);
            setBudgetInput(savedBudget);
          }
        } catch (error) {
          Alert.alert('Error', 'Unable to load your statistics.');
        }
      };

      loadData();
    }, [])
  );

  const money = value =>
    '₹' + value.toLocaleString('en-IN', {
      maximumFractionDigits: 2
    });

  const isCurrentMonth = date => {
    if (date === 'Today' || date === 'Yesterday') return true;

    const parts = date.split('/');

    if (parts.length !== 3) return false;

    const day = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const year = Number(parts[2]);

    const transactionDate = new Date(year, month, day);
    const today = new Date();

    return (
      transactionDate.getFullYear() === today.getFullYear() &&
      transactionDate.getMonth() === today.getMonth()
    );
  };

  const monthlyTransactions = transactions.filter(item =>
    isCurrentMonth(item.date)
  );

  const income = monthlyTransactions
    .filter(item => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);

  const expenses = monthlyTransactions
    .filter(item => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  const balance = income - expenses;

  const remaining = budget - expenses;

  const progress = budget > 0
    ? Math.min(expenses / budget, 1)
    : 0;

  const budgetPercentage = budget > 0
    ? (expenses / budget) * 100
    : 0;

  const categoryTotals = {};

  monthlyTransactions
    .filter(item => item.type === 'expense')
    .forEach(item => {
      categoryTotals[item.category] =
        (categoryTotals[item.category] || 0) + item.amount;
    });

  const categories = Object.entries(categoryTotals).sort(
    (a, b) => b[1] - a[1]
  );

  const saveBudget = async () => {
    const value = Number(budgetInput);

    if (!budgetInput.trim() || !Number.isFinite(value) || value <= 0) {
      Alert.alert('Invalid Budget', 'Please enter a valid budget amount.');
      return;
    }

    try {
      await AsyncStorage.setItem(BUDGET_KEY, String(value));
      setBudget(value);
      setShowBudgetForm(false);

      Alert.alert('Success', 'Your monthly budget has been saved!');
    } catch (error) {
      Alert.alert('Error', 'Unable to save your budget.');
    }
  };

  const currentMonth = new Date().toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>← Back to Dashboard</Text>
        </TouchableOpacity>

        <Text style={styles.heading}>Statistics</Text>
        <Text style={styles.subtitle}>
          Your financial overview for {currentMonth}
        </Text>

        {/* BALANCE */}

        <View style={styles.balanceCard}>
          <Text style={styles.cardLabel}>MONTHLY BALANCE</Text>
          <Text style={styles.balance}>{money(balance)}</Text>
          <Text style={styles.cardNote}>Income minus expenses</Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryIcon}>💰</Text>
            <Text style={styles.summaryLabel}>Income</Text>
            <Text style={styles.income}>{money(income)}</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryIcon}>💸</Text>
            <Text style={styles.summaryLabel}>Expenses</Text>
            <Text style={styles.expense}>{money(expenses)}</Text>
          </View>
        </View>

        {/* MONTHLY BUDGET */}

        <View style={styles.section}>
          <View style={styles.budgetHeader}>
            <View>
              <Text style={styles.sectionTitle}>Monthly Budget</Text>
              <Text style={styles.sectionSubtitle}>
                Control your monthly spending
              </Text>
            </View>

            <TouchableOpacity
              style={styles.editButton}
              onPress={() => {
                setBudgetInput(budget > 0 ? String(budget) : '');
                setShowBudgetForm(!showBudgetForm);
              }}
            >
              <Text style={styles.editText}>
                {budget > 0 ? 'Edit' : 'Set Budget'}
              </Text>
            </TouchableOpacity>
          </View>

          {showBudgetForm && (
            <View style={styles.budgetForm}>
              <Text style={styles.inputLabel}>
                Enter your monthly budget (₹)
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Example: 10000"
                placeholderTextColor="#999"
                keyboardType="decimal-pad"
                value={budgetInput}
                onChangeText={setBudgetInput}
              />

              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveBudget}
              >
                <Text style={styles.saveButtonText}>Save Budget</Text>
              </TouchableOpacity>
            </View>
          )}

          {budget > 0 ? (
            <>
              <Text style={styles.budgetAmount}>{money(budget)}</Text>
              <Text style={styles.budgetDescription}>
                Monthly spending limit
              </Text>

              <View style={styles.budgetBarBackground}>
                <View
                  style={[
                    styles.budgetBarFill,
                    {
                      width: `${progress * 100}%`,
                      backgroundColor:
                        expenses > budget ? '#D65B54' : '#4A9364'
                    }
                  ]}
                />
              </View>

              <Text style={[
                styles.budgetPercentage,
                expenses > budget && { color: '#D65B54' }
              ]}>
                {budgetPercentage.toFixed(1)}% of budget used
              </Text>

              <View style={styles.budgetFooter}>
                <View>
                  <Text style={styles.footerLabel}>Spent</Text>
                  <Text style={styles.footerAmount}>
                    {money(expenses)}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.footerLabel}>
                    {remaining >= 0 ? 'Remaining' : 'Over Budget'}
                  </Text>
                  <Text style={[
                    styles.footerAmount,
                    { color: remaining >= 0 ? '#29965C' : '#D65B54' }
                  ]}>
                    {money(Math.abs(remaining))}
                  </Text>
                </View>
              </View>

              {expenses > budget && (
                <View style={styles.warning}>
                  <Text style={styles.warningText}>
                    ⚠️ You have exceeded your monthly budget!
                  </Text>
                </View>
              )}

              {expenses <= budget && (
                <View style={styles.success}>
                  <Text style={styles.successText}>
                    ✓ You are within your monthly budget.
                  </Text>
                </View>
              )}
            </>
          ) : (
            <View style={styles.emptyBudget}>
              <Text style={styles.emptyIcon}>🎯</Text>
              <Text style={styles.emptyTitle}>
                No budget set yet
              </Text>
              <Text style={styles.emptyText}>
                Set a monthly budget to start tracking your spending.
              </Text>
            </View>
          )}
        </View>

        {/* CATEGORY BREAKDOWN */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Expense by Category
          </Text>

          <Text style={styles.sectionSubtitle}>
            This month's spending breakdown
          </Text>

          {categories.length === 0 ? (
            <Text style={styles.emptyText}>
              No expenses recorded this month.
            </Text>
          ) : (
            categories.map(([name, value]) => (
              <View key={name} style={styles.categoryItem}>
                <View style={styles.categoryHeader}>
                  <Text style={styles.categoryName}>{name}</Text>
                  <Text style={styles.categoryAmount}>
                    {money(value)}
                  </Text>
                </View>

                <View style={styles.barBackground}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${expenses > 0 ? (value / expenses) * 100 : 0}%`
                      }
                    ]}
                  />
                </View>

                <Text style={styles.percentage}>
                  {expenses > 0
                    ? ((value / expenses) * 100).toFixed(1)
                    : '0.0'}% of total expenses
                </Text>
              </View>
            ))
          )}
        </View>

        {/* INSIGHTS */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Insights</Text>

          <View style={styles.insight}>
            <Text style={styles.insightIcon}>📊</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.insightTitle}>
                Total Transactions
              </Text>
              <Text style={styles.insightText}>
                {monthlyTransactions.length} transactions this month.
              </Text>
            </View>
          </View>

          <View style={styles.insight}>
            <Text style={styles.insightIcon}>🏆</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.insightTitle}>
                Highest Spending Category
              </Text>
              <Text style={styles.insightText}>
                {categories.length
                  ? `${categories[0][0]} - ${money(categories[0][1])}`
                  : 'No expenses recorded yet.'}
              </Text>
            </View>
          </View>

          <View style={styles.insight}>
            <Text style={styles.insightIcon}>💡</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.insightTitle}>Savings Difference</Text>
              <Text style={styles.insightText}>
                {balance >= 0
                  ? `${money(balance)} remaining after expenses.`
                  : `Expenses exceed income by ${money(Math.abs(balance))}.`}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: 30 }} />

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F8F3' },

  backButton: { paddingHorizontal: 22, paddingTop: 15 },
  backText: { color: '#47835B', fontWeight: 'bold', fontSize: 14 },

  heading: {
    fontSize: 28, fontWeight: 'bold',
    color: '#1C3027', marginHorizontal: 22, marginTop: 20
  },

  subtitle: {
    color: '#89958C', fontSize: 13,
    marginHorizontal: 22, marginTop: 5, marginBottom: 20
  },

  balanceCard: {
    backgroundColor: '#214D38', marginHorizontal: 20,
    padding: 23, borderRadius: 20, elevation: 4
  },

  cardLabel: {
    color: '#C5D9CA', fontSize: 12,
    fontWeight: 'bold', letterSpacing: 1.3
  },

  balance: {
    color: '#FFFFFF', fontSize: 32,
    fontWeight: 'bold', marginTop: 12
  },

  cardNote: { color: '#C5D9CA', fontSize: 12, marginTop: 7 },

  summaryRow: {
    flexDirection: 'row', marginHorizontal: 20,
    marginTop: 16, gap: 12
  },

  summaryCard: {
    flex: 1, backgroundColor: '#FFFFFF',
    borderRadius: 15, padding: 15
  },

  summaryIcon: { fontSize: 22 },
  summaryLabel: { color: '#89958C', fontSize: 12, marginTop: 9 },

  income: {
    color: '#29965C', fontWeight: 'bold',
    fontSize: 15, marginTop: 6
  },

  expense: {
    color: '#D65B54', fontWeight: 'bold',
    fontSize: 15, marginTop: 6
  },

  section: {
    backgroundColor: '#FFFFFF', marginHorizontal: 20,
    marginTop: 20, padding: 18, borderRadius: 17
  },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#25392D' },

  sectionSubtitle: {
    fontSize: 11, color: '#89958C', marginTop: 5, marginBottom: 18
  },

  budgetHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center'
  },

  editButton: {
    backgroundColor: '#E9F1E9', paddingHorizontal: 14,
    paddingVertical: 9, borderRadius: 10
  },

  editText: { color: '#214D38', fontWeight: 'bold', fontSize: 12 },

  budgetForm: {
    backgroundColor: '#F7F8F3', padding: 14,
    borderRadius: 12, marginTop: 15
  },

  inputLabel: {
    color: '#25392D', fontSize: 12,
    fontWeight: 'bold', marginBottom: 8
  },

  input: {
    backgroundColor: '#FFFFFF', borderRadius: 10,
    padding: 13, color: '#25392D',
    borderWidth: 1, borderColor: '#E3E9DF'
  },

  saveButton: {
    backgroundColor: '#214D38', padding: 13,
    borderRadius: 10, alignItems: 'center', marginTop: 12
  },

  saveButtonText: { color: '#FFFFFF', fontWeight: 'bold' },

  budgetAmount: {
    color: '#214D38', fontSize: 29,
    fontWeight: 'bold', marginTop: 22
  },

  budgetDescription: { color: '#89958C', fontSize: 11, marginTop: 4 },

  budgetBarBackground: {
    height: 12, backgroundColor: '#E8EEE6',
    borderRadius: 10, marginTop: 20, overflow: 'hidden'
  },

  budgetBarFill: { height: 12, borderRadius: 10 },

  budgetPercentage: {
    color: '#47835B', fontSize: 11,
    fontWeight: 'bold', marginTop: 9
  },

  budgetFooter: {
    flexDirection: 'row', justifyContent: 'space-between',
    marginTop: 20, borderTopWidth: 1,
    borderTopColor: '#E8EEE6', paddingTop: 15
  },

  footerLabel: { color: '#89958C', fontSize: 11 },
  footerAmount: {
    color: '#25392D', fontSize: 15,
    fontWeight: 'bold', marginTop: 5
  },

  warning: {
    backgroundColor: '#FFF0ED', padding: 12,
    borderRadius: 10, marginTop: 17
  },

  warningText: { color: '#C64E45', fontSize: 12, fontWeight: 'bold' },

  success: {
    backgroundColor: '#EAF5EC', padding: 12,
    borderRadius: 10, marginTop: 17
  },

  successText: { color: '#29965C', fontSize: 12, fontWeight: 'bold' },

  emptyBudget: { alignItems: 'center', paddingVertical: 25 },
  emptyIcon: { fontSize: 35 },
  emptyTitle: {
    color: '#25392D', fontWeight: 'bold',
    fontSize: 15, marginTop: 10
  },

  emptyText: {
    color: '#89958C', fontSize: 12,
    textAlign: 'center', marginTop: 8
  },

  categoryItem: { marginBottom: 19 },

  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between', marginBottom: 8
  },

  categoryName: { color: '#334A3C', fontWeight: '600', fontSize: 13 },
  categoryAmount: { color: '#25392D', fontWeight: 'bold', fontSize: 12 },

  barBackground: {
    height: 9, backgroundColor: '#E8EEE6',
    borderRadius: 10, overflow: 'hidden'
  },

  barFill: { height: 9, backgroundColor: '#4A9364', borderRadius: 10 },

  percentage: { color: '#89958C', fontSize: 10, marginTop: 5 },

  insight: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F7F8F3', padding: 13,
    borderRadius: 12, marginTop: 12, gap: 12
  },

  insightIcon: { fontSize: 23 },
  insightTitle: { fontSize: 13, fontWeight: 'bold', color: '#25392D' },
  insightText: { fontSize: 11, color: '#89958C', marginTop: 4 }
});
