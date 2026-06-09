import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { WardrobeItem, OperationType } from '../types';
import { Plus, Trash2, Tag, Palette, Sparkles, Filter, Edit3 } from 'lucide-react';
import { ItemUpload } from './ItemUpload';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

import { t as translations } from '../lib/i18n';

interface WardrobeProps {
  user: User;
}

export function Wardrobe({ user }: WardrobeProps) {
  const t = translations.wardrobe;
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WardrobeItem | null>(null);
  const [filter, setFilter] = useState<'all' | 'clothing' | 'accessory' | 'perfume' | 'footwear'>('all');

  const categoryMap: Record<string, string> = {
    all: t.filterAll,
    clothing: t.filterClothing,
    accessory: t.filterAccessory,
    perfume: t.filterPerfume,
    footwear: t.filterFootwear
  };

  useEffect(() => {
    const q = query(
      collection(db, 'items'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const wardrobeItems = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as WardrobeItem[];
      
      // Sort in-memory to bypass composite index requirement
      wardrobeItems.sort((a, b) => {
        const timeA = (a.createdAt as any)?.seconds || (a.createdAt as any)?._seconds || Number(a.createdAt) || 0;
        const timeB = (b.createdAt as any)?.seconds || (b.createdAt as any)?._seconds || Number(b.createdAt) || 0;
        return timeB - timeA;
      });

      setItems(wardrobeItems);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'items');
    });

    return unsubscribe;
  }, [user.uid]);

  const filteredItems = items.filter(item => filter === 'all' || item.category === filter);

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'items', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `items/${id}`);
    }
  };

  const handleEdit = (item: WardrobeItem) => {
    setEditingItem(item);
    setIsUploadOpen(true);
  };

  const closeUpload = () => {
    setIsUploadOpen(false);
    setEditingItem(null);
  };

  return (
    <div className="grid grid-cols-12 gap-12 pt-8">
      {/* Sidebar: Catalogue & Actions */}
      <aside className="col-span-12 md:col-span-3 lg:col-span-2 space-y-12">
        <div className="space-y-8">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-30 mb-8 border-b border-black pb-2">
              Catalogue
            </p>
            <ul className="space-y-5 text-xl font-serif italic text-brand-text">
              {(['all', 'clothing', 'accessory', 'footwear', 'perfume'] as const).map((cat) => (
                <li 
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={cn(
                    "cursor-pointer transition-all hover:translate-x-2 flex items-center justify-between group",
                    filter === cat ? "translate-x-2 font-bold" : "opacity-40 hover:opacity-100"
                  )}
                >
                  <span className="capitalize">{categoryMap[cat]}</span>
                  {filter === cat && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                </li>
              ))}
            </ul>
          </div>

          <div 
            onClick={() => setIsUploadOpen(true)}
            className="border border-black p-6 text-center cursor-pointer hover:bg-black hover:text-white transition-all group"
          >
            <p className="text-[10px] uppercase gap-2 flex items-center justify-center tracking-[0.2em] font-bold">
              <Plus size={14} className="group-hover:rotate-90 transition-transform" />
              {t.upload}
            </p>
            <p className="text-[9px] mt-2 opacity-50 uppercase tracking-widest leading-relaxed">
              PNG / JPG <br/> 
              Studio Quality
            </p>
          </div>
        </div>

        <div className="pt-12 hidden md:block">
           <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-20 mb-4 italic">
             Statistics
           </p>
           <div className="space-y-1 text-[11px] font-bold tracking-widest opacity-40">
             <p>{items.length} TOTAL ITEMS</p>
             <p>{items.filter(i => i.category === 'clothing').length} {t.filterClothing.toUpperCase()}</p>
             <p>{items.filter(i => i.category === 'footwear').length} {t.filterFootwear.toUpperCase()}</p>
             <p>{items.filter(i => i.category === 'accessory').length} {t.filterAccessory.toUpperCase()}</p>
             <p>{items.filter(i => i.category === 'perfume').length} {t.filterPerfume.toUpperCase()}</p>
           </div>
        </div>
      </aside>

      {/* Main Content: Items Grid */}
      <section className="col-span-12 md:col-span-9 lg:col-span-10">
        <header className="mb-12 border-b border-black/10 pb-6 flex justify-between items-end">
          <h2 className="text-4xl font-serif italic tracking-tighter">
            {filter === 'all' 
              ? 'Archive selection' 
              : `${categoryMap[filter]} collection`}
          </h2>
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-30">
            Selection cache / {filteredItems.length} objects
          </p>
        </header>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="aspect-[3/4] bg-white border border-black/5 animate-pulse" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center border border-black border-dashed opacity-30 text-center p-12">
            <Filter size={32} strokeWidth={1} className="mb-4" />
            <p className="text-sm font-serif italic">{t.empty}</p>
          </div>
        ) : (
          <motion.div 
            initial="hidden"
            animate="show"
            variants={{
              show: {
                transition: {
                  staggerChildren: 0.1
                }
              }
            }}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-8 gap-y-12"
          >
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item, index) => (
                <motion.div
                  key={item.id}
                  layout
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    show: { opacity: 1, y: 0 }
                  }}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="group"
                >
                  <div className="relative aspect-[3/4] border border-black overflow-hidden bg-white hover:shadow-2xl transition-all duration-700 mb-5 p-2">
                    <img 
                      src={item.imageUrl} 
                      alt={item.name} 
                      className="w-full h-full object-contain mix-blend-multiply transition-transform duration-1000 group-hover:scale-105" 
                    />
                    <div className="absolute inset-0 bg-white/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 border border-black m-2 pointer-events-none group-hover:pointer-events-auto">
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleEdit(item); }}
                        className="w-12 h-12 rounded-full border border-black text-black hover:bg-black hover:text-white flex items-center justify-center transition-all bg-white shadow-xl pointer-events-auto"
                      >
                        <Edit3 size={18} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }}
                        className="w-12 h-12 rounded-full border border-black text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition-all bg-white shadow-xl pointer-events-auto"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                    <div className="absolute top-4 left-4">
                      <span className="text-[9px] font-bold uppercase tracking-[0.2em] border border-black bg-white px-2 py-1">
                        {categoryMap[item.category] || item.category}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between items-baseline">
                      <h4 className="font-serif italic text-lg leading-tight">
                        {item.name || 'No name'}
                      </h4>
                      <p className="text-[10px] opacity-20 font-mono">#{item.id.slice(0, 4)}</p>
                    </div>
                    <div className="flex gap-4 items-center opacity-40">
                      {item.color && (
                        <span className="text-[9px] uppercase font-bold tracking-[0.2em]">{item.color}</span>
                      )}
                      {item.style && (
                        <>
                          <div className="w-1 h-1 rounded-full bg-black/40" />
                          <span className="text-[9px] uppercase font-bold tracking-[0.2em]">{item.style}</span>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </section>

      {isUploadOpen && (
        <ItemUpload 
          user={user} 
          onClose={closeUpload} 
          editItem={editingItem}
        />
      )}
    </div>
  );
}
