import { BookOpen, Play, Star } from "lucide-react";

import { games } from "@/src/data/playtime-games";

interface CategoryGameProps {
  categoryId: string;
  onSelectGame: (gameId: string) => void;
}

const CategoryGame = ({ onSelectGame }: CategoryGameProps) => {
  return (
    <>
      <div className="mb-3 flex items-end justify-between gap-4 sm:mb-7">
        <div>
          <p className="text-primary mb-1 text-3xl leading-6 font-extrabold tracking-wider uppercase">
            Pick a game
          </p>
          <p className="text-sm font-normal text-slate-500 sm:text-base">
            Every game is made for curious minds, happy practice, and big little
            wins.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
        {games.map((game) => {
          const ActionIcon = game.type === "flashcard" ? Play : BookOpen;

          return (
            <button
              aria-label={`${game.actionLabel}: ${game.title}`}
              className="group relative aspect-[1.45/1] min-h-48 overflow-hidden rounded-[1.75rem] text-left shadow-[0_12px_30px_rgba(15,23,42,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(15,23,42,0.18)] focus-visible:ring-4 focus-visible:ring-[#0EB4C9]/30 focus-visible:outline-none"
              key={game.id}
              onClick={() => onSelectGame(game.id)}
              type="button"
            >
              <img
                alt=""
                className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
                src={game.image}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/25 to-slate-950/5" />

              <span className="absolute top-5 right-5 inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-3 py-1.5 text-xs font-black text-white shadow-sm sm:top-6 sm:right-6">
                <Star className="size-3.5 fill-current" />
                {game.badgeLabel}
              </span>

              <span className="absolute top-[43%] left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 opacity-0 group-hover:cursor-pointer group-hover:opacity-100">
                <span className="grid size-16 place-items-center rounded-full border-4 border-white/70 bg-[#0EB4C9] text-white shadow-xl shadow-cyan-950/20 transition duration-300 group-hover:scale-110 group-focus-visible:scale-110 sm:size-20">
                  <ActionIcon
                    className={
                      game.type === "flashcard" ? "ml-1 size-8" : "size-8"
                    }
                    fill={game.type === "flashcard" ? "currentColor" : "none"}
                  />
                </span>
                <span className="rounded-full bg-slate-950/70 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                  {game.actionLabel}
                </span>
              </span>

              <span className="absolute inset-x-5 bottom-5 sm:inset-x-6 sm:bottom-6">
                <span className="block text-2xl font-black tracking-tight text-white sm:text-3xl">
                  {game.title}
                </span>
                <span className="mt-1 block max-w-md text-sm leading-5 font-medium text-white/85 sm:text-base">
                  {game.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
};

export default CategoryGame;
