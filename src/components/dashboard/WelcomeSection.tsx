
import React from "react";
import welcomeBackground from "../../assets/dashboard/welcome-background.png";

interface WelcomeSectionProps {
    parentName: string;
}

const WelcomeSection: React.FC<WelcomeSectionProps> = ({
    parentName,
}) => {
    return (
        <section
            aria-label="Welcome"
            className="relative isolate flex min-h-[180px] w-full
                items-center overflow-hidden rounded-[24px]
                shadow-sm sm:min-h-[200px] md:min-h-[220px]"
        >
            {/* Background illustration - preserve image proportions */}
            <img
                src={welcomeBackground}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                    objectPosition: "center 55%",
                }}
            />

            {/* Soft gradient behind text */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0"
                style={{
                    background:
                        "linear-gradient(90deg, rgba(228,247,255,0.94) 0%, rgba(228,247,255,0.78) 30%, rgba(228,247,255,0.35) 45%, transparent 62%)",
                }}
            />

            {/* Welcome content */}
            <div
                className="relative z-10 w-[65%] px-5 py-6
                    sm:w-[58%] sm:px-8 md:w-[55%]
                    md:px-10 lg:px-12"
            >
                <h1
                    style={{
                        fontFamily: "'DM Sans Variable', sans-serif",
                        fontSize: "clamp(36px, 3vw, 48px",
                        fontWeight: 900,
                        lineHeight: 1.2,
                        letterSpacing: "-1.1px",
                        color: "#242f4f",
                        margin: 0,
                    }}
                >
                    Welcome back, {parentName}!
                    <span
                        className="ml-2 inline-block"
                        role="img"
                        aria-label="waving hand"
                    >
                        👋
                    </span>
                </h1>

                <p
                    style={{
                        fontFamily: "'DM Sans Variable', sans-serif",
                        fontSize: "clamp(16px, 1.25vw, 18px)",
                        fontWeight: 550,
                        lineHeight: 1.5,
                        letterSpacing: "0",
                        color: "#4f78b1",
                        margin: "8px 0 0",
                        maxWidth: "460px",
                    }}
                >
                    Let’s support your child’s speech
                    and learning journey together.
                </p>
            </div>
        </section>
    );
};

export default WelcomeSection;
