// Layout adapted from sidebar-07 and dashboard-01 (shadcn/ui)
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  PhoneCall,
  Users,
  Wheat,
  Sparkles,
  Bell,
  Settings,
  Search,
  ChevronRight,
  ChevronLeft,
  XIcon,
} from "@/components/ui/icons";
import { useLocation } from "react-router-dom";
import { useEffect, type ReactNode } from "react";
import { B, Panel, Input, Link, useState } from "@/components/shared/common";
import { Assistant } from "@/pages/Assistant";
import { useDB } from "@/stores/useDB";
import { active, get, fmt } from "@/entities/model";
const crmItems = [
  ["companies", "Предприятия"],
  ["contacts", "Контакты"],
  ["opportunities", "Возможности"],
  ["tasks", "Задачи"],
] as const;
const callsLabel = "Звонки";
const assistantLabel = "Чат с нейронкой";
const settingsLabel = "Настройки";
const callItems = [
  ["campaigns", "Кампании"],
  ["live", "Живой зал"],
  ["agents", "AI-операторы"],
  ["analytics", "Аналитика"],
] as const;
const phoneItems = [["telephony", "Телефония"]] as const;
const titles = new Map<string, string>([
  ...callItems,
  ...crmItems,
  ...phoneItems,
  ["dashboard", "Обзор"],
  ["calls", callsLabel],
  ["assistant", assistantLabel],
  ["settings", settingsLabel],
  ["notifications", "Уведомления"],
]);
const menu = [
  { label: "CRM", icon: Users, items: crmItems },
  { label: callsLabel, icon: PhoneCall, route: "calls", children: callItems },
  { label: assistantLabel, icon: Sparkles, route: "assistant" },
  {
    label: settingsLabel,
    icon: Settings,
    route: "settings",
    children: phoneItems,
  },
] as const;
function Layout({ children }: { children: ReactNode }) {
  const { state, isMobile, setOpenMobile, setOpen } = useSidebar(),
    mini = state === "collapsed" && !isMobile;
  const loc = useLocation(),
    path = loc.pathname.split("/")[1],
    d = useDB((s) => s.d);
  const section = menu.find(
    (x) => "items" in x && x.items.some(([k]) => k === path),
  )?.label;
  const [expanded, expand] = useState<string | undefined>(section);
  useEffect(() => expand(section), [section, path]);
  const [modal, show] = useState(""),
    [q, set] = useState("");
  const name = titles.get(path);
  const id = loc.pathname.split("/")[2];
  const title = !id
    ? name
    : path === "calls"
      ? get(d.companies, get(d.calls, id).company).name
      : path === "campaigns" && id === "new"
        ? new URLSearchParams(loc.search).has("edit")
          ? "Редактирование кампании"
          : "Новая кампания"
        : path === "companies" || path === "campaigns" || path === "agents"
          ? get(d[path], id).name
          : name;
  const unread = d.notifications.filter((x) => x.status === "Новое").length;
  const toggleLabel = isMobile
    ? "Открыть меню"
    : mini
      ? "Развернуть меню"
      : "Свернуть меню";
  const subMenu = (items: readonly (readonly [string, string])[]) => (
    <SidebarMenuSub>
      {items.map(([key, text]) => (
        <SidebarMenuSubItem key={key}>
          <SidebarMenuSubButton asChild isActive={path === key}>
            <Link
              aria-current={path === key ? "page" : undefined}
              to={"/" + key}
              onClick={() => setOpenMobile(false)}
            >
              {text}
            </Link>
          </SidebarMenuSubButton>
        </SidebarMenuSubItem>
      ))}
    </SidebarMenuSub>
  );
  useEffect(() => {
    show("");
    setOpenMobile(false);
    window.scrollTo(0, 0);
  }, [loc.pathname, loc.search]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        show("Поиск");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      <header className="top">
        {isMobile && <SidebarTrigger aria-label={toggleLabel} />}
        <div className="brand" data-mini={mini}>
          <Link
            inert={mini}
            to="/dashboard"
            aria-label="Agro AI · Обзор"
            title="Обзор"
          >
            <span>
              <Wheat size={21} />
            </span>
            {!mini && "Agro AI"}
          </Link>
          {!isMobile && (
            <SidebarTrigger
              aria-label={toggleLabel}
              aria-expanded={!mini}
              title={toggleLabel}
            />
          )}
        </div>
        <h1 title={title || name}>{title || name}</h1>
        <div className="top-tools">
          <button
            aria-label="Поиск"
            title="Поиск по CRM (Ctrl K)"
            onClick={() => show("Поиск")}
          >
            <Search size={20} />
          </button>
          <Link
            to="/notifications"
            title="Уведомления"
            aria-label={"Уведомления, новых " + unread}
          >
            <Bell size={21} />
            {unread > 0 && <b>{unread}</b>}
          </Link>
          <button
            aria-label="AI-аналитик"
            title="AI-аналитик"
            onClick={() => show("AI-аналитик")}
          >
            <Sparkles size={21} />
          </button>
        </div>
      </header>
      <Sidebar collapsible="icon">
        {isMobile && (
          <SidebarHeader className="menu-head">
            Меню
            <button
              aria-label="Закрыть меню"
              onClick={() => setOpenMobile(false)}
            >
              <XIcon />
            </button>
          </SidebarHeader>
        )}
        <SidebarContent>
          <nav aria-label="Разделы">
            <SidebarGroup>
              <SidebarMenu className="gap-1.5">
                {menu.map((item) => {
                  const { label, icon: Icon } = item;
                  if ("route" in item) {
                    const related = "children" in item ? item.children : [];
                    const inside = related.some(([k]) => k === path);
                    return (
                      <SidebarMenuItem key={label}>
                        <SidebarMenuButton
                          asChild
                          tooltip={label}
                          isActive={path === item.route || (mini && inside)}
                        >
                          <Link
                            aria-label={label}
                            aria-current={
                              path === item.route ? "page" : undefined
                            }
                            to={"/" + item.route}
                            onClick={() => {
                              if (mini && related.length) setOpen(true);
                              setOpenMobile(false);
                            }}
                          >
                            <Icon />
                            <span>{label}</span>
                          </Link>
                        </SidebarMenuButton>
                        {!mini &&
                          (isMobile || inside || path === item.route) &&
                          related.length > 0 &&
                          subMenu(related)}
                      </SidebarMenuItem>
                    );
                  }
                  const open = !mini && expanded === label;
                  return (
                    <SidebarMenuItem key={label}>
                      <SidebarMenuButton
                        aria-label={label}
                        tooltip={label}
                        aria-expanded={open}
                        isActive={!open && section === label}
                        onClick={() => {
                          if (mini) setOpen(true);
                          expand(open ? undefined : label);
                        }}
                      >
                        <Icon />
                        <span>{label}</span>
                        {!mini && (
                          <ChevronRight
                            className={
                              "ml-auto size-3.5! " + (open ? "rotate-90" : "")
                            }
                          />
                        )}
                      </SidebarMenuButton>
                      {open && subMenu(item.items)}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          </nav>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="min-w-0">
        <div
          className={
            "workspace " + (d.settings[7].name === "Компактная" ? "dense" : "")
          }
        >
          {id && (
            <Link className="back-link" to={"/" + path}>
              <ChevronLeft size={16} />
              {name}
            </Link>
          )}
          {children}
        </div>
      </SidebarInset>
      {modal && (
        <Panel title={modal} side={modal !== "Поиск"} close={() => show("")}>
          {modal === "Поиск" ? (
            <>
              <Input
                autoFocus
                placeholder="Предприятия, телефоны, кампании…"
                value={q}
                onChange={(e) => set(e.target.value)}
              />
              <div className="stack search-results">
                {(
                  [
                    "companies",
                    "contacts",
                    "campaigns",
                    "agents",
                    "tasks",
                    "opportunities",
                    "calls",
                  ] as const
                ).flatMap((k) =>
                  d[k]
                    .filter(
                      (r) =>
                        active(r) &&
                        [
                          r.name,
                          r.phone,
                          r.inn,
                          r.product,
                          r.status,
                          k === "calls" ? get(d.companies, r.company).name : "",
                        ]
                          .join(" ")
                          .toLowerCase()
                          .includes(q.toLowerCase()),
                    )
                    .slice(0, 5)
                    .map((r) => (
                      <Link
                        className="info"
                        key={r.id}
                        onClick={() => show("")}
                        to={
                          r.live
                            ? "/live?id=" + r.id
                            : "/" +
                              k +
                              (["tasks", "opportunities", "contacts"].includes(
                                k,
                              )
                                ? "?id="
                                : "/") +
                              r.id
                        }
                      >
                        {titles.get(k)} · {r.name || fmt(r.created)} {r.product}
                      </Link>
                    )),
                )}
              </div>
            </>
          ) : (
            <Assistant />
          )}
        </Panel>
      )}
    </>
  );
}
export function Shell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <Layout>{children}</Layout>
    </SidebarProvider>
  );
}
