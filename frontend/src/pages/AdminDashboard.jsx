// src/pages/AdminDashboard.jsx
import React, { useState, useRef } from "react";
import { logout, registerAdmin } from "../authService";
import { pb } from "../pocketbase";
import { useNavigate } from "react-router-dom";

function AdminDashboard() {
  const navigate = useNavigate();

  // ===== QUIZ STATE =====
  const [file, setFile] = useState(null);
  const [questionCount, setQuestionCount] = useState(5);
  const [status, setStatus] = useState("Idle");
  const [quiz, setQuiz] = useState(null);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [timeLimit, setTimeLimit] = useState(30);

  // ===== CHAT STATE =====
  const [messages, setMessages] = useState([
    {
      sender: "assistant",
      text:
        "Hi! Welcome to Studify. I'm your AI study assistant. " +
        "You can upload study materials like PDFs or images, " +
        "and I’ll help you create quizzes or explain the content.",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // ===== HISTORY =====
  const [savedQuizzes, setSavedQuizzes] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // ===== ADMIN CREATE MODAL =====
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");

  const fileInputRef = useRef(null);

  const adminName = pb.authStore.model?.name || "Admin";
  const adminEmail = pb.authStore.model?.email || "";

  // ===== LOGOUT =====
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // ===== SEND CHAT MESSAGE =====
  const handleSendMessage = async () => {
    const trimmed = chatInput.trim();
    if (!trimmed) return;

    const newUserMessage = { sender: "user", text: trimmed };
    setMessages((prev) => [...prev, newUserMessage]);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await fetch("http://localhost:5000/admin-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages,
        }),
      });

      if (!res.ok) throw new Error("AI request failed");

      const data = await res.json();
      const aiText =
        data.reply ||
        "I'm here to help, but something went wrong with the AI response.";

      setMessages((prev) => [...prev, { sender: "assistant", text: aiText }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "assistant",
          text:
            "❌ Sorry, I couldn't connect to the AI service. Please check your backend server.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // ===== FILE HANDLERS =====
  const handleFileSelect = (e) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      setStatus(`Selected: ${f.name}`);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) {
      setFile(f);
      setStatus(`Selected: ${f.name}`);
    }
  };

  const handleDragOver = (e) => e.preventDefault();

  // ===== QUIZ GENERATION =====//
  async function generateQuiz() {
    if (!file) return alert("⚠ Please upload or drop a file first.");
    setStatus("Generating...");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("count", questionCount);

    try {
      const res = await fetch("http://localhost:5000/generate-quiz", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) throw new Error("Failed to generate quiz");

      const data = await res.json();
      const parsedQuiz = JSON.parse(data.quiz);

      setQuiz(parsedQuiz);
      setStatus("Quiz Ready ✔");
      setShowQuizModal(true);
    } catch (err) {
      alert("❌ Error generating quiz: " + err.message);
      setStatus("Error");
    }
  }

  // ===== EDIT QUIZ =====
  const updateQuestionField = (qIndex, field, value) => {
    setQuiz((prev) => {
      if (!prev) return prev;
      const newQuestions = prev.questions.map((q, i) =>
        i === qIndex ? { ...q, [field]: value } : q
      );
      return { ...prev, questions: newQuestions };
    });
  };

  const updateOption = (qIndex, optIndex, value) => {
    setQuiz((prev) => {
      if (!prev) return prev;
      const newQuestions = prev.questions.map((q, i) => {
        if (i !== qIndex) return q;
        const newOptions = q.options.map((opt, oi) =>
          oi === optIndex ? value : opt
        );
        return { ...q, options: newOptions };
      });
      return { ...prev, questions: newQuestions };
    });
  };

  // ===== SAVE QUIZ =====
  async function saveQuizToPocketBase() {
    if (!quiz) return alert("No quiz to save!");
    try {
      await pb.collection("quizzes").create({
        title: quiz.title,
        quiz_data: quiz,
        created_by: pb.authStore.model?.id,
        live_minutes: timeLimit,
      });
      alert("💾 Quiz saved successfully for students!");
    } catch (err) {
      alert("❌ Failed to save quiz: " + err.message);
    }
  }

  // ===== LOAD HISTORY =====
  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      const list = await pb.collection("quizzes").getFullList({
        sort: "-created",
      });
      setSavedQuizzes(list);
    } catch (err) {
      alert("❌ Failed to load saved quizzes: " + err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  // ===== DELETE QUIZ =====
  const deleteQuiz = async (id) => {
    if (!window.confirm("Are you sure you want to delete this quiz?")) return;

    try {
      await pb.collection("quizzes").delete(id);
      setSavedQuizzes((prev) => prev.filter((q) => q.id !== id));
      alert("🗑️ Quiz deleted successfully!");
    } catch (err) {
      alert("❌ Failed to delete quiz: " + err.message);
    }
  };

  // ===== CREATE ADMIN =====
  const handleCreateAdmin = async (e) => {
    e.preventDefault();

    if (!newAdminEmail || !newAdminPassword) {
      alert("Email and password are required.");
      return;
    }

    try {
      await registerAdmin({
        name: newAdminName || "Admin",
        email: newAdminEmail,
        password: newAdminPassword,
      });

      alert("🎉 New admin created!");
      setShowAdminModal(false);
      setNewAdminName("");
      setNewAdminEmail("");
      setNewAdminPassword("");
    } catch (err) {
      alert("❌ Failed to create admin: " + err.message);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-gradient-to-br from-purple-500 via-pink-300 to-indigo-500 text-white">
      {/* ========== LEFT SIDEBAR ========== */}
      <aside className="w-72 bg-white/15 backdrop-blur-xl border-r border-white/20 flex flex-col justify-between p-4">
        <div>
          <div className="mb-6">
            <p className="text-xs uppercase tracking-wide text-white/70">
              Admin Panel
            </p>
            <h2 className="text-xl font-semibold">{adminName}</h2>
            <p className="text-xs text-white/70">{adminEmail}</p>
          </div>

          <div className="space-y-3 text-sm">
            <button
              className="w-full flex items-center justify-between bg-white/20 hover:bg-white/30 rounded-xl px-3 py-2"
              onClick={() => setShowAdminModal(true)}
            >
              <span>+ New Admin</span>
              <span className="text-lg">👤</span>
            </button>

            <button
              className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 rounded-xl px-3 py-2"
              onClick={loadHistory}
            >
              <span>Saved Quizzes</span>
              <span className="text-lg">📚</span>
            </button>
          </div>
        </div>

        <div className="mt-6">
          <button
            className="w-full bg-red-500/80 hover:bg-red-500 rounded-xl px-3 py-2 text-sm font-semibold flex items-center justify-center gap-2"
            onClick={handleLogout}
          >
            Sign Out ↩
          </button>
        </div>
      </aside>

      {/* ========== MAIN CONTENT ========== */}
      <main className="flex-1 flex flex-col p-6 gap-4">
        {/* ===== CHAT SECTION ===== */}
        <section className="flex-[1.3] bg-white/15 backdrop-blur-xl rounded-3xl shadow-lg border border-white/20 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[70%] px-4 py-3 rounded-2xl text-sm shadow-md leading-relaxed ${
                  m.sender === "assistant"
                    ? "bg-white text-gray-900 rounded-tl-none"
                    : "bg-purple-600/90 text-white ml-auto rounded-tr-none"
                }`}
              >
                {m.text}
              </div>
            ))}
            {chatLoading && <p className="text-xs text-white/80">Thinking...</p>}
          </div>

          <div className="border-t border-white/20 p-4 space-y-3 bg-white/5">
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Ask something..."
                className="flex-1 px-4 py-2.5 rounded-2xl bg-white/80 text-gray-900 text-sm"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              />
              <button
                onClick={handleSendMessage}
                disabled={chatLoading}
                className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-sm font-semibold"
              >
                Send →
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3 text-xs font-medium">
              <button
                className="bg-white/20 hover:bg-white/30 rounded-2xl py-2 shadow flex items-center justify-center gap-2"
                onClick={generateQuiz}
              >
                🧠 Create Quiz
              </button>

              <button
                className="bg-white/10 hover:bg-white/20 rounded-2xl py-2 shadow flex items-center justify-center gap-2"
                onClick={() => fileInputRef.current?.click()}
              >
                ⬆ Upload
              </button>

              <button
                className="bg-white/10 hover:bg-white/20 rounded-2xl py-2 shadow flex items-center justify-center gap-2"
                onClick={loadHistory}
              >
                📜 History
              </button>

              <button
                className="bg-red-500/70 hover:bg-red-500 rounded-2xl py-2 shadow flex items-center justify-center gap-2"
                onClick={() =>
                  setMessages([
                    {
                      sender: "assistant",
                      text:
                        "Chat cleared! How can I help you with quizzes or study materials?",
                    },
                  ])
                }
              >
                🧹 Clear
              </button>
            </div>

            <input
              type="file"
              accept=".pdf,image/*,.txt,.doc,.docx"
              ref={fileInputRef}
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>
        </section>

        {/* ===== QUIZ BUILDER + HISTORY ===== */}
        <section className="grid grid-cols-2 gap-4 mt-2">
          {/* QUIZ BUILDER */}
          <div className="bg-gradient-to-br from-pink-300/70 via-purple-300/70 to-indigo-300/70 rounded-3xl p-5 text-sm text-white shadow border border-white/40">
            <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
              <span>📄</span> Quiz Builder
            </h2>

            <div
              className="mb-4 rounded-2xl border border-dashed border-white/70 bg-white/20 px-4 py-6 flex flex-col items-center cursor-pointer hover:bg-white/30"
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
            >
              <p className="text-sm font-medium mb-1">
                Drag & drop PDF / images here
              </p>
              <p className="text-xs text-white/80">or click to browse files</p>

              {file && (
                <p className="mt-2 text-xs text-white">
                  Selected: <span className="font-semibold">{file.name}</span>
                </p>
              )}
            </div>

            <div className="mb-3">
              <span className="block mb-1 flex items-center gap-2">
                <span>🧮</span> Number of questions
              </span>
              <select
                className="w-full bg-white/95 text-gray-900 rounded-xl px-3 py-2"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
              >
                {[5, 10, 15, 20].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs mt-2">
              Status: <span className="font-semibold">{status}</span>
            </p>
          </div>

          {/* QUIZ HISTORY */}
          <div className="bg-white/15 backdrop-blur-xl rounded-3xl p-4 shadow border border-white/25 max-h-[45vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                📚 Quiz History
              </h2>

              <button
                className="text-xs bg-white/20 hover:bg-white/30 rounded-full px-3 py-1"
                onClick={loadHistory}
              >
                Refresh
              </button>
            </div>

            {historyLoading && (
              <p className="text-sm text-white/80">Loading saved quizzes…</p>
            )}

            {!historyLoading && savedQuizzes.length === 0 && (
              <p className="text-sm text-white/80">
                No quizzes saved yet. Generate and save one first.
              </p>
            )}

            {!historyLoading && savedQuizzes.length > 0 && (
              <ul className="space-y-2 text-sm">
                {savedQuizzes.map((qz) => (
                  <li
                    key={qz.id}
                    className="bg-white/15 rounded-xl px-3 py-2 border border-white/15 flex items-start justify-between"
                  >
                    <div>
                      <p className="font-semibold">{qz.title}</p>
                      <p className="text-xs text-white/75">
                        Live for:{" "}
                        {qz.live_minutes ? `${qz.live_minutes} min` : "N/A"}
                      </p>
                      <p className="text-xs text-white/70">
                        {new Date(qz.created).toLocaleString()}
                      </p>
                    </div>

                    <button
                      onClick={() => deleteQuiz(qz.id)}
                      className="text-red-400 hover:text-red-600 text-xs font-semibold ml-3"
                    >
                      ❌ Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      {/* ADMIN CREATION MODAL */}
      {showAdminModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white text-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-xl font-semibold mb-4">Create New Admin</h2>

            <form onSubmit={handleCreateAdmin} className="space-y-3 text-sm">
              <div>
                <label className="block mb-1 font-medium">Name</label>
                <input
                  type="text"
                  className="w-full border rounded-lg px-3 py-2"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                />
              </div>

              <div>
                <label className="block mb-1 font-medium">Email</label>
                <input
                  type="email"
                  className="w-full border rounded-lg px-3 py-2"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block mb-1 font-medium">Password</label>
                <input
                  type="password"
                  className="w-full border rounded-lg px-3 py-2"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdminModal(false)}
                  className="px-3 py-2 text-sm rounded-lg border"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 text-sm rounded-lg bg-purple-600 text-white hover:bg-purple-700"
                >
                  Create Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUIZ EDIT MODAL */}
      {showQuizModal && quiz && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white text-gray-900 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto p-6">
            <h2 className="text-2xl font-semibold mb-4">
              📝 Generated Quiz:{" "}
              <input
                className="border-b border-gray-300 outline-none px-1 text-xl w-full"
                value={quiz.title}
                onChange={(e) =>
                  setQuiz((prev) =>
                    prev ? { ...prev, title: e.target.value } : prev
                  )
                }
              />
            </h2>

            <div className="mb-5">
              <label className="block text-sm font-medium mb-1 flex items-center gap-2">
                ⏱ Time Limit: <span>{timeLimit} minutes</span>
              </label>
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={timeLimit}
                onChange={(e) => setTimeLimit(Number(e.target.value))}
                className="w-full"
              />

              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>5 min</span>
                <span>60 min</span>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              {quiz.questions.map((q, idx) => (
                <div
                  key={idx}
                  className="border rounded-xl p-3 bg-gray-50 space-y-2"
                >
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Question {idx + 1}
                    </label>
                    <input
                      className="w-full border rounded-lg px-2 py-1 text-sm"
                      value={q.question}
                      onChange={(e) =>
                        updateQuestionField(idx, "question", e.target.value)
                      }
                    />
                  </div>

                  <div>
                    <p className="text-xs font-semibold mb-1">Options</p>
                    <div className="grid grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => (
                        <input
                          key={oi}
                          className="border rounded-lg px-2 py-1 text-sm"
                          value={opt}
                          onChange={(e) =>
                            updateOption(idx, oi, e.target.value)
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Correct Answer
                    </label>
                    <select
                      className="border rounded-lg px-2 py-1 text-sm"
                      value={q.answer}
                      onChange={(e) =>
                        updateQuestionField(idx, "answer", e.target.value)
                      }
                    >
                      {q.options.map((opt, oi) => (
                        <option key={oi} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    className="mt-1 text-xs text-red-600 hover:underline"
                    onClick={() =>
                      setQuiz((prev) => ({
                        ...prev,
                        questions: prev.questions.filter(
                          (_qq, i) => i !== idx
                        ),
                      }))
                    }
                  >
                    ❌ Remove this question
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <button
                className="px-3 py-2 text-sm rounded-lg border"
                onClick={() => {
                  setQuiz(null);
                  setStatus("Idle");
                  setShowQuizModal(false);
                }}
              >
                Create New
              </button>

              <button
                className="px-3 py-2 text-sm rounded-lg bg-green-600 text-white hover:bg-green-700"
                onClick={saveQuizToPocketBase}
              >
                Save for Students
              </button>

              <button
                className="px-3 py-2 text-sm rounded-lg bg-gray-800 text-white hover:bg-gray-900"
                onClick={() => setShowQuizModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
