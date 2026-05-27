"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAssignmentStore } from "@/store/useAssignmentStore";
import Sidebar from "@/components/Sidebar";
import { 
  PlusCircle, 
  Trash2, 
  AlertTriangle, 
  Search
} from "lucide-react";

export default function Dashboard() {
  const router = useRouter();
  const { assignments, loading, error, fetchAssignments, deleteAssignment } = useAssignmentStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [teacherName] = useState(() => {
    if (typeof window === "undefined") return "";
    const raw = localStorage.getItem("vedaai_teacher");
    if (!raw) return "";
    try {
      const session = JSON.parse(raw) as { name?: string; email?: string };
      return session.name || session.email || "Teacher";
    } catch {
      localStorage.removeItem("vedaai_teacher");
      return "";
    }
  });
  const [authReady] = useState(() => typeof window !== "undefined");

  useEffect(() => {
    if (!authReady) return;
    if (!teacherName) {
      router.replace("/login");
      return;
    }
    fetchAssignments();
  }, [authReady, teacherName, fetchAssignments, router]);

  if (!authReady || !teacherName) {
    return null;
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this assignment? This cannot be undone.")) {
      await deleteAssignment(id);
    }
  };

  const filteredAssignments = assignments.filter((a) =>
    a.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Compute metric stats
  const totalCount = assignments.length;
  const completedCount = assignments.filter(a => a.status === 'completed').length;
  const generatingCount = assignments.filter(a => a.status === 'generating' || a.status === 'pending').length;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-content">
        <div className="topbar-card">
          <div>
            <h1>Assignments</h1>
            <p>Manage and create assignments for your classes.</p>
          </div>
          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <div className="teacher-chip">
              <span>Signed in as</span>
              <strong>{teacherName}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem("vedaai_teacher");
                router.replace("/login");
              }}
              className="ghost-btn"
            >
              Logout
            </button>
          </div>
        </div>

        <section className="stats-grid">
          <article className="stat-card">
            <p className="stat-label">Total Assignments</p>
            <h2>{totalCount}</h2>
          </article>
          <article className="stat-card">
            <p className="stat-label">Ready to Print</p>
            <h2>{completedCount}</h2>
          </article>
          <article className="stat-card">
            <p className="stat-label">Generating</p>
            <h2>{generatingCount}</h2>
          </article>
        </section>

        <section className="assignment-board">
          <div className="board-header">
            <div>
              <p className="page-subtitle">Assignments</p>
              <h2>Track your generated papers</h2>
            </div>
            <div className="search-container">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search assignment"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {loading && assignments.length === 0 ? (
            <div className="empty-board">
              <div className="empty-icon">📝</div>
              <h3>No assignments yet</h3>
              <p>Create your first assignment to start structuring your AI question paper workflow.</p>
              <Link href="/create" className="primary-button">
                <PlusCircle size={16} />
                Create Your First Assignment
              </Link>
            </div>
          ) : error ? (
            <div className="error-card">
              <AlertTriangle size={18} />
              <span>{error}</span>
            </div>
          ) : (
            <div className="assignment-grid">
              {filteredAssignments.map((a) => (
                <Link key={a._id} href={a.status === 'completed' ? `/assessment/${a._id}` : `/create?resume=${a._id}`} className="assignment-card">
                  <div>
                    <div className="card-top-row">
                      <h3>{a.title}</h3>
                      <button className="ghost-icon-button" onClick={(e) => handleDelete(e, a._id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="card-subtext">Assigned on: {new Date(a.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
                    <p className="card-subtext">Due: {new Date(a.dueDate).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
                  </div>
                  <div className="card-footer">
                    {a.status === 'completed' ? (
                      <span className="status-pill completed">Ready to Print</span>
                    ) : a.status === 'failed' ? (
                      <span className="status-pill failed">Generation Failed</span>
                    ) : (
                      <span className="status-pill pending">Generating</span>
                    )}
                    <span className="view-link">View assignment</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
