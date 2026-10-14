import { useState } from "react";

import Category from "../components/playtime/Category";
import CategoryGame from "../components/playtime/CategoryGame";
import CategoryHeader from "../components/playtime/CategoryHeader";
import HeaderActivity from "../components/playtime/HeaderActivity";
import Game from "../components/game/Game";

export default function Activity() {
    const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
    const [selectedGameId, setSelectedGameId] = useState<string | null>(null);

    return (
        <div className="p-8 bg-teal-50">
            {selectedGameId !== null && selectedCategoryId !== null ? (
                <Game categoryId={selectedCategoryId} gameId={selectedGameId} />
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
                            onSelectGame={setSelectedGameId}
                        />
                    </section>
                </div>
            )}

        </div>
    );
}
