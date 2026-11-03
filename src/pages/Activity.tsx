import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import Category from "../components/playtime/Category";
import CategoryGame from "../components/playtime/CategoryGame";
import CategoryHeader from "../components/playtime/CategoryHeader";
import HeaderActivity from "../components/playtime/HeaderActivity";
import type { GeneratedGameContent } from "../services/activityApi";

const parseIdParam = (value: string | null): number | null => {
    if (value === null || !/^[1-9]\d*$/.test(value)) {
        return null;
    }

    const id = Number(value);
    return Number.isSafeInteger(id) ? id : null;
};

export default function Activity() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
        () => parseIdParam(searchParams.get("categoryId")),
    );

    const handleSelectGame = (
        gameId: number,
        generatedContent: GeneratedGameContent[],
    ) => {
        if (selectedCategoryId === null) {
            return;
        }

        navigate("/select-game", {
            state: {
                ref_category: selectedCategoryId,
                ref_game_id: gameId,
                generatedContent,
            },
        });
    };

    return (
        <div className="p-8 bg-teal-50">
            {selectedCategoryId === null ? (
                // Category Options
                <div className="flex flex-col gap-5">
                    <HeaderActivity />
                    <section
                        className="mt-8 sm:mt-8"
                        aria-labelledby="category-heading"
                    >
                        <Category onSelectCategory={setSelectedCategoryId} />
                    </section>
                </div>
            ) : (
                // Game Options
                <div>
                    <CategoryHeader
                        categoryId={selectedCategoryId}
                        onChangeCategory={() => setSelectedCategoryId(null)}
                    />
                    <section
                        className="mt-8 sm:mt-8"
                        aria-labelledby="games-heading"
                    >
                        <CategoryGame
                            categoryId={selectedCategoryId}
                            onSelectGame={handleSelectGame}
                        />
                    </section>
                </div>
            )}

        </div>
    );
}
