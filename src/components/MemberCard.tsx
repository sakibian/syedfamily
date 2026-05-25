import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FamilyMember } from "@/src/types";
import { User, UserPlus } from "lucide-react";
import { motion } from "motion/react";

interface MemberCardProps {
  member: FamilyMember;
  onClick: (member: FamilyMember) => void;
  onAddChild?: (member: FamilyMember) => void;
  isHighlighted?: boolean;
}

export function MemberCard({ member, onClick, onAddChild, isHighlighted }: MemberCardProps) {
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="inline-block relative group"
    >
      <Card
        onClick={() => onClick(member)}
        className={`w-44 md:w-56 cursor-pointer overflow-hidden border-2 transition-all duration-500 ${
          isHighlighted 
            ? "border-primary ring-[6px] ring-primary/10 shadow-[0_25px_60px_-15px_rgba(5,150,105,0.25)] z-10" 
            : "border-primary/5 hover:border-primary/30 shadow-md hover:shadow-xl"
        } bg-white rounded-[2rem] relative group/card`}
      >
        {/* Rich Background Pattern Layer */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none group-hover/card:opacity-[0.06] transition-opacity" style={{ 
          backgroundImage: `radial-gradient(circle at 2px 2px, var(--primary) 1px, transparent 0)`,
          backgroundSize: '12px 12px'
        }} />
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.02] to-transparent pointer-events-none" />

        {/* Admin Quick Add - More integrated */}
        {onAddChild && (
          <div className="absolute top-3 right-3 z-30 opacity-0 group-hover:opacity-100 transition-all translate-y-[-10px] group-hover:translate-y-0">
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8 rounded-full bg-primary text-white shadow-lg hover:bg-primary/90 hover:scale-110 active:scale-95 transition-all"
              onClick={(e) => {
                e.stopPropagation();
                onAddChild(member);
              }}
            >
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>
        )}
        
        <CardContent className="flex flex-col items-center justify-center p-6 md:p-8 relative z-10">
          {/* Avatar Container with Glow */}
          <div className="relative mb-6">
            <div className={`absolute inset-0 bg-primary/20 rounded-full blur-2xl group-hover:blur-3xl transition-all duration-500 ${isHighlighted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
            <div className="relative p-1 bg-white rounded-full border shadow-inner">
              <Avatar className="h-20 w-20 md:h-24 md:w-24 border-2 border-primary/10 bg-slate-50 transition-transform duration-500 group-hover:rotate-3">
                {member.photoUrl && <AvatarImage src={member.photoUrl} alt={member.name} className="object-cover" />}
                <AvatarFallback className="text-primary bg-white">
                  <User className="h-8 w-8 md:h-10 md:w-10 opacity-40" />
                </AvatarFallback>
              </Avatar>
            </div>
            
            {/* ID Badge or Status */}
            {member.title && (
              <div className="absolute -bottom-2 -right-2 bg-primary text-white text-[8px] font-black uppercase px-2 py-1 rounded-lg shadow-lg border border-white/20 tracking-tighter">
                {member.title.includes("Syed") ? "সৈয়দ" : member.title}
              </div>
            )}
          </div>
          
          <div className="text-center space-y-2">
            <h4 className="text-lg md:text-xl font-bold font-serif text-slate-800 leading-tight transition-colors group-hover:text-primary">
              {member.name}
            </h4>
            
            <div className="flex flex-col gap-1.5 items-center">
              <div className="px-3 py-1 rounded-xl bg-primary/5 text-[9px] md:text-[10px] uppercase font-black tracking-widest text-primary/70 border border-primary/10">
                {member.birthDeath || "তথ্য নেই"}
              </div>
              
              {member.spouse && (
                 <p className="text-[10px] text-muted-foreground font-medium italic opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                    স্ত্রী: {member.spouse}
                 </p>
              )}
            </div>
          </div>
          
          {/* Elegant Footer Detail */}
          <div className="mt-6 flex gap-2 items-center justify-center opacity-40 group-hover:opacity-100 transition-opacity">
             <div className="h-1 w-1 rounded-full bg-primary" />
             <div className="h-px w-8 md:w-12 bg-gradient-to-r from-transparent via-primary to-transparent" />
             <div className="h-1 w-1 rounded-full bg-primary" />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
