import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

export interface SubjectCardProps {
  id: number;
  title: string;
  code: string;
  progress: number;
  onClick?: () => void;
}

/**
 * PW-style Subject Card with progress bar
 * Shows subject code badge, title, and completion percentage
 */
export const SubjectCard = ({
  title,
  code,
  progress,
  onClick,
}: SubjectCardProps) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center gap-4 p-4 bg-card border border-border rounded-xl cursor-pointer transition-all",
        "hover:shadow-md hover:border-primary/20"
      )}
    >
      {/* Subject Code Badge */}
      <div className="min-w-[56px] h-[48px] rounded-xl bg-primary/10 flex items-center justify-center">
        <span className="text-primary font-semibold text-sm">{code}</span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-foreground line-clamp-1">{title}</h3>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-3 min-w-[80px]">
        <div className="flex flex-col items-end gap-1">
          <span className="text-sm font-medium text-muted-foreground">{progress}%</span>
          <Progress value={progress} className="w-16 h-1.5" />
        </div>
        <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
      </div>
    </div>
  );
};

export default SubjectCard;
