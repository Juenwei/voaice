import { Button } from "@/components/ui/button";
import { useAuth } from "@/src/context/AuthContext";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Gamepad2,
  Heart,
  Loader2,
  LogOut,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

export const meta = () => [
  { title: "Sign In | voAIce - Speech Buddy" },
  {
    content:
      "Sign in to access personalized speech therapy playtime, phonics exercises, and milestone tracking.",
    name: "description",
  },
];

const FEATURES = [
  {
    description: "Adaptive sound detection with playful real-time feedback.",
    icon: Volume2,
    title: "AI Speech Buddy",
  },
  {
    description: "Phonics and syllable adventures designed for children.",
    icon: Gamepad2,
    title: "Gamified Practice",
  },
  {
    description: "Weekly phoneme analytics and milestone progress for parents.",
    icon: CheckCircle2,
    title: "Parent Insights",
  },
] as const;

interface SignedInCardProps {
  callbackURL: string;
  email: string;
  image?: string | null;
  name: string;
  onNavigate: (url: string) => void;
  onSignOut: () => void;
}

const SignedInCard = ({
  callbackURL,
  name,
  email,
  image,
  onNavigate,
  onSignOut,
}: SignedInCardProps) => (
  <div className="space-y-4 text-center">
    <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#E0F7FA] text-[#0EB4C9] ring-4 ring-[#E0F7FA]/60 dark:bg-[#0EB4C9]/20 dark:ring-[#0EB4C9]/10">
      {image ? (
        <img
          src={image}
          alt={name}
          className="size-14 rounded-full object-cover"
        />
      ) : (
        <Bot className="size-7" />
      )}
    </div>

    <div className="space-y-0.5">
      <div className="text-slate-700 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl dark:text-white">
        Welcome back, {name}!
      </div>
      <div className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
        Signed in with Google as{" "}
        <span className="font-semibold text-gray-700 dark:text-gray-300">
          {email}
        </span>
      </div>
    </div>

    <div className="flex flex-col gap-2.5 pt-2">
      <Button
        size="lg"
        className="h-11 w-full bg-[#0EB4C9] text-sm font-semibold text-white shadow-md transition-transform hover:bg-[#0A9DB0] active:scale-[0.99]"
        onClick={() => onNavigate(callbackURL)}
      >
        <span>Go to Dashboard</span>
        <ArrowRight className="ml-1.5 size-4" />
      </Button>

      <Button
        variant="outline"
        size="lg"
        className="h-10 w-full border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-red-600 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        onClick={onSignOut}
      >
        <LogOut className="mr-1.5 size-3.5" />
        <span>Sign Out of This Account</span>
      </Button>
    </div>
  </div>
);

const GoogleMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M21.6 12.23c0-.7-.06-1.37-.19-2.02H12v3.82h5.39a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.9-1.75 2.97-4.33 2.97-7.32Z"
      fill="#4285F4"
    />
    <path
      d="M12 22c2.7 0 4.96-.9 6.61-2.44l-3.24-2.5c-.9.6-2.05.96-3.37.96-2.59 0-4.79-1.75-5.57-4.11H.79v2.64A10 10 0 0 0 12 22Z"
      fill="#34A853"
    />
    <path
      d="M6.43 19.92A6 6 0 0 1 6 17.2V14.5H2.86A9.9 9.9 0 0 0 2 12c0-1.62.39-3.15 1.08-4.5L6.43 10.5A5.98 5.98 0 0 1 6 12c0 .96.17 1.88.46 2.75l-.03.17Z"
      fill="#FBBC05"
    />
    <path
      d="M12 3.98c1.47 0 2.79.5 3.83 1.48l2.87-2.87C16.96.9 14.7 0 12 0A10 10 0 0 0 2.86 7.5L6.43 9.5A5.98 5.98 0 0 1 12 3.98Z"
      fill="#EA4335"
    />
  </svg>
);

interface SignInFormProps {
  authError: string | null;
  isSubmitting: boolean;
  onGoogleLogin: () => void;
}

const SignInForm = ({
  authError,
  isSubmitting,
  onGoogleLogin,
}: SignInFormProps) => (
  <div className="space-y-4">
    <div className="space-y-1 text-center md:text-left">
      <div className="text-slate-700 text-xl font-extrabold tracking-tight text-gray-900 sm:text-2xl dark:text-white">
        Welcome Back! 👋
      </div>
      <div className="text-xs text-gray-600 sm:text-sm dark:text-gray-400">
        Sign in to your parent account with Google to access child profiles,
        speech drills, and milestones.
      </div>
    </div>

    {authError ? (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
      >
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
        <div className="flex-1 text-xs leading-tight">
          <p className="font-semibold">Sign-in Notice</p>
          <p>{authError}</p>
        </div>
      </div>
    ) : null}

    <div className="space-y-2 pt-1">
      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={isSubmitting}
        onClick={onGoogleLogin}
        className="dark:hover:bg-gray-750 relative flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-800 shadow-sm transition-all duration-200 hover:border-[#0EB4C9] hover:bg-gray-50/80 hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:hover:border-[#0EB4C9]"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin text-[#0EB4C9]" />
            <span>Connecting to Google...</span>
          </>
        ) : (
          <>
            <GoogleMark className="size-4.5 shrink-0" />
            <span>Continue with Google</span>
          </>
        )}
      </Button>

      <p className="text-center text-[11px] text-gray-400 dark:text-gray-500">
        Fast & passwordless one-click authentication
      </p>
    </div>

    <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
      <div className="flex items-center gap-1.5 font-medium text-gray-700 dark:text-gray-300">
        <ShieldCheck className="size-3.5 text-[#0EB4C9]" />
        <span>Parental Privacy & COPPA Compliant</span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
        voAIce is designed strictly for parental oversight. Your child&apos;s
        audio and practice sessions remain private and protected.
      </p>
    </div>
  </div>
);

const getInitialErrorMessage = (rawError: string | null): string | null => {
  if (!rawError) {
    return null;
  }
  if (rawError.includes("access_denied")) {
    return "Google sign-in was canceled. Please try again.";
  }
  if (rawError.includes("OAuthCallbackError")) {
    return "Could not complete Google authentication. Please verify credentials.";
  }
  return "An authentication error occurred. Please try signing in again.";
};

const Login = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, signIn, signOut, user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const rawError = searchParams.get("error");
  const callbackURL = searchParams.get("redirectTo") ?? "/dashboard";
  const authError = customError ?? getInitialErrorMessage(rawError);

  const handleGoogleLogin = async () => {
    setIsSubmitting(true);
    setCustomError(null);

    try {
      signIn({
        email: "parent@example.com",
        image: null,
        name: "Parent User",
      });
      toast.success("Signed in successfully");
      navigate(callbackURL, { replace: true });
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to connect to Google SSO.";
      setCustomError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      signOut();
      toast.success("Signed out successfully");
    } catch {
      toast.error("Failed to sign out. Please try again.");
    }
  };

  const renderContent = () => {
    if (isAuthenticated) {
      return (
        <SignedInCard
          callbackURL={callbackURL}
          email={user?.email ?? "parent@example.com"}
          image={user?.image ?? null}
          name={user?.name ?? "Parent User"}
          onNavigate={(url) => navigate(url, { replace: true })}
          onSignOut={handleSignOut}
        />
      );
    }

    return (
      <SignInForm
        authError={authError}
        isSubmitting={isSubmitting}
        onGoogleLogin={handleGoogleLogin}
      />
    );
  };

  return (
    <main className="flex w-full items-center justify-center overflow-y-auto bg-radial-[at_top_right] from-[#E0F7FA]/70 via-[#F7FAFC] to-[#FFF9F0]/80 p-3 sm:p-5 md:p-6 lg:overflow-hidden dark:from-[#0F1E24] dark:via-[#131D22] dark:to-[#0B1519]">
      <div className="relative mx-auto grid w-full max-w-4xl overflow-hidden rounded-2xl border border-white/60 bg-white/85 shadow-xl backdrop-blur-xl md:grid-cols-12 lg:max-h-[92svh] dark:border-white/10 dark:bg-gray-900/85">
        {/* Left Column: Brand Showcase & Value Props */}
        <section
          aria-label="About voAIce Speech Buddy"
          className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0EB4C9] via-[#0A9DB0] to-[#088292] p-6 text-white md:col-span-6 lg:p-8"
        >
          {/* Ambient Glow */}
          <div className="pointer-events-none absolute -top-16 -left-16 size-48 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -right-16 -bottom-16 size-56 rounded-full bg-[#F59E0B]/20 blur-3xl" />

          {/* Top Brand Header */}
          <div className="relative z-10">
            {/* <Link
              to="/"
              className="inline-flex items-center gap-2.5 transition-opacity hover:opacity-90"
              aria-label="voAIce Home"
            >
              <div className="flex size-9 items-center justify-center rounded-xl bg-white text-lg font-bold text-[#0EB4C9] shadow-sm">
                <span>♪</span>
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight text-white">
                  voAIce
                </span>
                <span className="block text-[9px] font-bold tracking-widest text-[#E0F7FA]">
                  SPEECH BUDDY
                </span>
              </div>
            </Link> */}

            <div className="space-y-2">
              {/* <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white backdrop-blur-md">
                <Sparkles className="size-3 text-amber-300" />
                <span>Playful Speech Therapy for Kids</span>
              </div> */}
              <div className="text-xl leading-snug font-extrabold tracking-tight text-white sm:text-2xl">
                Every voice deserves to be heard and celebrated.
              </div>
              <div className="text-xs leading-relaxed text-white/90 sm:text-sm">
                Join families supporting early speech development through joyful
                vocal playtime, interactive phonics, and smart progress
                tracking.
              </div>
            </div>
          </div>

          {/* Feature List */}
          <div className="relative z-10 my-4 space-y-2.5">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="flex items-center gap-3 rounded-xl bg-white/10 p-2.5 backdrop-blur-sm transition-all hover:bg-white/15"
              >
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20 text-white">
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white">{title}</div>
                  <div className="truncate text-[11px] text-white/80">
                    {description}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Testimonial / Trust Badge */}
          <div className="relative z-10 rounded-xl border border-white/20 bg-black/10 p-3 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
              <Heart className="size-3 fill-current" />
              <span>Recommended by Parents & Speech Coaches</span>
            </div>
            <p className="mt-1 text-[11px] text-white/90 italic">
              &ldquo;With voAIce, daily practice feels like an exciting
              adventure!&rdquo;
            </p>
          </div>
        </section>

        {/* Right Column: Authentication Card */}
        <section
          aria-label="Sign in"
          className="flex flex-col justify-between p-6 sm:p-7 md:col-span-6 lg:p-8"
        >
          {/* Top navigation */}
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="text-xs font-medium text-gray-500 transition hover:text-[#0EB4C9] dark:text-gray-400"
            >
              ← Back to Home
            </Link>
            <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="size-3.5" />
              <span>Secure SSO</span>
            </div>
          </div>

          {/* Center Form Content */}
          <div className="my-auto py-4">{renderContent()}</div>

          {/* Footer note */}
          <footer className="pt-3 text-center text-[11px] text-gray-400 dark:text-gray-500">
            By signing in, you agree to voAIce&apos;s{" "}
            <span className="cursor-pointer text-[#0EB4C9] hover:underline">
              Terms of Service
            </span>{" "}
            and{" "}
            <span className="cursor-pointer text-[#0EB4C9] hover:underline">
              Privacy Policy
            </span>
            .
          </footer>
        </section>
      </div>
    </main>
  );
};

export default Login;
