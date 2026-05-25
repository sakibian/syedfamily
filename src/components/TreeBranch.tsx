import { FamilyMember } from "@/src/types";
import { MemberCard } from "./MemberCard";

interface TreeBranchProps {
  members: FamilyMember[];
  parentId: string | null;
  onMemberClick: (member: FamilyMember) => void;
  onAddChild?: (member: FamilyMember) => void;
  matchedIds: Set<string>;
  initialChildren?: FamilyMember[];
}

export function TreeBranch({ 
  members, 
  parentId, 
  onMemberClick, 
  onAddChild,
  matchedIds,
  initialChildren 
}: TreeBranchProps) {
  const children = initialChildren || members.filter(m => m.parentId === parentId);
  
  if (children.length === 0) return null;

  return (
    <ul>
      {children.map(child => (
        <li key={child.id}>
          <MemberCard 
            member={child} 
            onClick={onMemberClick}
            onAddChild={onAddChild}
            isHighlighted={matchedIds.has(child.id)}
          />
          <TreeBranch 
            members={members} 
            parentId={child.id} 
            onMemberClick={onMemberClick}
            onAddChild={onAddChild}
            matchedIds={matchedIds}
          />
        </li>
      ))}
    </ul>
  );
}
