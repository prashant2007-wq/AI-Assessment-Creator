"use client";

import React from "react";

export default function FormCard({ title, icon, children }: { title: React.ReactNode; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="glass-panel" style={{ padding: 24 }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>{icon}{title}</h3>
      <div>{children}</div>
    </div>
  );
}
