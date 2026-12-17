import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  Link,
} from "react-router-dom";
import { Toaster } from "sonner";
import { Shell } from "@/components/layout/Shell";
import { CRM, Company } from "@/pages/CRM";
import { Calls, Call, Live } from "@/pages/Calls";
import { Campaign, Campaigns, Wizard } from "@/pages/Campaigns";
import { Dashboard, Analytics } from "@/pages/Reports";
import { Agents, Agent, Settings, Notifications } from "@/pages/System";
import { Assistant } from "@/pages/Assistant";
import "@fontsource-variable/inter";
import "@/styles/index.css";
function App() {
  const loc = useLocation();
  return (
    <Shell>
      <Routes location={loc} key={loc.pathname}>
        {Object.entries({
          dashboard: <Dashboard />,
          live: <Live />,
          campaigns: <Campaigns />,
          "campaigns/new": <Wizard />,
          "campaigns/:id": <Campaign />,
          calls: <Calls />,
          "calls/:id": <Call />,
          companies: <CRM kind="companies" />,
          "companies/:id": <Company />,
          contacts: <CRM kind="contacts" />,
          tasks: <CRM kind="tasks" />,
          opportunities: <CRM kind="opportunities" />,
          analytics: <Analytics />,
          assistant: <Assistant />,
          agents: <Agents />,
          "agents/:id": <Agent />,
          telephony: <Settings phone />,
          notifications: <Notifications />,
          settings: <Settings />,
        }).map(([k, element]) => (
          <Route key={k} path={"/" + k} element={element} />
        ))}
        <Route path="*" element={<Navigate replace to="/dashboard" />} />
      </Routes>
      <Toaster position="bottom-right" />
    </Shell>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
