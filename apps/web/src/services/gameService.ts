
import type { ContinuePracticeItem } from "../data/mock-data-activity";
// import animalsImg from "../assets/activity/animals.png";
// import fruitsImg from "../assets/activity/fruits.png";
// import transportationsImg from "../assets/activity/transportation.png";
// import activitiesImg from "../assets/activity/activities.png";

// Read API URL directly from .env
const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

// ==========================================
// 1. TYPES
// ==========================================

export interface RefCategory {
    id: number;
    name: string;
    description: string;
    stars: number;
    totalStars: number;
    image: string;
}

export interface RefGame {
    id: number;
    name: string;
    description: string;
    actionLabel: string;
    image: string;
    badgeLabel: string;
    type: string;
}

export interface GeneratedGameWord {
    word: string;
    syllabus: string[];
    phonemes: {
        phoneme_seq_order: number;
        phoneme_value: string;
        phoneme_position: number;
        is_vowel: boolean;
    }[];
}

export interface GeneratedGameContent {
    sentence: string;
    img_url: string;
    video_url: string | null;
    words: GeneratedGameWord[];
}

export interface IncompleteGame {
    game_id: number;
    child_id: number;
    ref_game_id: number;
    ref_category_id: number;
    created_at: string | null;
    progress_id: number;
    progress_status: string;
    game_at: string | null;
}

export interface GameResumeContent {
    id: number;
    status: string;
    sentence?: string;
    img_url?: string;
    video_url?: string | null;
}

export interface GameResume {
    id: number;
    child_id: number;
    ref_game_id: number;
    ref_category_id: number;
    created_at: string | null;
    resume_game_content_id?: number | null;
    game_content_ids?: number[];
    progress: {
        id: number;
        game_id: number;
        status: string;
        game_at: string | null;
        contents?: GameResumeContent[];
    };
}

// ==========================================
// 2. EXISTING GAME FUNCTIONS
// ==========================================

// export async function generateWordsForGame(
//     game: string,
//     category: string,
//     childId: number,
// ): Promise<GeneratedGameContent[]> {
//     const params = new URLSearchParams({
//         game,
//         category,
//         child_id: String(childId),
//     });

//     const response = await fetch(
//         `${API_BASE_URL}/word-generated/?${params.toString()}`,
//     );

//     if (!response.ok) {
//         throw new Error(`API request failed: ${response.status}`);
//     }

//     return response.json();
// }

export async function getRefCategories(): Promise<RefCategory[]> {
    const response = await fetch(`${API_BASE_URL}/ref-categories/`);

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    return response.json();
}

export async function getRefGames(): Promise<RefGame[]> {
    const response = await fetch(`${API_BASE_URL}/ref-games/`);

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    return response.json();
}

// ==========================================
// 3. CONTINUE PRACTICE API FUNCTIONS
// ==========================================

// Get game sessions for a selected child
export async function getIncompleteGames(
    childId: number,
): Promise<IncompleteGame[]> {
    const response = await fetch(
        `${API_BASE_URL}/games/?child_id=${childId}`,
    );

    if (!response.ok) {
        throw new Error(
            `Failed to retrieve games: ${response.status}`,
        );
    }

    return response.json();
}

// Get details of one game session
export async function getGameResume(
    gameId: number,
): Promise<GameResume> {
    const response = await fetch(
        `${API_BASE_URL}/games/${gameId}/resume`,
    );

    if (!response.ok) {
        throw new Error(
            `Failed to retrieve game resume: ${response.status}`,
        );
    }

    return response.json();
}

// ==========================================
// 4. CATEGORY MAPPING
// ==========================================

// const categoryDetails: Record<
//     number,
//     { name: string; image: string }
// > = {
//     1: {
//         name: "Animals",
//         image: animalsImg,
//     },
//     2: {
//         name: "Fruits",
//         image: fruitsImg,
//     },
//     3: {
//         name: "Transportation",
//         image: transportationsImg,
//     },
//     4: {
//         name: "Activities",
//         image: activitiesImg,
//     },
// };

const categoryImages: Record<string, string> = {
    activities: new URL("../assets/activity/activities.png", import.meta.url).href,
    animals: new URL("../assets/activity/animals.png", import.meta.url).href,
    fruits: new URL("../assets/activity/fruits.png", import.meta.url).href,
    transportation: new URL("../assets/activity/transportation.png", import.meta.url).href,
    transportations: new URL("../assets/activity/transportation.png", import.meta.url).href,
};

const gameTypeByName: Record<string, ContinuePracticeItem["type"]> = {
    flashcard: "Tap & Speak",
    "mock flashcard": "Tap & Speak",
    "mock sentence": "Read-Out-Loud",
    reading: "Read-Out-Loud",
    "read-out-loud": "Read-Out-Loud",
};

// ==========================================
// 6. DATE HELPER
// ==========================================

function getGameDate(game: IncompleteGame): number {
    const dateValue = game.game_at || game.created_at;

    if (!dateValue) {
        return 0;
    }

    const timestamp = new Date(dateValue).getTime();

    return Number.isNaN(timestamp) ? 0 : timestamp;
}

// ==========================================
// 7. GET CONTINUE PRACTICE ACTIVITIES
// ==========================================

export async function getContinuePractice(
    childId: number,
): Promise<ContinuePracticeItem[]> {

    console.log("==================================");
    console.log("CONTINUE PRACTICE");
    console.log("Selected Child ID:", childId);
    console.log("==================================");

    // STEP 1: Get game sessions belonging to selected child
    const games = await getIncompleteGames(childId);
    const [categories, refGames] = await Promise.all([
        getRefCategories(),
        getRefGames(),
    ]);

    console.log("All game sessions from API:", games);

    // STEP 2: Keep incomplete sessions only
    const incompleteGames = games.filter(
        (game) =>
            game.progress_status?.toLowerCase() === "incomplete",
    );

    console.log(
        "Incomplete game sessions:",
        incompleteGames,
    );

    // STEP 3: Remove duplicate game sessions
    const uniqueGames = Array.from(
        new Map(
            incompleteGames.map((game) => [
                game.game_id,
                game,
            ]),
        ).values(),
    );

    console.log("Unique incomplete sessions:", uniqueGames);

    // STEP 4: Sort latest sessions first
    const latestGames = uniqueGames
        .sort((a, b) => getGameDate(b) - getGameDate(a))
        .slice(0, 4);

    console.log("Latest 4 incomplete sessions:", latestGames);

    // STEP 5: Retrieve resume details for each session
    const activities = await Promise.all(
        latestGames.map(
            async (game): Promise<ContinuePracticeItem | null> => {

                const category = categories.find(
                    (item) => item.id === game.ref_category_id,
                );
                const gameInfo = refGames.find(
                    (item) => item.id === game.ref_game_id,
                );
                const categoryName = category?.name?.trim();
                const gameName = gameInfo?.name?.trim();
                const type = gameName
                    ? gameTypeByName[gameName.toLowerCase()]
                    : undefined;

                // Skip unknown category or game
                if (!category || !categoryName || !gameInfo || !gameName || !type) {
                    console.warn(
                        "Unknown game or category:",
                        game,
                    );

                    return null;
                }

                try {
                    const resumeData = await getGameResume(
                        game.game_id,
                    );

                    console.log(
                        `Resume data for Game ${game.game_id}:`,
                        resumeData,
                    );

                    // STEP 6: Check game progress status
                    const progressStatus =
                        resumeData.progress?.status?.toLowerCase();

                    // Do not show completed sessions
                    if (progressStatus !== "incomplete") {
                        console.log(
                            `Game ${game.game_id} is not incomplete. Skipping.`,
                        );

                        return null;
                    }

                    // STEP 7: Get game contents / game_content_ids
                    const contents =
                        resumeData.progress?.contents ?? [];
                    const remainingIds =
                        resumeData.game_content_ids ?? [];

                    // Count completed contents
                    const completedContents = contents.filter(
                        (content) =>
                            content.status?.toLowerCase() === "completed",
                    ).length;
                    const totalCards =
                        contents.length > 0 ? contents.length : remainingIds.length;

                    console.log(`Game ${game.game_id} progress:`, {
                        completed: completedContents,
                        total: totalCards,
                    });

                    // STEP 8: Prepare frontend activity
                    return {
                        id: String(game.game_id),
                        categoryId: category.id,
                        categoryName,
                        gameId: game.game_id,
                        refGameId: game.ref_game_id,
                        gameName,
                        type,
                        image:
                            categoryImages[categoryName.toLowerCase()] ?? "",
                        currentCard: completedContents,
                        totalCards,
                        status: "in_progress",
                        lastPlayedAt:
                            resumeData.progress?.game_at ||
                            game.game_at ||
                            game.created_at ||
                            "",
                    };

                } catch (error) {
                    console.error(
                        `Unable to load game ${game.game_id}:`,
                        error,
                    );

                    return null;
                }
            },
        ),
    );

    // STEP 9: Remove failed or invalid sessions
    const finalActivities = activities.filter(
        (activity): activity is ContinuePracticeItem =>
            activity !== null,
    );

    console.log("==================================");
    console.log("FINAL CONTINUE PRACTICE ACTIVITIES");
    console.table(
        finalActivities.map((activity) => ({
            gameId: activity.gameId,
            category: activity.categoryName,
            type: activity.type,
            progress: `${activity.currentCard}/${activity.totalCards}`,
            lastPlayedAt: activity.lastPlayedAt,
        })),
    );
    console.log("Total cards:", finalActivities.length);
    console.log("==================================");

    return finalActivities;
}
