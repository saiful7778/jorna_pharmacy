import { useMemo } from "react";

import { useLocation } from "@tanstack/react-router";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
} from "#/components/ui/sidebar";
import { sidebarMenuLinks } from "#/constant/sidebarLinks";
import { useAuthStore } from "#/zustand/auth/AuthStoreContext";

import { filterSidebarMenu } from "./filterSidebarMenu";
import { NestedMenuItem } from "./NestedMenuItem";

export function SidebarMainMenu() {
  const { pathname } = useLocation();

  const permissions = useAuthStore((state) => state.permissions);
  const authUser = useAuthStore((state) => state.user);

  const sidebarLinks = useMemo(
    () => filterSidebarMenu(sidebarMenuLinks, permissions, authUser.id),
    [permissions, authUser.id]
  );

  return (
    <>
      {sidebarLinks.map(({ groupName, items }, idx) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <SidebarGroup key={`sidebar-group-${idx}`}>
          {groupName && <SidebarGroupLabel>{groupName}</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((menuLink, menuIdx) => (
                <NestedMenuItem
                  pathname={pathname}
                  // eslint-disable-next-line @eslint-react/no-array-index-key
                  key={`nav-${idx}-${menuIdx}`}
                  menuLink={menuLink}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}
