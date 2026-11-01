import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import Category from "../components/playtime/Category";
import CategoryGame from "../components/playtime/CategoryGame";
import CategoryHeader from "../components/playtime/CategoryHeader";
import HeaderActivity from "../components/playtime/HeaderActivity";
import Game from "../components/game/Game";
import type { GeneratedGameContent } from "../services/activityApi";

export default function Activity() {
    const [searchParams] = useSearchParams();
    const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
        searchParams.get("categoryId"),
    );
    const [selectedGameId, setSelectedGameId] = useState<string | null>(
        searchParams.get("gameId"),
    );
    const [generatedContent, setGeneratedContent] = useState<
        GeneratedGameContent[] | null
    >(null);

    const handleSelectGame = (
        gameId: string,
        content: GeneratedGameContent[],
    ) => {
        setGeneratedContent(content);
        setSelectedGameId(gameId);
    };

    return (
        <div className="p-8 bg-teal-50">
            {selectedGameId !== null && selectedCategoryId !== null ? (
                // Display game
                <Game
                    categoryId={selectedCategoryId}
                    gameId={selectedGameId}
                    generatedContent={generatedContent}
                />
            ) : selectedCategoryId === null ? (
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
