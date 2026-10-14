import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { Link, useLocation } from "react-router-dom";
import { menus } from "@/src/data/menu.ts";
import { useAuth } from "@/src/context/AuthContext";
import voaiceLogo from "@/src/assets/voAIce-logo.png";
import { childList } from "@/src/data/child-list";

export default function Topbar() {
    const { isAuthenticated, signOut } = useAuth();
    const { pathname } = useLocation();

    const handleSignOut = () => {
        signOut();
    };

    return (
        <div className="flex flex-wrap py-2">
            <Link to="/" className="flex items-center">
                <img
                    src={voaiceLogo}
                    alt="voAIce Speech Buddy"
                    className="h-10 w-auto object-contain"
                />
            </Link>
            <NavigationMenu className="flex w-full max-w-full flex-wrap items-center justify-between">
                {menus.map((menu) => (
                    <NavigationMenuList 
                        key={menu.id} 
                        className={
                            menu.position === "left"
                            ? "flex-1 justify-start"
                            : "flex-none justify-end"
                        }
                    >
                        {menu.items.map((item) => (
                            // Display menu base on authentication status
                            (!item.requiresAuth || isAuthenticated) &&
                            (isAuthenticated
                                ? item.id !== "login"
                                : item.id === "login" || item.id !== "login")
                            && (
                            <NavigationMenuItem 
                                key={item.id}
                            >
                                {item.items?.length ? (
                                    <>
                                        <NavigationMenuTrigger>
                                            {/* {item.label} */}

                                            {/* As for now, only Profile menu has items */}
                                            <div className="flex flex-row gap-3 items-center hover:text-white">
                                                {/* Child Avatar */}
                                                <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-[#E8F5FA]">
                                                👧
                                                </div>

                                                {/* Child Name */}
                                                <div className="hidden text-left sm:block">
                                                <p className="text-xs font-semibold">
                                                    Aisyah, 5 yrs
                                                </p>
                                                </div>
                                            </div>
                                        </NavigationMenuTrigger>
                                        <NavigationMenuContent>
                                            <ul>
                                                {/* Login Button */}
                                                <div className="mb-3">
                                                    <Link
                                                        to="/login"
                                                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0EB4C9] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0A9DB0]"
                                                    >
                                                        {/* <LogIn className="size-3.5" /> */}
                                                        <span>Sign In with Google</span>
                                                    </Link>
                                                </div>

                                                <div className="text-slate-500 text-sm">Switch Child</div>
                                                {/* Add child list */}
                                                {childList.map((child) => (
                                                    <div
                                                        className="flex flex-row justify-between w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-gray-50"
                                                    >
                                                        <div className="flex flex-row items-center gap-3">
                                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-xl">
                                                                {child.icon}
                                                            </div>

                                                            <div>
                                                                <p className="font-semibold text-slate-700">{child.name}</p>
                                                                <p className="text-sm text-slate-500">
                                                                    {child.age} years old
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <span className="text-xl font-bold text-primary">✓</span>
                                                        </div>
                                                    </div>
                                                ))

                                                }

                                                <hr className="pt-3 border-slate-100" />
                                        
                                                {/* List of child menu's item */}
                                                {item.items.map((subItem) => (
                                                    <li key={subItem.id} className="py-1">
                                                        <NavigationMenuLink
                                                            active={pathname === (subItem.href ?? "/")}
                                                            render={
                                                                <Link
                                                                    to={
                                                                        subItem.href ??
                                                                        "/"
                                                                    }
                                                                >
                                                                    {subItem.label}
                                                                </Link>
                                                            }
                                                        />
                                                    </li>
                                                ))}

                                                <li
                                                    className="py-2 text-sm font-semibold rounded-full text-red-400 hover:bg-red-100 hover:text-red-500"
                                                    onClick={handleSignOut}
                                                    onKeyDown={(event) => {
                                                        if (event.key === "Enter" || event.key === " ") {
                                                            event.preventDefault();
                                                            handleSignOut();
                                                        }
                                                    }}
                                                    tabIndex={0}
                                                    role="button"
                                                >
                                                    <div className="px-3">
                                                        Sign Out
                                                    </div>
                                                </li>
                                            </ul>
                                        </NavigationMenuContent>
                                    </>
                                ) : (
                                    <NavigationMenuLink
                                        active={pathname === (item.href ?? "/")}
                                        render={
                                            <Link to={item.href ?? "/"}>
                                                {item.label}
                                            </Link>
                                        }
                                    />
                                )}
                            </NavigationMenuItem>
                            )
                        ))}
                    </NavigationMenuList>
                ))}
            </NavigationMenu>
        </div>
    );
}
