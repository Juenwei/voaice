import defaultPose1 from "@/src/assets/mascot/default-1.png";
import defaultPose2 from "@/src/assets/mascot/default-2.png";
import goodJobPose1 from "@/src/assets/mascot/good-job-1.png";
import goodJobPose2 from "@/src/assets/mascot/good-job-2.png";

export type MascotPose = "default" | "good-job";

export interface MascotState {
  message: string;
  pose: MascotPose;
  variant: 0 | 1;
}

const MASCOT_IMAGES = {
  default: [defaultPose1, defaultPose2],
  "good-job": [goodJobPose1, goodJobPose2],
} as const satisfies Record<MascotPose, readonly [string, string]>;

const GameMascot = ({ message, pose, variant }: MascotState) => {
  const image = MASCOT_IMAGES[pose][variant];

  return (
    <div className="absolute right-2 bottom-2 flex items-end gap-2 sm:right-3 sm:bottom-3">
      <div className="text-primary mb-8 max-w-[8rem] rounded-2xl rounded-br-sm bg-white px-3 py-1.5 text-xs font-bold shadow-md sm:mb-10 sm:max-w-[9rem] sm:text-sm">
        {message}
      </div>
      <div className="grid size-16 shrink-0 place-items-center rounded-2xl border-2 border-white bg-transparent shadow-lg sm:size-20">
        <img alt="" className="size-full object-contain" src={image} />
      </div>
    </div>
  );
};

export default GameMascot;
