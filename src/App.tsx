import React, { useState, useRef, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { TreeBranch } from "./components/TreeBranch";
import { MemberDialog } from "./components/MemberDialog";
import { AddMemberDialog } from "./components/AddMemberDialog";
import { OnboardingDialog } from "./components/OnboardingDialog";
import { AnnouncementPortal } from "./components/AnnouncementPortal";
import { FamilyMember, Announcement } from "./types";
import { Search, History, Wind, MousePointer2, UserPlus, LogOut, LogIn, ShieldCheck, Download, FileJson, FileSpreadsheet, HelpCircle, Bell, Languages, Map as MapIcon, Globe } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { motion, AnimatePresence } from "motion/react";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { FamilyMap } from "./components/FamilyMap";
import { translations, Language } from "./translations";
import { 
  db, auth, loginWithGoogle, logout, checkIfAdmin, OperationType, handleFirestoreError, getFriendlyErrorMessage 
} from "./lib/firebase";
import { 
  onAuthStateChanged, User 
} from "firebase/auth";
import { 
  collection, onSnapshot, query, orderBy, addDoc, updateDoc, doc, serverTimestamp, setDoc, deleteDoc 
} from "firebase/firestore";
import Fuse from "fuse.js";
import { toast } from "sonner";

import { syedFamilyData } from "./constants";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [language, setLanguage] = useState<Language>("bn");
  const [isMapViewOpen, setIsMapViewOpen] = useState(false);

  const t = translations[language];

  const handleSeedData = async () => {
    if (!isAdmin) return;
    setIsSeeding(true);
    const toastId = toast.loading("তথ্য আপলোড হচ্ছে...");
    
    try {
      for (const member of syedFamilyData) {
        const { id, ...data } = member;
        await setDoc(doc(db, "familyMembers", id), {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: user?.uid
        });
      }
      toast.success("তথ্য সফলভাবে আপলোড করা হয়েছে", { id: toastId });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, "familyMembers");
      } catch (e: any) {
        toast.error(getFriendlyErrorMessage(e, OperationType.WRITE), { id: toastId });
      }
    } finally {
      setIsSeeding(false);
    }
  };
  const exportAsJSON = () => {
    const dataStr = JSON.stringify(familyData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `syed_family_tree_${new Date().toISOString().split('T')[0]}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    toast.success("JSON ফাইল ডাউনলোড হচ্ছে...");
  };

  const exportAsCSV = () => {
    if (familyData.length === 0) return;
    
    const headers = ["id", "parentId", "name", "birthDeath", "spouse", "title", "bio", "photoUrl"];
    const csvContent = [
      headers.join(","),
      ...familyData.map(m => headers.map(header => {
        const val = m[header as keyof FamilyMember] || "";
        // Escape quotes and wrap in quotes if contains comma
        const escaped = String(val).replace(/"/g, '""');
        return `"${escaped}"`;
      }).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `syed_family_tree_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV ফাইল ডাউনলোড হচ্ছে...");
  };

  const [familyData, setFamilyData] = useState<FamilyMember[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddRootOpen, setIsAddRootOpen] = useState(false);
  const [isAddChildFromTreeOpen, setIsAddChildFromTreeOpen] = useState(false);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  const [isAnnounceOpen, setIsAnnounceOpen] = useState(false);
  const [parentForChild, setParentForChild] = useState<FamilyMember | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);

  const handleZoomIn = () => setZoomScale(prev => Math.min(prev + 0.1, 2));
  const handleZoomOut = () => setZoomScale(prev => Math.max(prev - 0.1, 0.5));
  const handleZoomReset = () => setZoomScale(1);

  // Auth & Admin Sync
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const adminStatus = await checkIfAdmin(u.uid, u.email);
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
      }
      setIsInitialLoading(false);
    });
    return () => unsubscribeAuth();
  }, []);

  // Firestore Sync
  useEffect(() => {
    if (!user) {
      setFamilyData([]);
      return;
    }

    const q = query(collection(db, "familyMembers"), orderBy("name"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FamilyMember));
      setFamilyData(data);
    }, (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, "familyMembers");
      } catch (e: any) {
        toast.error(getFriendlyErrorMessage(e, OperationType.LIST));
      }
    });

    return () => unsubscribe();
  }, [user]);

  // Announcements Sync
  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Announcement));
      setAnnouncements(data);
    }, (error) => {
      console.error("Announcements error:", error);
    });

    return () => unsubscribe();
  }, [user]);

  // Auto-show onboarding
  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem("hasSeenOnboarding");
    if (!hasSeenOnboarding && !isInitialLoading && user) {
      setIsHowToOpen(true);
      localStorage.setItem("hasSeenOnboarding", "true");
    }
  }, [isInitialLoading, user]);

  const handleMemberClick = (member: FamilyMember) => {
    setSelectedMember(member);
    setIsModalOpen(true);
  };

  const handleTreeAddChild = (parent: FamilyMember) => {
    setParentForChild(parent);
    setIsAddChildFromTreeOpen(true);
  };

  const handleUpdateMember = async (updatedMember: FamilyMember) => {
    if (!user) return toast.error("অনুগ্রহ করে লগইন করুন");
    
    try {
      const { id, ...dataToUpdate } = updatedMember;
      const memberRef = doc(db, "familyMembers", id);
      await updateDoc(memberRef, {
        ...dataToUpdate,
        updatedAt: serverTimestamp(),
        updatedBy: user?.uid
      });
      setSelectedMember(updatedMember);
      toast.success("তথ্য হালনাগাদ করা হয়েছে");
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, `familyMembers/${updatedMember.id}`);
      } catch (e: any) {
        toast.error(getFriendlyErrorMessage(e, OperationType.UPDATE));
      }
    }
  };

  const handleAddChild = async (parentId: string, childData: Omit<FamilyMember, "id" | "parentId">) => {
    if (!user) return toast.error("অনুগ্রহ করে লগইন করুন");

    try {
      await addDoc(collection(db, "familyMembers"), {
        ...childData,
        parentId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: user?.uid
      });
      toast.success("নতুন সদস্য যোগ করা হয়েছে");
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, "familyMembers");
      } catch (e: any) {
        toast.error(getFriendlyErrorMessage(e, OperationType.CREATE));
      }
    }
  };

  const handleAddRootMember = async (memberData: Omit<FamilyMember, "id" | "parentId">) => {
    if (!user) return toast.error("অনুগ্রহ করে লগইন করুন");

    try {
      await addDoc(collection(db, "familyMembers"), {
        ...memberData,
        parentId: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: user?.uid
      });
      toast.success("নতুন সদস্য যোগ করা হয়েছে");
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, "familyMembers");
      } catch (e: any) {
        toast.error(getFriendlyErrorMessage(e, OperationType.CREATE));
      }
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    if (!user) return toast.error("অনুগ্রহ করে লগইন করুন");
    
    try {
      const memberToDelete = familyData.find(m => m.id === memberId);
      if (!memberToDelete) return;

      const children = familyData.filter(m => m.parentId === memberId);
      const parentIdOfDeleted = memberToDelete.parentId || null;

      // Move children up to maintain data integrity
      for (const child of children) {
        await updateDoc(doc(db, "familyMembers", child.id), {
          parentId: parentIdOfDeleted,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid
        });
      }

      await deleteDoc(doc(db, "familyMembers", memberId));
      toast.success("সদস্য এবং লিঙ্কসমূহ সফলভাবে হালনাগাদ করা হয়েছে");
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `familyMembers/${memberId}`);
      } catch (e: any) {
        toast.error(getFriendlyErrorMessage(e, OperationType.DELETE));
      }
    }
  };

  const handleAddAnnouncement = async (data: any) => {
    if (!user) return;
    try {
      await addDoc(collection(db, "announcements"), {
        ...data,
        authorId: user.uid,
        authorName: user.displayName || "অজ্ঞাত সদস্য",
        createdAt: serverTimestamp()
      });
      toast.success("ঘোষণা সফলভাবে পোস্ট করা হয়েছে");
    } catch (error) {
       toast.error("পোস্ট করতে সমস্যা হয়েছে");
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "announcements", id));
      toast.success("ঘোষণা মুছে ফেলা হয়েছে");
    } catch (error) {
       toast.error("মুছে ফেলতে সমস্যা হয়েছে");
    }
  };

  const parent = selectedMember 
    ? familyData.find(m => m.id === selectedMember.parentId)
    : null;

  const selectedMemberChildren = useMemo(() => {
    if (!selectedMember) return [];
    return familyData.filter(m => m.parentId === selectedMember.id);
  }, [selectedMember, familyData]);

  // Fuzzy Search Logic
  const fuse = useMemo(() => new Fuse(familyData, {
    keys: ["name", "bio", "birthDeath", "title"],
    threshold: 0.4,
    distance: 100,
    minMatchCharLength: 2,
  }), [familyData]);

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return fuse.search(searchQuery).map(r => r.item);
  }, [searchQuery, fuse]);

  const matchedIds = useMemo(() => {
    return new Set(searchResults.map(m => m.id));
  }, [searchResults]);

  // Click and drag logic
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - containerRef.current.offsetLeft);
    setStartY(e.pageY - containerRef.current.offsetTop);
    setScrollLeft(containerRef.current.scrollLeft);
    setScrollTop(containerRef.current.scrollTop);
  };

  const allMemberIds = useMemo(() => new Set(familyData.map(m => m.id)), [familyData]);

  const rootMembers = useMemo(() => {
    return familyData.filter(m => !m.parentId || !allMemberIds.has(m.parentId));
  }, [familyData, allMemberIds]);

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    e.preventDefault();
    const x = e.pageX - containerRef.current.offsetLeft;
    const y = e.pageY - containerRef.current.offsetTop;
    const walkX = (x - startX) * 1.5;
    const walkY = (y - startY) * 1.5;
    containerRef.current.scrollLeft = scrollLeft - walkX;
    containerRef.current.scrollTop = scrollTop - walkY;
  };

  if (isInitialLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-50 p-6 overflow-hidden relative">
        {/* Animated Background Elements */}
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/5 rounded-full blur-[120px] animate-pulse delay-1000" />
        
        {/* Decorative Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ 
          backgroundImage: `radial-gradient(var(--primary) 2px, transparent 2px)`,
          backgroundSize: '40px 40px'
        }} />

        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", damping: 20 }}
          className="max-w-md w-full bg-white/80 backdrop-blur-xl border rounded-[3rem] p-10 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.14)] relative z-10 space-y-12"
        >
          <div className="flex flex-col items-center gap-8">
            <div className="relative group">
               <div className="absolute inset-0 bg-primary/20 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all" />
               <div className="h-24 w-24 bg-gradient-to-br from-primary to-emerald-600 rounded-[2.2rem] flex items-center justify-center text-primary-foreground shadow-2xl rotate-6 transition-transform group-hover:rotate-12 group-hover:scale-105 duration-500">
                <History className="h-12 w-12" />
               </div>
            </div>
            <div className="text-center space-y-3">
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">{t.familyName}</h1>
               <div className="flex items-center justify-center gap-2">
                 <div className="h-1 w-1 bg-primary/40 rounded-full" />
                 <p className="text-slate-500 font-bold text-sm">{t.motto}</p>
                 <div className="h-1 w-1 bg-primary/40 rounded-full" />
               </div>
            </div>
          </div>

          <div className="space-y-6">
            <Button 
              onClick={loginWithGoogle}
              size="lg"
              className="w-full h-16 rounded-[1.8rem] text-lg font-black bg-slate-900 hover:bg-slate-800 text-white shadow-2xl shadow-slate-950/20 group overflow-hidden relative"
            >
              <div className="absolute inset-0 bg-white/5 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
              <LogIn className="mr-3 h-6 w-6" />
              {t.loginWithGoogle}
            </Button>
            <div className="flex items-center justify-center gap-3">
               <div className="h-px w-8 bg-slate-200" />
               <span className="text-[10px] text-slate-400 uppercase tracking-widest font-black">সুরক্ষিত ডাটাবেস</span>
               <div className="h-px w-8 bg-slate-200" />
            </div>
          </div>

          <div className="pt-8 border-t border-slate-100 flex items-center justify-around opacity-60">
             <div className="flex flex-col items-center gap-1 group cursor-default">
                <div className="p-2 rounded-xl bg-slate-50 group-hover:bg-primary/10 transition-colors">
                  <ShieldCheck className="h-5 w-5 text-slate-500 group-hover:text-primary transition-colors" />
                </div>
                <span className="text-[9px] font-black uppercase text-slate-400">ব্যক্তিগত</span>
             </div>
             <div className="flex flex-col items-center gap-1 group cursor-default">
                <div className="p-2 rounded-xl bg-slate-50 group-hover:bg-primary/10 transition-colors">
                  <History className="h-5 w-5 text-slate-500 group-hover:text-primary transition-colors" />
                </div>
                <span className="text-[9px] font-black uppercase text-slate-400">ঐতিহ্যবাহী</span>
             </div>
          </div>
        </motion.div>
        
        <div className="mt-12 flex flex-col items-center gap-3 relative z-10">
           <div className="flex -space-x-2">
              {[1,2,3,4].map(i => (
                <div key={i} className="h-8 w-8 rounded-full border-2 border-slate-50 bg-slate-200" />
              ))}
           </div>
           <p className="text-[11px] text-slate-500 font-bold animate-pulse">
              ইতিমধ্যেই ৫০+ সদস্য যুক্ত হয়েছেন
           </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background selection:bg-primary/20">
      {/* Header - Standardized and Compact */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <motion.div 
               whileHover={{ scale: 1.05 }}
               className="flex items-center gap-2 cursor-pointer"
               onClick={() => setIsAdminMode(false)}
            >
              <History className="h-5 w-5 text-primary" />
              <h1 className="text-lg font-bold tracking-tighter text-primary sm:inline-block">
                {t.familyName}
              </h1>
            </motion.div>
            
            <nav className="hidden md:flex items-center gap-1 ml-4 bg-muted/50 p-1 rounded-lg">
              <Button 
                variant={isAdminMode ? "ghost" : "secondary"}
                size="sm"
                className="rounded-md px-4 font-bold h-7 text-xs"
                onClick={() => setIsAdminMode(false)}
              >
                {t.familyTree}
              </Button>
              <Button 
                variant={isAdminMode ? "secondary" : "ghost"}
                size="sm"
                className="rounded-md px-4 font-bold h-7 text-xs"
                onClick={() => setIsAdminMode(true)}
              >
                {t.dashboard}
              </Button>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 mr-2 px-2 py-1 bg-muted/30 rounded-xl border border-primary/5">
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 rounded-lg font-black text-[10px] px-2 hover:bg-primary/10"
                onClick={() => setLanguage(language === 'bn' ? 'en' : 'bn')}
              >
                <Languages className="h-3.5 w-3.5 mr-1" />
                {language === 'bn' ? 'EN' : 'বাংলা'}
              </Button>
              <div className="w-px h-4 bg-slate-200 mx-1" />
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 rounded-lg relative group"
                onClick={() => setIsAnnounceOpen(true)}
              >
                <Bell className="h-4 w-4" />
                {announcements.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full border-2 border-white animate-pulse" />
                )}
                <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[8px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-[60]">ঘোষণা</span>
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 rounded-lg group relative"
                onClick={() => setIsHowToOpen(true)}
              >
                <HelpCircle className="h-4 w-4" />
                <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[8px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-[60]">সাহায্য</span>
              </Button>
            </div>

            <div className="flex items-center gap-2 border-r pr-3 mr-1">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-[10px] font-bold leading-none">{user.displayName}</span>
                <span className="text-[8px] text-muted-foreground uppercase tracking-widest font-black">সদস্য</span>
              </div>
              <img 
                src={user.photoURL || ""} 
                className="h-7 w-7 rounded-full border shadow-sm" 
                alt="Avatar" 
              />
            </div>

            <Button 
              onClick={logout}
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive rounded-full"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        {/* Mobile Nav Toggle */}
        <div className="flex md:hidden border-t bg-muted/10 p-1 justify-center gap-2">
           <Button 
            variant={isAdminMode ? "ghost" : "secondary"}
            size="sm"
            className="flex-1 rounded-md font-bold h-8 text-[10px]"
            onClick={() => setIsAdminMode(false)}
          >
            বংশতালিকা
          </Button>
          <Button 
            variant={isAdminMode ? "secondary" : "ghost"}
            size="sm"
            className="flex-1 rounded-md font-bold h-8 text-[10px]"
            onClick={() => setIsAdminMode(true)}
          >
            ড্যাশবোর্ড
          </Button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative flex flex-col">
        {/* Action Bar - More standard and compact */}
        <div className="bg-background/80 backdrop-blur-md border-b px-6 py-3 flex items-center justify-between gap-4 shadow-sm z-30 sticky top-0 md:top-auto">
          <div className="relative max-w-sm flex-1 group">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-all duration-300" />
            <Input
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
              className="h-10 w-full rounded-2xl border-primary/10 bg-muted/20 pl-11 pr-4 text-xs focus-visible:ring-2 focus-visible:ring-primary/20 shadow-inner transition-all"
            />
            
            {/* Search Results Dropdown - Richer */}
            <AnimatePresence>
              {isSearchFocused && searchQuery.trim().length > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="absolute left-0 right-0 top-full mt-3 z-[100] bg-white/95 backdrop-blur-xl border border-primary/10 rounded-[2rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.15)] overflow-hidden"
                >
                  <div className="max-h-[350px] overflow-auto py-3 scrollbar-hide">
                    {searchResults.length > 0 ? (
                      searchResults.map((m) => (
                        <button
                          key={m.id}
                          onClick={() => handleMemberClick(m)}
                          className="w-full flex items-center gap-4 px-5 py-3 hover:bg-primary/5 transition-all text-left group"
                        >
                          <Avatar className="h-10 w-10 border border-primary/10 group-hover:scale-110 transition-transform">
                            {m.photoUrl && <AvatarImage src={m.photoUrl} />}
                            <AvatarFallback className="bg-primary/5 text-primary text-[10px] font-black">{m.name[0]}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-black text-slate-800 truncate group-hover:text-primary transition-colors">{m.name}</div>
                            <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">{m.title} • {m.birthDeath}</div>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="px-6 py-10 text-center space-y-2">
                        <Search className="h-8 w-8 text-slate-200 mx-auto" />
                        <p className="text-[10px] font-bold text-slate-400 italic">কোন তথ্য পাওয়া যায়নি</p>
                      </div>
                    )}
                  </div>
                  {searchResults.length > 0 && (
                    <div className="px-5 py-3 bg-primary/[0.02] border-t border-primary/5 text-[9px] font-black uppercase tracking-widest text-primary/40 flex justify-between">
                      <span>{searchResults.length} জন সদস্য</span>
                      <span className="animate-pulse">ক্লিক করে প্রোফাইল দেখুন</span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => setIsMapViewOpen(true)}
              variant="outline"
              size="sm"
              className="rounded-2xl font-bold h-10 text-xs px-4 border-primary/20 hover:bg-primary/5 text-primary"
            >
              <Globe className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">{t.mapView}</span>
            </Button>
            <Button 
              onClick={() => setIsAddRootOpen(true)}
              size="sm"
              className="rounded-2xl font-bold h-10 text-xs px-6 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 active:scale-95 transition-all"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">{t.addMember}</span>
              <span className="sm:hidden">{t.add}</span>
            </Button>
          </div>
        </div>

        <AnimatePresence>
          {isMapViewOpen && (
            <FamilyMap 
              members={familyData} 
              onMemberClick={handleMemberClick} 
              onClose={() => setIsMapViewOpen(false)} 
              language={language}
            />
          )}
        </AnimatePresence>

        {isAdminMode ? (
          <div className="flex-1 overflow-auto bg-slate-50 p-4 md:p-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="mx-auto max-w-6xl space-y-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-1">
                  <h2 className="text-4xl font-black text-primary tracking-tight">{t.dashboard}</h2>
                  <p className="text-muted-foreground font-medium italic">{language === 'bn' ? 'পরিবারের সকল তথ্য এখান থেকে পরিচালনা করুন' : 'Manage family information from here'}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                   <div className="flex items-center gap-1 p-1 bg-white border border-primary/10 rounded-2xl shadow-sm">
                     <Button 
                       onClick={exportAsJSON} 
                       variant="ghost" 
                       size="sm" 
                       className="h-10 rounded-xl font-bold text-xs hover:bg-orange-50 hover:text-orange-600 transition-all group/json"
                     >
                       <FileJson className="mr-2 h-4 w-4 text-orange-500 group-hover/json:scale-110 transition-transform" />
                       JSON এক্সপোর্ট
                     </Button>
                     <div className="h-4 w-px bg-slate-200 mx-1" />
                     <Button 
                       onClick={exportAsCSV} 
                       variant="ghost" 
                       size="sm" 
                       className="h-10 rounded-xl font-bold text-xs hover:bg-emerald-50 hover:text-emerald-600 transition-all group/csv"
                     >
                       <FileSpreadsheet className="mr-2 h-4 w-4 text-emerald-500 group-hover/csv:scale-110 transition-transform" />
                       CSV এক্সপোর্ট
                     </Button>
                   </div>
                   
                   <div className="h-10 w-px bg-slate-200 hidden md:block" />
                   
                   <Button onClick={handleSeedData} disabled={isSeeding} variant="outline" className="rounded-2xl font-bold bg-background shadow-sm hover:bg-primary/5 border-primary/10 h-12">
                     <History className="mr-3 h-5 w-5 text-primary" /> 
                     রিস্টোর ব্যাকআপ
                   </Button>
                   <Button onClick={() => setIsAddRootOpen(true)} className="rounded-2xl font-bold h-12 px-8 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
                     <UserPlus className="mr-3 h-5 w-5" /> 
                     নতুন সদস্য
                   </Button>
                </div>
              </div>
              
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "মোট সদস্য", value: familyData.length, icon: UserPlus, color: "text-blue-600", bg: "bg-blue-50" },
                  { label: "শাখা সংখ্যা", value: familyData.filter(m => !m.parentId).length, icon: History, color: "text-emerald-600", bg: "bg-emerald-50" },
                  { label: "সিস্টেম স্ট্যাটাস", value: "সচল", icon: ShieldCheck, color: "text-orange-600", bg: "bg-orange-50" },
                  { label: "নিরাপত্তা", value: "উচ্চ", icon: ShieldCheck, color: "text-purple-600", bg: "bg-purple-50" },
                ].map((stat, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-background border rounded-3xl p-6 shadow-sm flex items-center justify-between group hover:shadow-md transition-shadow"
                  >
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2">{stat.label}</span>
                      <span className={`text-3xl font-black ${stat.color}`}>{stat.value}</span>
                    </div>
                    <div className={`${stat.bg} p-4 rounded-2xl`}>
                       <stat.icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="rounded-[2.5rem] border bg-background shadow-xl overflow-hidden">
                <div className="px-8 py-6 bg-muted/20 border-b flex items-center justify-between">
                   <h3 className="font-black text-primary uppercase tracking-widest text-xs">সদস্য তালিকা</h3>
                   <div className="text-[10px] font-bold text-muted-foreground italic">সর্বশেষ আপডেট: আজ</div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-muted/30 text-muted-foreground uppercase text-[10px] font-black tracking-widest border-b">
                      <tr>
                        <th className="px-8 py-5">নাম</th>
                        <th className="px-8 py-5">জন্ম ও মৃত্যু</th>
                        <th className="px-8 py-5">পদবী</th>
                        <th className="px-8 py-5 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {familyData.length > 0 ? familyData.map((m) => (
                        <tr key={m.id} className="hover:bg-primary/[0.02] transition-colors cursor-pointer group" onClick={() => handleMemberClick(m)}>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                               <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black text-[10px]">
                                  {m.name[0]}
                               </div>
                               <span className="font-bold text-primary">{m.name}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-muted-foreground font-medium italic">{m.birthDeath}</td>
                          <td className="px-8 py-6">
                            <span className="bg-primary/10 text-primary border border-primary/10 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm">
                              {m.title}
                            </span>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <Button variant="ghost" size="sm" className="rounded-full bg-muted/50 group-hover:bg-primary group-hover:text-primary-foreground font-black text-[10px] transition-all">
                              বিস্তারিত
                            </Button>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="px-8 py-20 text-center text-muted-foreground italic">
                             কোন তথ্য নেই। অনুগ্রহ করে সদস্য যোগ করুন।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div 
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onMouseMove={handleMouseMove}
            className={`flex-1 overflow-auto bg-slate-50 relative p-6 md:p-12 transition-colors duration-500 ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
          >
            {/* Rich background pattern & Atmosphere */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
               <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px] animate-pulse" />
               <div className="absolute bottom-[-5%] right-[-5%] w-[30%] h-[30%] bg-primary/5 rounded-full blur-[100px] animate-pulse delay-700" />
               <div className="absolute inset-0 opacity-[0.02]" style={{ 
                 backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23059669' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` 
               }} />
               <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background/50" />
            </div>
            
            <div 
              className="tree min-w-max mx-auto relative z-10 pb-24 transition-transform duration-300 origin-top"
              style={{ transform: `scale(${zoomScale})` }}
            >
              {familyData.length > 0 ? (
                <AnimatePresence mode="popLayout">
                  <TreeBranch 
                    members={familyData} 
                    parentId={null} 
                    onMemberClick={handleMemberClick}
                    onAddChild={user ? handleTreeAddChild : undefined}
                    matchedIds={matchedIds}
                    initialChildren={rootMembers}
                  />
                </AnimatePresence>
              ) : (
                <div className="flex flex-col items-center justify-center pt-24 space-y-6">
                  <div className="bg-background p-12 rounded-[3rem] border-2 border-dashed border-primary/20 text-center max-w-sm shadow-xl">
                    <Wind className="h-16 w-16 text-primary/30 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-primary mb-2">কোন তথ্য খুঁজে পাওয়া যায়নি</h3>
                    <p className="text-muted-foreground text-sm">
                      বংশতালিকায় কোন সদস্য নেই। নতুন সদস্য যোগ করে শুরু করুন।
                    </p>
                    <div className="flex flex-col gap-3 mt-6">
                      <Button 
                        onClick={() => setIsAddRootOpen(true)}
                        className="rounded-full bg-primary hover:bg-primary/90 font-bold"
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        প্রথম সদস্য যোগ করুন
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Viewport controls hint */}
            <div className="fixed bottom-8 right-8 z-20 flex items-center gap-4">
              <div className="flex items-center gap-1 rounded-2xl bg-background shadow-xl border p-1 border-primary/10">
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl" onClick={handleZoomOut}>
                  <motion.span whileTap={{ scale: 0.8 }}>-</motion.span>
                </Button>
                <Button variant="ghost" className="h-8 px-2 text-[10px] font-black" onClick={handleZoomReset}>
                  {Math.round(zoomScale * 100)}%
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl" onClick={handleZoomIn}>
                  <motion.span whileTap={{ scale: 1.2 }}>+</motion.span>
                </Button>
              </div>
              <div className="hidden md:flex items-center gap-3 rounded-full bg-background/90 px-6 py-3 text-xs font-bold text-primary shadow-xl backdrop-blur-xl border border-primary/10">
                <MousePointer2 className="h-4 w-4" />
                ড্র্যাগ করুন
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Member Profile Modal */}
      <MemberDialog
        member={selectedMember}
        parentMember={parent}
        childrenMembers={selectedMemberChildren}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUpdate={handleUpdateMember}
        onAddChild={handleAddChild}
        onDelete={handleDeleteMember}
        onSelectMember={(m) => setSelectedMember(m)}
        showEditControls={!!user}
        language={language}
      />

      <AddMemberDialog 
        isOpen={isAddRootOpen}
        onClose={() => setIsAddRootOpen(false)}
        onAdd={handleAddRootMember}
        title={language === 'bn' ? "নতুন পূর্বপুরুষ যোগ করুন" : "Add New Ancestor"}
        language={language}
      />

      <AddMemberDialog 
        isOpen={isAddChildFromTreeOpen}
        onClose={() => {
          setIsAddChildFromTreeOpen(false);
          setParentForChild(null);
        }}
        onAdd={(data) => {
          if (parentForChild) handleAddChild(parentForChild.id, data);
        }}
        title={language === 'bn' ? "নতুন সদস্য যুক্ত করুন" : "Add New Member"}
        parentName={parentForChild?.name}
        language={language}
      />

      <OnboardingDialog 
        isOpen={isHowToOpen}
        onClose={() => setIsHowToOpen(false)}
      />

      <AnnouncementPortal 
        isOpen={isAnnounceOpen}
        onClose={() => setIsAnnounceOpen(false)}
        announcements={announcements}
        isAdmin={isAdmin}
        onAdd={handleAddAnnouncement}
        onDelete={handleDeleteAnnouncement}
        language={language}
      />

      <Toaster position="bottom-center" />
    </div>
  );
}
