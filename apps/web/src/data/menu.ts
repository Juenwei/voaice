export type Menu = {
    id: string;
    position: "left" | "right";
    items: MenuItem[];
}

export type MenuItem = {
    id: string;
    label: string;
    href?: string;
    requiresAuth: boolean;
    items?: MenuItem[];
};

export const menus: Menu[] = [
    {
        id: "left",
        position: "left",
        items: [
            // {
            //     id: "home",
            //     label: "Home",
            //     href: "/",
            //     requiresAuth: false,
            // },
            {
                id: "dashboard",
                label: "Dashboard",
                href: "/dashboard",
                requiresAuth: true,
            },
            {
                id: "activity",
                label: "Activity",
                href: "/activity",
                requiresAuth: true,
            },
            {
                id: "analysis",
                label: "Analysis",
                href: "/analysis",
                requiresAuth: true,
            },
        ],
    },
    {
        id: "right",
        position: "right",
        items: [
            {
                id: "login",
                label: "Login",
                href: "/login",
                requiresAuth: false,
            },
            {
                id: "profile",
                label: "Profile",
                href: "/",
                requiresAuth: true,
                items: [
                    {
                        id: "add-child",
                        label: "Add Child",
                        href: "/profiles",
                        requiresAuth: true,
                    },
                    {
                        id: "manage-profiles",
                        label: "Manage Profiles",
                        href: "/profiles",
                        requiresAuth: true,
                    },
                    {
                        id: "settings",
                        label: "Settings",
                        href: "/settings",
                        requiresAuth: true,
                    },
                ]

            },
        ]
    }
];