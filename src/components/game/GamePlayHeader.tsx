import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LogOut, Star } from "lucide-react";

import { useGameSession } from "@/src/context/GameSessionContext";
import { categories } from "@/src/data/playtime-categories";

const CHILD_NAME = "Aisyah";
const CHILD_STARS = 12;

const formatSlug = (slug: string) =>
  slug
    .replaceAll("-", " ")
    .replaceAll(/\b\w/gu, (letter) => letter.toUpperCase());

interface GamePlayHeaderProps {
  categoryId: string;
  gameId: string;
}

const GamePlayHeader = ({ categoryId, gameId }: GamePlayHeaderProps) => {
  const { openResults } = useGameSession();

  const categoryLabel =
    categories.find((item) => item.id === categoryId)?.title ??
    formatSlug(categoryId);
  const gameLabel = formatSlug(gameId);

  return (
    <div className="relative flex w-full items-center justify-between gap-4 px-4 py-3 sm:px-8">
      <div className="flex items-center gap-2 rounded-full border border-[#0EB4C9]/15 bg-white px-3 py-1.5 shadow-sm">
        <Avatar size="sm">
          <AvatarFallback className="bg-primary/10 text-lg">🧒</AvatarFallback>
        </Avatar>
        <span className="text-sm font-bold text-slate-800">{CHILD_NAME}</span>
        <span className="bg-secondary/15 flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold text-[#a96200]">
          <Star className="size-3.5 fill-[#F59E0B] text-[#F59E0B]" />
          {CHILD_STARS}
        </span>
      </div>

      <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-[#0EB4C9]/15 bg-white px-4 py-1.5 shadow-sm">
        <span className="text-sm font-bold text-slate-800">
          {categoryLabel}
        </span>
        <span className="h-4 w-px bg-slate-200" />
        <span className="text-primary text-xs font-bold tracking-wide uppercase">
          {gameLabel}
        </span>
        </div>

      <button
        aria-label="End game"
        className="hover:text-destructive hover:bg-destructive/10 grid size-10 place-items-center rounded-full border border-[#0EB4C9]/15 bg-white text-slate-500 shadow-sm transition"
        onClick={openResults}
        type="button"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  );
};

export default GamePlayHeader;
