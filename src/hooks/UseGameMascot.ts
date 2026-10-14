import { useEffect, useRef, useState } from "react";

type MascotPose = "default" | "good-job";
type MascotVariant = 0 | 1;

const DEFAULT_MESSAGES: [string, string] = ["You can do it!", "Give it a try!"];
const GOOD_JOB_MESSAGES: [string, string] = ["Good job!", "Well done!"];
const CELEBRATE_DELAY_MS = 1000;

export const useGameMascot = () => {
  const [pose, setPose] = useState<MascotPose>("default");
  const [variant, setVariant] = useState<MascotVariant>(0);
  const [message, setMessage] = useState(DEFAULT_MESSAGES[0]);
  const [isCelebrating, setIsCelebrating] = useState(false);

  const defaultVariantRef = useRef<MascotVariant>(0);
  const goodJobVariantRef = useRef<MascotVariant>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    },
    []
  );

  const celebrate = (onSettle: () => void) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    const goodJobVariant = goodJobVariantRef.current;
    goodJobVariantRef.current = goodJobVariant === 0 ? 1 : 0;

    setIsCelebrating(true);
    setPose("good-job");
    setVariant(goodJobVariant);
    setMessage(GOOD_JOB_MESSAGES[goodJobVariant]);

    timeoutRef.current = setTimeout(() => {
      const defaultVariant = defaultVariantRef.current;
      defaultVariantRef.current = defaultVariant === 0 ? 1 : 0;

      setIsCelebrating(false);
      setPose("default");
      setVariant(defaultVariant);
      setMessage(DEFAULT_MESSAGES[defaultVariant]);
      onSettle();
    }, CELEBRATE_DELAY_MS);
  };

  return { celebrate, isCelebrating, message, pose, variant };
};
