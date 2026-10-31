import { useState } from "react";
import { useNavigate } from "react-router";

import ChildProfileSection from "../components/dashboard/ChildProfileSection";
import ContinuePractice from "../components/dashboard/ContinuePractice";
import WeeklySummary from "../components/dashboard/WeeklySummary";
import WelcomeSection from "../components/dashboard/WelcomeSection";
import { DATE_RANGES, INITIAL_CHILDREN } from "../data/mock-data";
import type { Child } from "../types";
import { Button } from "@/components/ui/button";

const DEFAULT_WEEKLY_STATS = {
    accuracy: 78,
    minutes: 48,
    sessions: 5,
    trendText: "↗ steady phoneme improvement",
};

interface DashboardProps {
    child: Child;
    parentName: string;
    onViewProfile: () => void;
    onContinuePractice: () => void;
}

export const Dashboard = ({
    child,
    parentName,
    onViewProfile,
    onContinuePractice,
}: DashboardProps) => {
    const navigate = useNavigate();
    const [selectedDateRange, setSelectedDateRange] = useState(DATE_RANGES[0]);

    const currentWeekStats =
        child.weeklyStats[selectedDateRange] ?? DEFAULT_WEEKLY_STATS;

    return (
        <div className="flex flex-col gap-8 text-slate-700">
            <WelcomeSection parentName={parentName} />

            {/* <Button
                onClick={() =>
                    navigate("/activity?categoryId=animals&gameId=flashcard")
                }
            >
                Flashcard - Animals
            </Button> */}

            {/* Child Section */}
            <div className="flex flex-col gap-4 px-7 py-5 bg-white rounded-3xl shadow-md">
                <ChildProfileSection child={child} onViewProfile={onViewProfile} />

                <WeeklySummary
                    onDateRangeChange={setSelectedDateRange}
                    selectedDateRange={selectedDateRange}
                    stats={currentWeekStats}
                />

                <hr className="pb-4 border-t-2 border-slate-200"/>

                <ContinuePractice
                    activity={child.currentActivity}
                    onContinuePractice={onContinuePractice}
                />


            </div>
        </div>
    );
};

const DashboardRoute = () => {
    const navigate = useNavigate();

    const [child] = INITIAL_CHILDREN;

    const handleViewProfile = () => {
        navigate("/profiles");
    };

    const handleContinuePractice = () => {
        navigate("/playtime");
    };

    return (
        <div className="p-8 bg-teal-50">
            <Dashboard
                child={child}
                onContinuePractice={handleContinuePractice}
                onViewProfile={handleViewProfile}
                parentName="Mia"
            />
        </div>
    );
};

export default DashboardRoute;
