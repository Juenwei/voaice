import type React from "react";

import type { Child } from "../../types";
import { Button } from "@/components/ui/button";
import { Flame } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ChildProfileSectionProps {
  child: Child;
  onViewProfile: () => void;
}

const ChildProfileSection: React.FC<ChildProfileSectionProps> = ({
  child,
  onViewProfile,
}) => (
  <section className="flex w-full items-center justify-between max-[768px]:px-6 max-[480px]:flex-col max-[480px]:items-start max-[480px]:gap-4 max-[480px]:rounded-2xl max-[480px]:px-5">
    <div className="flex items-center gap-4">
      <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center max-[480px]:h-[60px] max-[480px]:w-[60px]">
        <img
          src={child.img}
          alt={child.name}
          className="h-full w-full rounded-full object-cover"
          id="main-child-avatar-img"
        />
      </div>

      <div className="flex flex-col">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="text-2xl leading-tight font-extrabold max-[480px]:text-xl"
            id="main-child-name"
          >
            {child.name}
          </div>

          {/* <div className="inline-flex w-fit items-center rounded-full border border-[#F5D58A] bg-[#FFF8E8] px-3 py-1 text-xs font-bold whitespace-nowrap text-[#A96800]">
            🔥 {child.streakDays}-Day Play Streak
          </div> */}
          <Badge variant="streak" className="gap-0.5">
                <Flame className="size-3.5 fill-current" />
                4 Days
            </Badge>
        </div>

        <p
          className="m-0 mt-1 text-sm font-medium text-[#5A6E78] max-[480px]:text-xs"
          id="main-child-detail"
        >
          {child.ageTag}
        </p>
      </div>
    </div>

    <Button variant="default" onClick={onViewProfile}>
        View Profile →
    </Button>

    {/* <button
      type="button"
      onClick={onViewProfile}
      className="rounded-full border-0 bg-[#0EB4C9] px-7 py-3 text-sm font-bold text-white shadow-[0_6px_16px_rgba(14,180,201,0.22)] transition duration-200 hover:brightness-105 max-[480px]:w-full"
    >
      View Profile →
    </button> */}
  </section>
);

export default ChildProfileSection;
