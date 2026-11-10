import landingVertical from "@/src/assets/landing-vertical.png";
import landingHorizontal from "@/src/assets/landing-horizontal.png";
import { Link } from "react-router-dom";
import { useAuth } from "@/src/context/AuthContext";
import BackendConnection from "./BackendConnection";

export default function Home() {
    const { isAuthenticated } = useAuth();

    return(
        <main className="fixed inset-0 isolate h-dvh overflow-hidden">
            <div className="absolute inset-0 -z-10">
                <picture className="block h-full w-full">
                    <source media="(min-width: 1024px)" srcSet={landingHorizontal} />
                    <img
                        src={landingVertical}
                        alt="Homepage"
                        className="h-full w-full object-cover"
                    />
                </picture>
            </div>
            <div className="absolute inset-x-0 z-10 flex justify-center bottom-[7%] px-6 lg:inset-x-auto lg:right-[27%] lg:bottom-[25%]">

                {isAuthenticated ? (
                    <Link
                        className="inline-flex h-12 items-center justify-center rounded-full bg-secondary px-8 text-base font-semibold text-white shadow-lg transition-colors hover:bg-[#0da2b5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0eb4c9] focus-visible:ring-offset-2"
                        to="/dashboard"
                    >
                        Let's Play TEST
                    </Link>
                ) : (
                    <Link
                        className="inline-flex h-12 items-center justify-center rounded-full bg-secondary px-8 text-base font-semibold text-white shadow-lg transition-colors hover:bg-[#0da2b5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0eb4c9] focus-visible:ring-offset-2"
                        to="/login"
                    >
                        Login
                    </Link>
                )}
            </div>
            <div className="w-full flex justify-center absolute z-10 bottom-0 bg-teal-100/50 lowercase">
                <BackendConnection />
            </div>
        </main>
    )
}