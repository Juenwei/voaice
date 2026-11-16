import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { getRefCategories } from "@/src/services/activityApi";
import type { Child } from "../../data/mock-data";
import childProfileBg from "../../assets/dashboard/child-profile.png";

interface CategoryHeaderProps {
  categoryId: number;
  onChangeCategory: () => void;
  selectedChild: Child | null;
//   avatarSource: string;
//   avatarKey: string;
//   imageError: boolean;
//   isValidImage: boolean;
//   defaultAvatar: string;
//   onImageError: () => void;
}

const CategoryHeader = ({
  categoryId,
  onChangeCategory,
  selectedChild,
//   avatarSource,
//   avatarKey,
//   imageError,
//   isValidImage,
//   defaultAvatar,
//   onImageError,
}: CategoryHeaderProps) => {
  const [categoryResult, setCategoryResult] = useState<{
    categoryId: number;
    name: string | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    let active = true;

    getRefCategories()
      .then((categories) => {
        const category = categories.find((item) => item.id === categoryId);
        if (!category) {
          throw new Error(`Category ${categoryId} was not found`);
        }

        if (active) {
          setCategoryResult({ categoryId, name: category.name, error: null });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setCategoryResult({
            categoryId,
            name: null,
            error:
              err instanceof Error
                ? err.message
                : "Failed to load the selected category",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [categoryId]);

  const currentResult =
    categoryResult?.categoryId === categoryId ? categoryResult : null;
  const categoryLabel =
    currentResult?.name ?? (currentResult?.error ? "Category unavailable" : "Loading category...");

    const isImageAvatar = selectedChild
      ? selectedChild.avatarUrl.startsWith("http://") ||
        selectedChild.avatarUrl.startsWith("https://") ||
        selectedChild.avatarUrl.startsWith("/") ||
        selectedChild.avatarUrl.startsWith("data:image/")
      : false;


  return (
    <>

        {selectedChild ? <section
            className="relative isolate overflow-hidden flex flex-wrap justify-between rounded-[28px] border border-sky-100 bg-cover bg-[center_57%] bg-no-repeat px-4 py-2 shadow-sm sm:px-5 sm:py-3 lg:px-6 lg:py-3"
            style={{
            backgroundImage: `url(${childProfileBg})`,
            }}
        >
            <div className="relative flex min-w-0 flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
                {/* Child Avatar */}
                <div className="relative shrink-0">
                    <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-sky-200 bg-white shadow-sm sm:h-32 sm:w-32">

                        {isImageAvatar ? (
                            <img
                                src={selectedChild.avatarUrl}
                                alt={`${selectedChild.name}'s profile`}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center bg-sky-50 text-6xl">
                                {selectedChild.avatarUrl || "🧒"}
                            </div>
                        )}

                    </div>

                    {/* Decorative sparkles */}
                    <span
                    aria-hidden="true"
                    className="absolute -right-2 top-0 text-2xl text-amber-400"
                    >
                    ✦
                    </span>

                    <span
                    aria-hidden="true"
                    className="absolute -right-3 top-5 text-xl text-amber-300"
                    >
                    ✦
                    </span>

                    <span
                    aria-hidden="true"
                    className="absolute -left-1 bottom-3 text-lg text-amber-300"
                    >
                    ✦
                    </span>
                </div>

                {/* Child Information */}
                <div className="">

                    {/* Accumulated Stars */}
                    <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1 text-sm font-bold text-amber-800">
                        <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
                        {selectedChild.starsEarned} Stars
                    </span>
                    
                    {/* Name */}
                    <h2 className="text-blue-800 break-words text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                        {selectedChild.name}
                    </h2>
                    <h2 className="break-words text-xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                        Let's Play!
                    </h2>
                </div>
            </div>

            {/* Bottom Right button */}
            <div className="drop-shadow-lg cursor-pointer absolute bottom-0 right-0 rounded-tl-[28px] px-3 py-2 bg-white/70 text-primary hover:text-white hover:bg-secondary font-semibold text-md" 
                onClick={onChangeCategory}
            >
                {/* <Button
                    size="sm"
                    variant="ghost"
                    className="h-auto p-0"
                > */}
                    {/* <ChevronLeft data-icon="inline-start" /> */}
                    Change category
                {/* </Button> */}
            </div>

        </section>
        : null}
    </>
  );
};

export default CategoryHeader;
