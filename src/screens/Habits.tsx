import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Habit, HabitCategory, Frequency } from '../types';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { Flame, Plus, Trash2, X, Trophy, Activity, Brain, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../hooks/useLanguage';

export default function Habits() {
  const { t } = useLanguage();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<HabitCategory>(HabitCategory.Discipline);
  const [newFrequency, setNewFrequency] = useState<Frequency>(Frequency.Daily);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'users', auth.currentUser.uid, 'habits'));
    const unsub = onSnapshot(q, (snapshot) => {
      setHabits(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Habit)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'habits'));
    return unsub;
  }, []);

  const addHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !auth.currentUser) return;

    try {
      const habitData: Omit<Habit, 'id'> = {
        name: newName,
        category: newCategory,
        frequency: newFrequency,
        currentStreak: 0,
        longestStreak: 0,
        lastCompletedDate: null,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'habits'), habitData);
      setNewName('');
      setIsAdding(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'habits');
    }
  };

  const deleteHabit = async (id: string) => {
    if (!auth.currentUser || !confirm(t.delete_confirm)) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'habits', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `habits/${id}`);
    }
  };

  const categoryIcons = {
    [HabitCategory.Fitness]: Activity,
    [HabitCategory.Productivity]: Brain,
    [HabitCategory.Discipline]: Shield,
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black italic tracking-tighter uppercase">{t.add_habit.split(' ')[1]} Tracker</h1>
          <p className="text-gray-500 font-medium tracking-tight">{t.consistency_power}</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-6 py-3 bg-white text-black rounded-full font-bold hover:scale-105 transition-transform"
        >
          <Plus size={20} /> {t.add_habit}
        </button>
      </header>

      {/* Grid of Habits */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {habits.map((habit) => {
          const Icon = categoryIcons[habit.category];
          return (
            <motion.div 
              layout
              key={habit.id}
              className="bg-[#141414] border border-gray-800 p-6 rounded-3xl group relative hover:border-orange-600/50 transition-colors"
            >
              <div className="flex justify-between items-start mb-6">
                <div className={cn(
                  "p-3 rounded-2xl",
                  habit.category === HabitCategory.Fitness ? "bg-red-500/10 text-red-500" :
                  habit.category === HabitCategory.Productivity ? "bg-blue-500/10 text-blue-500" :
                  "bg-green-500/10 text-green-500"
                )}>
                  <Icon size={24} />
                </div>
                <div className="flex items-center gap-1 bg-black px-3 py-1 rounded-full border border-gray-800">
                  <Flame size={14} className="text-orange-600 fill-orange-600" />
                  <span className="text-xs font-bold font-mono">{habit.currentStreak}</span>
                </div>
              </div>

              <div className="space-y-1 mb-8">
                <h3 className="text-xl font-bold tracking-tight">{habit.name}</h3>
                <p className="text-[10px] uppercase font-black text-gray-500 tracking-widest">
                  {habit.category} • {habit.frequency}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-800/50">
                <div className="flex items-center gap-2">
                  <Trophy size={14} className="text-yellow-600" />
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Max: {habit.longestStreak}</span>
                </div>
                <button 
                  onClick={() => deleteHabit(habit.id)}
                  className="p-2 text-gray-700 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#141414] border border-gray-800 w-full max-w-md rounded-[40px] p-8 space-y-8"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-black italic uppercase tracking-tighter">{t.add_habit}</h2>
                <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-gray-800 rounded-full">
                  <X />
                </button>
              </div>

              <form onSubmit={addHabit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest pl-2">{t.habit_name}</label>
                  <input 
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="E.g. 5am Pe Uthna"
                    className="w-full bg-black border border-gray-800 p-4 rounded-2xl focus:border-orange-600 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest pl-2">Category</label>
                    <select 
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as HabitCategory)}
                      className="w-full bg-black border border-gray-800 p-4 rounded-2xl focus:border-orange-600 outline-none appearance-none"
                    >
                      {Object.values(HabitCategory).map(cat => (
                        <option key={cat} value={cat}>{cat.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest pl-2">Frequency</label>
                    <select 
                      value={newFrequency}
                      onChange={(e) => setNewFrequency(e.target.value as Frequency)}
                      className="w-full bg-black border border-gray-800 p-4 rounded-2xl focus:border-orange-600 outline-none appearance-none"
                    >
                      {Object.values(Frequency).map(f => (
                        <option key={f} value={f}>{f.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full py-4 bg-orange-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-orange-500"
                >
                  {t.save}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
