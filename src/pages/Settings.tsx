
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

import settingsBanner from "../assets/mascot/images/settings-banner.jpg";

// ---------------------------------------------
// TYPES
// ---------------------------------------------

type Gender = "female" | "male";

interface ParentProfile {
  name: string;
  email: string;
  gender: Gender;
}

interface ChildProfile {
  id: string;
  name: string;
  dateOfBirth: string;
  gender: Gender;
}

// ---------------------------------------------
// DEFAULT DATA
// ---------------------------------------------

const defaultParent: ParentProfile = {
  name: "",
  email: "",
  gender: "female",
};

const defaultChildren: ChildProfile[] = [
  {
    id: "child-1",
    name: "Aisyah",
    dateOfBirth: "2021-06-15",
    gender: "female",
  },
];

// ---------------------------------------------
// HELPER FUNCTIONS
// ---------------------------------------------

const getAge = (dateOfBirth: string): string => {
  if (!dateOfBirth) return "";

  const birthDate = new Date(`${dateOfBirth}T00:00:00`);

  if (Number.isNaN(birthDate.getTime())) return "";

  const today = new Date();

  if (birthDate > today) return "";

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

const createChildId = (): string => {
  return `child-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

const getParentAvatar = (gender: Gender): string => {
  return gender === "female" ? "👩" : "👨";
};

const getChildAvatar = (gender: Gender): string => {
  return gender === "female" ? "👧" : "👦";
};

// ---------------------------------------------
// REUSABLE COMPONENTS
// Defined outside Settings to prevent input
// focus loss when typing.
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
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
      {icon}
    </div>

    <div>
      <h2 className="text-lg font-bold text-gray-800">{title}</h2>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
    </div>
  </div>
);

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
      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
    />
  </div>
);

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
              ? "border-purple-400 bg-purple-50 text-purple-700"
              : "border-gray-200 bg-white text-gray-600 hover:border-purple-200"
          }`}
        >
          <span className="text-xl">{femaleAvatar}</span>
          <span className="flex-1 text-left">Female</span>

          {value === "female" && (
            <Check size={16} className="shrink-0 text-purple-600" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onChange("male")}
          className={`flex items-center justify-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
            value === "male"
              ? "border-purple-400 bg-purple-50 text-purple-700"
              : "border-gray-200 bg-white text-gray-600 hover:border-purple-200"
          }`}
        >
          <span className="text-xl">{maleAvatar}</span>
          <span className="flex-1 text-left">Male</span>

          {value === "male" && (
            <Check size={16} className="shrink-0 text-purple-600" />
          )}
        </button>
      </div>
    </div>
  );
};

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
    className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
  >
    <Save size={16} />
    {children}
  </button>
);

// ---------------------------------------------
// MAIN SETTINGS PAGE
// ---------------------------------------------

const Settings = () => {
  const [parent, setParent] = useState<ParentProfile>(defaultParent);

  const [children, setChildren] =
    useState<ChildProfile[]>(defaultChildren);

  const [editingChildId, setEditingChildId] = useState<string | null>(null);

  const [showAddChild, setShowAddChild] = useState(false);

  const [newChild, setNewChild] = useState<ChildProfile>({
    id: "",
    name: "",
    dateOfBirth: "",
    gender: "female",
  });

  const [savedMessage, setSavedMessage] = useState("");

  const [parentLoaded, setParentLoaded] = useState(false);
  const [childrenLoaded, setChildrenLoaded] = useState(false);

  // ---------------------------------------------
  // LOAD SAVED DATA
  // ---------------------------------------------

  useEffect(() => {
    try {
      const savedParent = localStorage.getItem("voaice-parent-profile");

      if (savedParent) {
        setParent({
          ...defaultParent,
          ...JSON.parse(savedParent),
        });
      }
    } catch (error) {
      console.error("Unable to load parent profile:", error);
    } finally {
      setParentLoaded(true);
    }

    try {
      const savedChildren = localStorage.getItem("voaice-children");

      if (savedChildren) {
        const parsedChildren = JSON.parse(savedChildren);

        if (Array.isArray(parsedChildren)) {
          setChildren(parsedChildren);
        }
      }
    } catch (error) {
      console.error("Unable to load child profiles:", error);
    } finally {
      setChildrenLoaded(true);
    }
  }, []);

  // ---------------------------------------------
  // SAVE MESSAGE
  // ---------------------------------------------

  const showSavedMessage = () => {
    setSavedMessage("Your changes have been saved successfully!");

    window.setTimeout(() => {
      setSavedMessage("");
    }, 3000);
  };

  // ---------------------------------------------
  // PARENT PROFILE HANDLERS
  // ---------------------------------------------

  const handleParentChange = (
    field: keyof ParentProfile,
    value: string,
  ) => {
    setParent((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSaveParent = () => {
    try {
      localStorage.setItem(
        "voaice-parent-profile",
        JSON.stringify(parent),
      );

      showSavedMessage();
    } catch (error) {
      console.error("Unable to save parent profile:", error);
    }
  };

  // ---------------------------------------------
  // CHILD PROFILE HANDLERS
  // ---------------------------------------------

  const handleAddChild = () => {
    if (!newChild.name.trim() || !newChild.dateOfBirth) {
      return;
    }

    const childToAdd: ChildProfile = {
      ...newChild,
      id: createChildId(),
      name: newChild.name.trim(),
    };

    const updatedChildren = [...children, childToAdd];

    setChildren(updatedChildren);
    setShowAddChild(false);

    setNewChild({
      id: "",
      name: "",
      dateOfBirth: "",
      gender: "female",
    });

    localStorage.setItem(
      "voaice-children",
      JSON.stringify(updatedChildren),
    );

    showSavedMessage();
  };

  const handleEditChild = (childId: string) => {
    setEditingChildId(childId);
  };

  const handleChildChange = (
    childId: string,
    field: keyof ChildProfile,
    value: string,
  ) => {
    setChildren((previous) =>
      previous.map((child) =>
        child.id === childId
          ? { ...child, [field]: value }
          : child,
      ),
    );
  };

  const handleSaveEditedChild = (childId: string) => {
    const childToSave = children.find(
      (child) => child.id === childId,
    );

    if (
      !childToSave ||
      !childToSave.name.trim() ||
      !childToSave.dateOfBirth
    ) {
      return;
    }

    const updatedChildren = children.map((child) =>
      child.id === childId
        ? { ...child, name: child.name.trim() }
        : child,
    );

    setChildren(updatedChildren);

    localStorage.setItem(
      "voaice-children",
      JSON.stringify(updatedChildren),
    );

    setEditingChildId(null);
    showSavedMessage();
  };

  const handleDeleteChild = (childId: string) => {
    if (children.length <= 1) {
      window.alert("You must keep at least one child profile.");
      return;
    }

    const childToDelete = children.find(
      (child) => child.id === childId,
    );

    if (!childToDelete) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${childToDelete.name}'s profile?`,
    );

    if (!confirmed) return;

    const updatedChildren = children.filter(
      (child) => child.id !== childId,
    );

    setChildren(updatedChildren);

    localStorage.setItem(
      "voaice-children",
      JSON.stringify(updatedChildren),
    );

    if (editingChildId === childId) {
      setEditingChildId(null);
    }

    showSavedMessage();
  };

  const today = new Date().toISOString().split("T")[0];

  // ---------------------------------------------
  // RENDER
  // ---------------------------------------------

  if (!parentLoaded || !childrenLoaded) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-gray-500">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-7">

        {/* SETTINGS BANNER */}

        <div className="relative overflow-hidden rounded-3xl bg-purple-100 shadow-sm">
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

        {/* SUCCESS MESSAGE */}

        {savedMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
            <Check size={18} />
            {savedMessage}
          </div>
        )}

        {/* PARENT ACCOUNT */}

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <SectionHeading
            icon={<UserRound size={22} />}
            title="Parent Account"
            description="Manage your personal account information."
          />

          <div className="mb-7 flex flex-col items-center gap-4 rounded-2xl bg-purple-50 p-5 sm:flex-row">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white text-4xl shadow-sm">
              {getParentAvatar(parent.gender)}
            </div>

            <div className="text-center sm:text-left">
              <h3 className="text-lg font-bold text-gray-800">
                {parent.name || "Parent Profile"}
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                {parent.email || "Add your email address"}
              </p>

              <p className="mt-1 text-xs font-medium capitalize text-purple-600">
                {parent.gender} parent
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field
              label="Full Name"
              value={parent.name}
              onChange={(value) =>
                handleParentChange("name", value)
              }
              placeholder="Enter your full name"
              required
            />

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
                  value={parent.email}
                  onChange={(event) =>
                    handleParentChange("email", event.target.value)
                  }
                  placeholder="Enter your email address"
                  className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm text-gray-700 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <GenderSelector
                value={parent.gender}
                onChange={(gender) =>
                  handleParentChange("gender", gender)
                }
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <SaveButton onClick={handleSaveParent} />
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
              }}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-purple-700"
            >
              {showAddChild ? <X size={17} /> : <Plus size={17} />}
              {showAddChild ? "Close Form" : "Add Child"}
            </button>
          </div>

          {/* REGISTERED CHILD PROFILES */}

          <div className="space-y-4">
            {children.map((child) => {
              const isEditing = editingChildId === child.id;

              return (
                <div
                  key={child.id}
                  className="rounded-2xl border border-gray-100 bg-white p-5 transition hover:border-purple-200"
                >
                  {/* CHILD DISPLAY */}

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-purple-100 text-3xl">
                        {getChildAvatar(child.gender)}
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-gray-800">
                          {child.name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {getAge(child.dateOfBirth)}
                        </p>

                        <p className="mt-1 text-xs capitalize text-gray-400">
                          {child.gender}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          isEditing
                            ? setEditingChildId(null)
                            : handleEditChild(child.id)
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
                        onClick={() => handleDeleteChild(child.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* CHILD EDIT FORM */}

                  {isEditing && (
                    <div className="mt-6 border-t border-gray-200 pt-5">
                      <h4 className="mb-4 text-sm font-bold text-gray-800">
                        Edit Child Information
                      </h4>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <Field
                          label="Child's Name"
                          value={child.name}
                          onChange={(value) =>
                            handleChildChange(
                              child.id,
                              "name",
                              value,
                            )
                          }
                          placeholder="Enter child's name"
                          required
                        />

                        <Field
                          label="Date of Birth"
                          type="date"
                          value={child.dateOfBirth}
                          onChange={(value) =>
                            handleChildChange(
                              child.id,
                              "dateOfBirth",
                              value,
                            )
                          }
                          max={today}
                          required
                        />

                        <div className="sm:col-span-2">
                          <GenderSelector
                            value={child.gender}
                            child
                            onChange={(gender) =>
                              handleChildChange(
                                child.id,
                                "gender",
                                gender,
                              )
                            }
                          />
                        </div>
                      </div>

                      <div className="mt-5 flex justify-end">
                        <SaveButton
                          onClick={() =>
                            handleSaveEditedChild(child.id)
                          }
                          disabled={
                            !child.name.trim() ||
                            !child.dateOfBirth
                          }
                        >
                          Save Child Profile
                        </SaveButton>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* EMPTY STATE */}

          {children.length === 0 && (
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

          {/* ADD CHILD FORM - BELOW REGISTERED PROFILES */}

          {showAddChild && (
            <div className="mt-6 rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50/50 p-5">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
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
                  onClick={() => setShowAddChild(false)}
                  className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <SaveButton
                  onClick={handleAddChild}
                  disabled={
                    !newChild.name.trim() ||
                    !newChild.dateOfBirth
                  }
                >
                  Add Child
                </SaveButton>
              </div>
            </div>
          )}

          <div className="mt-6 flex items-start gap-2 rounded-xl bg-blue-50 p-4 text-xs leading-relaxed text-blue-700">
            <Calendar size={16} className="mt-0.5 shrink-0" />

            <p>
              Your child's age is calculated automatically using their
              date of birth. You can update each child's information
              whenever needed.
            </p>
          </div>
        </section>

        {/* FOOTER */}

        <p className="pb-4 text-center text-xs text-gray-400">
          VoAIce · Helping little voices grow.
        </p>
      </div>
    </div>
  );
};

export default Settings;
