import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FamilyMember } from "@/src/types";
import { User, Edit2, UserPlus, Save, Trash2, ChevronLeft, Upload, X, MapPin, Map as MapIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { 
  APIProvider, 
  Map, 
  AdvancedMarker, 
  Pin 
} from '@vis.gl/react-google-maps';

import { translations, Language } from "@/src/translations";

const API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || '';

interface MemberDialogProps {
  member: FamilyMember | null;
  parentMember?: FamilyMember | null;
  childrenMembers?: FamilyMember[];
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (member: FamilyMember) => void;
  onAddChild: (parentId: string, childData: Omit<FamilyMember, "id" | "parentId">) => void;
  onDelete: (memberId: string) => void;
  onSelectMember?: (member: FamilyMember) => void;
  showEditControls: boolean;
  language?: Language;
}

type Mode = "view" | "edit" | "addChild";

export function MemberDialog({ 
  member, 
  parentMember, 
  childrenMembers = [],
  isOpen, 
  onClose,
  onUpdate,
  onAddChild,
  onDelete,
  onSelectMember,
  showEditControls,
  language = 'bn'
}: MemberDialogProps) {
  const t = translations[language];
  const [mode, setMode] = useState<Mode>("view");
  const [isDeleting, setIsDeleting] = useState(false);
  const [formData, setFormData] = useState<Partial<FamilyMember>>({});

  useEffect(() => {
    if (member) {
      setFormData(member);
      setMode("view");
      setIsDeleting(false);
    }
  }, [member]);

  if (!member) return null;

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

  const handleSaveEdit = () => {
    if (!formData.name) return toast.error("নাম আবশ্যক");
    if (formData.birthDeath && !validateBirthDeath(formData.birthDeath)) {
      return toast.error("জন্ম ও মৃত্যুর সাল সঠিক ফরম্যাটে দিন (উদা: ১৮৫০ - ১৯৩০)");
    }
    onUpdate({ ...member, ...formData } as FamilyMember);
    setMode("view");
    toast.success("তথ্য আপডেট করা হয়েছে");
  };

  const handleSaveChild = () => {
    if (!formData.name) return toast.error("নাম আবশ্যক");
    if (formData.birthDeath && !validateBirthDeath(formData.birthDeath)) {
      return toast.error("জন্ম ও মৃত্যুর সাল সঠিক ফরম্যাটে দিন (উদা: ১৮৫০ - ১৯৩০)");
    }
    onAddChild(member.id, {
      name: formData.name || "",
      birthDeath: formData.birthDeath || "",
      spouse: formData.spouse || "",
      bio: formData.bio || "",
      title: formData.title || "সৈয়দ (Syed)",
      photoUrl: formData.photoUrl || "",
      locationName: formData.locationName || "",
      lat: formData.lat,
      lng: formData.lng
    });
    setMode("view");
    toast.success("নতুন সদস্য যোগ করা হয়েছে");
  };

  const handleDelete = () => {
    if (window.confirm("আপনি কি নিশ্চিতভাবে এই সদস্যকে মুছে ফেলতে চান? এতে করে সন্তানদের উপরে লিঙ্ক করা হবে (Data Integrity preserved)।")) {
      onDelete(member.id);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px] border-none p-0 overflow-hidden rounded-3xl shadow-2xl">
        <div className="bg-primary/5 p-6 flex flex-col items-center">
          {mode !== "view" && (
            <Button 
               variant="ghost" 
               size="icon" 
               className="absolute left-4 top-4 rounded-full"
               onClick={() => setMode("view")}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          )}

          {showEditControls && mode === "view" && (
            <Button 
               variant="ghost" 
               size="icon" 
               className="absolute right-4 top-4 rounded-full text-destructive hover:bg-destructive/10"
               onClick={handleDelete}
            >
              <Trash2 className="h-5 w-5" />
            </Button>
          )}

          <Avatar className="h-24 w-24 border-4 border-primary bg-primary/10 shadow-lg mb-3">
            {(mode === "view" ? member.photoUrl : formData.photoUrl) && (
              <AvatarImage src={mode === "view" ? member.photoUrl : formData.photoUrl} alt={member.name} className="object-cover" />
            )}
            <AvatarFallback className="text-primary">
              <User className="h-12 w-12" />
            </AvatarFallback>
          </Avatar>
          
          <DialogTitle className="text-2xl font-black text-primary">
            {mode === "addChild" ? t.addChild : (mode === "edit" ? t.editProfile : member.name)}
          </DialogTitle>
          {mode === "view" && (
            <span className="text-muted-foreground italic text-sm font-medium">
              {member.birthDeath}
            </span>
          )}
        </div>

        <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto">
          {mode === "view" ? (
            <>
              <div className="space-y-4">
                <div className="flex border-b border-dashed border-primary/10 pb-3">
                  <span className="w-32 font-bold text-primary flex-shrink-0">{t.titleKey}:</span>
                  <span className="text-foreground">{member.title || "সৈয়দ (Syed)"}</span>
                </div>
                
                <div className="flex border-b border-dashed border-primary/10 pb-3 items-center justify-between">
                  <div className="flex items-center">
                    <span className="w-32 font-bold text-primary flex-shrink-0">{t.parent}:</span>
                    <span className="text-foreground">{parentMember?.name || (language === 'bn' ? "সৈয়দ বংশের মূল পুরুষ" : "The Original Ancestor of Syed Family")}</span>
                  </div>
                  {parentMember && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => onSelectMember?.(parentMember)}
                      className="h-7 px-2 rounded-lg text-[9px] font-black uppercase tracking-tighter hover:bg-primary/5 text-primary/60 border border-transparent hover:border-primary/10"
                    >
                      <ChevronLeft className="h-3 w-3 mr-1" />
                      {t.goUp}
                    </Button>
                  )}
                </div>

                <div className="flex border-b border-dashed border-primary/10 pb-3">
                  <span className="w-32 font-bold text-primary flex-shrink-0">{t.spouse}:</span>
                  <span className="text-foreground">{member.spouse || (language === 'bn' ? "তথ্য নেই" : "N/A")}</span>
                </div>

                {member.locationName && (
                  <div className="space-y-3">
                    <div className="flex border-b border-dashed border-primary/10 pb-3">
                      <span className="w-32 font-bold text-primary flex-shrink-0">{t.location}:</span>
                      <span className="text-foreground flex items-center gap-2">
                        <MapPin className="h-3 w-3 text-emerald-600" />
                        {member.locationName}
                      </span>
                    </div>

                    {member.lat && member.lng && API_KEY && (
                      <div className="w-full h-40 rounded-2xl overflow-hidden border border-primary/10 shadow-inner group relative">
                        <APIProvider apiKey={API_KEY} version="weekly">
                          <Map
                            defaultCenter={{ lat: member.lat, lng: member.lng }}
                            defaultZoom={12}
                            mapId={`MINI_MAP_${member.id}`}
                            gestureHandling={'cooperative'}
                            disableDefaultUI={true}
                            style={{ width: '100%', height: '100%' }}
                            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                          >
                            <AdvancedMarker position={{ lat: member.lat, lng: member.lng }}>
                              <Pin background={"#059669"} borderColor={"#fff"} glyphColor={"#fff"} scale={0.8} />
                            </AdvancedMarker>
                          </Map>
                        </APIProvider>
                        <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-1 bg-white/90 backdrop-blur-sm rounded-lg border border-primary/10 text-[9px] font-bold text-primary shadow-sm pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                          <MapIcon className="h-3 w-3" />
                          LOCATION PREVIEW
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <span className="font-bold text-primary block">{t.bio}:</span>
                  <p className="text-foreground leading-relaxed text-sm bg-muted/40 p-5 rounded-2xl shadow-inner">
                    {member.bio}
                  </p>
                </div>

                {/* Only visible if member has children as per request */}
                {childrenMembers.length > 0 && (
                  <div className="pt-4 border-t border-dashed border-primary/10">
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-bold text-primary italic">{t.descendants} ({childrenMembers.length}):</span>
                      {showEditControls && (
                        <Button 
                          onClick={() => {
                            setFormData({ name: "", birthDeath: "", spouse: "", bio: "", title: "সৈয়দ (Syed)", photoUrl: "" });
                            setMode("addChild");
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-8 rounded-lg font-bold text-[10px] text-primary hover:bg-primary/10"
                        >
                          <UserPlus className="h-3.5 w-3.5 mr-1" />
                          {t.addChild}
                        </Button>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {childrenMembers.map(child => (
                        <button
                          key={child.id}
                          onClick={() => onSelectMember?.(child)}
                          className="flex items-center gap-3 p-2 rounded-2xl border border-primary/5 hover:border-primary/20 hover:bg-primary/5 transition-all text-left group/child"
                        >
                          <Avatar className="h-10 w-10 border border-primary/10 group-hover/child:scale-110 transition-transform">
                            {child.photoUrl && <AvatarImage src={child.photoUrl} />}
                            <AvatarFallback className="bg-primary/5 text-primary text-[10px] font-black">
                              {child.name[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-black text-slate-800 truncate group-hover/child:text-primary transition-colors">{child.name}</div>
                            <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">{child.birthDeath}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* If no children but admin, show a simpler Add button */}
                {childrenMembers.length === 0 && showEditControls && (
                  <div className="pt-4 flex justify-center">
                    <Button 
                      onClick={() => {
                        setFormData({ name: "", birthDeath: "", spouse: "", bio: "", title: "সৈয়দ (Syed)", photoUrl: "" });
                        setMode("addChild");
                      }}
                      variant="outline"
                      className="border-dashed border-primary/30 text-primary/60 hover:text-primary hover:bg-primary/5 rounded-2xl font-bold text-xs"
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      প্রথম সন্তান যোগ করুন
                    </Button>
                  </div>
                )}
              </div>

              {showEditControls && (
                <div className="grid grid-cols-1 gap-4 pt-4">
                  <Button 
                    onClick={() => setMode("edit")}
                    variant="outline"
                    className="rounded-full border-primary/20 text-primary hover:bg-primary/5 font-black py-6"
                  >
                    <Edit2 className="h-4 w-4 mr-2" />
                    প্রোফাইল পরিবর্তন করুন
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="grid gap-2">
                <Label htmlFor="name" className="text-primary font-bold">{t.name}</Label>
                <Input 
                   id="name" 
                   value={formData.name || ""} 
                   onChange={(e) => setFormData({...formData, name: e.target.value})}
                   className="rounded-xl border-primary/20 focus-visible:ring-primary"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="lifespan" className="text-primary font-bold">{t.lifespan}</Label>
                <Input 
                   id="lifespan" 
                   value={formData.birthDeath || ""} 
                   onChange={(e) => setFormData({...formData, birthDeath: e.target.value})}
                   placeholder={language === 'bn' ? "উদা: ১৮৫০ - ১৯৩০" : "e.g. 1850 - 1930"}
                   className="rounded-xl border-primary/20 focus-visible:ring-primary"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="location" className="text-primary font-bold">{t.location}</Label>
                  <Input 
                     id="location" 
                     value={formData.locationName || ""} 
                     onChange={(e) => setFormData({...formData, locationName: e.target.value})}
                     placeholder={language === 'bn' ? "উদা: ঢাকা, বাংলাদেশ" : "e.g. Dhaka, Bangladesh"}
                     className="rounded-xl border-primary/20 focus-visible:ring-primary"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="lat" className="text-primary font-bold">Lat & Lng</Label>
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
                <Label htmlFor="title" className="text-primary font-bold">{t.titleKey}</Label>
                <Input 
                   id="title" 
                   value={formData.title || ""} 
                   onChange={(e) => setFormData({...formData, title: e.target.value})}
                   placeholder="সৈয়দ (Syed)"
                   className="rounded-xl border-primary/20 focus-visible:ring-primary"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="spouse" className="text-primary font-bold">{t.spouse}</Label>
                <Input 
                   id="spouse" 
                   value={formData.spouse || ""} 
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
                        type="button"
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
                       id="member-photo-upload"
                    />
                    <Button 
                       variant="outline" 
                       className="w-full rounded-xl border-primary/20 text-primary font-bold h-10"
                       onClick={() => document.getElementById('member-photo-upload')?.click()}
                       type="button"
                    >
                      ছবি আপলোড করুন
                    </Button>
                    <p className="text-[9px] text-muted-foreground font-medium">সর্বোচ্চ ১ মেগাবাইট (JPG/PNG)</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="photoUrl" className="text-primary font-bold">অথবা ছবির লিংক (URL)</Label>
                <Input 
                   id="photoUrl" 
                   value={formData.photoUrl || ""} 
                   onChange={(e) => setFormData({...formData, photoUrl: e.target.value})}
                   placeholder="https://example.com/photo.jpg"
                   className="rounded-xl border-primary/20 focus-visible:ring-primary"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="bio" className="text-primary font-bold">সংক্ষিপ্ত জীবনী</Label>
                <Textarea 
                   id="bio" 
                   value={formData.bio || ""} 
                   onChange={(e) => setFormData({...formData, bio: e.target.value})}
                   className="rounded-xl border-primary/20 focus-visible:ring-primary min-h-[100px]"
                />
              </div>

              <Button 
                onClick={mode === "edit" ? handleSaveEdit : handleSaveChild}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-full py-6 text-lg font-bold shadow-lg"
              >
                <Save className="h-5 w-5 mr-2" />
                সংরক্ষণ করুন
              </Button>
            </div>
          )}
          
          {mode === "view" && (
            <Button 
              variant="ghost"
              onClick={onClose}
              className="w-full text-muted-foreground hover:text-primary font-medium"
            >
              বন্ধ করুন
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
