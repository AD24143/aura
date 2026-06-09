import { useState, useRef, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db, handleFirestoreError } from '../lib/firebase';
import { doc, collection, addDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { X, Upload, Camera, Sparkles, Wand2, Edit3 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ItemCategory, OperationType, WardrobeItem } from '../types';
import { analyzeWardrobeItem } from '../lib/gemini';
import { cn } from '../lib/utils';

import { t as translations } from '../lib/i18n';

interface ItemUploadProps {
  user: User;
  onClose: () => void;
  editItem?: WardrobeItem | null;
}

function compressImage(base64Str: string, maxWidth = 800, maxHeight = 800, quality = 0.7): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64Str);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed);
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
}

export function ItemUpload({ user, onClose, editItem }: ItemUploadProps) {
  const t = translations.upload;
  const lang = 'en'; // Fixed for static labels below if needed, or I'll just remove the ternaries.
  const [queue, setQueue] = useState<File[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(editItem?.imageUrl || null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: editItem?.name || '',
    category: editItem?.category || 'clothing' as ItemCategory,
    subcategory: editItem?.subcategory || '',
    color: editItem?.color || '',
    style: editItem?.style || '',
    description: editItem?.description || ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const colorRef = useRef<HTMLTextAreaElement>(null);
  const styleRef = useRef<HTMLTextAreaElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = (ref: React.RefObject<HTMLTextAreaElement>) => {
    if (ref.current) {
      ref.current.style.height = 'inherit';
      ref.current.style.height = `${ref.current.scrollHeight}px`;
    }
  };

  useEffect(() => {
    adjustHeight(colorRef);
  }, [formData.color]);

  useEffect(() => {
    adjustHeight(styleRef);
  }, [formData.style]);

  useEffect(() => {
    adjustHeight(descriptionRef);
  }, [formData.description]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      if (editItem) {
        // Single file mode for editing
        const singleFile = selectedFiles[0];
        setFile(singleFile);
        processFile(singleFile);
      } else {
        // Multi mode for new items
        setQueue(selectedFiles);
        setQueueIndex(0);
        processFile(selectedFiles[0]);
      }
    }
  };

  const processFile = (selectedFile: File) => {
    setFile(selectedFile);
    setIsReading(true);
    // Reset form for next item
    setFormData({
      name: '',
      category: 'clothing',
      subcategory: '',
      color: '',
      style: '',
      description: ''
    });

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Image = reader.result as string;
      try {
        const compressed = await compressImage(base64Image);
        setImagePreview(compressed);
        setIsReading(false);
        await autoAnalyze(compressed);
      } catch (err) {
        console.warn("Compression failed, using original:", err);
        setImagePreview(base64Image);
        setIsReading(false);
        await autoAnalyze(base64Image);
      }
    };
    reader.readAsDataURL(selectedFile);
  };

  const autoAnalyze = async (image: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await analyzeWardrobeItem(image);
      if (result) {
        setFormData(prev => ({
          ...prev,
          name: result.name || prev.name,
          category: (result.category as ItemCategory) || prev.category,
          color: result.color || prev.color,
          style: result.style || prev.style,
          description: result.description || prev.description
        }));
      }
    } catch (error: any) {
      console.error("AI Analysis failed:", error);
      setAnalysisError(error.message || "AI Analysis failed. You can still enter details manually.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePreview || isUploading) return;

    setIsUploading(true);
    setUploadError(null);
    try {
      const itemData = {
        name: formData.name,
        category: formData.category,
        subcategory: formData.subcategory,
        color: formData.color,
        style: formData.style,
        description: formData.description,
        imageUrl: imagePreview,
      };

      if (editItem && editItem.id) {
        const itemRef = doc(db, 'items', editItem.id);
        await updateDoc(itemRef, {
          ...itemData,
          updatedAt: serverTimestamp(),
        });
        setIsUploading(false);
        onClose();
      } else {
        await addDoc(collection(db, 'items'), {
          ...itemData,
          userId: user.uid,
          createdAt: serverTimestamp(),
        });

        // Check if there's more in the queue
        if (queue.length > 1 && queueIndex < queue.length - 1) {
          const nextIndex = queueIndex + 1;
          setQueueIndex(nextIndex);
          // Artificial delay to prevent rate limiting between multiple uploads
          await new Promise(resolve => setTimeout(resolve, 1500));
          processFile(queue[nextIndex]);
          setIsUploading(false);
        } else {
          setIsUploading(false);
          onClose();
        }
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      setIsUploading(false);
      
      let message = "Failed to synchronize item. Please check your network connection.";
      if (error?.message?.includes("permission-denied") || error?.message?.includes("insufficient permissions")) {
        message = "Upload rejected by database. The image preview size might exceed Firestore's 1MB limit. Try taking a smaller photo or uploading a compressed image.";
      } else if (error?.message) {
        message = error.message;
      }
      setUploadError(message);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#FAF9F6] border border-black w-full max-w-4xl flex flex-col md:flex-row shadow-2xl my-8 min-h-fit"
      >
        {/* Left Side: Upload Zone */}
        <div className="w-full md:w-1/2 bg-white p-12 border-r border-black flex flex-col relative">
          <button 
            onClick={onClose}
            className="absolute top-6 left-6 w-10 h-10 border border-black flex items-center justify-center hover:bg-black hover:text-white transition-all z-10"
          >
            <X size={20} />
          </button>

          <div className="flex-1 flex flex-col justify-center items-center">
            {imagePreview ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative group w-full aspect-[3/4] border border-black p-4 bg-white overflow-hidden"
              >
                <img src={imagePreview} className="w-full h-full object-contain mix-blend-multiply" alt="Preview" />
                
                <AnimatePresence>
                  {(isAnalyzing || isReading) && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/5 backdrop-blur-[2px] flex flex-col items-center justify-center gap-4"
                    >
                      <div className="w-12 h-12 border border-black flex items-center justify-center animate-spin">
                        <Sparkles size={20} strokeWidth={1} />
                      </div>
                      <p className="text-[10px] uppercase font-bold tracking-[0.3em]">
                        {isReading ? 'Reading file...' : t.analyzing}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button 
                  onClick={() => { 
                    if (editItem) {
                      setFile(null); 
                      setImagePreview(null);
                    } else {
                      // Allow clearing the whole queue if desired or just re-pick
                      fileInputRef.current?.click();
                    }
                  }}
                  className="absolute inset-x-0 bottom-0 bg-white/90 border-t border-black py-4 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera size={14} strokeWidth={1} />
                  <span className="text-[10px] uppercase font-bold tracking-widest">
                    {editItem ? 'Change' : 'Replace Pool'}
                  </span>
                </button>
              </motion.div>
            ) : (
              <motion.div 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-[3/4] border border-black border-dashed flex flex-col items-center justify-center gap-6 cursor-pointer hover:bg-black/5 transition-all group"
              >
                <div className="w-12 h-12 border border-black flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Upload size={18} strokeWidth={1} />
                </div>
                <div className="text-center">
                  <p className="font-serif italic text-2xl">
                    Take Photo
                  </p>
                  <p className="text-[9px] text-black/40 mt-3 uppercase font-bold tracking-[0.2em]">
                    Studio Standard Format
                  </p>
                </div>
              </motion.div>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              multiple={!editItem}
              className="hidden" 
            />
          </div>
        </div>

        {/* Right Side: Form */}
        <form onSubmit={handleUpload} className="w-full md:w-1/2 p-12 bg-[#FAF9F6] relative">
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-center gap-4">
              <div className="text-[10px] font-bold tracking-widest border border-black px-2 py-1">
                {editItem ? 'REVISION №1' : `RECORD ${queue.length > 0 ? `№${queueIndex + 1}/${queue.length}` : '№1'}`}
              </div>
              <h3 className="text-3xl font-serif italic">{editItem ? 'Data Correction' : 'Data Archive'}</h3>
            </div>
          </div>

          <div className="space-y-8">
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="space-y-3"
            >
              <div className="flex justify-between items-center mb-3">
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40">
                  Classification
                </label>
                {imagePreview && !isAnalyzing && (
                  <button
                    type="button"
                    onClick={() => autoAnalyze(imagePreview)}
                    className="flex items-center gap-2 text-[8px] font-bold tracking-widest border-b border-black/20 hover:border-black transition-all pb-0.5"
                  >
                    <Wand2 size={10} />
                    RE-ANALYZE
                  </button>
                )}
                {isAnalyzing && (
                  <span className="text-[8px] font-bold uppercase tracking-widest animate-pulse">{t.detecting}</span>
                )}
              </div>
              {analysisError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-[10px] items-center flex gap-2">
                  <span className="shrink-0 font-bold uppercase tracking-widest">Notice:</span>
                  <span className="opacity-80 italic">{analysisError}</span>
                </div>
              )}
              {uploadError && (
                <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 text-[10px] items-center flex gap-2">
                  <span className="shrink-0 font-bold uppercase tracking-widest">Error:</span>
                  <span className="opacity-90 italic">{uploadError}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 h-[108px]">
                {(['clothing', 'footwear', 'accessory', 'perfume'] as const).map((cat) => {
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFormData({ ...formData, category: cat })}
                      className={cn(
                        "py-3 px-2 text-[11px] font-bold uppercase tracking-widest transition-all border leading-tight h-[48px] flex items-center justify-center",
                        formData.category === cat 
                          ? 'bg-black text-white border-black' 
                          : 'bg-white border-black/10 hover:border-black'
                      )}
                    >
                      {t.labels[cat]}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-3"
            >
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40">{t.name}</label>
              <input
                required
                type="text"
                placeholder="Designation"
                className={cn(
                  "w-full py-4 px-0 bg-transparent border-b border-black/20 focus:border-black outline-none transition-all placeholder:italic placeholder:font-serif placeholder:text-black/20",
                  isAnalyzing && "opacity-50"
                )}
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </motion.div>

            <div className="grid grid-cols-2 gap-8">
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="space-y-3"
              >
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40">{t.color}</label>
                <textarea
                  ref={colorRef}
                  rows={1}
                  placeholder="Hue"
                  className={cn(
                    "w-full py-4 px-0 bg-transparent border-b border-black/20 focus:border-black outline-none transition-all placeholder:italic placeholder:font-serif placeholder:text-black/20 text-sm resize-none overflow-hidden",
                    isAnalyzing && "opacity-50"
                  )}
                  value={formData.color}
                  onChange={e => setFormData({ ...formData, color: e.target.value })}
                />
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="space-y-3"
              >
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40">{t.style}</label>
                <textarea
                  ref={styleRef}
                  rows={1}
                  placeholder="Vibe"
                  className={cn(
                    "w-full py-4 px-0 bg-transparent border-b border-black/20 focus:border-black outline-none transition-all placeholder:italic placeholder:font-serif placeholder:text-black/20 text-sm resize-none overflow-hidden",
                    isAnalyzing && "opacity-50"
                  )}
                  value={formData.style}
                  onChange={e => setFormData({ ...formData, style: e.target.value })}
                />
              </motion.div>
            </div>

            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="space-y-3"
            >
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40">
                Annotation
              </label>
              <textarea
                ref={descriptionRef}
                placeholder="Technical notes or fragrance notes..."
                className={cn(
                  "w-full py-4 px-0 bg-transparent border-b border-black/20 focus:border-black outline-none transition-all resize-none placeholder:italic placeholder:font-serif placeholder:text-black/20 overflow-hidden min-h-[100px] text-sm",
                  isAnalyzing && "opacity-50"
                )}
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
              />
            </motion.div>
          </div>

          <div className="mt-12 flex flex-col gap-3">
            <button
              type="submit"
              disabled={isUploading || !imagePreview || !formData.name}
              className="w-full py-5 bg-black text-white text-[10px] uppercase tracking-[0.2em] font-bold hover:bg-zinc-800 disabled:opacity-30 transition-all flex items-center justify-center gap-3"
            >
              {isUploading 
                ? 'SYNCHRONIZING...' 
                : editItem ? 'SAVE CHANGES' : 'ADD TO CATALOG'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-4 text-[10px] uppercase tracking-[0.2em] font-bold opacity-40 hover:opacity-100 transition-opacity"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
