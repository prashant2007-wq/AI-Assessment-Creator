"use client";

import Link from "next/link";
import { BookOpen, Home, LayoutList, Sparkles, Settings, Grid } from "lucide-react";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/", label: "My Groups", icon: Grid },
  { href: "/", label: "Assignments", icon: LayoutList },
  { href: "/", label: "AI Teacher's Toolkit", icon: Sparkles },
  { href: "/", label: "My Library", icon: BookOpen }
];

export default function Sidebar() {
  return (
    <aside className="sidebar-panel">
      <div className="sidebar-brand">
        <div className="brand-mark">V</div>
        <div>
          <p className="brand-title">VedaAI</p>
          <p className="brand-subtitle">Teacher Studio</p>
        </div>
      </div>

      <div className="sidebar-cta">
        <Link href="/create" className="primary-button">
          <Sparkles size={16} />
          Create Assignment
        </Link>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link href={item.href} key={item.label} className="nav-item">
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="school-card">
          <div className="school-avatar">D</div>
          <div>
            <p className="school-name">Delhi Public School</p>
            <p className="school-location">Bokaro Steel City</p>
          </div>
        </div>
        <Link href="#" className="footer-link">
          <Settings size={16} /> Settings
        </Link>
      </div>
    </aside>
  );
}
