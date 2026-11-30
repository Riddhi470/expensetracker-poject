
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STORAGE_KEY = '@expense_tracker_savings_goals';

export default function SavingsScreen() {
  const router = useRouter();

  const [goals, setGoals] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [initialSaved, setInitialSaved] = useState('');
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [contribution, setContribution] = useState('');

  const loadGoals = useCallback(async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const data = saved ? JSON.parse(saved) : [];
      setGoals(Array.isArray(data) ? data : []);
    } catch {
      Alert.alert('Error', 'Could not load savings goals.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [loadGoals])
  );

  const money = value =>
    '₹' + Number(value).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    });

  const totalTarget = goals.reduce(
    (sum, goal) => sum + goal.target, 0
  );

  const totalSaved = goals.reduce(
    (sum, goal) => sum + goal.saved, 0
  );

  const overallProgress = totalTarget > 0
    ? Math.min((totalSaved / totalTarget) * 100, 100)
    : 0;

  const saveGoals = async updated => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setGoals(updated);
      return true;
    } catch {
      Alert.alert('Error', 'Unable to save your changes.');
      return false;
    }
  };

  const addGoal = async () => {
    const name = goalName.trim();
    const target = Number(targetAmount);
    const saved = initialSaved.trim() === ''
      ? 0
      : Number(initialSaved);

    if (!name) {
      Alert.alert('Missing Name', 'Enter a name for your savings goal.');
      return;
    }

    if (!targetAmount.trim() || !Number.isFinite(target) || target <= 0) {
      Alert.alert('Invalid Amount', 'Enter a valid target amount.');
      return;
    }

    if (!Number.isFinite(saved) || saved < 0 || saved > target) {
      Alert.alert(
        'Invalid Savings',
        'Initial savings must be zero or more and cannot exceed your target.'
      );
      return;
    }

    const newGoal = {
      id: Date.now().toString(),
      name,
      target,
      saved,
      createdAt: new Date().toLocaleDateString('en-IN')
    };

    const success = await saveGoals([newGoal, ...goals]);

    if (success) {
      setModalVisible(false);
      setGoalName('');
      setTargetAmount('');
      setInitialSaved('');
      Alert.alert('Success', 'Your savings goal has been created!');
    }
  };

  const addMoney = async () => {
    const amount = Number(contribution);

    if (!contribution.trim() || !Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Enter a valid contribution.');
      return;
    }

    const goal = goals.find(item => item.id === selectedGoal);

    if (!goal) return;

    if (goal.saved + amount > goal.target) {
      Alert.alert(
        'Target Limit',
        `You only need ${money(goal.target - goal.saved)} to complete this goal.`
      );
      return;
    }

    const updated = goals.map(item =>
      item.id === selectedGoal
        ? { ...item, saved: item.saved + amount }
        : item
    );

    const success = await saveGoals(updated);

    if (success) {
      setSelectedGoal(null);
      setContribution('');

      if (goal.saved + amount === goal.target) {
        Alert.alert('Congratulations! 🎉', 'You completed your savings goal!');
      } else {
        Alert.alert('Success', 'Your savings contribution was added.');
      }
    }
  };

  const deleteGoal = id => {
    Alert.alert('Delete Goal', 'Are you sure you want to delete this goal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const updated = goals.filter(item => item.id !== id);
          saveGoals(updated);
        }
      }
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.heading}>Savings Goals 🎯</Text>
        <Text style={styles.subtitle}>
          Save today for what matters tomorrow.
        </Text>

        {/* OVERALL SAVINGS */}

        <View style={styles.overviewCard}>
          <Text style={styles.overviewLabel}>TOTAL SAVINGS</Text>
          <Text style={styles.overviewAmount}>{money(totalSaved)}</Text>

          <View style={styles.overviewDivider} />

          <View style={styles.overviewRow}>
            <View>
              <Text style={styles.overviewSmall}>Total Target</Text>
              <Text style={styles.overviewValue}>{money(totalTarget)}</Text>
            </View>

            <View>
              <Text style={styles.overviewSmall}>Goals</Text>
              <Text style={styles.overviewValue}>{goals.length}</Text>
            </View>
          </View>

          <Text style={styles.overviewSmall}>
            Overall progress: {overallProgress.toFixed(1)}%
          </Text>

          <View style={styles.overviewProgress}>
            <View style={[
              styles.overviewProgressFill,
              { width: `${overallProgress}%` }
            ]} />
          </View>
        </View>

        {/* ADD GOAL BUTTON */}

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addButtonText}>＋ Create New Savings Goal</Text>
        </TouchableOpacity>

        {/* GOALS LIST */}

        <Text style={styles.sectionTitle}>My Goals</Text>

        {goals.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🐷</Text>
            <Text style={styles.emptyTitle}>No savings goals yet</Text>
            <Text style={styles.emptyText}>
              Create your first savings goal and start building your future.
            </Text>
          </View>
        ) : (
          goals.map(goal => {
            const progress = Math.min(
              (goal.saved / goal.target) * 100,
              100
            );

            const completed = goal.saved >= goal.target;

            return (
              <View key={goal.id} style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <View style={styles.goalIcon}>
                    <Text style={{ fontSize: 25 }}>🎯</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.goalName}>{goal.name}</Text>
                    <Text style={styles.goalDate}>
                      Created: {goal.createdAt}
                    </Text>
                  </View>

                  <TouchableOpacity onPress={() => deleteGoal(goal.id)}>
                    <Text style={styles.deleteIcon}>🗑️</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.goalAmounts}>
                  <View>
                    <Text style={styles.goalSmall}>Saved</Text>
                    <Text style={styles.savedAmount}>
                      {money(goal.saved)}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.goalSmall}>Target</Text>
                    <Text style={styles.targetAmount}>
                      {money(goal.target)}
                    </Text>
                  </View>
                </View>

                <View style={styles.goalProgressBackground}>
                  <View style={[
                    styles.goalProgressFill,
                    {
                      width: `${progress}%`,
                      backgroundColor: completed ? '#29965C' : '#4A9364'
                    }
                  ]} />
                </View>

                <View style={styles.goalFooter}>
                  <Text style={styles.progressText}>
                    {progress.toFixed(1)}% completed
                  </Text>

                  <Text style={styles.remainingText}>
                    {completed
                      ? 'Completed!'
                      : `${money(goal.target - goal.saved)} remaining`}
                  </Text>
                </View>

                {!completed && (
                  <TouchableOpacity
                    style={styles.contributeButton}
                    onPress={() => {
                      setSelectedGoal(goal.id);
                      setContribution('');
                    }}
                  >
                    <Text style={styles.contributeText}>
                      ＋ Add Savings
                    </Text>
                  </TouchableOpacity>
                )}

                {completed && (
                  <View style={styles.completedBadge}>
                    <Text style={styles.completedText}>
                      ✓ Goal Achieved
                    </Text>
                  </View>
                )}
              </View>
            );
          })
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* CREATE GOAL MODAL */}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Savings Goal</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.close}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Goal Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Example: Buy a new phone"
              placeholderTextColor="#999"
              value={goalName}
              onChangeText={setGoalName}
            />

            <Text style={styles.inputLabel}>Target Amount (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="Example: 20000"
              placeholderTextColor="#999"
              keyboardType="decimal-pad"
              value={targetAmount}
              onChangeText={setTargetAmount}
            />

            <Text style={styles.inputLabel}>
              Already Saved (₹) - Optional
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Example: 2000"
              placeholderTextColor="#999"
              keyboardType="decimal-pad"
              value={initialSaved}
              onChangeText={setInitialSaved}
            />

            <TouchableOpacity style={styles.saveButton} onPress={addGoal}>
              <Text style={styles.saveButtonText}>Create Goal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ADD SAVINGS MODAL */}

      <Modal
        visible={selectedGoal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedGoal(null)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Savings</Text>
              <TouchableOpacity onPress={() => setSelectedGoal(null)}>
                <Text style={styles.close}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Contribution Amount (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter amount"
              placeholderTextColor="#999"
              keyboardType="decimal-pad"
              value={contribution}
              onChangeText={setContribution}
            />

            <TouchableOpacity
              style={styles.saveButton}
              onPress={addMoney}
            >
              <Text style={styles.saveButtonText}>Add Money</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F8F3' },
  backButton: { paddingHorizontal: 22, paddingTop: 15 },
  backText: { color: '#47835B', fontWeight: 'bold', fontSize: 14 },
  heading: { fontSize: 28, fontWeight: 'bold', color: '#1C3027', marginHorizontal: 22, marginTop: 20 },
  subtitle: { color: '#89958C', fontSize: 13, marginHorizontal: 22, marginTop: 5, marginBottom: 20 },

  overviewCard: { backgroundColor: '#214D38', marginHorizontal: 20, padding: 23, borderRadius: 20, elevation: 4 },
  overviewLabel: { color: '#C5D9CA', fontSize: 12, fontWeight: 'bold', letterSpacing: 1.3 },
  overviewAmount: { color: '#FFFFFF', fontSize: 32, fontWeight: 'bold', marginTop: 12 },
  overviewDivider: { height: 1, backgroundColor: '#52705E', marginVertical: 20 },
  overviewRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
  overviewSmall: { color: '#C5D9CA', fontSize: 12, marginBottom: 6 },
  overviewValue: { color: '#FFFFFF', fontSize: 17, fontWeight: 'bold' },
  overviewProgress: { height: 10, backgroundColor: '#52705E', borderRadius: 10, marginTop: 10, overflow: 'hidden' },
  overviewProgressFill: { height: 10, backgroundColor: '#A9D9A9', borderRadius: 10 },

  addButton: { backgroundColor: '#214D38', marginHorizontal: 20, marginTop: 22, padding: 17, borderRadius: 13, alignItems: 'center' },
  addButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },
  sectionTitle: { color: '#25392D', fontSize: 20, fontWeight: 'bold', marginHorizontal: 22, marginTop: 28, marginBottom: 15 },

  emptyCard: { backgroundColor: '#FFFFFF', marginHorizontal: 20, padding: 30, borderRadius: 17, alignItems: 'center' },
  emptyIcon: { fontSize: 42 },
  emptyTitle: { color: '#25392D', fontWeight: 'bold', fontSize: 16, marginTop: 12 },
  emptyText: { color: '#89958C', fontSize: 12, textAlign: 'center', marginTop: 8, lineHeight: 19 },

  goalCard: { backgroundColor: '#FFFFFF', marginHorizontal: 20, marginBottom: 15, padding: 17, borderRadius: 17, elevation: 2 },
  goalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalIcon: { width: 47, height: 47, borderRadius: 13, backgroundColor: '#EFF3EB', alignItems: 'center', justifyContent: 'center' },
  goalName: { fontSize: 15, fontWeight: 'bold', color: '#25392D' },
  goalDate: { fontSize: 10, color: '#89958C', marginTop: 5 },
  deleteIcon: { fontSize: 19, padding: 5 },

  goalAmounts: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 22, marginBottom: 12 },
  goalSmall: { color: '#89958C', fontSize: 11 },
  savedAmount: { color: '#29965C', fontSize: 17, fontWeight: 'bold', marginTop: 5 },
  targetAmount: { color: '#25392D', fontSize: 17, fontWeight: 'bold', marginTop: 5 },

  goalProgressBackground: { height: 10, backgroundColor: '#E8EEE6', borderRadius: 10, overflow: 'hidden' },
  goalProgressFill: { height: 10, borderRadius: 10 },
  goalFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  progressText: { color: '#47835B', fontSize: 11, fontWeight: 'bold' },
  remainingText: { color: '#89958C', fontSize: 11 },

  contributeButton: { backgroundColor: '#E9F1E9', padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 17 },
  contributeText: { color: '#214D38', fontWeight: 'bold', fontSize: 13 },
  completedBadge: { backgroundColor: '#EAF5EC', padding: 12, borderRadius: 10, marginTop: 17, alignItems: 'center' },
  completedText: { color: '#29965C', fontWeight: 'bold', fontSize: 13 },

  modalBackground: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#F7F8F3', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 23, paddingBottom: 35 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  modalTitle: { fontSize: 21, fontWeight: 'bold', color: '#214D38' },
  close: { fontSize: 22, color: '#214D38', padding: 5 },
  inputLabel: { color: '#25392D', fontSize: 13, fontWeight: 'bold', marginTop: 14, marginBottom: 8 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 11, padding: 14, color: '#25392D', borderWidth: 1, borderColor: '#E3E9DF' },
  saveButton: { backgroundColor: '#214D38', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 23 },
  saveButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' }
});
