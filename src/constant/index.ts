import type { BreadcrumbRouteType } from "#/types";

export const APP_NAME = "Jorna Pharmacy";
export const APP_DESCRIPTION =
  "Pharmacy management system for inventory, sales and customer care.";

export const OWNER = {
  name: "Milon Chandra Day",
  email: "milon.chandra.dey.92@gmail.com",
} as const;

export const DEVELOPER = {
  name: "Saiful Islam",
  email: "saiful@mail.saifulislamrafi.com",
  website: "https://saifulislamrafi.com",
} as const;

export const THEME_COLOR_DARK = "#0d0e0e";
export const THEME_COLOR_LIGHT = "#fbfaf8";
export const BACKGROUND_COLOR = "#fbfaf8";

export const DEFAULT_UNAUTH_PATH = "/sign-in";
export const DEFAULT_AUTH_PATH = "/dashboard";
export const RESET_PASSWORD_PATH = "/reset-password";
export const UPDATE_PASSWORD_PATH = "/dashboard/settings/update-password";
export const AUTH_ERROR_PAGE = "/auth-error";

export const breadcrumbRoutes: Array<BreadcrumbRouteType> = [
  {
    title: "Dashboard",
    path: "/dashboard",
    children: [
      {
        title: "All Users",
        path: "/dashboard/users",
      },
      {
        title: "Roles and Permissions",
        path: "/dashboard/roles",
      },
      {
        title: "Profile",
        path: "/dashboard/profile",
      },
      {
        title: "Settings",
        path: "/dashboard/settings",
        children: [
          {
            title: "Profile",
            path: "/dashboard/settings/profile",
          },
          {
            title: "Update Password",
            path: "/dashboard/settings/update-password",
          },
          {
            title: "Sessions",
            path: "/dashboard/settings/sessions",
          },
        ],
      },
    ],
  },
];

export const DEFAULT_PAGE_INDEX = 1;
export const DEFAULT_PAGE_SIZE = 20;

export const BIN_RETENTION_DAYS = 15;

export const BALANCE_EPSILON = 0.005;
export const DUE_EPSILON = 0.005;
