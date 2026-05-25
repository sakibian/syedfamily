import React, { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Bell, 
  Calendar, 
  Megaphone, 
  Plus, 
  Trash2, 
  Clock, 
  ArrowLeft,
  CalendarDays,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Announcement } from "../types";
import { format } from "date-fns";
import { bn } from "date-fns/locale";

import { translations, Language } from "../translations";
import { enUS } from "date-fns/locale";

interface AnnouncementPortalProps {
  isOpen: boolean;
  onClose: () => void;
  announcements: Announcement[];
  isAdmin: boolean;
  onAdd: (data: Omit<Announcement, "id" | "createdAt" | "authorId" | "authorName">) => void;
  onDelete: (id: string) => void;
  language?: Language;
}

export function AnnouncementPortal({ 
  isOpen, 
  onClose, 
  announcements, 
  isAdmin, 
  onAdd, 
  onDelete,
  language = 'bn'
}: AnnouncementPortalProps) {
  const t = translations[language];
  const dateLocale = language === 'bn' ? bn : enUS;
  const [view, setView] = useState<"list" | "add">("list");
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    type: "announcement" as "event" | "news" | "announcement",
    date: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(formData);
    setFormData({ title: "", content: "", type: "announcement", date: "" });
    setView("list");
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "event": return <Calendar className="h-5 w-5 text-emerald-500" />;
      case "news": return <Megaphone className="h-5 w-5 text-blue-500" />;
      default: return <Bell className="h-5 w-5 text-orange-500" />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl rounded-[2.5rem] p-0 overflow-hidden border-none shadow-[0_50px_100px_-20px_rgba(0,0,0,0.3)]">
        <div className="bg-slate-900 p-8 text-white relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent pointer-events-none" />
          <DialogHeader className="relative z-10 flex flex-row items-center justify-between">
            <div>
              <DialogTitle className="text-3xl font-black tracking-tight flex items-center gap-3">
                <Megaphone className="h-8 w-8 text-primary" />
                {t.announcements}
              </DialogTitle>
              <DialogDescription className="text-slate-400 font-medium">
                {language === 'bn' ? 'পরিবারের সকল খবর এবং অনুষ্ঠান এক জায়গায়' : 'All family news and events in one place'}
              </DialogDescription>
            </div>
            {isAdmin && view === "list" && (
              <Button 
                onClick={() => setView("add")}
                className="rounded-xl font-bold bg-primary hover:bg-primary/90 hidden sm:flex"
              >
                <Plus className="h-4 w-4 mr-2" />
                {language === 'bn' ? 'নতুন পোস্ট' : 'New Post'}
              </Button>
            )}
          </DialogHeader>
        </div>

        <div className="p-0 bg-white">
          <AnimatePresence mode="wait">
            {view === "list" ? (
              <motion.div 
                key="list"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-h-[60vh] overflow-y-auto p-8 space-y-6"
              >
                {announcements.length === 0 ? (
                  <div className="py-20 text-center space-y-4">
                    <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                      <Info className="h-10 w-10 text-slate-300" />
                    </div>
                    <p className="text-slate-400 font-bold italic">{t.noData}</p>
                  </div>
                ) : (
                  announcements.map((item, i) => (
                    <motion.div 
                      key={item.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.05 }}
                      className="group relative p-6 rounded-[2rem] bg-slate-50 border border-slate-100 hover:border-primary/20 hover:bg-white hover:shadow-xl transition-all duration-300"
                    >
                      <div className="flex gap-5">
                        <div className="h-14 w-14 rounded-2xl bg-white shadow-sm flex items-center justify-center shrink-0 border border-slate-100 group-hover:scale-110 transition-transform">
                          {getIcon(item.type)}
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xl font-black text-slate-800 tracking-tight">{item.title}</h4>
                            {isAdmin && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-slate-400 hover:text-destructive rounded-full"
                                onClick={() => onDelete(item.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-wrap">{item.content}</p>
                          
                          <div className="pt-4 flex flex-wrap gap-4 items-center border-t border-slate-100 mt-4">
                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                              <Clock className="h-3 w-3" />
                              {item.createdAt && format(new Date(item.createdAt.seconds * 1000), "d MMMM, yyyy", { locale: dateLocale })}
                            </div>
                            {item.date && (
                              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-600">
                                <CalendarDays className="h-3 w-3" />
                                {language === 'bn' ? 'ইভেন্ট ডেট' : 'Event Date'}: {format(new Date(item.date), "d MMMM, yyyy", { locale: dateLocale })}
                              </div>
                            )}
                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-primary/60 ml-auto">
                              {language === 'bn' ? 'পোস্ট করেছেন' : 'Posted by'}: {item.authorName}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </motion.div>
            ) : (
              <motion.div 
                key="add"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-8"
              >
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="flex items-center gap-4 mb-4">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => setView("list")}
                      className="rounded-full h-10 w-10 bg-slate-100"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <h3 className="text-xl font-black text-slate-800">{language === 'bn' ? 'নতুন ঘোষণা তৈরি করুন' : 'Create New Announcement'}</h3>
                  </div>

                  <div className="grid gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4">{language === 'bn' ? 'শিরোনাম' : 'Title'}</label>
                      <Input 
                        required
                        value={formData.title}
                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                        placeholder={language === 'bn' ? "ঘোষণার টাইটেল দিন..." : "Enter announcement title..."}
                        className="h-14 rounded-2xl bg-slate-50 border-none focus-visible:ring-2 focus-visible:ring-primary shadow-inner"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4">{language === 'bn' ? 'ধরণ' : 'Type'}</label>
                        <select 
                          className="w-full h-14 rounded-2xl bg-slate-50 border-none px-4 text-sm font-bold focus:ring-2 focus:ring-primary outline-none shadow-inner appearance-none"
                          value={formData.type}
                          onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                        >
                          <option value="announcement">{language === 'bn' ? 'সাধারণ ঘোষণা' : 'General Announcement'}</option>
                          <option value="event">{language === 'bn' ? 'ইভেন্ট/অনুষ্ঠান' : 'Event/Program'}</option>
                          <option value="news">{language === 'bn' ? 'বংশ সংবাদ' : 'Family News'}</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4">{language === 'bn' ? 'তারিখ (যদি প্রয়োজন হয়)' : 'Date (If required)'}</label>
                        <Input 
                          type="date"
                          value={formData.date}
                          onChange={(e) => setFormData({...formData, date: e.target.value})}
                          className="h-14 rounded-2xl bg-slate-50 border-none focus-visible:ring-2 focus-visible:ring-primary shadow-inner"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4">{t.bio}</label>
                      <Textarea 
                        required
                        value={formData.content}
                        onChange={(e) => setFormData({...formData, content: e.target.value})}
                        placeholder={language === 'bn' ? "বিস্তারিত বর্ণনা এখানে লিখুন..." : "Enter details here..."}
                        className="min-h-[150px] rounded-[2rem] bg-slate-50 border-none focus-visible:ring-2 focus-visible:ring-primary shadow-inner p-6"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex gap-4">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      onClick={() => setView("list")}
                      className="flex-1 rounded-2xl font-bold h-14"
                    >
                      {t.cancel}
                    </Button>
                    <Button 
                      type="submit"
                      className="flex-[2] rounded-2xl font-bold h-14 bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20"
                    >
                      {language === 'bn' ? 'পোস্ট করুন' : 'Post Now'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
