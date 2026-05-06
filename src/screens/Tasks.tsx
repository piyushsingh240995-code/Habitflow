import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, deleteDoc, doc, updateDoc, orderBy } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Task, TaskPriority, TaskStatus } from '../types';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { Plus, Trash2, CheckCircle2, Circle, AlertCircle, Clock, Filter, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../hooks/useLanguage';

export default function Tasks() {
  const { t } = useLanguage();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>(TaskPriority.Medium);
  const [filter, setFilter] = useState<TaskStatus | 'all'>('all');

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(
      collection(db, 'users', auth.currentUser.uid, 'tasks'),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Task)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'tasks'));
    return unsub;
  }, []);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !auth.currentUser) return;

    try {
      const taskData: Omit<Task, 'id'> = {
        title: newTitle,
        status: TaskStatus.Pending,
        priority: newPriority,
        deadline: null,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'tasks'), taskData);
      setNewTitle('');
      setIsAdding(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'tasks');
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    if (!auth.currentUser) return;
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid, 'tasks', task.id), {
        status: task.status === TaskStatus.Completed ? TaskStatus.Pending : TaskStatus.Completed
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tasks/${task.id}`);
    }
  };

  const deleteTask = async (id: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'tasks', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `tasks/${id}`);
    }
  };

  const filteredTasks = tasks.filter(t => filter === 'all' ? true : t.status === filter);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black italic tracking-tighter uppercase">To-Do List</h1>
          <p className="text-gray-500 font-medium tracking-tight">Focus on the output, not the grind.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-[#141414] border border-gray-800 p-1 rounded-2xl flex">
            {['all', TaskStatus.Pending, TaskStatus.Completed].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={cn(
                  "px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all",
                  filter === f ? "bg-white text-black" : "text-gray-500 hover:text-gray-300"
                )}
              >
                {f === 'all' ? 'Sab' : f}
              </button>
            ))}
          </div>
          <button 
            onClick={() => setIsAdding(true)}
            className="p-3 bg-white text-black rounded-full hover:scale-110 transition-transform"
          >
            <Plus size={24} />
          </button>
        </div>
      </header>

      <div className="space-y-4">
        <AnimatePresence initial={false}>
          {filteredTasks.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="text-center py-20 text-gray-600 italic border-2 border-dashed border-gray-900 rounded-[40px]"
            >
              Koi kaam nahi hai? Chill karo ya naya add karo.
            </motion.div>
          ) : (
            filteredTasks.map((task) => (
              <motion.div 
                layout
                key={task.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className={cn(
                  "group p-6 rounded-[32px] border transition-all flex items-center gap-6",
                  task.status === TaskStatus.Completed 
                    ? "bg-black border-gray-900 opacity-60" 
                    : "bg-[#141414] border-gray-800 hover:border-gray-700"
                )}
              >
                <button 
                  onClick={() => toggleTaskStatus(task)}
                  className={cn(
                    "shrink-0 w-10 h-10 rounded-2xl border-2 flex items-center justify-center transition-all",
                    task.status === TaskStatus.Completed 
                      ? "bg-green-600 border-green-600 text-white" 
                      : "border-gray-700 hover:border-white"
                  )}
                >
                  {task.status === TaskStatus.Completed && <CheckCircle2 size={24} />}
                </button>

                <div className="flex-1 space-y-1">
                  <h3 className={cn(
                    "text-xl font-bold tracking-tight",
                    task.status === TaskStatus.Completed && "line-through"
                  )}>
                    {task.title}
                  </h3>
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "text-[10px] font-black uppercase px-2 py-0.5 rounded",
                      task.priority === 'high' ? "bg-red-500/10 text-red-500" : 
                      task.priority === 'medium' ? "bg-orange-500/10 text-orange-500" : "bg-blue-500/10 text-blue-500"
                    )}>
                      {task.priority}
                    </span>
                    <span className="text-[10px] font-bold text-gray-600 uppercase flex items-center gap-1">
                      <Clock size={10} /> {new Date(task.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <button 
                  onClick={() => deleteTask(task.id)}
                  className="p-3 text-gray-700 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={20} />
                </button>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="bg-[#141414] border border-gray-800 w-full max-w-lg rounded-[48px] p-10 space-y-10"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-black italic uppercase tracking-tighter">Kaam Add Karo</h2>
                <button onClick={() => setIsAdding(false)} className="p-3 hover:bg-gray-800 rounded-full">
                  <X />
                </button>
              </div>

              <form onSubmit={addTask} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-xs font-black uppercase text-gray-500 tracking-[.2em] pl-2">Task Title</label>
                  <input 
                    autoFocus
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Bhai, kya kaam hai?"
                    className="w-full bg-black border border-gray-800 p-6 rounded-3xl text-xl font-bold focus:border-white transition-colors outline-none"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-black uppercase text-gray-500 tracking-[.2em] pl-2">Priority Level</label>
                  <div className="grid grid-cols-3 gap-3">
                    {Object.values(TaskPriority).map(p => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setNewPriority(p)}
                        className={cn(
                          "py-4 rounded-2xl text-xs font-black uppercase border transition-all",
                          newPriority === p 
                            ? "bg-white text-black border-white" 
                            : "bg-black text-gray-500 border-gray-800 hover:border-gray-600"
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full py-6 bg-white text-black rounded-3xl font-black uppercase text-lg tracking-widest hover:scale-[1.02] transition-transform"
                >
                  Confirm Karo Task
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
