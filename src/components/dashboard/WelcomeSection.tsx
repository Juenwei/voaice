import React from "react";

interface WelcomeSectionProps {
    parentName: string;
}

const WelcomeSection: React.FC<WelcomeSectionProps> = ({ parentName }) => {
    return (
        <section className="relative card-name bg-orange-200">
            <div className="relative z-10 flex w-full flex-col">
                <div className="group flex flex-wrap items-center gap-2">
                    <div className=" text-3xl leading-tight font-extrabold tracking-[-0.02em]">
                        Hi, {parentName}! 👋
                    </div>
                </div>

                <p className="mt-1 text-sm font-medium max-md:text-[13px] max-[480px]:text-xs">
                    Here’s a quick look at your child’s speech practice.
                </p>
            </div>
        </section>
    );
};

export default WelcomeSection;
