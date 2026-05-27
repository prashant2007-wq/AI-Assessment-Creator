"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAssignmentStore } from "@/store/useAssignmentStore";
import { 
  ArrowLeft, 
  Sparkles, 
  Calendar, 
  Layers, 
  FileText, 
  Loader2, 
  AlertTriangle,
  FileCheck
} from "lucide-react";

function CreateAssignmentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resumeId = searchParams.get("resume");

  const { 
    createAssignment, 
    connectSocket, 
    disconnectSocket, 
    generatingProgress, 
    progressText,
    loading: storeLoading,
    error: storeError
  } = useAssignmentStore();

  // Form States
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [difficultyBalance, setDifficultyBalance] = useState<'Easy' | 'Moderate' | 'Hard' | 'Balanced'>("Balanced");
  const [selectedTypes, setSelectedTypes] = useState<string[]>(["MCQ"]);
  
  // Dynamic Section Configuration States
  const [sections, setSections] = useState([
    { sectionName: "Section A", questionType: "MCQ", questionsCount: 5, marksPerQuestion: 2 }
  ]);

  // Syllabus file reader states
  const [fileText, setFileText] = useState("");
  const [fileName, setFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form Client-side Validation Errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 1. Sync Websocket if resumeId is present in URL
  useEffect(() => {
    if (resumeId) {
      // Connect WebSocket to watch progress
      connectSocket(resumeId, (completedId) => {
        setTimeout(() => {
          router.push(`/assessment/${completedId}`);
        }, 1000);
      });
    }

    return () => {
      disconnectSocket();
    };
  }, [resumeId, connectSocket, disconnectSocket, router]);

  // Adjust default sections when selected question types change
  const handleTypeToggle = (type: string) => {
    let updatedTypes = [...selectedTypes];
    if (selectedTypes.includes(type)) {
      if (selectedTypes.length === 1) return; // Must have at least one type
      updatedTypes = selectedTypes.filter(t => t !== type);
    } else {
      updatedTypes.push(type);
    }
    setSelectedTypes(updatedTypes);

    // Sync sections matching the active types
    const newSections = updatedTypes.map((t, idx) => {
      const existing = sections.find(s => s.questionType === t);
      if (existing) return existing;
      
      const char = String.fromCharCode(65 + idx);
      const count = t === "MCQ" ? 5 : t === "Short Answer" ? 3 : 1;
      const marks = t === "MCQ" ? 2 : t === "Short Answer" ? 5 : 10;
      return {
        sectionName: `Section ${char}`,
        questionType: t,
        questionsCount: count,
        marksPerQuestion: marks
      };
    });
    setSections(newSections);
  };

  const handleSectionChange = (index: number, key: string, value: string | number | boolean) => {
    const updated = [...sections];
    updated[index] = { ...updated[index], [key]: value };
    setSections(updated);
  };

  // Syllabus file drop/select parser
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readSyllabusText(file);
    }
  };

  const readSyllabusText = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      setFileText(e.target?.result as string || "");
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readSyllabusText(file);
    }
  };

  const removeFile = () => {
    setFileName("");
    setFileText("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Validate form entries
  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!title.trim()) newErrors.title = "Assessment topic title is required.";
    
    if (!dueDate) {
      newErrors.dueDate = "Please select a due date.";
    } else {
      const selectedDate = new Date(dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        newErrors.dueDate = "Due date must be in the future.";
      }
    }

    sections.forEach((sec, idx) => {
      if (!sec.sectionName.trim()) {
        newErrors[`secName_${idx}`] = "Section name required.";
      }
      if (sec.questionsCount <= 0 || !Number.isInteger(sec.questionsCount)) {
        newErrors[`secCount_${idx}`] = "Must be > 0.";
      }
      if (sec.marksPerQuestion <= 0 || !Number.isInteger(sec.marksPerQuestion)) {
        newErrors[`secMarks_${idx}`] = "Must be > 0.";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      title,
      dueDate,
      questionTypes: selectedTypes,
      sectionDistribution: sections,
      difficultyBalance,
      additionalInstructions: fileText ? `Focus on custom syllabus: \n${fileText}` : undefined,
      uploadedFile: fileName ? { fileName, contentText: fileText } : undefined
    };

    console.log("Submitting Payload:", payload);
    const created = await createAssignment(payload);
    
    if (created && created._id) {
      // Trigger Websocket resume overlay by pushing ID into query params
      router.push(`/create?resume=${created._id}`);
    }
  };

  // Progress watching view
    if (resumeId) {
    return (
      <div style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        minHeight: "100vh"
      }}>
        <div className="glass-panel progress-overlay" style={{
          maxWidth: "520px",
          width: "100%",
          padding: "40px 32px",
          textAlign: "center"
        }}>
          {/* Glowing Animated Spinner */}
          <div className="progress-ring" style={{
            position: "relative",
            width: "120px",
            height: "120px",
            margin: "0 auto 30px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}>
            <div className="ring" style={{
              position: "absolute",
              width: "100%",
              height: "100%"
            }} />
            
            <div className="percent" style={{
              fontFamily: "var(--font-heading)",
              fontSize: "28px",
              fontWeight: 800,
              color: "var(--text-primary)"
            }}>
              {generatingProgress}%
            </div>
          </div>

          <h2 style={{ fontSize: "22px", fontWeight: 800, marginBottom: "12px" }}>Generating AI Question Paper</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginBottom: "24px", minHeight: "40px" }}>
            {progressText || "Connecting to generator socket..."}
          </p>

          {/* Console logs box */}
          <div style={{
            background: "rgba(241, 245, 249, 0.9)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "10px",
            padding: "16px",
            textAlign: "left",
            fontFamily: "monospace",
            fontSize: "12px",
            color: "var(--text-primary)",
            minHeight: "100px",
            maxHeight: "140px",
            overflowY: "auto",
            marginBottom: "30px"
          }}>
            <p style={{ color: "#34d399" }}>&gt; Connection established successfully.</p>
            {generatingProgress >= 10 && <p style={{ marginTop: "4px" }}>&gt; Job assigned. Configuring model variables...</p>}
            {generatingProgress >= 30 && <p style={{ marginTop: "4px" }}>&gt; Syllabus files parsed. Balancing difficulty nodes...</p>}
            {generatingProgress >= 50 && <p style={{ marginTop: "4px", color: "var(--color-secondary)" }}>&gt; Invoking Gemini AI text generator...</p>}
            {generatingProgress >= 80 && <p style={{ marginTop: "4px" }}>&gt; Structuring JSON and writing to MongoDB...</p>}
            {generatingProgress === 100 && <p style={{ marginTop: "4px", color: "#34d399" }}>&gt; Completed! Rendering paper...</p>}
          </div>

          <div style={{ color: "var(--text-muted)", fontSize: "12px" }}>
            Please keep this tab open. Your paper will load automatically.
          </div>
        </div>
        
        <style jsx global>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Interactive Form entry view
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      {/* Navbar header */}
      <header style={{
        borderBottom: "1px solid var(--border-subtle)",
        background: "rgba(255, 255, 255, 0.95)",
        backdropFilter: "blur(12px)",
        padding: "16px 40px"
      }}>
        <div style={{
          maxWidth: "1000px",
          margin: "0 auto",
          display: "flex",
          alignItems: "center",
          gap: "20px"
        }}>
          <Link href="/" style={{ color: "var(--text-secondary)", display: "flex", alignItems: "center", textDecoration: "none" }}>
            <ArrowLeft size={20} />
          </Link>
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Configure New AI Assessment</h2>
        </div>
      </header>

      {/* Form Content */}
      <main style={{
        maxWidth: "900px",
        width: "100%",
        margin: "40px auto",
        padding: "0 24px"
      }}>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
          
          {/* Section 1: Core details */}
          <div className="glass-panel" style={{ padding: "30px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Layers size={18} color="var(--color-primary)" />
              1. Assessment Properties
            </h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* Title input */}
              <div>
                <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "14px", fontWeight: 600, marginBottom: "8px" }}>
                  Assessment Topic / Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Introduction to Thermodynamics, Calculus I Quiz..."
                  className="premium-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                {errors.title && <p style={{ color: "#f87171", fontSize: "12px", marginTop: "4px" }}>{errors.title}</p>}
              </div>

              {/* Due Date and Difficulty */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "20px"
              }}>
                <div>
                  <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "14px", fontWeight: 600, marginBottom: "8px" }}>
                    Due Date *
                  </label>
                  <div style={{ position: "relative" }}>
                    <Calendar size={16} color="var(--text-muted)" style={{
                      position: "absolute",
                      left: "14px",
                      top: "50%",
                      transform: "translateY(-50%)"
                    }} />
                    <input
                      type="date"
                      className="premium-input"
                      style={{ paddingLeft: "40px" }}
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>
                  {errors.dueDate && <p style={{ color: "#f87171", fontSize: "12px", marginTop: "4px" }}>{errors.dueDate}</p>}
                </div>

                <div>
                  <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "14px", fontWeight: 600, marginBottom: "8px" }}>
                    Cognitive Difficulty Balance
                  </label>
                  <div style={{
                    display: "flex",
                    background: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "10px",
                    padding: "4px",
                    width: "100%"
                  }}>
                    {(['Easy', 'Moderate', 'Hard', 'Balanced'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDifficultyBalance(level)}
                        style={{
                          flex: 1,
                          background: difficultyBalance === level ? "rgba(139, 92, 246, 0.2)" : "transparent",
                          border: difficultyBalance === level ? "1px solid var(--color-primary)" : "1px solid transparent",
                          color: difficultyBalance === level ? "#ffffff" : "var(--text-secondary)",
                          borderRadius: "8px",
                          padding: "8px 0",
                          fontSize: "13px",
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.2s"
                        }}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Questions structure configs */}
          <div className="glass-panel" style={{ padding: "30px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Layers size={18} color="var(--color-primary)" />
              2. Questions & Sections Configurator
            </h3>

            {/* Question Type selector badges */}
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "14px", fontWeight: 600, marginBottom: "12px" }}>
                Select Question Types to Include
              </label>
              <div className="type-toggle" style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                {["MCQ", "Short Answer", "Long Answer"].map((type) => {
                  const isChecked = selectedTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleTypeToggle(type)}
                      style={{
                        background: isChecked ? "var(--color-primary)" : "var(--bg-input)",
                        border: `1px solid ${isChecked ? "var(--color-primary)" : "var(--border-subtle)"}`,
                        color: isChecked ? "#ffffff" : "var(--text-secondary)",
                        borderRadius: "20px",
                        padding: "8px 20px",
                        fontSize: "14px",
                        fontWeight: 600,
                        cursor: "pointer",
                        boxShadow: isChecked ? "0 0 12px var(--color-primary-glow)" : "none",
                        transition: "all 0.2s"
                      }}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Table-based Dynamic Sections distribution */}
            <div>
              <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "14px", fontWeight: 600, marginBottom: "12px" }}>
                Section Structure Specifications
              </label>
              
              <div style={{
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "10px",
                overflow: "hidden"
              }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                  <thead>
                    <tr style={{ background: "rgba(255,255,255,0.02)", borderBottom: "1px solid var(--border-subtle)", textAlign: "left" }}>
                      <th style={{ padding: "14px 16px", color: "var(--text-muted)" }}>Section Name</th>
                      <th style={{ padding: "14px 16px", color: "var(--text-muted)" }}>Type</th>
                      <th style={{ padding: "14px 16px", color: "var(--text-muted)" }}>Questions Count</th>
                      <th style={{ padding: "14px 16px", color: "var(--text-muted)" }}>Marks Per Question</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sections.map((sec, idx) => (
                      <tr key={idx} style={{ borderBottom: idx < sections.length - 1 ? "1px solid var(--border-subtle)" : "none" }}>
                        <td style={{ padding: "12px 16px" }}>
                          <input
                            type="text"
                            className="premium-input"
                            style={{ padding: "8px 12px", fontSize: "13px" }}
                            value={sec.sectionName}
                            onChange={(e) => handleSectionChange(idx, "sectionName", e.target.value)}
                          />
                          {errors[`secName_${idx}`] && <p style={{ color: "#f87171", fontSize: "11px", marginTop: "2px" }}>{errors[`secName_${idx}`]}</p>}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: "var(--color-primary)" }}>
                          {sec.questionType}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <input
                            type="number"
                            className="premium-input"
                            style={{ padding: "8px 12px", fontSize: "13px" }}
                            value={sec.questionsCount}
                            onChange={(e) => handleSectionChange(idx, "questionsCount", parseInt(e.target.value) || 0)}
                          />
                          {errors[`secCount_${idx}`] && <p style={{ color: "#f87171", fontSize: "11px", marginTop: "2px" }}>{errors[`secCount_${idx}`]}</p>}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <input
                            type="number"
                            className="premium-input"
                            style={{ padding: "8px 12px", fontSize: "13px" }}
                            value={sec.marksPerQuestion}
                            onChange={(e) => handleSectionChange(idx, "marksPerQuestion", parseInt(e.target.value) || 0)}
                          />
                          {errors[`secMarks_${idx}`] && <p style={{ color: "#f87171", fontSize: "11px", marginTop: "2px" }}>{errors[`secMarks_${idx}`]}</p>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Section 3: Optional Syllabus drag-and-drop */}
          <div className="glass-panel" style={{ padding: "30px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <FileText size={18} color="var(--color-primary)" />
              3. Reference Material / Syllabus (Optional)
            </h3>

            {/* Drag & Drop area */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`uploader`}
              style={{
                border: `2px dashed ${isDragging ? "var(--color-primary)" : "var(--border-subtle)"}`,
                background: isDragging ? "rgba(139, 92, 246, 0.05)" : "var(--bg-input)",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: "none" }}
                accept=".txt,.md,.json,.csv"
                onChange={handleFileChange}
              />
              
              {fileName ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                  <div style={{ background: "rgba(52, 211, 153, 0.1)", borderRadius: "10px", padding: "10px", color: "#34d399" }}>
                    <FileCheck size={32} />
                  </div>
                  <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{fileName}</span>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>File content read successfully</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile();
                    }}
                    style={{
                      background: "rgba(239, 68, 68, 0.1)",
                      border: "1px solid rgba(239, 68, 68, 0.2)",
                      borderRadius: "6px",
                      color: "#f87171",
                      padding: "4px 10px",
                      fontSize: "12px",
                      marginTop: "12px",
                      cursor: "pointer"
                    }}
                  >
                    Remove File
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                  <FileText size={36} color="var(--text-muted)" />
                  <span style={{ fontWeight: 600 }}>Drag & Drop syllabus file here</span>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Supports .txt, .md, .json, or .csv</span>
                </div>
              )}
            </div>
          </div>

          {/* Form Error or Loading */}
          {storeError && (
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              padding: "16px",
              borderRadius: "10px",
              color: "#f87171"
            }}>
              <AlertTriangle size={20} />
              <span>{storeError}</span>
            </div>
          )}

          {/* Action button */}
          <div style={{ textAlign: "right" }}>
            <button 
              type="submit" 
              className="glow-btn"
              disabled={storeLoading}
              style={{
                fontSize: "16px",
                padding: "16px 36px"
              }}
            >
              {storeLoading ? (
                <>
                  <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} />
                  Queuing Job...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Generate AI Question Paper
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

import { Suspense } from "react";

export default function CreateAssignment() {
  return (
    <Suspense fallback={
      <div style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        background: "var(--bg-deep)",
        color: "var(--text-secondary)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Loader2 size={36} style={{ animation: "spin 1s linear infinite", color: "var(--color-primary)" }} />
          <span>Initializing generator configuration...</span>
        </div>
      </div>
    }>
      <CreateAssignmentForm />
    </Suspense>
  );
}
