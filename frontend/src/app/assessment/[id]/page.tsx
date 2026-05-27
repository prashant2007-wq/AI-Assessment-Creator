"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAssignmentStore } from "@/store/useAssignmentStore";
import { 
  ArrowLeft, 
  Printer, 
  RefreshCw, 
  AlertTriangle, 
  Loader2
} from "lucide-react";
import DifficultyBadge from '@/components/DifficultyBadge';

export default function AssessmentDetails() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { 
    currentAssignment, 
    loading, 
    error, 
    fetchAssignment, 
    regenerateAssignment 
  } = useAssignmentStore();

  // Student details input states (editable in UI, printable on lines)
  const [studentName, setStudentName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [classSection, setClassSection] = useState("");

  useEffect(() => {
    if (id) {
      fetchAssignment(id);
    }
  }, [id, fetchAssignment]);

  const handlePrint = () => {
    window.print();
  };

  const handleRegenerate = async () => {
    if (confirm("Are you sure you want to regenerate this question paper? This will overwrite the current questions.")) {
      await regenerateAssignment(id);
      // Redirect back to create?resume=id to watch real-time socket progress
      router.push(`/create?resume=${id}`);
    }
  };

  if (loading && !currentAssignment) {
    return (
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "80px 0"
      }}>
        <Loader2 size={40} className="animate-spin" color="var(--color-primary)" style={{ animation: "spin 1s linear infinite" }} />
        <p style={{ marginTop: "16px", color: "var(--text-secondary)" }}>Fetching formal examination paper...</p>
      </div>
    );
  }

  if (error || !currentAssignment) {
    return (
      <div style={{
        maxWidth: "600px",
        margin: "80px auto",
        padding: "24px"
      }}>
        <div className="glass-panel" style={{ padding: "40px", textAlign: "center" }}>
          <AlertTriangle size={48} color="#f87171" style={{ marginBottom: "20px" }} />
          <h3 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "8px" }}>Failed to load paper</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginBottom: "24px" }}>
            {error || "The requested assessment archive could not be located in the database."}
          </p>
          <Link href="/" style={{ textDecoration: "none" }}>
            <button className="glow-btn">
              <ArrowLeft size={16} />
              Return to Cockpit
            </button>
          </Link>
        </div>
      </div>
    );
  }

  // Calculate Total Marks
  const totalMarks = currentAssignment.generatedPaper?.sections.reduce((acc, sec) => {
    return acc + sec.questions.reduce((qAcc, q) => qAcc + q.marks, 0);
  }, 0) || 0;

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#ffffff" }}>
      
      {/* Premium Navigation Header (Hidden on Print) */}
      <header className="no-print" style={{
        borderBottom: "1px solid var(--border-subtle)",
        background: "rgba(255, 255, 255, 0.95)",
        backdropFilter: "blur(12px)",
        position: "sticky",
        top: 0,
        zIndex: 50,
        padding: "16px 40px"
      }}>
        <div style={{
          maxWidth: "1000px",
          margin: "0 auto",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <Link href="/" style={{ color: "var(--text-secondary)", display: "flex", alignItems: "center", textDecoration: "none" }}>
              <ArrowLeft size={20} />
            </Link>
            <h2 style={{ fontSize: "18px", fontWeight: 700 }}>AI Assessment Paper Viewer</h2>
          </div>

          <div className="action-bar" style={{ display: "flex", gap: "12px" }}>
            {/* Regenerate Action */}
            <button 
              onClick={handleRegenerate}
              style={{
                background: "rgba(15, 23, 42, 0.04)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "8px",
                color: "var(--text-primary)",
                padding: "10px 18px",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.2s"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(139, 92, 246, 0.1)";
                e.currentTarget.style.borderColor = "var(--color-primary)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.04)";
                e.currentTarget.style.borderColor = "var(--border-subtle)";
              }}
            >
              <RefreshCw size={16} />
              Regenerate Paper
            </button>

            {/* Print Action */}
            <button onClick={handlePrint} className="glow-btn" style={{ padding: "10px 20px" }}>
              <Printer size={16} />
              Print / Save PDF
            </button>
          </div>
        </div>
      </header>

      {/* Printable Exam Sheet Container */}
      <main style={{
        maxWidth: "900px",
        width: "100%",
        margin: "40px auto 100px",
        padding: "0 24px"
      }}>
        
        {/* Core Glass Sheet (styled as white paper when printing) */}
        <article className="print-page" style={{
          background: "#ffffff",
          border: "1px solid var(--border-subtle)",
          borderRadius: "20px",
          padding: "50px",
          boxShadow: "0 20px 50px rgba(15, 23, 42, 0.08)",
          color: "var(--text-primary)"
        }}>
          
          {/* Paper Heading header */}
          <div className="print-header" style={{
            textAlign: "center",
            borderBottom: "3px double var(--border-subtle)",
            paddingBottom: "24px",
            marginBottom: "30px"
          }}>
            <h1 style={{ 
              fontSize: "26px", 
              fontWeight: 800, 
              color: "var(--text-primary)", 
              marginBottom: "8px",
              fontFamily: "var(--font-heading)"
            }}>
              {currentAssignment.title.toUpperCase()}
            </h1>
            
            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "center", 
              color: "var(--text-secondary)", 
              fontSize: "14px", 
              fontWeight: 500,
              maxWidth: "600px",
              margin: "12px auto 0"
            }}>
              <span>Maximum Marks: {totalMarks} Marks</span>
              <span>•</span>
              <span>Time Allowed: 3 Hours</span>
              <span>•</span>
              <span>Date: {new Date(currentAssignment.dueDate).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
            </div>
          </div>

          {/* Student details writable lines */}
          <section style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "24px",
            marginBottom: "40px",
            paddingBottom: "24px",
            borderBottom: "1px solid var(--border-subtle)"
          }}>
            {/* Student Name */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                Student Name:
              </span>
              <input
                type="text"
                className="student-field-line"
                placeholder="Write Name"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                style={{
                  background: "transparent",
                  border: "none",
                  borderBottom: "1px dashed var(--text-muted)",
                  color: "var(--text-primary)",
                  fontSize: "14px",
                  fontWeight: 600,
                  width: "100%",
                  outline: "none",
                  paddingBottom: "4px"
                }}
              />
            </div>

            {/* Roll Number */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                Roll Number:
              </span>
              <input
                type="text"
                className="student-field-line"
                placeholder="Write Roll No."
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                style={{
                  background: "transparent",
                  border: "none",
                  borderBottom: "1px dashed var(--text-muted)",
                  color: "var(--text-primary)",
                  fontSize: "14px",
                  fontWeight: 600,
                  width: "100%",
                  outline: "none",
                  paddingBottom: "4px"
                }}
              />
            </div>

            {/* Class Section */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                Class / Section:
              </span>
              <input
                type="text"
                className="student-field-line"
                placeholder="Write Section"
                value={classSection}
                onChange={(e) => setClassSection(e.target.value)}
                style={{
                  background: "transparent",
                  border: "none",
                  borderBottom: "1px dashed var(--text-muted)",
                  color: "var(--text-primary)",
                  fontSize: "14px",
                  fontWeight: 600,
                  width: "100%",
                  outline: "none",
                  paddingBottom: "4px"
                }}
              />
            </div>
          </section>

          {/* Standard General Instructions */}
          <section className="print-section" style={{ marginBottom: "40px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "10px" }}>General Instructions:</h3>
            <ul style={{ 
              color: "var(--text-secondary)", 
              fontSize: "13px", 
              lineHeight: 1.6, 
              paddingLeft: "20px" 
            }}>
              <li>All questions are compulsory and carry marks as indicated against them.</li>
              <li>Read each question carefully before attempting it.</li>
              <li>Write clearly, legibly, and support answers with equations or diagrams where applicable.</li>
              {currentAssignment.additionalInstructions && (
                <li><strong>Custom syllabus guidance:</strong> {currentAssignment.additionalInstructions.replace("Focus on custom syllabus: \n", "").substring(0, 150)}...</li>
              )}
            </ul>
          </section>

          {/* Render Sections (Section A, Section B, Section C) */}
          {currentAssignment.generatedPaper?.sections.map((section, sIdx) => (
            <section key={sIdx} className="print-section" style={{ marginBottom: "45px" }}>
              
              {/* Section Header */}
              <div style={{
                background: "rgba(15, 23, 42, 0.04)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "10px",
                padding: "16px 20px",
                marginBottom: "24px"
              }}>
                <h2 style={{ 
                  fontSize: "18px", 
                  fontWeight: 800, 
                  color: "var(--text-primary)",
                  letterSpacing: "-0.01em"
                }}>
                  {section.title}
                </h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginTop: "4px", fontWeight: 500 }}>
                  {section.instruction}
                </p>
              </div>

              {/* Questions list inside section */}
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                {section.questions.map((q, qIdx) => (
                  <div 
                    key={qIdx} 
                    className="print-question"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "24px"
                    }}
                  >
                    {/* Question body */}
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                        <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>Q{qIdx + 1}.</span>
                        <div style={{ flex: 1 }}>
                          {/* Question text with options parsed if MCQ */}
                          <p style={{ 
                            fontSize: "15px", 
                            lineHeight: 1.6, 
                            color: "var(--text-primary)",
                            whiteSpace: "pre-line"
                          }}>{q.text}</p>
                        </div>
                      </div>
                    </div>

                    {/* Metadata tags: Difficulty & Marks */}
                    <div style={{ 
                      display: "flex", 
                      alignItems: "center", 
                      gap: "12px",
                      flexShrink: 0
                    }}>
                      <DifficultyBadge difficulty={q.difficulty} />
                      
                      <span style={{ 
                        fontSize: "13px", 
                        fontWeight: 700, 
                        color: "var(--color-primary)" 
                      }}>
                        [{q.marks} Mark{q.marks > 1 ? 's' : ''}]
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </article>
      </main>
      
      {/* Injected Print Styles override */}
      <style jsx global>{`
        @media print {
          body {
            background: #ffffff !important;
          }
          header {
            display: none !important;
          }
          main {
            margin: 0 !important;
            padding: 0 !important;
            max-width: 100% !important;
          }
          article.print-page {
            background: #ffffff !important;
            border: none !important;
            border-radius: 0 !important;
            padding: 20mm !important;
            box-shadow: none !important;
            color: #000000 !important;
          }
          article.print-page h1, 
          article.print-page h2, 
          article.print-page h3, 
          article.print-page p,
          article.print-page li,
          article.print-page span {
            color: #000000 !important;
          }
          .student-field-line {
            border-bottom: 1px solid #000000 !important;
            color: #000000 !important;
          }
          .print-section {
            page-break-inside: avoid !important;
            margin-bottom: 25px !important;
          }
          .print-question {
            page-break-inside: avoid !important;
            border-bottom: 1px dashed #cccccc !important;
            padding-bottom: 12px !important;
            margin-bottom: 12px !important;
          }
          .print-badge {
            border: 1px solid #000000 !important;
            background: transparent !important;
            color: #000000 !important;
            padding: 1px 6px !important;
            font-size: 8pt !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
