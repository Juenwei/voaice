import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    getIncompleteCategoryProgress,
    getRefCategories,
    type RefCategory,
} from "@/src/services/activityApi";
import { UniversalLoadingPanel } from "../ingame_components/sub_components/UniversalLoadingPanel";


const activityImages = import.meta.glob<string>("../../assets/activity/*.png", {
    eager: true,
    import: "default",
    query: "?url",
});

interface CategoryProps {
    childId: number | null;
    onSelectCategory: (categoryId: number) => void;
}

const Category = ({ childId, onSelectCategory }: CategoryProps) => {
    const [categories, setCategories] = useState<RefCategory[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [progressResult, setProgressResult] = useState<{
        childId: number;
        progressByCategory: Record<number, number>;
        error: string | null;
    } | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        getRefCategories()
            .then((data) => {
                if (active) {
                    setCategories(data);
                }
            })
            .catch((err: unknown) => {
                if (active) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load categories",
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

                const progressByCategory: Record<number, number> = {};
                for (const item of progressItems) {
                    const categoryId = item.ref_category?.id;
                    const completedCount = item.game_content?.completed_count;
                    const totalCount = item.game_content?.total_count;

                    if (
                        categoryId === undefined ||
                        completedCount === undefined ||
                        totalCount === undefined
                    ) {
                        continue;
                    }

                    progressByCategory[categoryId] =
                        totalCount > 0
                            ? Math.min(
                                  100,
                                  Math.max(
                                      0,
                                      Math.round(
                                          (completedCount / totalCount) * 100,
                                      ),
                                  ),
                              )
                            : 0;
                }

                setProgressResult({
                    childId,
                    progressByCategory,
                    error: null,
                });
            })
            .catch((err: unknown) => {
                if (active) {
                    setProgressResult({
                        childId,
                        progressByCategory: {},
                        error:
                            err instanceof Error
                                ? err.message
                                : "Failed to load category progress",
                    });
                }
            });

        return () => {
            active = false;
        };
    }, [childId]);

    const currentProgress =
        progressResult?.childId === childId ? progressResult : null;

    return (
        <>
            <div className="mb-3 flex items-end justify-between gap-4 sm:mb-7">
                <div>
                    <p className="text-primary mb-1 text-3xl leading-6 font-extrabold tracking-wider uppercase">
                        Choose your adventure
                    </p>
                    <p className="max-w-md text-sm font-normal text-slate-500 sm:text-base">
                        What sounds fun today? Pick a topic and let&apos;s get
                        playing.
                    </p>
                </div>
                <Button
                    className="shrink-0 rounded-full border-[#0EB4C9]/20 bg-white px-4 text-[#0b91a3] shadow-sm hover:bg-[#0EB4C9]/5"
                    size="sm"
                    variant="outline"
                >
                    All ({categories.length})
                </Button>
            </div>

            {error ? (
                <p className="text-sm text-red-600" role="alert">
                    Unable to load categories: {error}
                </p>
            ) : loading ? (
                <UniversalLoadingPanel
                    isOpen={loading}
                    title="Loading"
                    subtitle=" "
                    checkpoints={["Let's find something fun..."]}
                />
            ) : categories.length === 0 ? (
                <p className="text-sm text-slate-500" role="status">
                    No categories available.
                </p>
            ) : null}

            {currentProgress?.error ? (
                <p className="mb-4 text-sm text-red-600" role="alert">
                    Unable to load category progress: {currentProgress.error}
                </p>
            ) : null}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
                {categories.map((category) => {
                    const progress =
                        currentProgress?.progressByCategory[category.id] ?? 0;

                    const imagePath = `../../assets/activity/${category.name.toLowerCase()}.png`;
                    const imgUrl = activityImages[imagePath] ?? category.image;

                    return (
                        <button
                            aria-label={`Play ${category.name}`}
                            className="group relative aspect-[1.45/1] min-h-48 overflow-hidden rounded-[1.75rem] text-left shadow-[0_12px_30px_rgba(15,23,42,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(15,23,42,0.18)] focus-visible:ring-4 focus-visible:ring-[#0EB4C9]/30 focus-visible:outline-none"
                            key={category.id}
                            onClick={() =>
                                onSelectCategory(category.id)
                            }
                            type="button"
                        >
                            <img
                                alt=""
                                className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
                                src={imgUrl}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent" />
                            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-slate-950/80 to-transparent opacity-60" />

                            {/* <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full border border-white/30 bg-white/90 px-3 py-1.5 text-xs font-black text-[#a96200] shadow-sm backdrop-blur">
                                <Star className="size-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                                {category.stars}/{category.totalStars}
                            </div> */}

                            <div className="absolute inset-x-5 bottom-5 text-white sm:inset-x-6 sm:bottom-6">
                                <div className="mb-3 h-1.5 max-w-32 overflow-hidden rounded-full bg-white/30">
                                    <div
                                        className="h-full rounded-full bg-[#F59E0B]"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                                <div className="flex items-end justify-between gap-4">
                                    <div>
                                        <h3 className="text-xl font-black tracking-tight sm:text-2xl capitalize">
                                            {category.name}
                                        </h3>
                                        <p className="mt-1 text-xs font-medium text-white/80 sm:text-sm">
                                            {category.description}
                                        </p>
                                    </div>
                                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/20 opacity-0 backdrop-blur transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                                        <ArrowRight className="size-5" />
                                    </span>
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </>
    );
};

export default Category;
