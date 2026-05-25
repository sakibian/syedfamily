import React from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { motion } from "motion/react";
import { HelpCircle, UserPlus, Search, MousePointer2, ShieldCheck, History } from "lucide-react";

interface OnboardingDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function OnboardingDialog({ isOpen, onClose }: OnboardingDialogProps) {
  const steps = [
    {
      icon: History,
      title: "বংশতালিকা দেখুন",
      description: "সৈয়দ পরিবারের বিশাল বংশতালিকা একটি ইন্টারঅ্যাক্টিভ পদ্ধতিতে দেখুন। ড্র্যাগ করে চার্টটি ঘুরুন।"
    },
    {
      icon: Search,
      title: "সদস্য খুঁজুন",
      description: "সার্চ বার ব্যবহার করে নাম বা পদবী দিয়ে যেকোনো সদস্যকে দ্রুত খুঁজে বের করুন।"
    },
    {
       icon: MousePointer2,
       title: "বিস্তারিত প্রোফাইল",
       description: "যেকোনো সদস্যের কার্ডে ক্লিক করে তার জীবনী, স্ত্রী এবং সন্তানদের তালিকা দেখুন।"
    },
    {
      icon: UserPlus,
      title: "সদস্য যোগ করুন",
      description: "আপনি যদি লগইন করা থাকেন, তবে নতুন সদস্য যোগ করতে পারবেন। যেকোনো সদস্যের কার্ডে 'USER_PLUS' আইকনে ক্লিক করে তার সন্তান যোগ করুন।"
    },
    {
       icon: ShieldCheck,
       title: "অ্যাডমিন ড্যাশবোর্ড",
       description: "অ্যাডমিনরা ড্যাশবোর্ড থেকে পুরো ডাটাবেস পরিচালনা, ব্যাকআপ পুনরুদ্ধার এবং এক্সপোর্ট করতে পারবেন।"
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl rounded-[2.5rem] p-0 overflow-hidden border-none shadow-[0_50px_100px_-20px_rgba(0,0,0,0.25)]">
        <div className="bg-gradient-to-br from-primary to-emerald-700 p-8 text-white relative overflow-hidden">
          <div className="absolute top-[-20%] right-[-10%] w-[40%] h-[100%] bg-white/10 rounded-full blur-3xl rotate-12" />
          <DialogHeader className="relative z-10 text-left">
            <div className="h-12 w-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-4">
              <HelpCircle className="h-6 w-6" />
            </div>
            <DialogTitle className="text-3xl font-black tracking-tight">কিভাবে ব্যবহার করবেন?</DialogTitle>
            <DialogDescription className="text-white/80 font-medium text-lg italic">
              সৈয়দ পরিবারের ডিজিটাল বংশতালিকা অ্যাপটি ব্যবহারের গাইড
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto">
          <div className="grid gap-6">
            {steps.map((step, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex gap-4 items-start group"
              >
                <div className="h-12 w-12 rounded-2xl bg-primary/5 flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-white transition-all duration-300">
                  <step.icon className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-black text-slate-800 text-lg">{step.title}</h4>
                  <p className="text-slate-500 text-sm leading-relaxed">{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <DialogFooter className="p-6 bg-slate-50 border-t flex flex-col sm:flex-row gap-3 sm:justify-between items-center">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">সংস্করণ ১.০.০</p>
          <Button onClick={onClose} className="rounded-2xl font-bold px-8 h-12 shadow-lg shadow-primary/20">
            বুঝেছি, শুরু করি!
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
