import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useChild } from "../context/ChildContext";
import Category from "../components/playtime/Category";
import CategoryGame from "../components/playtime/CategoryGame";
import CategoryHeader from "../components/playtime/CategoryHeader";
import HeaderActivity from "../components/playtime/HeaderActivity";
import type { GeneratedGameContent } from "../services/activityApi";

// Read a valid category ID from the URL query string.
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

    // Keep the selected category in sync with the initial URL.
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
        () => parseIdParam(searchParams.get("categoryId")),
    );

    // Prepare selected-child and avatar data shared by both activity headers.
    const { selectedChild, loading, error } = useChild();
    const childId = selectedChild?.id ? Number(selectedChild.id) : null;

    // Navigate directly to /ingame in "start" mode with category, game, child, and generated content.
    const handleSelectGame = (
        gameId: number,
        generatedContent: GeneratedGameContent[],
    ) => {
        if (selectedCategoryId === null || childId === null) {
            return;
        }

        const navState = {
            mode: "start" as const,
            ref_game_id: gameId,
            ref_category: selectedCategoryId,
            child_id: childId,
            generated_content: generatedContent,
        };

        const search = new URLSearchParams({
            mode: "start",
            ref_game_id: String(gameId),
            ref_category: String(selectedCategoryId),
            child_id: String(childId),
        }).toString();

        navigate(`/ingame?${search}`, { state: navState });
    };

    const handleResumeGame = (gameId: number) => {
        navigate(`/ingame?mode=resume&game_id=${gameId}`, {
            state: {
                mode: "resume",
                game_id: gameId,
            },
        });
    };

    return (
        <div className="p-8 bg-teal-50">
            {/* Show category selection before showing games for a category. */}
            {selectedCategoryId === null ? (
                // Category Options
                <div className="flex flex-col gap-5">
                    <HeaderActivity
                        selectedChild={selectedChild}
                        loading={loading}
                        error={error}
                    />
                    <section
                        className="mt-8 sm:mt-8"
                        aria-labelledby="category-heading"
                    >
                        <Category
                            childId={
                                selectedChild?.id
                                    ? Number(selectedChild.id)
                                    : null
                            }
                            onSelectCategory={setSelectedCategoryId}
                        />
                    </section>
                </div>
            ) : (
                // Game Options
                <div>
                    <CategoryHeader
                        categoryId={selectedCategoryId}
                        onChangeCategory={() => setSelectedCategoryId(null)}
                        selectedChild={selectedChild}
                        // avatarSource={avatarSource}
                        // avatarKey={avatarKey}
                        // imageError={imageError}
                        // isValidImage={isValidImage}
                        // defaultAvatar={defaultAvatar}
                        // onImageError={() => setImageErrorKey(avatarKey)}
                    />
                    <section
                        className="mt-8 sm:mt-8"
                        aria-labelledby="games-heading"
                    >
                        <CategoryGame
                            categoryId={selectedCategoryId}
                            childId={
                                selectedChild?.id
                                    ? Number(selectedChild.id)
                                    : null
                            }
                            onSelectGame={handleSelectGame}
                            onResumeGame={handleResumeGame}
                        />
                    </section>
                </div>
            )}

        </div>
    );
}
