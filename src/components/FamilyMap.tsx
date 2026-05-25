import React, { useState, useMemo } from "react";
import { 
  APIProvider, 
  Map, 
  AdvancedMarker, 
  Pin, 
  InfoWindow,
  useAdvancedMarkerRef 
} from '@vis.gl/react-google-maps';
import { FamilyMember } from "../types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { X, MapPin } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || '';

interface FamilyMapProps {
  members: FamilyMember[];
  onMemberClick: (member: FamilyMember) => void;
  onClose: () => void;
  language: 'bn' | 'en';
}

interface MemberMarkerProps { 
  member: FamilyMember; 
  onClick: () => void; 
  language: 'bn' | 'en'; 
  key?: string | number;
}

function MemberMarker({ member, onClick, language }: MemberMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoWindowShown, setInfoWindowShown] = useState(false);

  if (!member.lat || !member.lng) return null;

  return (
    <React.Fragment>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: member.lat, lng: member.lng }}
        onClick={() => setInfoWindowShown(true)}
      >
        <Pin background={"#059669"} borderColor={"#fff"} glyphColor={"#fff"} scale={1.2} />
      </AdvancedMarker>

      {infoWindowShown && (
        <InfoWindow
          anchor={marker}
          onCloseClick={() => setInfoWindowShown(false)}
          className="rounded-2xl overflow-hidden"
        >
          <div className="p-2 space-y-3 min-w-[200px]">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border">
                {member.photoUrl && <AvatarImage src={member.photoUrl} />}
                <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-black">
                  {member.name[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="text-sm font-black text-slate-800">{member.name}</div>
                <div className="text-[10px] text-slate-500 font-bold">{member.locationName}</div>
              </div>
            </div>
            <Button 
              onClick={() => {
                onClick();
                setInfoWindowShown(false);
              }}
              size="sm" 
              className="w-full h-8 rounded-xl font-bold bg-primary hover:bg-primary/90 text-xs"
            >
              {language === 'bn' ? 'বিস্তারিত দেখুন' : 'View Profile'}
            </Button>
          </div>
        </InfoWindow>
      )}
    </React.Fragment>
  );
}

export function FamilyMap({ members, onMemberClick, onClose, language }: FamilyMapProps) {
  const membersWithLocation = useMemo(() => 
    members.filter(m => m.lat && m.lng), 
  [members]);

  const defaultCenter = useMemo(() => {
    if (membersWithLocation.length > 0) {
      return { lat: membersWithLocation[0].lat!, lng: membersWithLocation[0].lng! };
    }
    return { lat: 23.6850, lng: 90.3563 }; // Bangladesh center
  }, [membersWithLocation]);

  if (!API_KEY) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-10 text-center bg-slate-50">
        <div className="max-w-md space-y-6">
          <div className="h-20 w-20 bg-orange-100 rounded-[2rem] flex items-center justify-center mx-auto text-orange-600">
            <X className="h-10 w-10" />
          </div>
          <h2 className="text-2xl font-black text-slate-800">গুগল ম্যাপস এপিআই কি প্রয়োজন</h2>
          <p className="text-slate-500 font-medium leading-relaxed">
            মানচিত্র দেখার জন্য গুগল ক্লাউড কনসোল থেকে একটি এপিআই কি নিয়ে সেটিংস এ যুক্ত করুন।
          </p>
          <Button onClick={onClose} variant="outline" className="rounded-2xl font-bold px-8 h-12">
            ফিরে যান
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[100] bg-white flex flex-col"
    >
      <div className="p-4 border-b flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <MapPin className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight">
              {language === 'bn' ? 'পরিবারের ভৌগোলিক অবস্থান' : 'Family Geographic Locations'}
            </h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">
              {membersWithLocation.length} {language === 'bn' ? 'জন সদস্য বর্তমানে ম্যাপে আছেন' : 'members currently on map'}
            </p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onClose}
          className="h-10 w-10 rounded-full bg-slate-100"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex-1 relative">
        <APIProvider apiKey={API_KEY} version="weekly">
          <Map
            defaultCenter={defaultCenter}
            defaultZoom={6}
            mapId="SYED_FAMILY_MAP"
            gestureHandling={'greedy'}
            disableDefaultUI={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            {membersWithLocation.map(member => (
              <MemberMarker 
                key={member.id} 
                member={member} 
                onClick={() => onMemberClick(member)}
                language={language}
              />
            ))}
          </Map>
        </APIProvider>
      </div>
    </motion.div>
  );
}
