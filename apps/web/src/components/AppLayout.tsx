import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";

type AppLayoutProps = {
  children: ReactNode;
};

function AppLayout({ children }: AppLayoutProps) {
  const { user } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar__brand">
          <div className="sidebar__logo">P</div>

          <div>
            <p className="sidebar__brand-name">PulseOps</p>
            <p className="sidebar__brand-label">Monitoring</p>
          </div>
        </div>

        <nav className="sidebar__nav">
          <NavLink
            to="/app"
            className={({ isActive }) =>
              `sidebar__nav-link ${
                isActive ? "sidebar__nav-link--active" : ""
              }`
            }
          >
            Dashboard
          </NavLink>

          <a className="sidebar__nav-link sidebar__nav-link--disabled">
            Monitors
          </a>

          <a className="sidebar__nav-link sidebar__nav-link--disabled">
            Incidents
          </a>

          <a className="sidebar__nav-link sidebar__nav-link--disabled">
            Settings
          </a>
        </nav>

        <div className="sidebar__user">
          <div className="sidebar__avatar">
            {user?.name?.charAt(0).toUpperCase() ?? "U"}
          </div>

          <div>
            <p className="sidebar__user-name">{user?.name}</p>
            <p className="sidebar__user-email">{user?.email}</p>
          </div>
        </div>
      </aside>

      <div className="app-content">
        {children}
      </div>
    </div>
  );
}

export default AppLayout;