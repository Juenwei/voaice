import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useChild } from "../context/ChildContext";
import Category from "../components/playtime/Category";
import CategoryGame from "../components/playtime/CategoryGame";
import CategoryHeader from "../components/playtime/CategoryHeader";
import HeaderActivity from "../components/playtime/HeaderActivity";
import type { GeneratedGameContent } from "../services/activityApi";

// Avatar used when the selected child's profile image is unavailable.
const getDefaultAvatar = (gender: string | null | undefined) => {
    if (gender?.toLowerCase() === "male") return "👦";
    if (gender?.toLowerCase() === "female") return "👧";
    return "🧒";
};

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
    const avatarSource = selectedChild?.avatarUrl || selectedChild?.img || "";
    const avatarKey = `${selectedChild?.id ?? ""}-${avatarSource}`;
    const [imageErrorKey, setImageErrorKey] = useState<string | null>(null);
    const imageError = imageErrorKey === avatarKey;
    const isValidImage =
        Boolean(avatarSource) &&
        (avatarSource.startsWith("http://") ||
            avatarSource.startsWith("https://") ||
            avatarSource.startsWith("/") ||
            avatarSource.startsWith("data:image/"));
    const defaultAvatar = getDefaultAvatar(selectedChild?.gender);

    // Navigate to the selected game with its category and generated content.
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
            {/* Show category selection before showing games for a category. */}
            {selectedCategoryId === null ? (
                // Category Options
                <div className="flex flex-col gap-5">
                    <HeaderActivity
                        selectedChild={selectedChild}
                        loading={loading}
                        error={error}
                        avatarSource={avatarSource}
                        avatarKey={avatarKey}
                        imageError={imageError}
                        isValidImage={isValidImage}
                        defaultAvatar={defaultAvatar}
                        onImageError={() => setImageErrorKey(avatarKey)}
                    />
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
                        selectedChild={selectedChild}
                        avatarSource={avatarSource}
                        avatarKey={avatarKey}
                        imageError={imageError}
                        isValidImage={isValidImage}
                        defaultAvatar={defaultAvatar}
                        onImageError={() => setImageErrorKey(avatarKey)}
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
