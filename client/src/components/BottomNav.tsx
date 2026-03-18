import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/", label: "首页" },
  { to: "/favorites", label: "收藏" },
  { to: "/profile", label: "我的" }
];

export const BottomNav = () => {
  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `bottom-nav__item${isActive ? " bottom-nav__item--active" : ""}`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
};
