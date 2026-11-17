import { useEffect, useState } from "react";
import { BookOpen, Play } from "lucide-react";

import {
    generateWordsForGame,
    getIncompleteCategoryProgress,
    getRefGames,
    type GeneratedGameContent,
    type RefGame,
} from "@/src/services/activityApi";
import { UniversalLoadingPanel } from "../ingame_components/sub_components/UniversalLoadingPanel";

const activityImages = import.meta.glob<string>("../../assets/activity/*.png", {
    eager: true,
    import: "default",
    query: "?url",
});

interface CategoryGameProps {
    categoryId: number;
    childId: number | null;
    onSelectGame: (
        refGameId: number,
        generatedContent: GeneratedGameContent[],
    ) => void;
    onResumeGame: (gameId: number) => void;
}

const CategoryGame = ({
    categoryId,
    childId,
    onSelectGame,
    onResumeGame,
}: CategoryGameProps) => {
    const [games, setGames] = useState<RefGame[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [generationError, setGenerationError] = useState<string | null>(null);
    const [progressResult, setProgressResult] = useState<{
        childId: number;
        categoryId: number;
        progressByGame: Record<number, { percent: number; gameId: number }>;
        error: string | null;
    } | null>(null);
    const [loading, setLoading] = useState(true);
    const [generatingGameId, setGeneratingGameId] = useState<number | null>(
        null,
    );

    const handleSelectGame = async (gameId: number) => {
        setGenerationError(null);
        const existingProgress =
            currentProgress?.progressByGame[gameId];

        if (existingProgress) {
            console.log("game id", existingProgress.gameId);
            onResumeGame(existingProgress.gameId);
            return;
        }

        if (childId === null) {
            setGenerationError("Select a child before starting a game.");
            return;
        }

        setGeneratingGameId(gameId);

        try {
            const generatedContent = await generateWordsForGame(
                gameId,
                categoryId,
                childId,
            );
            onSelectGame(gameId, generatedContent);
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

    useEffect(() => {
        let active = true;

        if (childId === null) {
            return () => {
                active = false;
            };
        }

        getIncompleteCategoryProgress(childId)
            .then((progressItems) => {
                if (!active) {
                    return;
                }

                const progressByGame: Record<
                    number,
                    { percent: number; gameId: number }
                > = {};
                for (const item of progressItems) {
                    if (item.ref_category?.id !== categoryId) {
                        continue;
                    }

                    const refGameId = item.ref_game?.id;
                    const gameId = item.game?.id;
                    const completedCount = item.game_content?.completed_count;
                    const totalCount = item.game_content?.total_count;

                    if (
                        refGameId === undefined ||
                        gameId === undefined ||
                        completedCount === undefined ||
                        totalCount === undefined
                    ) {
                        continue;
                    }

                    progressByGame[refGameId] = {
                        percent: totalCount > 0
                            ? Math.min(
                                  100,
                                  Math.max(
                                      0,
                                      Math.round(
                                          (completedCount / totalCount) * 100,
                                      ),
                                  ),
                              )
                            : 0,
                        gameId,
                    };
                }

                setProgressResult({
                    childId,
                    categoryId,
                    progressByGame,
                    error: null,
                });
            })
            .catch((err: unknown) => {
                if (active) {
                    setProgressResult({
                        childId,
                        categoryId,
                        progressByGame: {},
                        error:
                            err instanceof Error
                                ? err.message
                                : "Failed to load game progress",
                    });
                }
            });

        return () => {
            active = false;
        };
    }, [categoryId, childId]);

    const currentProgress =
        progressResult?.childId === childId &&
        progressResult.categoryId === categoryId
            ? progressResult
            : null;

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
                <UniversalLoadingPanel
                    isOpen={loading}
                    title="Ready, Set, Go!"
                    subtitle=" "
                    checkpoints={["Loading..."]}
                />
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
            {currentProgress?.error ? (
                <p className="mb-3 text-sm text-red-600" role="alert">
                    Unable to load game progress: {currentProgress.error}
                </p>
            ) : null}
            <UniversalLoadingPanel
                isOpen={generatingGameId !== null}
                title="Preparing your game!"
                subtitle=" "
                checkpoints={["Generating game content..."]}
            />
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
                {games.map((game) => {
                    const gameProgress =
                        currentProgress?.progressByGame[game.id];
                    const progress = gameProgress?.percent ?? 0;
                    const ActionIcon =
                        game.name === "flashcard" ? Play : BookOpen;
                    const actionLabel =
                        gameProgress
                            ? "Tap to Continue"
                            : game.name === "flashcard"
                              ? "Tap to Play"
                              : "Tap to Read";
                    const imagePath = `../../assets/activity/${game.name.toLowerCase()}.png`;
                    const imgUrl = activityImages[imagePath] ?? game.image;

                    return (
                        <button
                            aria-label={`${game.actionLabel}: ${game.name}`}
                            className="group relative aspect-[1.45/1] min-h-48 overflow-hidden rounded-[1.75rem] text-left shadow-[0_12px_30px_rgba(15,23,42,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(15,23,42,0.18)] focus-visible:ring-4 focus-visible:ring-[#0EB4C9]/30 focus-visible:outline-none"
                            disabled={
                                loading ||
                                error !== null ||
                                generatingGameId !== null ||
                                childId === null
                            }
                            key={game.id}
                            onClick={() => void handleSelectGame(game.id)}
                            type="button"
                        >
                            <img
                                alt=""
                                className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
                                src={imgUrl}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/25 to-slate-950/5" />

                            {/* <span className="absolute top-5 right-5 inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-3 py-1.5 text-xs font-black text-white shadow-sm sm:top-6 sm:right-6">
                                <Star className="size-3.5 fill-current" />
                                {game.badgeLabel}
                            </span> */}

                            <span className="absolute top-[43%] left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 opacity-0 group-hover:cursor-pointer group-hover:opacity-100">
                                <span className="grid size-16 place-items-center rounded-full border-4 border-white/70 bg-[#0EB4C9] text-white hover:bg-secondary shadow-xl shadow-cyan-950/20 transition duration-300 group-hover:scale-110 group-focus-visible:scale-110 sm:size-20">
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
                                <div className="mb-3 h-1.5 max-w-32 overflow-hidden rounded-full bg-white/30">
                                    <div
                                        className="h-full rounded-full bg-[#F59E0B]"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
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
