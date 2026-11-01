import { useEffect, useState } from "react";
import { BookOpen, Play, Star } from "lucide-react";

import {
    generateWordsForGame,
    getRefGames,
    type GeneratedGameContent,
    type RefGame,
} from "@/src/services/activityApi";

const activityImages = import.meta.glob<string>("../../assets/activity/*.png", {
    eager: true,
    import: "default",
    query: "?url",
});

const CHILD_ID = 2;

interface CategoryGameProps {
    categoryId: string;
    onSelectGame: (
        gameId: string,
        generatedContent: GeneratedGameContent[],
    ) => void;
}

const CategoryGame = ({ categoryId, onSelectGame }: CategoryGameProps) => {
    const [games, setGames] = useState<RefGame[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [generationError, setGenerationError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [generatingGameId, setGeneratingGameId] = useState<string | null>(
        null,
    );

    const handleSelectGame = async (gameName: string) => {
        setGenerationError(null);
        setGeneratingGameId(gameName);

        try {
            console.log("gameName ", gameName);
            console.log("categoryId ", categoryId);
            const generatedContent = await generateWordsForGame(
                gameName,
                categoryId,
                CHILD_ID,
            );
            onSelectGame(gameName, generatedContent);
        } catch (err: unknown) {
            setGenerationError(
                err instanceof Error
                    ? err.message
                    : "Failed to generate game content",
            );
        } finally {
            setGeneratingGameId(null);
        }
    };

    useEffect(() => {
        let active = true;

        getRefGames()
            .then((data) => {
                if (active) {
                    setGames(data);
                }
            })
            .catch((err: unknown) => {
                if (active) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load games",
                    );
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    return (
        <>
            <div className="mb-3 flex items-end justify-between gap-4 sm:mb-7">
                <div>
                    <p className="text-primary mb-1 text-3xl leading-6 font-extrabold tracking-wider uppercase">
                        Pick a game
                    </p>
                    <p className="text-sm font-normal text-slate-500 sm:text-base">
                        Every game is made for curious minds, happy practice,
                        and big little wins.
                    </p>
                </div>
            </div>

            {error ? (
                <p className="text-sm text-red-600" role="alert">
                    Unable to load games: {error}
                </p>
            ) : loading ? (
                <p className="text-sm text-slate-500" role="status">
                    Loading games...
                </p>
            ) : games.length === 0 ? (
                <p className="text-sm text-slate-500" role="status">
                    No games available.
                </p>
            ) : null}
            {generationError ? (
                <p className="mb-3 text-sm text-red-600" role="alert">
                    Unable to generate game content: {generationError}
                </p>
            ) : null}
            {generatingGameId ? (
                <p className="mb-3 text-sm text-slate-500" role="status">
                    Generating game content...
                </p>
            ) : null}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
                {games.map((game) => {
                    const ActionIcon =
                        game.name === "flashcard" ? Play : BookOpen;
                    const actionLabel =
                        game.name === "flashcard"
                            ? "Tap to Play"
                            : "Tap to Read";
                    const imagePath = `../../assets/activity/${game.name.toLowerCase()}.png`;
                    const imgUrl = activityImages[imagePath] ?? game.image;

                    return (
                        <button
                            aria-label={`${game.actionLabel}: ${game.name}`}
                            className="group relative aspect-[1.45/1] min-h-48 overflow-hidden rounded-[1.75rem] text-left shadow-[0_12px_30px_rgba(15,23,42,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(15,23,42,0.18)] focus-visible:ring-4 focus-visible:ring-[#0EB4C9]/30 focus-visible:outline-none"
                            disabled={generatingGameId !== null}
                            key={game.id}
                            onClick={() =>
                                void handleSelectGame(String(game.name))
                            }
                            type="button"
                        >
                            <img
                                alt=""
                                className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
                                src={imgUrl}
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
                                            game.name === "flashcard"
                                                ? "ml-1 size-8"
                                                : "size-8"
                                        }
                                        fill={
                                            game.name === "flashcard"
                                                ? "currentColor"
                                                : "none"
                                        }
                                    />
                                </span>
                                <span className="rounded-full bg-slate-950/70 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                                    {actionLabel}
                                </span>
                            </span>

                            <span className="absolute inset-x-5 bottom-5 sm:inset-x-6 sm:bottom-6">
                                <span className="block text-2xl font-black tracking-tight text-white sm:text-3xl">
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
