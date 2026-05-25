import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { UserPlus, Save, History, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { FamilyMember } from "@/src/types";

import { translations, Language } from "@/src/translations";

interface AddMemberDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (memberData: Omit<FamilyMember, "id" | "parentId">) => void;
  title: string;
  parentName?: string;
  language?: Language;
}

export function AddMemberDialog({ isOpen, onClose, onAdd, title, parentName, language = 'bn' }: AddMemberDialogProps) {
  const t = translations[language];
  const [formData, setFormData] = useState<Omit<FamilyMember, "id" | "parentId">>({
    name: "",
    birthDeath: "",
    spouse: "",
    bio: "",
    title: "সৈয়দ (Syed)",
    photoUrl: "",
    locationName: "",
    lat: undefined,
    lng: undefined
  });

  const validateBirthDeath = (value: string) => {
    // Supports: YYYY - YYYY, YYYY - বর্তমান, and Bengali digits
    const regex = /^[\d\u09E6-\u09EF]{4}\s*-\s*([\d\u09E6-\u09EF]{4}|বর্তমান|Present)$/;
    return regex.test(value.trim());
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      return toast.error("File size should be less than 1MB");
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setFormData(prev => ({ ...prev, photoUrl: event.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!formData.name) return toast.error("নাম আবশ্যক");
    if (formData.birthDeath && !validateBirthDeath(formData.birthDeath)) {
      return toast.error("জন্ম ও মৃত্যুর সাল সঠিক ফরম্যাটে দিন (উদা: ১৮৫০ - ১৯৩০)");
    }
    // Simple validation for lat/lng if provided
    if (formData.lat && (formData.lat < -90 || formData.lat > 90)) return toast.error("অক্ষাংশ (Latitude) -৯০ থেকে ৯০ এর মধ্যে হতে হবে");
    if (formData.lng && (formData.lng < -180 || formData.lng > 180)) return toast.error("দ্রাঘিমাংশ (Longitude) -১৮০ থেকে ১৮০ এর মধ্যে হতে হবে");

    onAdd(formData);
    setFormData({
      name: "",
      birthDeath: "",
      spouse: "",
      bio: "",
      title: "সৈয়দ (Syed)",
      photoUrl: "",
      locationName: "",
      lat: undefined,
      lng: undefined
    });
    onClose();
    toast.success("নতুন পূর্বপুরুষ যোগ করা হয়েছে");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px] border-none p-0 overflow-hidden rounded-3xl shadow-2xl">
        <div className="bg-primary/5 p-6 flex flex-col items-center">
          <div className="h-20 w-20 border-4 border-primary bg-primary/10 shadow-lg mb-3 rounded-full flex items-center justify-center text-primary">
            <History className="h-10 w-10" />
          </div>
          
          <DialogTitle className="text-2xl font-black text-primary">
            {title}
          </DialogTitle>
          <span className="text-muted-foreground text-sm font-medium">
            {parentName ? `${parentName}-এর নতুন সন্তান যুক্ত করুন` : "নতুন বংশধারা শুরু করুন"}
          </span>
        </div>

        <div className="p-8 space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300 max-h-[70vh] overflow-y-auto">
          <div className="grid gap-2">
            <Label htmlFor="root-name" className="text-primary font-bold">{t.name}</Label>
            <Input 
               id="root-name" 
               value={formData.name} 
               onChange={(e) => setFormData({...formData, name: e.target.value})}
               className="rounded-xl border-primary/20 focus-visible:ring-primary"
               placeholder={language === 'bn' ? "সদস্যের নাম লিখুন" : "Enter member name"}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="root-lifespan" className="text-primary font-bold">{t.lifespan}</Label>
            <Input 
               id="root-lifespan" 
               value={formData.birthDeath} 
               onChange={(e) => setFormData({...formData, birthDeath: e.target.value})}
               placeholder={language === 'bn' ? "উদা: ১৮৫০ - ১৯৩০" : "e.g. 1850 - 1930"}
               className="rounded-xl border-primary/20 focus-visible:ring-primary"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="root-location" className="text-primary font-bold">{t.location}</Label>
              <Input 
                 id="root-location" 
                 value={formData.locationName || ""} 
                 onChange={(e) => setFormData({...formData, locationName: e.target.value})}
                 placeholder={language === 'bn' ? "উদা: ঢাকা, বাংলাদেশ" : "e.g. Dhaka, Bangladesh"}
                 className="rounded-xl border-primary/20 focus-visible:ring-primary"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="root-lat" className="text-primary font-bold">Lat & Lng</Label>
              <div className="flex gap-2">
                <Input 
                  type="number"
                  placeholder="Lat"
                  value={formData.lat || ""}
                  onChange={(e) => setFormData({...formData, lat: e.target.value ? parseFloat(e.target.value) : undefined})}
                  className="rounded-xl border-primary/20"
                />
                <Input 
                  type="number"
                  placeholder="Lng"
                  value={formData.lng || ""}
                  onChange={(e) => setFormData({...formData, lng: e.target.value ? parseFloat(e.target.value) : undefined})}
                  className="rounded-xl border-primary/20"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="root-spouse" className="text-primary font-bold">{t.spouse}</Label>
            <Input 
               id="root-spouse" 
               value={formData.spouse} 
               onChange={(e) => setFormData({...formData, spouse: e.target.value})}
               className="rounded-xl border-primary/20 focus-visible:ring-primary"
            />
          </div>

          <div className="grid gap-2">
            <Label className="text-primary font-bold">প্রোফাইল ছবি</Label>
            <div className="flex items-center gap-4">
              <div className="relative group">
                <div className="h-20 w-20 rounded-2xl border-2 border-dashed border-primary/20 bg-muted/30 flex items-center justify-center overflow-hidden transition-all group-hover:border-primary/40">
                  {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <Upload className="h-8 w-8 text-primary/20" />
                  )}
                </div>
                {formData.photoUrl && (
                  <Button 
                    variant="destructive" 
                    size="icon" 
                    className="h-6 w-6 rounded-full absolute -top-2 -right-2 shadow-lg"
                    onClick={() => setFormData(prev => ({ ...prev, photoUrl: "" }))}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <Input 
                   type="file"
                   accept="image/*"
                   onChange={handleImageUpload}
                   className="hidden"
                   id="root-photo-upload"
                />
                <Button 
                   variant="outline" 
                   className="w-full rounded-xl border-primary/20 text-primary font-bold h-10"
                   onClick={() => document.getElementById('root-photo-upload')?.click()}
                >
                  ছবি আপলোড করুন
                </Button>
                <p className="text-[9px] text-muted-foreground font-medium">সর্বোচ্চ ১ মেগাবাইট (JPG/PNG)</p>
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="root-photo-url" className="text-primary font-bold">অথবা ছবির লিংক (URL)</Label>
            <Input 
               id="root-photo-url" 
               value={formData.photoUrl || ""} 
               onChange={(e) => setFormData({...formData, photoUrl: e.target.value})}
               placeholder="https://example.com/photo.jpg"
               className="rounded-xl border-primary/20 focus-visible:ring-primary"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="root-bio" className="text-primary font-bold">{t.bio}</Label>
            <Textarea 
               id="root-bio" 
               value={formData.bio} 
               onChange={(e) => setFormData({...formData, bio: e.target.value})}
               className="rounded-xl border-primary/20 focus-visible:ring-primary min-h-[100px]"
            />
          </div>

          <div className="pt-4 flex gap-4">
            <Button 
                variant="ghost"
                onClick={onClose}
                className="flex-1 rounded-full text-muted-foreground font-bold"
            >
                {t.cancel}
            </Button>
            <Button 
                onClick={handleSave}
                className="flex-[2] bg-primary hover:bg-primary/90 text-primary-foreground rounded-full py-6 text-lg font-bold shadow-lg"
            >
                <Save className="h-5 w-5 mr-2" />
                {t.save}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
