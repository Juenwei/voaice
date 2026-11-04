import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Info,
  Mic,
  Plus,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";

import {
  createChild,
  updateChild,
  type CreateChildInput,
} from "@/src/services/childService";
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

interface SneakPeekModalProps {
  child: Child | null;
  onClose: () => void;
  onSelectAndPlay: (child: Child) => void;
}

const SneakPeekModal = ({
  child,
  onClose,
  onSelectAndPlay,
}: SneakPeekModalProps) => {
  if (!child) {
    return null;
  }

  const [latestStatsKey] = Object.keys(child.weeklyStats);
  const stats = latestStatsKey ? child.weeklyStats[latestStatsKey] : null;

  return (
    <Dialog open={Boolean(child)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg overflow-hidden rounded-3xl p-0">
        {/* Header Banner */}
        <div className="relative bg-gradient-to-r from-[#0EB4C9] to-[#0A9DB0] p-6 text-white">
          <div className="flex items-center gap-4">
            <Avatar className="size-16 rounded-2xl bg-white text-3xl shadow-md ring-2 ring-white/50">
              {child.img?.startsWith("http") ? (
                <AvatarImage
                  src={child.img}
                  alt={child.name}
                  className="rounded-2xl"
                />
              ) : null}
              <AvatarFallback className="rounded-2xl bg-[#E0F7FA] text-3xl">
                {child.img && !child.img.startsWith("http")
                  ? child.img
                  : "🧒"}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-extrabold text-white">
                  {child.name}
                </h2>
                <Badge
                  variant="secondary"
                  className="bg-white/20 text-xs font-semibold text-white"
                >
                  {child.ageShort}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-white/90">{child.level}</p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6">
          {/* Target Phonemes */}
          <div>
            <Label className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
              Target Sounds
            </Label>
            <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-5">
              {child.targetSounds.map((sound) => (
                <Badge
                  key={sound}
                  variant="outline"
                  className="border-[#0EB4C9]/30 bg-[#EFFBFC] px-3 py-1 text-xs font-bold text-[#0EB4C9] dark:bg-[#0EB4C9]/10"
                >
                  {sound}
                </Badge>
              ))}
            </div>
          </div>

          {/* Activity Teaser Card */}
          <Card size="sm" className="border-border bg-muted/30 p-4 shadow-none">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
                Current Activity
              </span>
              <Badge variant="outline" className="text-xs font-semibold">
                Card {child.currentActivity.currentCard} of{" "}
                {child.currentActivity.totalCards}
              </Badge>
            </div>
            <p className="text-foreground mt-1 text-sm font-bold">
              {child.currentActivity.title}
            </p>
            <p className="text-muted-foreground text-xs">
              {child.currentActivity.targetSound}
            </p>
          </Card>

          {/* Therapist Note */}
          {child.therapistNote ? (
            <Card
              size="sm"
              className="border-amber-200 bg-amber-50/80 p-4 shadow-none dark:border-amber-900/50 dark:bg-amber-950/30"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200">
                <Info className="size-4 text-amber-600 dark:text-amber-400" />
                <span>Speech Specialist Note ({child.therapistName})</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-amber-900/90 italic dark:text-amber-200/90">
                &ldquo;{child.therapistNote}&rdquo;
              </p>
            </Card>
          ) : null}

          {/* Weekly Accuracy Stats */}
          {stats ? (
            <div className="border-border bg-card grid grid-cols-3 gap-3 rounded-2xl border p-3 text-center shadow-xs">
              <div className="p-2">
                <p className="text-primary text-xl font-extrabold">
                  {stats.accuracy}%
                </p>
                <p className="text-muted-foreground text-[10px] font-medium">
                  Accuracy
                </p>
              </div>
              <div className="border-border border-x p-2">
                <p className="text-xl font-extrabold text-amber-500">
                  {stats.minutes}m
                </p>
                <p className="text-muted-foreground text-[10px] font-medium">
                  Practice
                </p>
              </div>
              <div className="p-2">
                <p className="text-xl font-extrabold text-emerald-600">
                  {stats.sessions}
                </p>
                <p className="text-muted-foreground text-[10px] font-medium">
                  Sessions
                </p>
              </div>
            </div>
          ) : null}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="h-10 flex-1 rounded-full border-[#0EB4C9] text-xs font-semibold text-[#0EB4C9] hover:bg-[#EFFBFC]"
              onClick={onClose}
            >
              Close
            </Button>
            <Button
              className="flex-1 rounded-full text-xs font-bold shadow-md"
              onClick={() => onSelectAndPlay(child)}
            >
              <span>Practice as {child.name}</span>
              <ArrowRight />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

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

  const handleSubmit = async (event: React.FormEvent) => {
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
      <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl p-5 sm:p-6">
        <DialogHeader className="space-y-2">
          <div className="text-primary dark:bg-primary/20 mx-auto flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#E0F7FA]">
            <UserPlus className="size-6" />
          </div>
          <DialogTitle className="text-foreground text-center text-xl font-extrabold">
            Add Child Profile
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-center text-xs">
            Create a personalized learning journey for your little speaker.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* Avatar selector */}
          <div>
            <Label className="text-foreground text-xs font-bold">
              Choose Profile Character
            </Label>
            <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-5">
              {AVATAR_OPTIONS.map((avatar) => (
                <button
                  key={avatar}
                  type="button"
                  onClick={() => setSelectedAvatar(avatar)}
                  className={`flex size-11 w-full items-center justify-center rounded-2xl text-xl transition-all ${
                    selectedAvatar === avatar
                      ? "bg-primary text-primary-foreground ring-primary scale-110 shadow-md ring-2"
                      : "bg-muted text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {avatar}
                </button>
              ))}
            </div>
          </div>

          {/* Child name */}
          <div className="space-y-1.5">
            <Label htmlFor="child-first-name" className="text-foreground text-xs font-bold">
              Child's Name
            </Label>
            <Input
              id="child-first-name"
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g. Emma or Lucas"
              className="h-10 rounded-xl"
            />
          </div>

          {/* Gender */}
          <div className="space-y-1.5">
            <Label htmlFor="child-gender" className="text-foreground text-xs font-bold">
              Gender
            </Label>
            <select
              id="child-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              required
              className="border-input bg-background h-10 w-full rounded-xl border px-3 text-sm"
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
            </select>
          </div>

          {/* Date of birth */}
          <div className="space-y-1.5">
            <Label htmlFor="child-dob" className="text-foreground text-xs font-bold">
              Date of Birth
            </Label>
            <Input
              id="child-dob"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              max={today}
              required
              className="h-10 rounded-xl"
            />
            {dob && (
              <p className="text-muted-foreground text-xs">
                Age: {calculateAge(dob)} years old
              </p>
            )}
          </div>

          {/* First-time assessment option */}
          <Card
            size="sm"
            className="dark:border-primary/30 dark:bg-primary/10 border-[#0EB4C9]/30 bg-[#EFFBFC] p-3.5 shadow-none"
          >
            <div className="flex items-start gap-3">
              <Checkbox
                id="assessment-checkbox"
                checked={withAssessment}
                onCheckedChange={(checked) =>
                  setWithAssessment(Boolean(checked))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <Label
                  htmlFor="assessment-checkbox"
                  className="block cursor-pointer text-xs font-bold leading-5 text-foreground"
                >
                  🌟 First-Time Speech Assessment
                  <span className="text-primary ml-1 font-semibold">
                    (Recommended)
                  </span>
                </Label>
                <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                  A fun 2-minute voice check to identify custom sound targets
                  before playtime.
                </p>
              </div>
            </div>
          </Card>

          {/* Submit buttons */}
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 flex-1 rounded-full text-xs font-semibold"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="flex-1 rounded-full text-xs font-bold shadow-md"
            >
              {isSaving
                ? "Saving..."
                : withAssessment
                  ? "Save & Start Assessment"
                  : "Save Profile"}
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
          /* Results View */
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
          /* Assessment Step View */
          <div className="space-y-5">
            {/* Step progress pills */}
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

            {/* Target Word Card */}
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

            {/* Microphone button */}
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

            {/* Navigation buttons */}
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

  const [previewChild, setPreviewChild] = useState<Child | null>(null);
  const [isAddChildOpen, setIsAddChildOpen] = useState(
    searchParams.get("action") === "add"
  );
  const [assessmentChild, setAssessmentChild] = useState<Child | null>(null);

  // Select the active child through the shared context.
  const handleSelectChild = (child: Child) => {
    setSelectedChild(child);
    toast.success(`Switched active profile to ${child.name}!`);
    navigate("/dashboard");
  };

  // Create a child in the backend, then refresh the shared child list.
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
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create child profile."
      );
      throw error;
    }
  };

  // Persist assessment results to the child profile.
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
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save assessment results."
      );
    }
  };

  return (
    <main className="bg-teal-50 mx-auto flex min-h-full w-full max-w-6xl flex-col gap-8 px-6 py-8 md:px-10 lg:py-10">
      {/* Top Welcome Section */}
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/10 text-primary gap-1.5 px-3 py-1 text-xs font-bold"
          >
            <Sparkles className="size-3.5" />
            <span>Multi-Child Profile Management</span>
          </Badge>
          <div className="text-slate-700 mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Who is practicing today?
          </div>
          <p className="text-slate-500 mt-1.5 max-w-xl text-sm leading-relaxed">
            Choose your child&apos;s speech buddy profile to resume personalized
            phonics adventures, review progress, or add a new learner.
          </p>
        </div>

        <Button
          onClick={() => setIsAddChildOpen(true)}
          className="rounded-full px-6 py-3 text-sm font-bold shadow-md hover:shadow-lg"
        >
          <Plus className="mr-1.5 size-4" />
          <span>Add New Child</span>
        </Button>
      </section>

      {/* Profiles Grid */}
      {isLoadingChildren ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          Loading child profiles...
        </p>
      ) : error ? (
        <div className="rounded-3xl border border-red-200 bg-white p-8 text-center">
          <p className="font-semibold text-red-600">
            Unable to load child profiles.
          </p>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <Button
            className="mt-4 rounded-full"
            onClick={() => void refreshChildren()}
          >
            Try Again
          </Button>
        </div>
      ) : (
      <section className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {children.length === 0 && (
          <div className="col-span-full rounded-3xl border border-dashed border-[#B8E9EC] bg-white/70 px-6 py-10 text-center">
            <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-[#E0F7FA] text-3xl">
              🧒
            </div>
            <h3 className="text-foreground text-base font-bold">
              No child profiles yet
            </h3>
            <p className="text-muted-foreground mt-1 text-sm">
              Add your child's profile to start their voAIce journey.
            </p>
          </div>
        )}
        {children.map((child) => {
          const isActive = child.id === activeChildId;
          return (
            <Card
              key={child.id}
              className={`relative flex h-[280px] min-h-[280px] flex-col justify-between self-start overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                isActive
                  ? "border-primary ring-primary/20 ring-2"
                  : "border-border hover:border-primary/40"
              }`}
            >
              {/* Active Badge */}
              {isActive ? (
                <Badge
                  variant="outline"
                  className="border-primary/40 bg-primary/10 text-primary absolute top-4 right-4 px-2.5 py-0.5 text-[11px] font-bold"
                >
                  Active Profile ✓
                </Badge>
              ) : null}

              <CardHeader className="pb-3 pt-6">
                {/* Avatar and Basic Info */}
                <div className="flex min-w-0 items-center gap-4 pr-2">
                  <Avatar className="bg-[#E0F7FA] ring-border size-20 shrink-0 rounded-2xl text-3xl shadow-sm ring-1">
                    {child.img?.startsWith("http") ? (
                      <AvatarImage
                        src={child.img}
                        alt={child.name}
                        className="rounded-2xl"
                      />
                    ) : null}
                    <AvatarFallback className="bg-[#E0F7FA] rounded-2xl text-3xl">
                      {child.img && !child.img.startsWith("http")
                        ? child.img
                        : "🧒"}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-foreground truncate text-xl font-extrabold">
                      {child.name}
                    </CardTitle>
                    <CardDescription className="text-muted-foreground text-xs font-semibold">
                      {child.ageTag || "Age not available"}
                    </CardDescription>
                    <div className="mt-2 flex items-center gap-1.5">
                      <Badge
                        variant="secondary"
                        className="bg-[#FFF8E8] text-[11px] font-bold text-[#A96800] dark:bg-amber-950/40 dark:text-amber-300"
                      >
                        🔥 {child.streakDays}d Streak
                      </Badge>
                      <Badge
                        variant="secondary"
                        className="text-primary dark:bg-primary/20 bg-[#EFFBFC] text-[11px] font-bold"
                      >
                        ⭐ {child.starsEarned}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>

              {/* Action Buttons */}
              <CardFooter className="mt-auto flex shrink-0 items-center gap-2 border-t border-border px-4 py-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-full text-xs font-semibold"
                  onClick={() => setPreviewChild(child)}
                >
                  <Info className="mr-1 size-3.5" />
                  <span>Sneak Peek</span>
                </Button>

                <Button
                  size="sm"
                  variant={isActive ? "default" : "secondary"}
                  className={`h-9 flex-1 rounded-full text-xs font-bold shadow-sm ${
                    isActive
                      ? "bg-[#0EB4C9] text-white hover:bg-[#099DAC]"
                      : "bg-[#F59E0B] text-white hover:bg-[#E99508]"
                  }`}
                  onClick={() => handleSelectChild(child)}
                >
                  <span>Select & Play</span>
                  <ArrowRight className="ml-1 size-3.5" />
                </Button>
              </CardFooter>
            </Card>
          );
        })}

        {/* Add Child Card */}
        <Card
          onClick={() => setIsAddChildOpen(true)}
          className="group border-border bg-card/60 hover:border-primary hover:bg-primary/5 flex h-[280px] min-h-[280px] cursor-pointer flex-col items-center justify-center gap-4 self-start rounded-3xl border-2 border-dashed p-6 text-center transition-all duration-300"
        >
          <div className="bg-muted text-muted-foreground group-hover:bg-primary group-hover:text-primary-foreground flex size-16 items-center justify-center rounded-full shadow-sm transition-colors duration-300">
            <Plus className="size-8" />
          </div>
          <div>
            <h3 className="text-foreground group-hover:text-primary text-lg font-bold">
              Add Another Child
            </h3>
            <p className="text-muted-foreground mt-1 max-w-[200px] text-xs">
              Set up a personalized voice profile & assessment in 2 minutes.
            </p>
          </div>
        </Card>
      </section>
      )}

      {/* Sneak Peek Modal */}
      <SneakPeekModal
        child={previewChild}
        onClose={() => setPreviewChild(null)}
        onSelectAndPlay={(child) => {
          setPreviewChild(null);
          handleSelectChild(child);
        }}
      />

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
