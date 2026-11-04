import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { getRefCategories } from "@/src/services/activityApi";

interface CategoryHeaderProps {
  categoryId: number;
  onChangeCategory: () => void;
}

const CategoryHeader = ({ categoryId, onChangeCategory }: CategoryHeaderProps) => {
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

  return (
    <>

      <div className="relative card-name bg-white text-slate-700 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        {/* Left side section */}
        <div className="flex items-center gap-2">
          {/* Image */}
          <div className="relative grid size-10 shrink-0 place-items-center rounded-[1.35rem] bg-[#0EB4C9] text-white shadow-lg shadow-[#0EB4C9]/20 sm:size-12">
            <span className="text-3xl" aria-hidden="true">
              🧒
            </span>
          </div>

          {/* Header main */}
          <div>
            <p className="text-primary text-xs leading-4 font-semibold tracking-wide uppercase">
              {categoryLabel}
            </p>
            {currentResult?.error ? (
              <p className="text-xs text-red-600" role="alert">
                {currentResult.error}
              </p>
            ) : null}
            <div className="text-3xl font-bold tracking-tight sm:text-lg">
              Let&apos;s Play!
            </div>
          </div>
        </div>

        {/* Right side section */}
        <div className="flex justify-end">
          <Button
            onClick={onChangeCategory}
            size="sm"
            variant="outline"
          >
            <ChevronLeft data-icon="inline-start" />
            Change category
          </Button>
        </div>
      </div>
    </>
  );
};

export default CategoryHeader;
