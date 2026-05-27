"use client";

import React from "react";

export default function DifficultyBadge({ difficulty }: { difficulty: 'Easy'|'Moderate'|'Hard' }) {
  const cls = difficulty === 'Easy' ? 'easy' : difficulty === 'Hard' ? 'hard' : 'mod';
  return (
    <span className={`difficulty-badge ${cls}`}>{difficulty}</span>
  );
}
