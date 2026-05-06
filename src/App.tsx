import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, signInWithGoogle } from './lib/firebase';
import { 
  BarChart3, 
  CheckCircle2, 
  Dumbbell, 
  Home, 
  ListTodo, 
  Settings, 
  Sword, 
  Trophy,
  LogIn,
  Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Screens
import Dashboard from './screens/Dashboard';
import Habits from './screens/Habits';
import Tasks from './screens/Tasks';
import Workout from './screens/Workout';
import Analytics from './screens/Analytics';
import SettingsScreen from './screens/Settings';
import Reminders from './screens/Reminders';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0a0a0a] text-white">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="text-2xl font-bold tracking-tighter"
        >
          HabitFlow
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#0a0a0a] text-white p-6">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center space-y-6"
        >
          <div className="flex justify-center">
            <div className="p-4 bg-orange-600 rounded-3xl rotate-12">
              <Trophy size={48} className="text-white" />
            </div>
          </div>
          <h1 className="text-6xl font-bold tracking-tighter uppercase italic">
            Habit<span className="text-orange-600">Flow</span>
          </h1>
          <p className="text-gray-400 font-medium max-w-sm mx-auto">
            Bhai, apne discipline aur fitness ko next level leke chalo. 
            Login karo aur start karo.
          </p>
          <button 
            onClick={signInWithGoogle}
            className="flex items-center gap-3 px-8 py-4 bg-white text-black rounded-full font-bold hover:scale-105 transition-transform"
          >
            <LogIn size={20} />
            Google se Login karein
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-[#0a0a0a] text-gray-100 flex flex-col pb-24 md:pb-0 md:pl-20">
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/habits" element={<Habits />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/workout" element={<Workout />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<SettingsScreen />} />
          </Routes>
        </Layout>
        <Navigation />
      </div>
    </Router>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.2 }}
        className="flex-1 p-6"
      >
        {children}
      </motion.main>
    </AnimatePresence>
  );
}

function Navigation() {
  const location = useLocation();
  
  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/habits', label: 'Habits', icon: CheckCircle2 },
    { path: '/tasks', label: 'Tasks', icon: ListTodo },
    { path: '/workout', label: 'Workout', icon: Dumbbell },
    { path: '/reminders', label: 'Reminders', icon: Bell },
    { path: '/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-20 bg-[#141414] border-t border-gray-800 px-6 flex items-center justify-around z-50 md:top-0 md:bottom-0 md:left-0 md:w-20 md:h-full md:flex-col md:border-r md:border-t-0">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link 
            key={item.path} 
            to={item.path}
            className={cn(
              "flex flex-col items-center gap-1 transition-colors relative group",
              isActive ? "text-orange-600" : "text-gray-500 hover:text-gray-300"
            )}
          >
            <item.icon size={24} />
            <span className="text-[10px] font-bold uppercase tracking-wider md:hidden">
              {item.label}
            </span>
            {isActive && (
              <motion.div 
                layoutId="activeNav"
                className="absolute -top-3 left-0 right-0 h-1 bg-orange-600 rounded-full md:top-0 md:bottom-0 md:left-0 md:right-auto md:w-1 md:h-full"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
