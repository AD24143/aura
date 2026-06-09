/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { auth, signIn } from './lib/firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { LogIn, LogOut, Shirt, Sparkles, Plus, Search, Layers, Wind } from 'lucide-react';
import { Wardrobe } from './components/Wardrobe';
import { OutfitGenerator } from './components/OutfitGenerator';
import { Archive } from './components/Archive';
import { Philosophy } from './components/Philosophy';
import { Contacts } from './components/Contacts';
import { cn } from './lib/utils';
import { t } from './lib/i18n';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'wardrobe' | 'generator' | 'archive' | 'philosophy' | 'contacts'>('wardrobe');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
        <div className="animate-pulse flex flex-col items-center">
          <p className="mt-4 font-serif italic text-4xl tracking-tighter">Aura Style</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] border-[16px] border-white flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white border border-black p-12 text-center"
        >
          <h1 className="text-5xl font-serif italic mb-6 tracking-tighter">Aura Style</h1>
          <p className="text-[11px] uppercase tracking-[0.2em] font-semibold mb-10 leading-loose opacity-60">
            Digital Wardrobe <br/> 
            & Artificial Style Atelier
          </p>
          <button
            onClick={signIn}
            className="w-full bg-black text-white py-4 px-8 text-[11px] uppercase tracking-[0.2em] font-bold transition-all hover:bg-zinc-800 flex items-center justify-center gap-3 active:scale-[0.98]"
          >
            <LogIn size={16} />
            Enter Atelier
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A1A1A] font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#FAF9F6]/90 backdrop-blur-sm border-b border-black">
        <div className="max-w-7xl mx-auto px-8 h-24 flex items-center justify-between">
          <div className="flex items-baseline gap-12">
            <h1 className="font-serif text-4xl italic tracking-tighter">Aura Style</h1>
            
            <nav className="hidden md:flex items-center gap-8 text-[11px] uppercase tracking-[0.2em] font-semibold">
              <button 
                onClick={() => setActiveTab('wardrobe')}
                className={cn(
                  "transition-all relative py-1",
                  activeTab === 'wardrobe' ? "border-b border-black" : "opacity-40 hover:opacity-100"
                )}
              >
                {t.nav.wardrobe}
              </button>
              <button 
                onClick={() => setActiveTab('generator')}
                className={cn(
                  "transition-all relative py-1",
                  activeTab === 'generator' ? "border-b border-black" : "opacity-40 hover:opacity-100"
                )}
              >
                {t.nav.generator}
              </button>
              <button 
                onClick={() => setActiveTab('archive')}
                className={cn(
                  "transition-all relative py-1",
                  activeTab === 'archive' ? "border-b border-black" : "opacity-40 hover:opacity-100"
                )}
              >
                {t.nav.archive}
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex flex-col items-end text-[10px] uppercase tracking-widest font-bold opacity-40">
              <span className="leading-none">Atelier Member</span>
              <span className="mt-1">{user.displayName?.split(' ')[0]}</span>
            </div>
            <button 
              onClick={() => signOut(auth)}
              className="w-10 h-10 rounded-full border border-black flex items-center justify-center hover:bg-black hover:text-white transition-all text-[10px] font-bold"
              title="Выйти"
            >
              {user.displayName?.charAt(0) || <LogOut size={14} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-12">
        <AnimatePresence mode="wait">
          {activeTab === 'wardrobe' && (
            <motion.div
              key="wardrobe"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Wardrobe user={user} />
            </motion.div>
          )}
          {activeTab === 'generator' && (
            <motion.div
              key="generator"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <OutfitGenerator user={user} />
            </motion.div>
          )}
          {activeTab === 'archive' && (
            <motion.div
              key="archive"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Archive user={user} />
            </motion.div>
          )}
          {activeTab === 'philosophy' && (
            <motion.div
              key="philosophy"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Philosophy />
            </motion.div>
          )}
          {activeTab === 'contacts' && (
            <motion.div
              key="contacts"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Contacts />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-7xl mx-auto px-8 py-16 border-t border-black mt-20 flex flex-col md:flex-row justify-between items-center gap-8">
        <p className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-30 text-center md:text-left leading-relaxed">
          © 2026 Aura Style AI <br/> {t.footer.tagline}
        </p>

        <div className="flex gap-12 text-[10px] uppercase tracking-[0.2em] font-bold opacity-40">
          <button onClick={() => setActiveTab('philosophy')} className="hover:opacity-100 transition-opacity">{t.nav.philosophy}</button>
          <button onClick={() => setActiveTab('contacts')} className="hover:opacity-100 transition-opacity">{t.nav.contacts}</button>
        </div>
      </footer>
    </div>
  );
}

