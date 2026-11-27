import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import loginBg from "@/src/assets/login/login-bg.jpg";
import loginCats from "@/src/assets/login/login-cats.png";
import { useAuth } from "@/src/context/AuthContext";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bot,
  Eye,
  EyeOff,
  FileText,
  Gamepad2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

const FEATURES = [
  {
    description: "Monitor your child's learning and improvement.",
    icon: BarChart3,
    title: "Track Progress",
  },
  {
    description: "Activities based on your child's level.",
    icon: Gamepad2,
    title: "Personalised Practice",
  },
  {
    description: "Understand pronunciation patterns.",
    icon: FileText,
    title: "SODA Analysis",
  },
] as const;

const ShieldLockIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    <rect x="9" y="11" width="6" height="5" rx="1" />
    <path d="M10.2 11V9.5a1.8 1.8 0 0 1 3.6 0V11" />
  </svg>
);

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
  <div className="my-auto space-y-5 py-6 text-center">
    <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#DCF5F7] text-[#09A2B0] ring-4 ring-[#DCF5F7]/70">
      {image ? (
        <img
          src={image}
          alt={name}
          className="size-16 rounded-full object-cover"
        />
      ) : (
        <Bot className="size-8" />
      )}
    </div>

    <div className="space-y-1">
      <h1 className="m-0 text-2xl font-extrabold tracking-tight text-[#0D1B42]">
        Welcome back, {name}!
      </h1>
      <p className="text-xs text-slate-500 sm:text-sm">
        Signed in as{" "}
        <span className="font-semibold text-slate-700">{email}</span>
      </p>
    </div>

    <div className="flex flex-col gap-2.5 pt-2">
      <Button
        type="button"
        size="lg"
        className="h-11 w-full rounded-full bg-[#09A2B0] text-sm font-bold text-white shadow-[0_6px_16px_rgba(9,162,176,0.28)] transition-all hover:bg-[#078C98] active:scale-[0.99]"
        onClick={() => onNavigate(callbackURL)}
      >
        <span>Go to Dashboard</span>
        <ArrowRight className="ml-1.5 size-4" />
      </Button>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-10 w-full rounded-full border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-rose-600"
        onClick={onSignOut}
      >
        <LogOut className="mr-1.5 size-3.5" />
        <span>Sign Out of This Account</span>
      </Button>
    </div>
  </div>
);

interface AuthFormPanelProps {
  authError: string | null;
  authMode: "signin" | "signup";
  email: string;
  isSubmitting: boolean;
  name: string;
  onAuthModeChange: (mode: "signin" | "signup") => void;
  onEmailChange: (value: string) => void;
  onFillDemo: () => void;
  onNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  password: string;
}

const AuthFormPanel = ({
  authError,
  authMode,
  email,
  isSubmitting,
  name,
  onAuthModeChange,
  onEmailChange,
  onFillDemo,
  onNameChange,
  onPasswordChange,
  onSubmit,
  password,
}: AuthFormPanelProps) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-4 py-2">
      <div className="text-center">
        <h1 className="m-0 text-[24px] leading-tight font-extrabold tracking-tight text-[#0D1B42] sm:text-[26px]">
          Parent Account
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-[13px]">
          {authMode === "signup"
            ? "Create an account to start your child's speech journey."
            : "Sign in to manage your child's learning activities and insights."}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center justify-center gap-1 rounded-full bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => onAuthModeChange("signin")}
          className={`flex-1 rounded-full py-1.5 text-xs font-bold transition-all ${
            authMode === "signin"
              ? "bg-white text-[#09A2B0] shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => onAuthModeChange("signup")}
          className={`flex-1 rounded-full py-1.5 text-xs font-bold transition-all ${
            authMode === "signup"
              ? "bg-white text-[#09A2B0] shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Create Account
        </button>
      </div>

      {authError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-rose-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
          <div className="flex-1 text-xs leading-tight">
            <p className="font-semibold">Notice</p>
            <p className="mt-0.5">{authError}</p>
          </div>
        </div>
      ) : null}

      {/* Email / Password Form */}
      <form onSubmit={onSubmit} className="space-y-3">
        {authMode === "signup" && (
          <div className="space-y-1 text-left">
            <Label
              htmlFor="auth-name"
              className="text-xs font-bold text-slate-700"
            >
              Full Name
            </Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="auth-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Parent Name"
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                className="h-9.5 rounded-xl border-slate-200 pl-10 pr-3 text-xs"
              />
            </div>
          </div>
        )}

        <div className="space-y-1 text-left">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="auth-email"
              className="text-xs font-bold text-slate-700"
            >
              Email Address
            </Label>
            {authMode === "signin" && (
              <button
                type="button"
                onClick={onFillDemo}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#09A2B0] hover:underline"
              >
                <Sparkles className="size-3" />
                <span>Fill demo</span>
              </button>
            )}
          </div>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              placeholder="parent@example.com"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="h-9.5 rounded-xl border-slate-200 pl-10 pr-3 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1 text-left">
          <Label
            htmlFor="auth-password"
            className="text-xs font-bold text-slate-700"
          >
            Password
          </Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete={
                authMode === "signup" ? "new-password" : "current-password"
              }
              placeholder="••••••••"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              className="h-9.5 rounded-xl border-slate-200 pl-10 pr-10 text-xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#09A2B0] text-xs font-bold text-white shadow-[0_4px_14px_rgba(9,162,176,0.28)] transition-all hover:bg-[#078C98] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>
                {authMode === "signup"
                  ? "Creating Account..."
                  : "Signing In..."}
              </span>
            </>
          ) : (
            <span>
              {authMode === "signup" ? "Create Account" : "Sign In"}
            </span>
          )}
        </button>
      </form>
    </div>
  );
};

const getInitialErrorMessage = (rawError: string | null): string | null => {
  if (!rawError) {
    return null;
  }
  return "An authentication error occurred. Please try signing in again.";
};

const Login = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    isAuthenticated,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    user,
  } = useAuth();
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const rawError = searchParams.get("error");
  const callbackURL = searchParams.get("redirectTo") ?? "/dashboard";
  const authError = customError ?? getInitialErrorMessage(rawError);

  const handleFillDemo = () => {
    setEmail("demo@example.com");
    setPassword("DemoPassword123!");
    setName("Demo Parent");
    setCustomError(null);
  };

  const handleAuthModeChange = (mode: "signin" | "signup") => {
    setAuthMode(mode);
    setCustomError(null);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setCustomError(null);

    try {
      if (authMode === "signup") {
        await signUpWithEmail(email, password, name || "Parent User");
        toast.success("Account created successfully!");
      } else {
        await signInWithEmail(email, password);
        toast.success("Signed in successfully!");
      }
      navigate(callbackURL, { replace: true });
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Authentication failed. Please check your credentials.";
      setCustomError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success("Signed out successfully");
    } catch {
      toast.error("Failed to sign out. Please try again.");
    }
  };

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Full-viewport Sky & Hills Background */}
      <img
        src={loginBg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-center select-none"
      />

      {/* Split Card */}
      <div className="relative z-10 grid w-full max-w-[980px] overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_-15px_rgba(10,58,82,0.24)] md:grid-cols-12">
        {/* Left Column: Teal Showcase Panel */}
        <section
          aria-label="About voAIce Speech Buddy"
          className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#12BAC4] via-[#09A3B0] to-[#058896] px-6 pt-6 pb-0 text-white sm:px-7 sm:pt-6 md:col-span-6"
        >
          {/* Decorative Soft Teal Clouds / Hills */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -bottom-16 size-64 rounded-full bg-[#047A87]/35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-24 -bottom-20 size-52 rounded-full bg-[#047A87]/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-10 size-56 rounded-full bg-[#1AD0DA]/20"
          />

          {/* Top Hero Copy */}
          <div className="relative z-20">
            <h2 className="m-0 text-[24px] leading-[1.15] font-extrabold tracking-tight text-white sm:text-[28px]">
              Support Your Child&apos;s
            </h2>
            <div className="mt-1.5 inline-flex items-center rounded-full bg-[#FFE234] px-4 py-0.5 text-[22px] leading-tight font-extrabold tracking-tight text-[#0C3C4C] shadow-sm sm:text-[25px]">
              Speech Journey
            </div>
            <p className="mt-2.5 max-w-[335px] text-[12.5px] leading-[1.45] font-medium text-white/95 sm:text-[13px]">
              Create an account to track progress, access personalised practice,
              and get AI-powered speech insights.
            </p>
          </div>

          {/* Bottom Showcase: Feature Pills + Cats Illustration */}
          <div className="relative mt-4 flex flex-1 flex-col justify-end sm:min-h-[300px]">
            <div className="relative z-20 ml-auto w-full space-y-2 sm:mb-16 sm:w-[53%]">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="flex items-center gap-2.5 rounded-2xl bg-white px-3 py-2 shadow-[0_8px_20px_rgba(4,78,88,0.16)]"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#DCF5F7] text-[#089BA8]">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11.5px] leading-tight font-extrabold text-[#0D1B42]">
                      {title}
                    </div>
                    <p className="mt-0.5 text-[10px] leading-[1.28] text-slate-600">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <img
              src={loginCats}
              alt="Parent and child cats learning together on voAIce Speech Buddy"
              className="pointer-events-none mx-auto mt-3 w-[76%] max-w-[270px] select-none sm:absolute sm:bottom-0 sm:-left-3 sm:z-10 sm:mt-0 sm:w-[62%] sm:max-w-[295px]"
            />
          </div>
        </section>

        {/* Right Column: Parent Account Card */}
        <section
          aria-label="Sign in"
          className="flex flex-col justify-between bg-white px-6 py-5 sm:px-8 sm:py-6 md:col-span-6"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors hover:text-[#089BA8]"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Home</span>
            </Link>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CBEFF2] bg-[#ECFAFB] px-3 py-1 text-[11px] font-semibold text-[#0B6E7D]">
              <ShieldCheck className="size-3.5 text-[#089BA8]" />
              <span>Secure &amp; Private</span>
            </div>
          </div>

          {/* Center Form or Signed-in View */}
          <div className="my-auto py-2">
            {isAuthenticated ? (
              <SignedInCard
                callbackURL={callbackURL}
                email={user?.email ?? "parent@example.com"}
                image={user?.image ?? null}
                name={user?.name ?? "Parent User"}
                onNavigate={(url) => navigate(url, { replace: true })}
                onSignOut={handleSignOut}
              />
            ) : (
              <AuthFormPanel
                authError={authError}
                authMode={authMode}
                email={email}
                isSubmitting={isSubmitting}
                name={name}
                onAuthModeChange={handleAuthModeChange}
                onEmailChange={setEmail}
                onFillDemo={handleFillDemo}
                onNameChange={setName}
                onPasswordChange={setPassword}
                onSubmit={handleEmailSubmit}
                password={password}
              />
            )}
          </div>

          {/* Bottom Privacy Banner */}
          <div className="flex items-center gap-3 rounded-2xl border border-[#D4F0F3] bg-[#EAF8FA] px-3.5 py-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#CFF0F4] text-[#089BA8]">
              <ShieldLockIcon className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[12.5px] font-extrabold text-[#0B2D48]">
                Your Child&apos;s Privacy Matters
              </div>
              <p className="mt-0.5 text-[11px] leading-[1.35] text-slate-600">
                Your information and practice records are kept private, secure,
                and used only to support your child&apos;s learning.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Login;
