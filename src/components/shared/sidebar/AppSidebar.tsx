import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarRail,
} from "../../ui/sidebar";
import { SidebarFooterMenu } from "./SidebarFooterMenu";
import { SidebarMainMenu } from "./SidebarMainMenu";

type AppSidebarProps = React.ComponentProps<typeof Sidebar>;

export function AppSidebar({ ...props }: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarContent>
        <SidebarMainMenu />
      </SidebarContent>
      <SidebarFooter>
        <SidebarFooterMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
