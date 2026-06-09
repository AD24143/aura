import { motion } from 'motion/react';
import { Mail, User, ShieldCheck } from 'lucide-react';
import { t as translations } from '../lib/i18n';

interface ContactsProps {}

export function Contacts({}: ContactsProps) {
  const t = translations.contacts;
  const team = [
    {
      name: "Milana Kolomoiets",
      id: "24151"
    },
    {
      name: "Anastazja Demczuk",
      id: "24143"
    }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-24 py-12">
      <section className="text-center space-y-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex items-center gap-3 px-4 py-2 border border-black text-[10px] uppercase font-bold tracking-[0.3em]"
        >
          <ShieldCheck size={12} /> {t.badge}
        </motion.div>
        <h1 className="text-7xl font-serif italic tracking-tighter leading-none">
          {t.title}
        </h1>
        <p className="text-xl font-serif text-black/60 max-w-2xl mx-auto leading-relaxed">
          {t.intro}
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {team.map((member, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.2 }}
            className="p-12 border border-black space-y-6 group hover:bg-black hover:text-white transition-all duration-500"
          >
            <div className="w-16 h-16 border border-current flex items-center justify-center">
              <User size={24} strokeWidth={1} />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-serif italic">{member.name}</h3>
              <p className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-60 font-sans">
                ID: {member.id}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      <section className="border-t border-black pt-24 text-center space-y-12">
        <div className="space-y-4">
          <h4 className="text-3xl font-serif italic">{t.direct}</h4>
          <p className="text-sm leading-relaxed opacity-70 max-w-lg mx-auto">
            {t.directDesc}
          </p>
        </div>
        
        <motion.a 
          href="mailto:support@aurastyle.ai"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="inline-flex items-center gap-4 bg-black text-white px-12 py-6 text-[12px] uppercase font-bold tracking-[0.3em]"
        >
          <Mail size={16} /> support@aurastyle.ai
        </motion.a>
      </section>

      <footer className="text-center py-24 italic font-serif text-3xl opacity-20">
        {t.quote}
      </footer>
    </div>
  );
}
