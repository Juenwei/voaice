
import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";

import {
    Check,
    Settings,
    Users,
    LogOut,
    UserRound,
} from "lucide-react";

import { menus } from "@/src/data/menu.ts";
import { useAuth } from "@/src/context/AuthContext";
import { useChild } from "@/src/context/ChildContext";

import voaiceLogo from "@/src/assets/voAIce-logo.png";
import type { Child } from "@/src/data/mock-data";

// ==========================================
// DEFAULT CHILD AVATAR
// ==========================================

const getDefaultAvatar = (
    gender: string | null | undefined
) => {
    if (gender?.toLowerCase() === "male") return "👦";
    if (gender?.toLowerCase() === "female") return "👧";

    return "🧒";
};

// ==========================================
// CHILD AVATAR COMPONENT
// ==========================================

interface ChildAvatarProps {
    child: Child;
    size?: "small" | "large";
}

function ChildAvatar({
    child,
    size = "small",
}: ChildAvatarProps) {
    const avatarSource = child.avatarUrl || child.img || "";

    const [imageError, setImageError] = useState(false);

    useEffect(() => {
        setImageError(false);
    }, [child.id, avatarSource]);

    const isValidImage =
        Boolean(avatarSource) &&
        (
            avatarSource.startsWith("http://") ||
            avatarSource.startsWith("https://") ||
            avatarSource.startsWith("/") ||
            avatarSource.startsWith("data:image/")
        );

    const sizeClass =
        size === "small"
            ? "h-8 w-8 text-lg"
            : "h-10 w-10 text-xl";

    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E8F5FA] ${sizeClass}`}
        >
            {isValidImage && !imageError ? (
                <img
                    src={avatarSource}
                    alt={`${child.name}'s avatar`}
                    className="h-full w-full object-cover"
                    onError={() => setImageError(true)}
                />
            ) : (
                getDefaultAvatar(child.gender)
            )}
        </div>
    );
}

// ==========================================
// MAIN TOPBAR
// ==========================================

export default function Topbar() {
    const { isAuthenticated, signOut } = useAuth();

    const { pathname } = useLocation();

    const {
        children,
        selectedChild,
        setSelectedChild,
        loading,
        error,
    } = useChild();

    const handleSignOut = () => {
        signOut();
    };

    return (
        <header className="relative z-50 w-full border-b border-[#E4F1EE] bg-[#F2FCFA]">

            <div className="flex min-h-[64px] w-full items-center justify-between gap-3 px-2 py-1.5 sm:px-3 lg:px-1.5">

                {/* LOGO */}

                <Link
                    to="/"
                    className="flex shrink-0 items-center"
                >
                    <img
                        src={voaiceLogo}
                        alt="voAIce Speech Buddy"
                        className="h-10 w-auto object-contain"
                    />
                </Link>

                {/* DESKTOP NAVIGATION */}

                <NavigationMenu className="hidden flex-1 justify-start sm:flex">

                    {menus.map((menu) => (
                        <NavigationMenuList
                            key={menu.id}
                            className="flex items-center gap-1"
                        >

                            {menu.items.map((item) => {

                                const shouldDisplay =
                                    (!item.requiresAuth || isAuthenticated) &&
                                    (
                                        isAuthenticated
                                            ? item.id !== "login"
                                            : true
                                    );

                                if (!shouldDisplay) return null;

                                // Child dropdown is displayed separately
                                if (item.items?.length) return null;

                                const isActive =
                                    pathname === item.href ||
                                    (
                                        item.href !== "/" &&
                                        item.href !== undefined &&
                                        pathname.startsWith(item.href)
                                    );

                                return (
                                    <NavigationMenuItem key={item.id}>

                                        <NavigationMenuLink
                                            active={isActive}
                                            render={
                                                <Link
                                                    to={item.href ?? "/"}
                                                    className={`flex items-center rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                                                        isActive
                                                            ? "bg-[#F6A000] text-white shadow-sm hover:bg-[#E99500]"
                                                            : "text-[#079DB1] hover:bg-[#DFF5F2] hover:text-[#087E90]"
                                                    }`}
                                                >
                                                    {item.label}
                                                </Link>
                                            }
                                        />

                                    </NavigationMenuItem>
                                );
                            })}

                        </NavigationMenuList>
                    ))}

                </NavigationMenu>

                {/* CHILD SELECTOR */}

                {isAuthenticated && (
                    <NavigationMenu className="relative z-50 ml-auto">

                        <NavigationMenuList>

                            <NavigationMenuItem>

                                <NavigationMenuTrigger
                                    className="group flex h-auto items-center gap-2 rounded-full border border-[#E1EFEC] bg-white px-2.5 py-1.5 shadow-sm transition-all hover:border-[#B8E6DF] hover:bg-white data-[state=open]:bg-white sm:gap-2.5 sm:px-3"
                                >

                                    {/* Selected Child Avatar */}

                                    {selectedChild ? (
                                        <ChildAvatar
                                            child={selectedChild}
                                            size="small"
                                        />
                                    ) : (
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F5FA]">
                                            🧒
                                        </div>
                                    )}

                                    {/* Selected Child Details */}

                                    <div className="hidden min-w-0 text-left sm:block">

                                        <p className="max-w-[130px] truncate text-xs font-semibold text-[#18334B]">
                                            {loading
                                                ? "Loading..."
                                                : selectedChild?.name ?? "Select Child"}
                                        </p>

                                        <p className="text-[10px] text-slate-500">
                                            {selectedChild
                                                ? `Selected child · ${selectedChild.ageShort}`
                                                : "Child profile"}
                                        </p>

                                    </div>

                                    {/* NavigationMenuTrigger already provides an arrow */}

                                </NavigationMenuTrigger>

                                {/* DROPDOWN */}

                                <NavigationMenuContent>

                                    <div className="w-[270px] overflow-hidden rounded-2xl bg-white p-2.5 shadow-lg sm:w-[280px]">

                                        {/* Dropdown Heading */}

                                        <div className="flex items-center justify-between px-2 pb-2 pt-1">

                                            <div>
                                                <h3 className="text-sm font-bold text-[#18334B]">
                                                    Switch Child
                                                </h3>

                                                <p className="mt-0.5 text-[11px] text-slate-500">
                                                    Select a child profile
                                                </p>
                                            </div>

                                            <span className="rounded-full bg-[#E9F8F5] px-2 py-1 text-[10px] font-semibold text-[#079B8E]">
                                                {children.length} profiles
                                            </span>

                                        </div>

                                        {/* CHILD LIST */}

                                        <div className="flex flex-col gap-1">

                                            {loading && (
                                                <p className="px-3 py-4 text-center text-xs text-slate-500">
                                                    Loading child profiles...
                                                </p>
                                            )}

                                            {error && (
                                                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                                                    {error}
                                                </p>
                                            )}

                                            {!loading &&
                                                !error &&
                                                children.length === 0 && (
                                                    <div className="px-3 py-4 text-center">
                                                        <UserRound className="mx-auto mb-2 h-6 w-6 text-slate-300" />

                                                        <p className="text-xs font-medium text-slate-600">
                                                            No child profiles yet
                                                        </p>

                                                        <p className="mt-1 text-[10px] text-slate-400">
                                                            Add a child profile to get started.
                                                        </p>
                                                    </div>
                                                )}

                                            {!loading &&
                                                !error &&
                                                children.map((child) => {

                                                    const isSelected =
                                                        selectedChild?.id === child.id;

                                                    return (
                                                        <button
                                                            key={child.id}
                                                            type="button"
                                                            onClick={() =>
                                                                setSelectedChild(child)
                                                            }
                                                            aria-pressed={isSelected}
                                                            className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition-all duration-150 ${
                                                                isSelected
                                                                    ? "border-[#8BDDD5] bg-[#EFFBFA]"
                                                                    : "border-transparent bg-white hover:border-slate-100 hover:bg-slate-50"
                                                            }`}
                                                        >

                                                            {/* Avatar */}

                                                            <ChildAvatar
                                                                child={child}
                                                                size="large"
                                                            />

                                                            {/* Child Details */}

                                                            <div className="min-w-0 flex-1">

                                                                <p className={`truncate text-sm font-semibold ${
                                                                    isSelected
                                                                        ? "text-[#087E90]"
                                                                        : "text-[#263C50]"
                                                                }`}>
                                                                    {child.name}
                                                                </p>

                                                                <p className="mt-0.5 text-[11px] text-slate-500">
                                                                    {child.ageTag}
                                                                </p>

                                                            </div>

                                                            {/* Selected Check */}

                                                            {isSelected && (
                                                                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0CA99B] text-white">
                                                                    <Check className="h-3 w-3" />
                                                                </div>
                                                            )}

                                                        </button>
                                                    );
                                                })}

                                        </div>

                                        {/* PARENT ACCOUNT SECTION */}

                                        <div className="my-2.5 border-t border-slate-100" />

                                        <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Parent Account
                                        </p>

                                        <div className="flex flex-col gap-0.5">

                                            <Link
                                                to="/profiles"
                                                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-[#EFFBFA] hover:text-[#079DB1]"
                                            >
                                                <Users className="h-4 w-4" />
                                                Manage Profiles
                                            </Link>

                                            <Link
                                                to="/settings"
                                                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-[#EFFBFA] hover:text-[#079DB1]"
                                            >
                                                <Settings className="h-4 w-4" />
                                                Settings
                                            </Link>

                                            <button
                                                type="button"
                                                onClick={handleSignOut}
                                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#E46C72] transition hover:bg-red-50"
                                            >
                                                <LogOut className="h-4 w-4" />
                                                Sign Out
                                            </button>

                                        </div>

                                    </div>

                                </NavigationMenuContent>

                            </NavigationMenuItem>

                        </NavigationMenuList>

                    </NavigationMenu>
                )}

                {/* MOBILE NAVIGATION */}

                <div className="flex items-center gap-2 sm:hidden">

                    <NavigationMenu>

                        <NavigationMenuList>

                            <NavigationMenuItem>

                                <NavigationMenuTrigger className="rounded-full bg-white p-2 text-[#079DB1]">
                                    <span className="sr-only">
                                        Open navigation
                                    </span>

                                    <span className="text-base">
                                        ☰
                                    </span>
                                </NavigationMenuTrigger>

                                <NavigationMenuContent>

                                    <div className="flex w-[210px] flex-col gap-1 rounded-xl bg-white p-2">

                                        {menus.flatMap((menu) => menu.items)
                                            .filter((item) =>
                                                !item.items?.length &&
                                                (!item.requiresAuth || isAuthenticated) &&
                                                (
                                                    isAuthenticated
                                                        ? item.id !== "login"
                                                        : true
                                                )
                                            )
                                            .map((item) => (

                                                <Link
                                                    key={item.id}
                                                    to={item.href ?? "/"}
                                                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                                                        pathname === item.href
                                                            ? "bg-[#F6A000] text-white"
                                                            : "text-[#079DB1] hover:bg-[#EFFBFA]"
                                                    }`}
                                                >
                                                    {item.label}
                                                </Link>

                                            ))}

                                    </div>

                                </NavigationMenuContent>

                            </NavigationMenuItem>

                        </NavigationMenuList>

                    </NavigationMenu>

                </div>

            </div>

        </header>
    );
}
