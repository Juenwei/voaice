import { Badge } from "@/components/ui/badge";
import { Flame, Headphones } from "lucide-react";

const HeaderActivity = () => (
    <>
        <div className="relative card-name bg-white flex flex-wrap justify-between text-slate-700">
            {/* Left side section */}
            <div className="flex items-center gap-2">
                {/* Image */}
                <div className="relative grid size-10 shrink-0 place-items-center rounded-[1.35rem] bg-primary text-slate-700 shadow-lg shadow-primary/20 sm:size-12">
                    <span className="text-3xl" aria-hidden="true">
                        🧒
                    </span>
                </div>

                {/* Header main */}
                <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                        <Badge variant="streak" className="gap-0.5">
                            <Flame className="size-3.5 fill-current" />
                            4 Days
                        </Badge>
                    </div>
                    <div className="text-3xl font-bold tracking-tight sm:text-lg">
                        Hi Aisyah! Ready to play?
                    </div>
                </div>
            </div>

            {/* Right side section */}
            <div className="flex items-center gap-3 px-2 py-2 sm:self-end">
                <div className="bg-primary/10 grid size-10 place-items-center rounded-xl text-primary">
                    <Headphones className="size-5" />
                </div>
                <div>
                    <p className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">
                        Target Session
                    </p>
                    <p className="text-base font-bold text-slate-800">
                        12 mins
                    </p>
                </div>
            </div>
        </div>
    </>
);

export default HeaderActivity;
