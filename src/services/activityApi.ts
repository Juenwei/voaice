// import { API_BASE_URL } from "@/src/services/api";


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

export interface IncompleteCategoryProgress {
    ref_category: {
        id: number;
    } | null;
    ref_game: {
        id: number;
    } | null;
    game: {
        id: number;
    } | null;
    game_content: {
        completed_count: number;
        total_count: number;
    } | null;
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

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function generateWordsForGame(
    gameId: number,
    categoryId: number,
    childId: number,
): Promise<GeneratedGameContent[]> {
    const params = new URLSearchParams({
        game_id: String(gameId),
        category_id: String(categoryId),
        child_id: String(childId),
    });
    const response = await fetch(
        `${API_BASE_URL}/word-generated/?${params.toString()}`,
    );

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    return response.json();
}

export async function getRefCategories(): Promise<RefCategory[]> {
    const response = await fetch(`${API_BASE_URL}/ref-categories/`);

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    return response.json();
}

export async function getIncompleteCategoryProgress(
    childId: number,
): Promise<IncompleteCategoryProgress[]> {
    if (!Number.isSafeInteger(childId) || childId <= 0) {
        throw new Error("Invalid child ID.");
    }

    const params = new URLSearchParams({ child_id: String(childId) });
    const response = await fetch(
        `${API_BASE_URL}/games/progress/incomplete?${params.toString()}`,
    );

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