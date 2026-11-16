import type { Child } from "../../data/mock-data";
import childProfileBg from "../../assets/dashboard/child-profile.png";
import {
  Star,
} from "lucide-react";


interface HeaderActivityProps {
    selectedChild: Child | null;
    loading: boolean;
    error: string | null;
    avatarSource: string;
    avatarKey: string;
    imageError: boolean;
    isValidImage: boolean;
    defaultAvatar: string;
    onImageError: () => void;
}

const HeaderActivity = ({
    selectedChild,
    loading,
    error,
    avatarSource,
    avatarKey,
    imageError,
    isValidImage,
    defaultAvatar,
    onImageError,
}: HeaderActivityProps) => {

    if (loading) {
        return (
            <div className="flex min-h-40 items-center justify-center">
                <p className="text-lg font-semibold text-blue-700">
                    Loading child profile...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex min-h-40 flex-col items-center justify-center gap-3">
                <p className="font-semibold text-red-600">
                    Unable to load child profile.
                </p>
                <p className="text-sm text-slate-600">{error}</p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="rounded-xl bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
                >
                    Try Again
                </button>
            </div>
        );
    }

    if (!selectedChild) {
        return (
            <div className="flex min-h-40 items-center justify-center">
                <p className="text-slate-600">
                    No child profile found. Please add a child profile first.
                </p>
            </div>
        );
    }

    
    return (
        <>
            <section
                className="relative isolate overflow-hidden rounded-[28px] border border-sky-100 bg-cover bg-[center_57%] bg-no-repeat px-4 py-2 shadow-sm sm:px-5 sm:py-3 lg:px-6 lg:py-3"
                style={{
                backgroundImage: `url(${childProfileBg})`,
                }}
            >
                <div className="relative flex min-w-0 flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
                    {/* Child Avatar */}
                    <div className="relative shrink-0">
                        <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-sky-200 bg-white shadow-sm sm:h-32 sm:w-32">

                        {isValidImage && !imageError ? (
                            <img
                            key={avatarKey}
                            src={avatarSource}
                            alt={`${selectedChild.name}'s profile`}
                            className="h-full w-full object-cover"
                            onError={onImageError}
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center bg-sky-50 text-6xl">
                            {defaultAvatar}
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
                            Ready to Play?
                        </h2>
                    </div>
                </div>

            </section>
        </>
    )
};

export default HeaderActivity;
