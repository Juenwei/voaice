import { useState } from "react";

const Settings = () => {
  // Save message states
  const [accountSaved, setAccountSaved] = useState(false);
  const [childSaved, setChildSaved] = useState(false);
  const [accessibilitySaved, setAccessibilitySaved] = useState(false);
  const [preferencesSaved, setPreferencesSaved] = useState(false);

  // Profile states
  const [selectedProfile, setSelectedProfile] = useState("Child Profile");
  const [profileIcon, setProfileIcon] = useState("👤");
  const [showProfiles, setShowProfiles] = useState(false);
  const [showIcons, setShowIcons] = useState(false);

  // Available child profiles
  const profiles = [
    {
      description: "Reading & Vocabulary",
      icon: "👧",
      name: "Emma",
    },
    {
      description: "Reading & Speech",
      icon: "👦",
      name: "Adam",
    },
    {
      description: "Mixed Learning",
      icon: "🧒",
      name: "Sarah",
    },
  ];

  // Available profile icons
  const icons = ["👤", "👧", "👦", "🧒", "🦊", "🐼"];

  // Save functions
  const handleAccountSave = () => {
    setAccountSaved(true);

    setTimeout(() => {
      setAccountSaved(false);
    }, 3000);
  };

  const handleChildSave = () => {
    setChildSaved(true);

    setTimeout(() => {
      setChildSaved(false);
    }, 3000);
  };

  const handleAccessibilitySave = () => {
    setAccessibilitySaved(true);

    setTimeout(() => {
      setAccessibilitySaved(false);
    }, 3000);
  };

  const handlePreferencesSave = () => {
    setPreferencesSaved(true);

    setTimeout(() => {
      setPreferencesSaved(false);
    }, 3000);
  };

  // Select child profile
  const handleProfileSelect = (name: string, icon: string) => {
    setSelectedProfile(name);
    setProfileIcon(icon);
    setShowProfiles(false);
  };

  // Select profile icon
  const handleIconSelect = (icon: string) => {
    setProfileIcon(icon);
    setShowIcons(false);
  };

  return (
    <main className="min-h-full bg-teal-50 p-6 md:p-8">
      <div className="mx-auto max-w-6xl">
        {/* ==================== PAGE HEADER ==================== */}

        <div className="mb-8">
          <div className="text-3xl font-bold text-[#46565D]">Settings</div>

          <p className="mt-2 text-[#6B7C85]">
            Manage your account, child profile, and learning preferences.
          </p>
        </div>

        {/* ==================== SETTINGS LAYOUT ==================== */}

        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          {/* ==================== SIDEBAR ==================== */}

          <aside className="h-fit rounded-2xl bg-white p-4 shadow-sm">
            <div className="mb-4 px-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
              Settings
            </div>

            <nav className="space-y-2">
              <a
                href="#account"
                className="block rounded-lg bg-[#E8F9FB] px-4 py-3 font-medium text-[#0A9DB0] transition hover:bg-[#DDF7FA]"
              >
                Account Information
              </a>

              <a
                href="#child-profile"
                className="block rounded-lg px-4 py-3 text-[#46565D] transition hover:bg-[#E8F9FB] hover:text-[#0A9DB0]"
              >
                Child Profile
              </a>

              <a
                href="#accessibility"
                className="block rounded-lg px-4 py-3 text-[#46565D] transition hover:bg-[#E8F9FB] hover:text-[#0A9DB0]"
              >
                Accessibility
              </a>

              <a
                href="#preferences"
                className="block rounded-lg px-4 py-3 text-[#46565D] transition hover:bg-[#E8F9FB] hover:text-[#0A9DB0]"
              >
                General Preferences
              </a>
            </nav>
          </aside>

          {/* ==================== MAIN CONTENT ==================== */}

          <div className="space-y-6">
            {/* ====================================================== */}
            {/* ACCOUNT INFORMATION */}
            {/* ====================================================== */}

            <section
              id="account"
              className="scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm"
            >
              <div className="border-b border-gray-100 pb-5">
                <div className="text-xl font-semibold text-slate-500">
                  Account Information
                </div>

                <p className="mt-1 text-sm text-[#6B7C85]">
                  Manage your account information.
                </p>
              </div>

              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {/* Full Name */}
                <div>
                  <label
                    htmlFor="account-full-name"
                    className="mb-2 block text-sm font-medium text-[#46565D]"
                  >
                    Full Name
                  </label>

                  <input
                    id="account-full-name"
                    type="text"
                    placeholder="Enter your name"
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-[#46565D] transition outline-none focus:border-[#0EB4C9] focus:ring-2 focus:ring-[#0EB4C9]/10"
                  />
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="account-email"
                    className="mb-2 block text-sm font-medium text-[#46565D]"
                  >
                    Email Address
                  </label>

                  <input
                    id="account-email"
                    type="email"
                    placeholder="Enter your email"
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-[#46565D] transition outline-none focus:border-[#0EB4C9] focus:ring-2 focus:ring-[#0EB4C9]/10"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAccountSave}
                className="mt-6 rounded-lg bg-[#0EB4C9] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0A9DB0]"
              >
                Save Changes
              </button>

              {accountSaved && (
                <p className="mt-3 text-sm font-medium text-green-600">
                  ✓ Changes saved successfully!
                </p>
              )}
            </section>

            {/* ====================================================== */}
            {/* CHILD PROFILE */}
            {/* ====================================================== */}

            <section
              id="child-profile"
              className="scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm"
            >
              <div className="border-b border-gray-100 pb-5">
                <div className="text-xl font-semibold text-slate-500">
                  Child Profile
                </div>

                <p className="mt-1 text-sm text-[#6B7C85]">
                  Manage your child&apos;s profile and learning information.
                </p>
              </div>

              {/* PROFILE CARD */}

              <div className="relative mt-6 rounded-xl bg-[#F7FAFC] p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    {/* PROFILE ICON */}

                    <button
                      type="button"
                      onClick={() => setShowIcons(!showIcons)}
                      title="Change profile icon"
                      className="flex h-16 w-16 items-center justify-center rounded-full bg-[#DDF7FA] text-3xl transition hover:scale-105 hover:bg-[#C9F2F6]"
                    >
                      {profileIcon}
                    </button>

                    <div>
                      <h3 className="text-lg font-semibold text-[#46565D]">
                        {selectedProfile}
                      </h3>

                      <p className="text-sm text-[#6B7C85]">
                        Manage your child&apos;s learning profile
                      </p>
                    </div>
                  </div>

                  {/* CHANGE PROFILE BUTTON */}

                  <button
                    type="button"
                    onClick={() => setShowProfiles(!showProfiles)}
                    className="rounded-lg border border-[#0EB4C9] px-4 py-2 text-sm font-medium text-[#0A9DB0] transition hover:bg-[#E8F9FB]"
                  >
                    Change Profile
                  </button>
                </div>

                {/* ================= PROFILE SELECTION ================= */}

                {showProfiles && (
                  <div className="mt-4 rounded-xl border border-[#DDF7FA] bg-white p-4 shadow-sm">
                    <div className="mb-3 font-semibold text-slate-500">
                      Choose Child Profile
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      {profiles.map((profile) => (
                        <button
                          key={profile.name}
                          type="button"
                          onClick={() =>
                            handleProfileSelect(profile.name, profile.icon)
                          }
                          className="rounded-xl border border-gray-200 p-4 text-left transition hover:border-[#0EB4C9] hover:bg-[#E8F9FB]"
                        >
                          <div className="text-3xl">{profile.icon}</div>

                          <p className="mt-2 font-semibold text-[#46565D]">
                            {profile.name}
                          </p>

                          <p className="mt-1 text-xs text-[#6B7C85]">
                            {profile.description}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ================= ICON SELECTION ================= */}

                {showIcons && (
                  <div className="mt-4 rounded-xl border border-[#DDF7FA] bg-white p-4 shadow-sm">
                    <h4 className="mb-3 font-semibold text-[#46565D]">
                      Choose Profile Icon
                    </h4>

                    <div className="flex flex-wrap gap-3">
                      {icons.map((icon) => (
                        <button
                          key={icon}
                          type="button"
                          onClick={() => handleIconSelect(icon)}
                          className="flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 text-2xl transition hover:border-[#0EB4C9] hover:bg-[#E8F9FB]"
                        >
                          {icon}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* CHILD INFORMATION */}

              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {/* Name */}

                <div>
                  <label
                    htmlFor="child-name"
                    className="mb-2 block text-sm font-medium text-[#46565D]"
                  >
                    Child&apos;s Name
                  </label>

                  <input
                    id="child-name"
                    type="text"
                    placeholder="Enter child's name"
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-[#46565D] transition outline-none focus:border-[#0EB4C9] focus:ring-2 focus:ring-[#0EB4C9]/10"
                  />
                </div>

                {/* Age */}

                <div>
                  <label
                    htmlFor="child-age"
                    className="mb-2 block text-sm font-medium text-[#46565D]"
                  >
                    Age
                  </label>

                  <input
                    id="child-age"
                    type="number"
                    placeholder="Enter age"
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-[#46565D] transition outline-none focus:border-[#0EB4C9] focus:ring-2 focus:ring-[#0EB4C9]/10"
                  />
                </div>

                {/* Learning Level */}

                <div>
                  <label
                    htmlFor="learning-level"
                    className="mb-2 block text-sm font-medium text-[#46565D]"
                  >
                    Learning Level
                  </label>

                  <select
                    id="learning-level"
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-[#46565D] outline-none focus:border-[#0EB4C9] focus:ring-2 focus:ring-[#0EB4C9]/10"
                  >
                    <option>Select learning level</option>
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>

                {/* Learning Focus */}

                <div>
                  <label
                    htmlFor="learning-focus"
                    className="mb-2 block text-sm font-medium text-[#46565D]"
                  >
                    Learning Focus
                  </label>

                  <select
                    id="learning-focus"
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-[#46565D] outline-none focus:border-[#0EB4C9] focus:ring-2 focus:ring-[#0EB4C9]/10"
                  >
                    <option>Reading</option>
                    <option>Speech</option>
                    <option>Vocabulary</option>
                    <option>Mixed Learning</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleChildSave}
                className="mt-6 rounded-lg bg-[#0EB4C9] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0A9DB0]"
              >
                Save Child Profile
              </button>

              {childSaved && (
                <p className="mt-3 text-sm font-medium text-green-600">
                  ✓ Child profile saved successfully!
                </p>
              )}
            </section>

            {/* ====================================================== */}
            {/* ACCESSIBILITY */}
            {/* ====================================================== */}

            <section
              id="accessibility"
              className="scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm"
            >
              <div className="border-b border-gray-100 pb-5">
                <div className="text-xl font-semibold text-slate-500">
                  Accessibility & Sensory Preferences
                </div>

                <p className="mt-1 text-sm text-[#6B7C85]">
                  Adjust the learning experience to suit your child&apos;s
                  preferences.
                </p>
              </div>

              <div className="mt-6 divide-y divide-gray-100">
                {/* Text Size */}

                <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-medium text-[#46565D]">Text Size</h3>

                    <p className="mt-1 text-sm text-[#6B7C85]">
                      Choose a comfortable text size.
                    </p>
                  </div>

                  <select className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-[#46565D] outline-none focus:border-[#0EB4C9]">
                    <option>Normal</option>
                    <option>Large</option>
                    <option>Extra Large</option>
                  </select>
                </div>

                {/* Audio Guidance */}

                <div className="flex items-center justify-between gap-4 py-5">
                  <div>
                    <h3 className="font-medium text-[#46565D]">
                      Audio Guidance
                    </h3>

                    <p className="mt-1 text-sm text-[#6B7C85]">
                      Provide audio instructions during activities.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-5 w-5 accent-[#0EB4C9]"
                  />
                </div>

                {/* Visual Highlighting */}

                <div className="flex items-center justify-between gap-4 py-5">
                  <div>
                    <h3 className="font-medium text-[#46565D]">
                      Visual Highlighting
                    </h3>

                    <p className="mt-1 text-sm text-[#6B7C85]">
                      Highlight words and sounds during activities.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-5 w-5 accent-[#0EB4C9]"
                  />
                </div>

                {/* Reduce Visual Distractions */}

                <div className="flex items-center justify-between gap-4 py-5">
                  <div>
                    <h3 className="font-medium text-[#46565D]">
                      Reduce Visual Distractions
                    </h3>

                    <p className="mt-1 text-sm text-[#6B7C85]">
                      Reduce unnecessary visual elements and animations.
                    </p>
                  </div>

                  <input type="checkbox" className="h-5 w-5 accent-[#0EB4C9]" />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAccessibilitySave}
                className="mt-6 rounded-lg bg-[#0EB4C9] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0A9DB0]"
              >
                Save Accessibility Settings
              </button>

              {accessibilitySaved && (
                <p className="mt-3 text-sm font-medium text-green-600">
                  ✓ Accessibility settings saved successfully!
                </p>
              )}
            </section>

            {/* ====================================================== */}
            {/* GENERAL PREFERENCES */}
            {/* ====================================================== */}

            <section
              id="preferences"
              className="scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm"
            >
              <div className="border-b border-gray-100 pb-5">
                <div className="text-xl font-semibold text-slate-500">
                  General Preferences
                </div>

                <p className="mt-1 text-sm text-[#6B7C85]">
                  Manage your general application preferences.
                </p>
              </div>

              <div className="mt-6 space-y-6">
                {/* Language */}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-medium text-[#46565D]">Language</h3>

                    <p className="mt-1 text-sm text-[#6B7C85]">
                      Select the language used in the application.
                    </p>
                  </div>

                  <select className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-[#46565D] outline-none focus:border-[#0EB4C9]">
                    <option>English</option>
                    <option>Malay</option>
                  </select>
                </div>

                {/* Notifications */}

                <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-6">
                  <div>
                    <h3 className="font-medium text-[#46565D]">
                      Notifications
                    </h3>

                    <p className="mt-1 text-sm text-[#6B7C85]">
                      Receive reminders and learning updates.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-5 w-5 accent-[#0EB4C9]"
                  />
                </div>

                {/* Sound Effects */}

                <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-6">
                  <div>
                    <h3 className="font-medium text-[#46565D]">
                      Sound Effects
                    </h3>

                    <p className="mt-1 text-sm text-[#6B7C85]">
                      Enable sounds during learning activities.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-5 w-5 accent-[#0EB4C9]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handlePreferencesSave}
                className="mt-6 rounded-lg bg-[#0EB4C9] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0A9DB0]"
              >
                Save Preferences
              </button>

              {preferencesSaved && (
                <p className="mt-3 text-sm font-medium text-green-600">
                  ✓ General preferences saved successfully!
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Settings;
