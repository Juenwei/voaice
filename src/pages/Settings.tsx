
import { useEffect, useState, type ReactNode } from "react";
import {
  UserRound,
  UsersRound,
  Pencil,
  Save,
  Plus,
  Trash2,
  X,
  Check,
  Mail,
  Calendar,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import settingsBanner from "../assets/mascot/images/settings-banner.jpg";

import { useAuth } from "../context/AuthContext";
import { useChild } from "../context/ChildContext";

import {
  createChild,
  updateChild,
  deleteChild,
  type CreateChildInput,
} from "../services/childService";

import type { Child } from "../data/mock-data";

// ---------------------------------------------
// TYPES
// ---------------------------------------------

type Gender = "female" | "male";

interface ParentProfile {
  gender: Gender;
}

interface ChildFormData {
  name: string;
  dateOfBirth: string;
  gender: Gender;
}

// ---------------------------------------------
// DEFAULT DATA
// ---------------------------------------------

const defaultParent: ParentProfile = {
  gender: "female",
};

const defaultChildForm: ChildFormData = {
  name: "",
  dateOfBirth: "",
  gender: "female",
};

// ---------------------------------------------
// HELPER FUNCTIONS
// ---------------------------------------------

const getAge = (dateOfBirth?: string): string => {
  if (!dateOfBirth) return "Age not available";

  const birthDate = new Date(`${dateOfBirth}T00:00:00`);

  if (Number.isNaN(birthDate.getTime())) {
    return "Age not available";
  }

  const today = new Date();

  if (birthDate > today) return "Age not available";

  let years = today.getFullYear() - birthDate.getFullYear();
  let months = today.getMonth() - birthDate.getMonth();

  if (today.getDate() < birthDate.getDate()) {
    months--;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  if (years === 0) {
    return `${months} month${months === 1 ? "" : "s"} old`;
  }

  if (months === 0) {
    return `${years} year${years === 1 ? "" : "s"} old`;
  }

  return `${years} year${years === 1 ? "" : "s"} ${months} month${months === 1 ? "" : "s"} old`;
};

const getParentAvatar = (gender: Gender): string => {
  return gender === "female" ? "👩" : "👨";
};

const getChildAvatar = (gender?: string): string => {
  if (gender?.toLowerCase() === "female") return "👧";
  if (gender?.toLowerCase() === "male") return "👦";
  return "🧒";
};

const getGenderValue = (gender: Gender): string => {
  return gender === "female" ? "Female" : "Male";
};

const getImageSource = (child: Child): string => {
  return child.avatarUrl || child.img || "";
};

const isValidImage = (source: string): boolean => {
  return (
    source.startsWith("http://") ||
    source.startsWith("https://") ||
    source.startsWith("/") ||
    source.startsWith("data:image/")
  );
};

// ---------------------------------------------
// REUSABLE COMPONENTS
// ---------------------------------------------

interface SectionHeadingProps {
  icon: ReactNode;
  title: string;
  description: string;
}

const SectionHeading = ({
  icon,
  title,
  description,
}: SectionHeadingProps) => (
  <div className="mb-6 flex items-start gap-3">
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
      {icon}
    </div>

    <div>
      <h2 className="text-lg font-bold text-gray-800">{title}</h2>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
    </div>
  </div>
);

// ---------------------------------------------
// INPUT FIELD
// ---------------------------------------------

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  max?: string;
}

const Field = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  max,
}: FieldProps) => (
  <div className="space-y-2">
    <label className="block text-sm font-semibold text-gray-700">
      {label}
      {required && <span className="ml-1 text-red-500">*</span>}
    </label>

    <input
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      required={required}
      max={max}
      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
    />
  </div>
);

// ---------------------------------------------
// GENDER SELECTOR
// ---------------------------------------------

interface GenderSelectorProps {
  value: Gender;
  onChange: (gender: Gender) => void;
  child?: boolean;
}

const GenderSelector = ({
  value,
  onChange,
  child = false,
}: GenderSelectorProps) => {
  const femaleAvatar = child ? "👧" : "👩";
  const maleAvatar = child ? "👦" : "👨";

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-gray-700">
        Gender
      </label>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onChange("female")}
          className={`flex items-center justify-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
            value === "female"
              ? "border-teal-500 bg-teal-50 text-teal-800"
              : "border-gray-200 bg-white text-gray-600 hover:border-teal-200"
          }`}
        >
          <span className="text-xl">{femaleAvatar}</span>
          <span className="flex-1 text-left">Female</span>

          {value === "female" && (
            <Check size={16} className="shrink-0 text-teal-700" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onChange("male")}
          className={`flex items-center justify-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
            value === "male"
              ? "border-teal-500 bg-teal-50 text-teal-800"
              : "border-gray-200 bg-white text-gray-600 hover:border-teal-200"
          }`}
        >
          <span className="text-xl">{maleAvatar}</span>
          <span className="flex-1 text-left">Male</span>

          {value === "male" && (
            <Check size={16} className="shrink-0 text-teal-700" />
          )}
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------
// SAVE BUTTON
// ---------------------------------------------

interface SaveButtonProps {
  onClick: () => void;
  children?: ReactNode;
  disabled?: boolean;
}

const SaveButton = ({
  onClick,
  children = "Save Changes",
  disabled = false,
}: SaveButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
  >
    <Save size={16} />
    {children}
  </button>
);

// ---------------------------------------------
// CHILD AVATAR
// ---------------------------------------------

interface ChildAvatarProps {
  child: Child;
}

const ChildAvatar = ({ child }: ChildAvatarProps) => {
  const avatarSource = getImageSource(child);

  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [child.id, avatarSource]);

  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 text-3xl">
      {isValidImage(avatarSource) && !imageError ? (
        <img
          src={avatarSource}
          alt={`${child.name}'s avatar`}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : avatarSource.trim() ? (
        // The database may store an emoji instead of an image URL.
        <span aria-label={`${child.name}'s avatar`} className="select-none">
          {avatarSource}
        </span>
      ) : (
        getChildAvatar(child.gender)
      )}
    </div>
  );
};

// ---------------------------------------------
// MAIN SETTINGS PAGE
// ---------------------------------------------

const Settings = () => {
  // Authentication
  const { user, isLoading: authLoading } = useAuth();

  // Shared child data from database through ChildContext
  const {
    children,
    selectedChild,
    setSelectedChild,
    refreshChildren,
    loading: childrenLoading,
    error: childrenError,
  } = useChild();

  // Parent settings
  const [parent, setParent] = useState<ParentProfile>(defaultParent);
  const [parentLoaded, setParentLoaded] = useState(false);

  // Child forms
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [showAddChild, setShowAddChild] = useState(false);

  const [newChild, setNewChild] =
    useState<ChildFormData>(defaultChildForm);

  const [editChild, setEditChild] =
    useState<ChildFormData>(defaultChildForm);

  // Loading states
  const [isSaving, setIsSaving] = useState(false);
  const [savingChildId, setSavingChildId] = useState<string | null>(null);
  const [deletingChildId, setDeletingChildId] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0];

  // ---------------------------------------------
  // LOAD PARENT GENDER
  // ---------------------------------------------

  useEffect(() => {
    try {
      const savedParent = localStorage.getItem("voaice-parent-profile");

      if (savedParent) {
        const parsed = JSON.parse(savedParent);

        setParent({
          gender: parsed.gender === "male" ? "male" : "female",
        });
      }
    } catch (error) {
      console.error("Unable to load parent settings:", error);
    } finally {
      setParentLoaded(true);
    }
  }, []);

  // ---------------------------------------------
  // SAVE PARENT SETTINGS
  // ---------------------------------------------

  const handleSaveParent = () => {
    try {
      localStorage.setItem(
        "voaice-parent-profile",
        JSON.stringify(parent)
      );

      toast.success("Parent settings saved successfully!");
    } catch (error) {
      console.error("Unable to save parent settings:", error);
      toast.error("Unable to save parent settings.");
    }
  };

  // ---------------------------------------------
  // ADD CHILD TO DATABASE
  // ---------------------------------------------

  const handleAddChild = async () => {
    if (!user?.id) {
      toast.error("Please sign in before adding a child profile.");
      return;
    }

    if (!newChild.name.trim() || !newChild.dateOfBirth) {
      toast.error("Please complete all required fields.");
      return;
    }

    try {
      setIsSaving(true);

      const childData: CreateChildInput = {
        name: newChild.name.trim(),
        gender: getGenderValue(newChild.gender),
        avatar: getChildAvatar(newChild.gender),
        dob: newChild.dateOfBirth,
        insight: "",
      };

      // Save child to backend database
      const createdChild = await createChild(childData, user.id);

      // Refresh shared child list from database
      await refreshChildren();

      // Set newly created child as active
      setSelectedChild(createdChild);

      toast.success(`Added ${createdChild.name}'s profile!`);

      setNewChild(defaultChildForm);
      setShowAddChild(false);
      setEditingChildId(null);
    } catch (error) {
      console.error("Unable to create child:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create child profile."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // ---------------------------------------------
  // OPEN EDIT CHILD FORM
  // ---------------------------------------------

  const handleEditChild = (child: Child) => {
    setEditingChildId(child.id);

    setEditChild({
      name: child.name || "",
      dateOfBirth: child.dateOfBirth || "",
      gender:
        child.gender?.toLowerCase() === "male" ? "male" : "female",
    });

    setShowAddChild(false);
  };

  // ---------------------------------------------
  // UPDATE CHILD IN DATABASE
  // ---------------------------------------------

  const handleSaveEditedChild = async (childId: string) => {
    if (!user?.id) {
      toast.error("Please sign in before updating a child profile.");
      return;
    }

    if (!editChild.name.trim() || !editChild.dateOfBirth) {
      toast.error("Please complete all required fields.");
      return;
    }

    try {
      setSavingChildId(childId);

      const updatedChild = await updateChild(
        Number(childId),
        {
          name: editChild.name.trim(),
          gender: getGenderValue(editChild.gender),
          avatar: getChildAvatar(editChild.gender),
          dob: editChild.dateOfBirth,
        },
        user.id
      );

      // Refresh child data from database
      await refreshChildren();

      // Update selected profile if this is the active child
      if (selectedChild?.id === childId) {
        setSelectedChild(updatedChild);
      }

      setEditingChildId(null);

      toast.success(`${updatedChild.name}'s profile updated!`);
    } catch (error) {
      console.error("Unable to update child:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update child profile."
      );
    } finally {
      setSavingChildId(null);
    }
  };

  // ---------------------------------------------
  // DELETE CHILD FROM DATABASE
  // ---------------------------------------------

  const handleDeleteChild = async (childId: string) => {
    if (!user?.id) {
      toast.error("Please sign in before deleting a child profile.");
      return;
    }

    const childToDelete = children.find(
      (child) => child.id === childId
    );

    if (!childToDelete) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${childToDelete.name}'s profile?`
    );

    if (!confirmed) return;

    try {
      setDeletingChildId(childId);

      // Delete child from backend database
      await deleteChild(Number(childId), user.id);

      // Refresh shared child list
      await refreshChildren();

      if (editingChildId === childId) {
        setEditingChildId(null);
      }

      toast.success(`${childToDelete.name}'s profile deleted.`);
    } catch (error) {
      console.error("Unable to delete child:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete child profile."
      );
    } finally {
      setDeletingChildId(null);
    }
  };

  // ---------------------------------------------
  // LOADING
  // ---------------------------------------------

  // Only block the page while authentication and parent preferences load.
  // Child loading is handled inside the Child Profiles section so the Add Child
  // button remains available even when the backend request is still running.
  if (authLoading || !parentLoaded) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-gray-500">
          Loading settings...
        </p>
      </div>
    );
  }

  // ---------------------------------------------
  // RENDER
  // ---------------------------------------------

  return (
    <main className="min-h-[calc(100svh-65px)] w-full bg-gradient-to-b from-[#E5F7FC] via-[#EEF9FC] to-[#F6FCFE] px-4 pb-6 pt-3 sm:px-6 lg:px-8 lg:pb-8 lg:pt-4 2xl:px-10">
      <div className="flex w-full min-w-0 flex-col gap-5">

        {/* SETTINGS BANNER */}

        <div className="relative overflow-hidden rounded-3xl bg-teal-100 shadow-sm">
          <img
            src={settingsBanner}
            alt="VoAIce cat mascot"
            className="h-52 w-full object-cover object-center sm:h-64"
          />

          <div className="absolute inset-0 flex items-center">
            <div className="max-w-md px-6 sm:px-10">
              <h1 className="text-3xl font-extrabold text-gray-800 sm:text-4xl">
                Settings
              </h1>

              <p className="mt-2 text-sm font-medium text-gray-700 sm:text-base">
                Manage your account, child profiles and family information.
              </p>
            </div>
          </div>
        </div>

        {/* PARENT ACCOUNT */}

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <SectionHeading
            icon={<UserRound size={22} />}
            title="Parent Account"
            description="Manage your personal account information."
          />

          <div className="mb-7 flex flex-col items-center gap-4 rounded-2xl bg-teal-50 p-5 sm:flex-row">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white text-4xl shadow-sm">
              {getParentAvatar(parent.gender)}
            </div>

            <div className="text-center sm:text-left">
              <h3 className="text-lg font-bold text-gray-800">
                {user?.name || "Parent Profile"}
              </h3>

              <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-gray-500 sm:justify-start">
                <Mail size={14} />
                {user?.email || "Email not available"}
              </p>

              <p className="mt-1 text-xs font-medium capitalize text-teal-700">
                {parent.gender} parent
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            {/* NAME FROM GOOGLE */}

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">
                Full Name
              </label>

              <input
                type="text"
                value={user?.name || ""}
                readOnly
                className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500 outline-none"
              />

              <p className="text-xs text-gray-400">
                Your name is linked to your Google account.
              </p>
            </div>

            {/* EMAIL FROM GOOGLE */}

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="email"
                  value={user?.email || ""}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm text-gray-500 outline-none"
                />
              </div>

              <p className="text-xs text-gray-400">
                Your email is linked to your Google account.
              </p>
            </div>

            {/* PARENT GENDER */}

            <div className="sm:col-span-2">
              <GenderSelector
                value={parent.gender}
                onChange={(gender) =>
                  setParent((previous) => ({
                    ...previous,
                    gender,
                  }))
                }
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <SaveButton onClick={handleSaveParent}>
              Save Preferences
            </SaveButton>
          </div>
        </section>

        {/* CHILD PROFILES */}

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <SectionHeading
              icon={<UsersRound size={22} />}
              title="Child Profiles"
              description="Manage profiles for all your children in one place."
            />

            <button
              type="button"
              onClick={() => {
                setShowAddChild((previous) => !previous);
                setEditingChildId(null);
                setNewChild(defaultChildForm);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
            >
              {showAddChild ? <X size={17} /> : <Plus size={17} />}
              {showAddChild ? "Close Form" : "Add Child"}
            </button>
          </div>

          {/* DATABASE ERROR */}

          {childrenError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-600">
                Unable to load child profiles.
              </p>

              <p className="mt-1 text-xs text-red-500">
                {childrenError}
              </p>

              <button
                type="button"
                onClick={() => void refreshChildren()}
                className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          )}

          {/* CHILD PROFILE LOADING STATE */}

          {childrenLoading && (
            <div className="mb-4 rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">
              Loading child profiles...
            </div>
          )}

          {/* REGISTERED CHILD PROFILES FROM DATABASE */}

          {!childrenError && (
            <div className="space-y-4">
              {children.map((child) => {
                const isEditing = editingChildId === child.id;
                const isActive = selectedChild?.id === child.id;

                return (
                  <div
                    key={child.id}
                    className={`rounded-2xl border p-5 transition ${
                      isActive
                        ? "border-teal-300 bg-teal-50/30"
                        : "border-gray-100 bg-white hover:border-teal-200"
                    }`}
                  >
                    {/* CHILD DETAILS */}

                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-4">
                        <ChildAvatar child={child} />

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-gray-800">
                              {child.name}
                            </h3>

                            {isActive && (
                              <span className="rounded-full bg-teal-100 px-2.5 py-1 text-[10px] font-bold text-teal-800">
                                Active Profile
                              </span>
                            )}
                          </div>

                          <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500">
                            <Calendar size={14} />
                            {getAge(child.dateOfBirth)}
                          </p>

                          <p className="mt-1 text-xs capitalize text-gray-400">
                            {child.gender || "Gender not available"}
                          </p>
                        </div>
                      </div>

                      {/* ACTION BUTTONS */}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            isEditing
                              ? setEditingChildId(null)
                              : handleEditChild(child)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
                        >
                          {isEditing ? (
                            <>
                              <X size={14} />
                              Cancel
                            </>
                          ) : (
                            <>
                              <Pencil size={14} />
                              Edit
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDeleteChild(child.id)}
                          disabled={deletingChildId === child.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={14} />

                          {deletingChildId === child.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </div>

                    {/* EDIT CHILD FORM */}

                    {isEditing && (
                      <div className="mt-6 border-t border-gray-200 pt-5">
                        <h4 className="mb-4 text-sm font-bold text-gray-800">
                          Edit Child Information
                        </h4>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                          <Field
                            label="Child's Name"
                            value={editChild.name}
                            onChange={(value) =>
                              setEditChild((previous) => ({
                                ...previous,
                                name: value,
                              }))
                            }
                            placeholder="Enter child's name"
                            required
                          />

                          <Field
                            label="Date of Birth"
                            type="date"
                            value={editChild.dateOfBirth}
                            onChange={(value) =>
                              setEditChild((previous) => ({
                                ...previous,
                                dateOfBirth: value,
                              }))
                            }
                            max={today}
                            required
                          />

                          <div className="sm:col-span-2">
                            <GenderSelector
                              value={editChild.gender}
                              child
                              onChange={(gender) =>
                                setEditChild((previous) => ({
                                  ...previous,
                                  gender,
                                }))
                              }
                            />
                          </div>
                        </div>

                        <div className="mt-5 flex justify-end">
                          <SaveButton
                            onClick={() =>
                              void handleSaveEditedChild(child.id)
                            }
                            disabled={
                              !editChild.name.trim() ||
                              !editChild.dateOfBirth ||
                              savingChildId === child.id
                            }
                          >
                            {savingChildId === child.id
                              ? "Saving..."
                              : "Save Child Profile"}
                          </SaveButton>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* EMPTY STATE */}

          {!childrenLoading && !childrenError && children.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-200 py-10 text-center">
              <UserPlus
                size={35}
                className="mx-auto text-gray-300"
              />

              <h3 className="mt-3 font-semibold text-gray-700">
                No child profiles yet
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Add a child to get started with VoAIce.
              </p>
            </div>
          )}

          {/* ADD CHILD FORM */}

          {showAddChild && (
            <div className="mt-6 rounded-2xl border-2 border-dashed border-teal-200 bg-teal-50/50 p-5">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                  <UserPlus size={20} />
                </div>

                <div>
                  <h3 className="font-bold text-gray-800">
                    Add a New Child
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Enter the details to create a new child profile.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field
                  label="Child's Name"
                  value={newChild.name}
                  onChange={(value) =>
                    setNewChild((previous) => ({
                      ...previous,
                      name: value,
                    }))
                  }
                  placeholder="Enter child's name"
                  required
                />

                <Field
                  label="Date of Birth"
                  type="date"
                  value={newChild.dateOfBirth}
                  onChange={(value) =>
                    setNewChild((previous) => ({
                      ...previous,
                      dateOfBirth: value,
                    }))
                  }
                  max={today}
                  required
                />

                <div className="sm:col-span-2">
                  <GenderSelector
                    value={newChild.gender}
                    child
                    onChange={(gender) =>
                      setNewChild((previous) => ({
                        ...previous,
                        gender,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddChild(false);
                    setNewChild(defaultChildForm);
                  }}
                  className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <SaveButton
                  onClick={() => void handleAddChild()}
                  disabled={
                    !newChild.name.trim() ||
                    !newChild.dateOfBirth ||
                    isSaving
                  }
                >
                  {isSaving ? "Adding..." : "Add Child"}
                </SaveButton>
              </div>
            </div>
          )}

          {/* INFORMATION */}

          <div className="mt-6 flex items-start gap-2 rounded-xl bg-teal-50 p-4 text-xs leading-relaxed text-teal-800">
            <Calendar size={16} className="mt-0.5 shrink-0" />

            <p>
              Your child's age is calculated automatically using their
              date of birth. Changes to child profiles are saved to your
              account database.
            </p>
          </div>
        </section>

        {/* FOOTER */}

        <p className="pb-4 text-center text-xs text-gray-400">
          VoAIce · Helping little voices grow.
        </p>
      </div>
    </main>
  );
};

export default Settings;
