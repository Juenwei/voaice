import { useEffect, useState } from "react";
import { ArrowRight, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    getRefCategories,
    type RefCategory,
} from "@/src/services/activityApi";

const activityImages = import.meta.glob<string>("../../assets/activity/*.png", {
    eager: true,
    import: "default",
    query: "?url",
});

interface CategoryProps {
    onSelectCategory: (categoryId: string) => void;
}

const Category = ({ onSelectCategory }: CategoryProps) => {
    const [categories, setCategories] = useState<RefCategory[]>([]);
    const [error, setError] = useState<string | null>(null);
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
                <p className="text-sm text-slate-500" role="status">
                    Loading categories...
                </p>
            ) : categories.length === 0 ? (
                <p className="text-sm text-slate-500" role="status">
                    No categories available.
                </p>
            ) : null}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
                {categories.map((category) => {
                    const progress =
                        category.totalStars > 0
                            ? Math.round(
                                  (category.stars / category.totalStars) * 100
                              )
                            : 0;

                    const imagePath = `../../assets/activity/${category.name.toLowerCase()}.png`;
                    const imgUrl = activityImages[imagePath] ?? category.image;

                    return (
                        <button
                            aria-label={`Play ${category.name}`}
                            className="group relative aspect-[1.45/1] min-h-48 overflow-hidden rounded-[1.75rem] text-left shadow-[0_12px_30px_rgba(15,23,42,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(15,23,42,0.18)] focus-visible:ring-4 focus-visible:ring-[#0EB4C9]/30 focus-visible:outline-none"
                            key={category.id}
                            onClick={() =>
                                onSelectCategory(String(category.name))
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

                            <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full border border-white/30 bg-white/90 px-3 py-1.5 text-xs font-black text-[#a96200] shadow-sm backdrop-blur">
                                <Star className="size-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                                {category.stars}/{category.totalStars}
                            </div>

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
