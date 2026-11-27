import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import mascotWaving from "../assets/mascot/mascot2.png";
import profilesBanner from "../assets/profiles/profiles-banner.jpg";
import {
  createChild,
  updateChild,
  type CreateChildInput,
} from "../services/childService";
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Mic,
  Play,
  Plus,
  Sparkles,
  Star,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { useChild } from "../context/ChildContext";
import type { Child } from "../data/mock-data";

const AVATAR_OPTIONS = [
  "👧",
  "👦",
  "🧒",
  "🦊",
  "🐼",
  "🦁",
  "🐨",
  "🦄",
  "🐰",
  "🐯",
] as const;

const ASSESSMENT_STEPS = [
  {
    instruction: "Tap the microphone and say: 'Hello voAIce!'",
    targetWord: "Hello voAIce!",
    title: "Voice Warm-up",
  },
  {
    instruction: "Listen and repeat clearly: 'SUN' (Focus on /s/ sound)",
    targetWord: "SUN ☀️",
    title: "Sound Check 1 (/s/)",
  },
  {
    instruction: "Listen and repeat clearly: 'BALL' (Focus on /b/ sound)",
    targetWord: "BALL ⚽",
    title: "Sound Check 2 (/b/)",
  },
] as const;

const isImageUrl = (value: unknown): value is string => {
  if (typeof value !== "string" || !value.trim()) return false;
  const source = value.trim();
  return (
    source.startsWith("http://") ||
    source.startsWith("https://") ||
    source.startsWith("/") ||
    source.startsWith("data:image/")
  );
};

const AssessmentMicGraphic = () => (
  <svg
    viewBox="0 0 130 90"
    fill="none"
    className="pointer-events-none h-16 w-24 select-none sm:h-18 sm:w-28"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="cloudGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D7F3FD" />
        <stop offset="100%" stopColor="#A6E3FA" />
      </linearGradient>
      <linearGradient id="micHead" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#B89BFF" />
        <stop offset="55%" stopColor="#7C5DFA" />
        <stop offset="100%" stopColor="#5B3FE0" />
      </linearGradient>
      <linearGradient id="micStand" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#5C6CE6" />
        <stop offset="100%" stopColor="#3B49B8" />
      </linearGradient>
    </defs>

    {/* Soft Pastel Clouds */}
    <path
      d="M14 88 C14 75 26 67 39 70 C45 58 63 55 75 64 C84 53 105 56 111 69 C121 71 126 80 124 88 Z"
      fill="url(#cloudGrad)"
      opacity="0.95"
    />
    <circle cx="48" cy="76" r="14" fill="#E9F8FE" opacity="0.85" />
    <circle cx="88" cy="75" r="16" fill="#E9F8FE" opacity="0.8" />

    {/* Stand & Base */}
    <ellipse cx="74" cy="74" rx="13" ry="4.5" fill="url(#micStand)" />
    <rect x="71" y="55" width="6" height="19" rx="3" fill="url(#micStand)" />

    {/* Tilted 3D Microphone */}
    <g transform="translate(74 42) rotate(32)">
      <path
        d="M-13 -4 C-13 8 13 8 13 -4"
        stroke="#6370E8"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="-10" y="-27" width="20" height="26" rx="10" fill="url(#micHead)" />
      <rect x="-10" y="-13" width="20" height="3.5" fill="#4E35C9" opacity="0.45" />
      <ellipse cx="-3.5" cy="-19" rx="3" ry="6" fill="#FFFFFF" opacity="0.32" />
    </g>
  </svg>
);

interface AddChildModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveChild: (
    child: CreateChildInput,
    startAssessment: boolean
  ) => Promise<void>;
}

const AddChildModal = ({
  isOpen,
  onClose,
  onSaveChild,
}: AddChildModalProps) => {
  const [firstName, setFirstName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("Female");
  const [selectedAvatar, setSelectedAvatar] = useState("👧");
  const [withAssessment, setWithAssessment] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const calculateAge = (birthDate: string) => {
    const birth = new Date(`${birthDate}T00:00:00`);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();

    if (
      now.getMonth() < birth.getMonth() ||
      (now.getMonth() === birth.getMonth() &&
        now.getDate() < birth.getDate())
    ) {
      age--;
    }

    return age;
  };

  const resetForm = () => {
    setFirstName("");
    setDob("");
    setGender("Female");
    setSelectedAvatar("👧");
    setWithAssessment(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!firstName.trim()) {
      toast.error("Please enter your child's name");
      return;
    }

    if (!dob) {
      toast.error("Please select your child's date of birth");
      return;
    }

    const age = calculateAge(dob);
    if (age < 0 || age > 18) {
      toast.error("Please enter a valid date of birth");
      return;
    }

    const childData: CreateChildInput = {
      name: firstName.trim(),
      gender,
      avatar: selectedAvatar,
      dob,
      insight: "",
    };

    try {
      setIsSaving(true);
      await onSaveChild(childData, withAssessment);
      resetForm();
      onClose();
    } catch {
      // The parent component displays the API error.
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] gap-0 overflow-x-hidden overflow-y-auto rounded-[28px] border-2 border-[#16A7B5] bg-white p-0 shadow-2xl sm:max-w-[540px]"
      >
        {/* Top Sky Banner */}
        <div className="relative overflow-hidden bg-gradient-to-b from-[#BCEBFF] via-[#DCF5FF] to-white px-6 pt-6 pb-5 sm:px-7">
          {/* Decorative Clouds & Rolling Green Hill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-5 left-12 size-24 rounded-full bg-white/65 blur-[1px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-32 size-20 rounded-full bg-white/55"
          />
          <svg
            viewBox="0 0 260 65"
            className="pointer-events-none absolute right-0 bottom-0 h-14 w-56 sm:h-16 sm:w-64"
            aria-hidden="true"
          >
            <path
              d="M0 65 C35 45 75 40 115 52 C145 30 185 26 225 40 C240 28 252 28 260 32 L260 65 Z"
              fill="#6AD81F"
              opacity="0.9"
            />
            <path
              d="M40 65 C85 48 135 50 180 56 C210 46 240 46 260 52 L260 65 Z"
              fill="#8CEB33"
              opacity="0.85"
            />
          </svg>

          <DialogClose
            aria-label="Close dialog"
            className="absolute top-3.5 right-3.5 z-30 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white text-slate-700 shadow-md transition hover:bg-slate-100"
          >
            <X className="size-4 stroke-[2.5]" />
          </DialogClose>

          <div className="relative z-20 max-w-[66%]">
            <DialogTitle className="font-heading text-[24px] leading-tight font-extrabold tracking-tight sm:text-[27px]">
              <span className="text-[#0F1E4A]">Add Child </span>
              <span className="text-[#0CA4B2]">Profile</span>
            </DialogTitle>
            <DialogDescription className="mt-1.5 text-xs leading-snug font-medium text-slate-700 sm:text-[13px]">
              Create a personalized learning journey for your little speaker.
            </DialogDescription>
          </div>

          <img
            src={mascotWaving}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-5 -bottom-1 z-10 h-26 w-26 object-contain select-none sm:right-6 sm:h-30 sm:w-30"
          />
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="relative space-y-3.5 px-6 pt-2 pb-6 sm:px-7"
        >
          {/* Subtle Bottom Corner Grass Accents */}
          <svg
            viewBox="0 0 120 40"
            className="pointer-events-none absolute bottom-0 left-0 h-8 w-24 opacity-85"
            aria-hidden="true"
          >
            <path
              d="M0 10 C25 14 45 25 70 30 C92 34 108 37 120 40 L0 40 Z"
              fill="#86E82B"
            />
          </svg>
          <svg
            viewBox="0 0 120 40"
            className="pointer-events-none absolute right-0 bottom-0 h-8 w-24 opacity-85"
            aria-hidden="true"
          >
            <path
              d="M120 8 C92 14 68 24 44 30 C24 35 12 37 0 40 L120 40 Z"
              fill="#86E82B"
            />
          </svg>

          {/* Character Selector */}
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#DCF6F9] text-[#09A2B0]">
                <UserPlus className="size-3.5" />
              </span>
              <Label className="text-[13.5px] font-extrabold text-[#0F1E4A]">
                Choose Profile Character
              </Label>
            </div>
            <div className="mt-2.5 grid grid-cols-5 gap-2.5">
              {AVATAR_OPTIONS.map((avatar) => {
                const isSelected = selectedAvatar === avatar;
                return (
                  <button
                    key={avatar}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedAvatar(avatar)}
                    className={`relative flex h-12.5 w-full cursor-pointer items-center justify-center rounded-2xl text-2xl transition-all ${
                      isSelected
                        ? "border-2 border-[#0CA4B2] bg-[#D6F5F8] shadow-xs"
                        : "border border-transparent bg-[#F4F6F9] hover:bg-[#E9F7F9]"
                    }`}
                  >
                    <span>{avatar}</span>
                    {isSelected ? (
                      <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-[#0997A6] text-white shadow-xs">
                        <Check className="size-3 stroke-[3]" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Child's Name */}
          <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[150px_1fr] sm:gap-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#E6F7FA] text-[#0CA4B2]">
                <User className="size-3.5" />
              </span>
              <Label
                htmlFor="child-first-name"
                className="text-[13px] font-bold text-[#0F1E4A]"
              >
                Child&apos;s Name <span className="text-rose-500">*</span>
              </Label>
            </div>
            <Input
              id="child-first-name"
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g. Emma or Lucas"
              className="h-10 rounded-full border-slate-200 bg-white px-4 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:border-[#0CA4B2] focus-visible:ring-[#0CA4B2]/20"
            />
          </div>

          {/* Gender */}
          <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[150px_1fr] sm:gap-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#E6F7FA] text-[#0CA4B2]">
                <Users className="size-3.5" />
              </span>
              <Label
                htmlFor="child-gender"
                className="text-[13px] font-bold text-[#0F1E4A]"
              >
                Gender <span className="text-rose-500">*</span>
              </Label>
            </div>
            <div className="relative">
              <select
                id="child-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                required
                className="h-10 w-full appearance-none rounded-full border border-slate-200 bg-white pr-9 pl-4 text-sm text-slate-800 transition-colors focus:border-[#0CA4B2] focus:ring-2 focus:ring-[#0CA4B2]/20 focus:outline-none"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-slate-500" />
            </div>
          </div>

          {/* Date of Birth */}
          <div className="grid grid-cols-1 items-start gap-1.5 sm:grid-cols-[150px_1fr] sm:gap-3">
            <div className="flex items-center gap-2 sm:pt-1.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#E6F7FA] text-[#0CA4B2]">
                <CalendarDays className="size-3.5" />
              </span>
              <Label
                htmlFor="child-dob"
                className="text-[13px] font-bold text-[#0F1E4A]"
              >
                Date of Birth <span className="text-rose-500">*</span>
              </Label>
            </div>
            <div>
              <Input
                id="child-dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                max={today}
                required
                className="h-10 rounded-full border-slate-200 bg-white px-4 text-sm text-slate-800 focus-visible:border-[#0CA4B2] focus-visible:ring-[#0CA4B2]/20"
              />
              {dob ? (
                <p className="mt-1 pl-3 text-[11.5px] font-medium text-slate-500">
                  Age: {calculateAge(dob)} years old
                </p>
              ) : null}
            </div>
          </div>

          {/* First-Time Speech Assessment Card */}
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            <div className="relative z-10 flex items-start gap-3 pr-20 sm:pr-24">
              <Checkbox
                id="assessment-checkbox"
                checked={withAssessment}
                onCheckedChange={(checked) =>
                  setWithAssessment(Boolean(checked))
                }
                className="mt-0.5 size-5 shrink-0 cursor-pointer rounded-md data-checked:border-[#0997A6] data-checked:bg-[#0997A6]"
              />
              <div className="min-w-0 flex-1">
                <Label
                  htmlFor="assessment-checkbox"
                  className="block cursor-pointer text-[12.5px] leading-snug font-extrabold text-[#0F1E4A]"
                >
                  <Star className="mr-1 -mt-0.5 inline size-4 fill-[#FBBF24] text-[#F59E0B]" />
                  <span>First-Time Speech Assessment </span>
                  <span className="font-bold text-[#0997A6]">
                    (Recommended)
                  </span>
                </Label>
                <p className="mt-1 text-[11.5px] leading-snug text-slate-600">
                  A fun 2-minute voice check to identify custom sound targets
                  before playtime.
                </p>
              </div>
            </div>

            <div className="pointer-events-none absolute right-0 bottom-0">
              <AssessmentMicGraphic />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="relative z-10 flex gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              className="h-10.5 flex-1 cursor-pointer rounded-full border-2 border-[#0CA4B2] bg-white text-xs font-bold text-[#0997A6] hover:bg-[#EFFBFC] hover:text-[#077F8C] sm:text-sm"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="h-10.5 flex-1 cursor-pointer rounded-full bg-[#0997A6] text-xs font-bold text-white shadow-[0_6px_16px_rgba(9,151,166,0.28)] hover:bg-[#077F8C] sm:text-sm"
            >
              {isSaving ? (
                "Saving..."
              ) : withAssessment ? (
                <>
                  <Play className="mr-1 size-3.5" />
                  <span>Save &amp; Start Assessment</span>
                </>
              ) : (
                "Save Profile"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

interface FirstTimeAssessmentModalProps {
  child: Child | null;
  isOpen: boolean;
  onClose: () => void;
  onCompleteAssessment: (childId: string, assessedSounds: string[]) => void;
}

const getStepIndicatorClass = (stepIndex: number, currentStep: number) => {
  if (stepIndex === currentStep) {
    return "bg-primary";
  }
  if (stepIndex < currentStep) {
    return "bg-emerald-500";
  }
  return "bg-muted";
};

const getMicrophoneClass = (isRecording: boolean, hasRecorded: boolean) => {
  if (isRecording) {
    return "scale-110 bg-rose-500 ring-8 ring-rose-200 animate-pulse";
  }
  if (hasRecorded) {
    return "bg-emerald-500 ring-4 ring-emerald-200 hover:brightness-105";
  }
  return "bg-primary ring-4 ring-primary/20 hover:scale-105";
};

const getMicrophoneLabel = (isRecording: boolean, hasRecorded: boolean) => {
  if (isRecording) {
    return "Listening to voice...";
  }
  if (hasRecorded) {
    return "Great sound captured! ✓";
  }
  return "Tap to Speak";
};

const FirstTimeAssessmentModal = ({
  child,
  isOpen,
  onClose,
  onCompleteAssessment,
}: FirstTimeAssessmentModalProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  if (!child) {
    return null;
  }

  const stepData = ASSESSMENT_STEPS[currentStep];

  const recommendedSounds =
    child.ageShort.includes("2") || child.ageShort.includes("3")
      ? ["/b/", "/m/", "/p/"]
      : ["/s/", "/r/", "/ch/"];

  const handleToggleRecord = () => {
    if (isRecording) {
      setIsRecording(false);
      setHasRecorded(true);
      toast.success("Voice sample captured!");
    } else {
      setIsRecording(true);
      setHasRecorded(false);
      setTimeout(() => {
        setIsRecording(false);
        setHasRecorded(true);
        toast.success("Sound detected clearly! ✨");
      }, 2200);
    }
  };

  const handleNextStep = () => {
    if (currentStep < ASSESSMENT_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
      setHasRecorded(false);
      setIsRecording(false);
    } else {
      setIsFinished(true);
    }
  };

  const handleFinish = () => {
    onCompleteAssessment(child.id, recommendedSounds);
    onClose();
    setCurrentStep(0);
    setIsFinished(false);
    setHasRecorded(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-3xl p-6 text-center">
        {isFinished ? (
          <div className="space-y-5 py-2">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-md dark:bg-emerald-950/40 dark:text-emerald-400">
              <Award className="size-8" />
            </div>

            <div className="space-y-1">
              <h2 className="text-foreground text-2xl font-extrabold">
                Assessment Complete! 🎉
              </h2>
              <p className="text-muted-foreground text-xs">
                We tailored {child.name}&apos;s starting milestones and practice
                drills.
              </p>
            </div>

            <Card
              size="sm"
              className="space-y-2.5 p-4 text-left text-xs shadow-none"
            >
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  Initial Score
                </span>
                <span className="text-sm font-extrabold text-emerald-600">
                  88% Baseline
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  Starting Tier
                </span>
                <span className="text-foreground font-bold">{child.level}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  Focus Sounds
                </span>
                <span className="text-primary font-bold">
                  {recommendedSounds.join(", ")}
                </span>
              </div>
            </Card>

            <Button
              className="w-full rounded-full py-3 text-sm font-bold shadow-lg"
              onClick={handleFinish}
            >
              <span>Begin Playtime as {child.name}</span>
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-center gap-1.5">
              {ASSESSMENT_STEPS.map((step, idx) => (
                <div
                  key={step.title}
                  className={`h-1.5 flex-1 rounded-full transition-all ${getStepIndicatorClass(
                    idx,
                    currentStep
                  )}`}
                />
              ))}
            </div>

            <div>
              <Badge
                variant="secondary"
                className="gap-1 text-[11px] font-bold"
              >
                <Sparkles className="size-3" />
                <span>
                  Step {currentStep + 1} of {ASSESSMENT_STEPS.length}
                </span>
              </Badge>
              <h2 className="text-foreground mt-2 text-xl font-extrabold">
                {stepData?.title}
              </h2>
              <p className="text-muted-foreground mt-1 text-xs">
                {stepData?.instruction}
              </p>
            </div>

            <Card
              size="sm"
              className="border-primary/40 bg-primary/5 border-2 border-dashed p-6 shadow-none"
            >
              <p className="text-foreground text-3xl font-extrabold">
                {stepData?.targetWord}
              </p>
              <p className="text-primary mt-2 text-xs">
                voAIce is listening for clear syllable sound
              </p>
            </Card>

            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleToggleRecord}
                className={`flex size-20 items-center justify-center rounded-full text-white shadow-xl transition-all duration-300 ${getMicrophoneClass(
                  isRecording,
                  hasRecorded
                )}`}
              >
                {hasRecorded ? (
                  <CheckCircle2 className="size-8" />
                ) : (
                  <Mic className="size-8" />
                )}
              </button>
              <span className="text-muted-foreground text-xs font-semibold">
                {getMicrophoneLabel(isRecording, hasRecorded)}
              </span>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1 rounded-full text-xs font-semibold"
                onClick={onClose}
              >
                Skip for Now
              </Button>
              <Button
                disabled={!hasRecorded}
                className="flex-1 rounded-full text-xs font-bold shadow-md disabled:opacity-50"
                onClick={handleNextStep}
              >
                {currentStep === ASSESSMENT_STEPS.length - 1
                  ? "Finish Assessment"
                  : "Next Sound Check →"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

interface ChildProfileCardProps {
  child: Child;
  isActive: boolean;
  onSelect: (child: Child) => void;
}

const ChildProfileCard = ({
  child,
  isActive,
  onSelect,
}: ChildProfileCardProps) => {
  const hasCustomInsight =
    Boolean(child.therapistNote) &&
    child.therapistNote !== "No insight available yet.";

  const avatarSrc = [child.avatarUrl, child.img].find(isImageUrl)?.trim();
  const avatarFallback =
    (child.img && !isImageUrl(child.img) && child.img) ||
    (child.avatarUrl && !isImageUrl(child.avatarUrl) && child.avatarUrl) ||
    "🧒";

  return (
    <article
      className={`relative flex flex-col justify-between rounded-[22px] border bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(15,23,42,0.08)] shadow-[0_4px_18px_rgba(15,23,42,0.05)] ${
        isActive ? "border-[#8CE79A] ring-1 ring-[#8CE79A]/40" : "border-slate-100"
      }`}
    >
      {isActive ? (
        <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#D9F7DA] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
          <span className="size-1.5 rounded-full bg-[#22C55E]" />
          Active Profile
        </span>
      ) : null}

      <div>
        {/* Identity Header */}
        <div className="flex items-center gap-3.5">
          <Avatar className="size-16 shrink-0 rounded-full border border-[#D3EEF8] bg-[#E8F7FC] text-3xl shadow-2xs sm:size-17 sm:text-4xl">
            {avatarSrc ? (
              <AvatarImage
                src={avatarSrc}
                alt={child.name}
                className="rounded-full object-cover"
              />
            ) : null}
            <AvatarFallback className="rounded-full bg-[#E8F7FC] text-3xl sm:text-4xl">
              {avatarFallback}
            </AvatarFallback>
          </Avatar>

          <div className={`min-w-0 flex-1 ${isActive ? "pt-4 sm:pt-3" : ""}`}>
            <h3 className="truncate text-[17px] leading-tight font-extrabold text-[#0F1E4A] sm:text-[18px]">
              {child.name}
            </h3>
            <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <CalendarDays className="size-3.5 shrink-0 text-[#0F1E4A]/70" />
              <span>{child.ageTag || "Age not available"}</span>
            </div>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#FEF0C7] px-2.5 py-0.5 text-[11.5px] font-bold text-[#7A4B00]">
              <Star className="size-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              <span>{child.starsEarned} Stars</span>
            </div>
          </div>
        </div>

        <div className="my-3.5 h-px w-full bg-slate-100" />

        {/* AI Progress Insight */}
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#7B61FF] to-[#3B82F6] text-white shadow-2xs">
              <BarChart3 className="size-3.5" />
            </span>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <span className="text-[12.5px] font-extrabold text-[#0F1E4A]">
              AI Progress Insight
            </span>
          </div>
          <p className="mt-1.5 line-clamp-3 min-h-[50px] text-[11.5px] leading-[1.48] text-slate-600">
            {hasCustomInsight
              ? child.therapistNote
              : "Complete a practice session or baseline check to generate personalised AI speech insights."}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelect(child)}
        className="mt-4 flex h-10 w-full cursor-pointer items-center justify-center rounded-full bg-[#098290] text-[13px] font-bold text-white shadow-[0_4px_12px_rgba(9,130,144,0.25)] transition-all hover:bg-[#076D79] active:scale-[0.99]"
      >
        Select
      </button>
    </article>
  );
};

const Profile = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    children,
    selectedChild,
    setSelectedChild,
    refreshChildren,
    loading: isLoadingChildren,
    error,
  } = useChild();
  const { user } = useAuth();

  const activeChildId = selectedChild?.id ?? "";

  const [isAddChildOpen, setIsAddChildOpen] = useState(
    searchParams.get("action") === "add"
  );
  const [assessmentChild, setAssessmentChild] = useState<Child | null>(null);

  const handleSelectChild = (child: Child) => {
    setSelectedChild(child);
    toast.success(`Switched active profile to ${child.name}!`);
    navigate("/dashboard");
  };

  const handleSaveChild = async (
    childData: CreateChildInput,
    startAssessment: boolean
  ) => {
    try {
      const userId = user?.id;
      if (!userId) {
        throw new Error("You must be signed in to create a child profile.");
      }
      const newChild = await createChild(childData, userId);

      await refreshChildren();
      setSelectedChild(newChild);

      toast.success(`Added ${newChild.name}'s profile!`);

      if (startAssessment) {
        setAssessmentChild(newChild);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to create child profile."
      );
      throw err;
    }
  };

  const handleCompleteAssessment = async (
    childId: string,
    assessedSounds: string[]
  ) => {
    try {
      const userId = user?.id;
      if (!userId) {
        throw new Error("You must be signed in to save assessment results.");
      }

      const updatedChild = await updateChild(
        Number(childId),
        {
          target_sounds: assessedSounds,
          level: "Initial Articulation Assessed",
          insight: `Completed baseline phonics assessment with focus on ${assessedSounds.join(", ")}.`,
        },
        userId
      );

      await refreshChildren();
      setSelectedChild(updatedChild);
      toast.success("Assessment complete! Speech journey started 🎉");
      navigate("/dashboard");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to save assessment results."
      );
    }
  };

  const showHeaderAddButton = children.length > 0 && children.length % 3 === 0;
  const showDashedAddCard = !showHeaderAddButton;

  return (
    <main className="min-h-[calc(100svh-65px)] w-full bg-gradient-to-b from-[#E5F7FC] via-[#EEF9FC] to-[#F6FCFE] px-4 pb-6 pt-3 sm:px-6 lg:px-8 lg:pb-8 lg:pt-4 2xl:px-10">
      <div className="flex w-full min-w-0 flex-col gap-5">
        {/* Top Illustrated Banner */}
        <section
          aria-label="Manage Your Child's Profiles"
          className="relative isolate flex min-h-[160px] w-full items-center overflow-hidden rounded-[24px] border border-sky-100 bg-cover bg-[center_right] bg-no-repeat shadow-[0_8px_28px_rgba(14,116,144,0.12)] sm:min-h-[185px] md:min-h-[210px]"
          style={{
            backgroundImage: `url(${profilesBanner})`,
          }}
        >
          <img
            src={profilesBanner}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#E6F8FE]/95 via-[#E6F8FE]/75 via-45% to-transparent"
          />

          <div className="relative z-10 w-full px-6 py-5 sm:w-[62%] sm:px-9 md:w-[55%]">
            <h1 className="m-0 text-[24px] leading-[1.15] font-extrabold tracking-tight sm:text-[32px] lg:text-[36px]">
              <span className="text-[#0F1E4A]">Manage Your Child&apos;s </span>
              <span className="text-[#F05A1E]">Profiles</span>
            </h1>
            <p className="mt-2 max-w-[430px] text-xs leading-relaxed font-medium text-slate-700 sm:text-[13.5px]">
              Choose a child&apos;s profile to start a practice session, view
              their progress, or manage their learning details.
            </p>
          </div>
        </section>

        {/* Main Profiles Card */}
        <section className="rounded-[24px] border border-white/80 bg-white/95 p-5 shadow-[0_12px_36px_rgba(15,23,42,0.06)] sm:p-7">
          {/* Section Header */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="size-6 shrink-0 text-[#0CA4B2]" />
              <h2 className="m-0 text-[19px] font-extrabold tracking-tight text-[#0F1E4A] sm:text-[22px]">
                Who is Practising Today?
              </h2>
            </div>

            {showHeaderAddButton ? (
              <button
                type="button"
                onClick={() => setIsAddChildOpen(true)}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-gradient-to-b from-[#FF9829] to-[#F46B0A] px-5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(244,107,10,0.3)] transition-all hover:brightness-105 active:scale-[0.99] sm:text-[13px]"
              >
                <span className="flex size-5 items-center justify-center rounded-full bg-white text-[#F46B0A]">
                  <Plus className="size-3.5 stroke-[3]" />
                </span>
                <span>Add Child Profile</span>
              </button>
            ) : null}
          </div>

          {/* Grid States */}
          {isLoadingChildren ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Loading child profiles...
            </p>
          ) : error ? (
            <div className="rounded-3xl border border-rose-200 bg-rose-50/40 p-8 text-center">
              <p className="font-semibold text-rose-600">
                Unable to load child profiles.
              </p>
              <p className="mt-2 text-sm text-slate-500">{error}</p>
              <Button
                className="mt-4 rounded-full bg-[#098290] hover:bg-[#076D79]"
                onClick={() => void refreshChildren()}
              >
                Try Again
              </Button>
            </div>
          ) : (
            <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {children.map((child) => (
                <ChildProfileCard
                  key={child.id}
                  child={child}
                  isActive={child.id === activeChildId}
                  onSelect={handleSelectChild}
                />
              ))}

              {showDashedAddCard ? (
                <button
                  type="button"
                  onClick={() => setIsAddChildOpen(true)}
                  className="group flex min-h-[255px] cursor-pointer flex-col items-center justify-center rounded-[22px] border-2 border-dashed border-[#4BA8B8]/70 bg-white p-6 text-center transition-all hover:border-[#09A2B0] hover:bg-[#F3FCFD]"
                >
                  <div className="flex size-16 items-center justify-center rounded-full bg-[#DCF6F9] text-[#09A2B0] transition-transform group-hover:scale-105">
                    <Plus className="size-8 stroke-[2.5]" />
                  </div>
                  <h3 className="mt-4 text-[18px] font-extrabold text-[#0F1E4A]">
                    {children.length === 0
                      ? "Add Child Profile"
                      : "Add Another Child"}
                  </h3>
                  <p className="mt-1.5 max-w-[220px] text-xs leading-relaxed text-slate-600">
                    Create a new child profile to personalise their practice and
                    track progress.
                  </p>
                </button>
              ) : null}
            </div>
          )}
        </section>
      </div>

      {/* Add Child Modal */}
      <AddChildModal
        isOpen={isAddChildOpen}
        onClose={() => setIsAddChildOpen(false)}
        onSaveChild={handleSaveChild}
      />

      {/* First-Time Assessment Modal */}
      <FirstTimeAssessmentModal
        child={assessmentChild}
        isOpen={Boolean(assessmentChild)}
        onClose={() => setAssessmentChild(null)}
        onCompleteAssessment={handleCompleteAssessment}
      />
    </main>
  );
};

export default Profile;
