// src/pages/StudentDashboard.jsx
import React, { useEffect, useState } from "react";
import { logout } from "../authService";
import { pb } from "../pocketbase";
import { useNavigate } from "react-router-dom";

function StudentDashboard() {
  const navigate = useNavigate();

  // ===== QUIZZES STATE =====
  const [quizzes, setQuizzes] = useState([]);
  const [quizzesLoading, setQuizzesLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // quiz attempts (full objects + ids)
  const [attempts, setAttempts] = useState([]);
  const [attemptedQuizIds, setAttemptedQuizIds] = useState([]);

  // active quiz state
  const [activeQuiz, setActiveQuiz] = useState(null); // quiz_data
  const [activeQuizId, setActiveQuizId] = useState(null); // quizzes record id
  const [activeTeacherName, setActiveTeacherName] = useState("");
  const [liveMinutes, setLiveMinutes] = useState(null);

  // quiz modal UI
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(null); // seconds
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // search
  const [searchTerm, setSearchTerm] = useState("");

  // ===== CHAT STATE =====
  const initialAssistantMessage = {
    sender: "assistant",
    text:
      "Hi! Welcome to Studify. I'm your AI study assistant. " +
      "Ask me for notes, explanations, or summaries of your topics.",
  };
  const [messages, setMessages] = useState([initialAssistantMessage]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // ===== STUDENT INFO =====
  const studentName = pb.authStore.model?.name || "Student";
  const studentEmail = pb.authStore.model?.email || "";
  const studentId = pb.authStore.model?.id || null;

  // ===== HELPER: teacher name from created_by expand =====
  const getTeacherName = (quizRecord) => {
    const creator = quizRecord.expand?.created_by;
    if (!creator) return "Unknown Teacher";
    return (
      creator.name ||
      creator.username ||
      creator.email ||
      creator.id ||
      "Unknown Teacher"
    );
  };

  // ===== HELPER: format time mm:ss =====
  const formatTime = (sec) => {
    if (sec == null || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" + s : s}`;
  };

  // ===== HELPER: is quiz attempted at all =====
  const isAttempted = (quizId) => attemptedQuizIds.includes(quizId);

  // ===== HELPER: is attempted within 3 hours =====
  const isAttemptWithin3Hours = (quizId) => {
    const attempt = attempts.find((a) => a.quiz_id === quizId);
    if (!attempt) return false;
    const attemptTime = new Date(attempt.created).getTime();
    const now = Date.now();
    const hoursPassed = (now - attemptTime) / (1000 * 60 * 60);
    return hoursPassed < 3;
  };

  // ===== LOAD QUIZZES + ATTEMPTS =====
  useEffect(() => {
    async function fetchData() {
      try {
        if (!studentId) {
          setQuizzesLoading(false);
          return;
        }

        setLoadError("");

        // load all quizzes with created_by expanded
        const quizList = await pb.collection("quizzes").getFullList({
          sort: "-created",
          expand: "created_by",
        });

        setQuizzes(quizList);

        // load student's attempts
        const attemptsList = await pb.collection("quiz_attempts").getFullList({
          filter: `student_id = "${studentId}"`,
        });

        setAttempts(attemptsList);
        setAttemptedQuizIds(attemptsList.map((a) => a.quiz_id));
      } catch (err) {
        console.error("Failed to load quizzes or attempts:", err);
        setLoadError("Unable to load quizzes right now.");
      } finally {
        setQuizzesLoading(false);
      }
    }

    fetchData();
  }, [studentId]);

  // ===== TIMER EFFECT (auto-submit) =====
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!showQuizModal || !activeQuiz) return;
    if (timeLeft === null) return;

    if (timeLeft <= 0) {
      if (!quizSubmitted) {
        // auto submit when time runs out
        submitQuiz(true);
      }
      return;
    }

    const t = setTimeout(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, showQuizModal, activeQuiz, quizSubmitted]);

  // ===== AUTO-CLOSE MODAL AFTER SUBMIT =====
  useEffect(() => {
    if (quizSubmitted && showQuizModal) {
      const t = setTimeout(() => {
        setShowQuizModal(false);
        setActiveQuiz(null);
        setActiveQuizId(null);
        setActiveTeacherName("");
        setLiveMinutes(null);
        setCurrentIndex(0);
        setAnswers({});
        setTimeLeft(null);
      }, 500); // small delay so user briefly sees "submitted" text
      return () => clearTimeout(t);
    }
  }, [quizSubmitted, showQuizModal]);

  // ===== LOGOUT (auto submit if quiz open) =====
  const handleLogout = async () => {
    try {
      if (activeQuiz && !quizSubmitted && activeQuizId && studentId) {
        // auto-submit silently before logout
        await submitQuiz(true);
      }
    } catch (err) {
      console.error("Error auto-submitting on logout:", err);
    } finally {
      logout();
      navigate("/");
    }
  };

  // ===== SELECT QUIZ FROM SIDEBAR =====
  const handleSelectQuiz = (quizRecord) => {
    setSubmitError("");
    setLoadError("");

    // if already attempted, NEVER allow opening (just greyed out, no action)
    if (isAttempted(quizRecord.id)) {
      return;
    }

    const qData = quizRecord.quiz_data;
    if (!qData || !Array.isArray(qData.questions) || qData.questions.length === 0) {
      // silently ignore invalid quiz
      return;
    }

    setActiveQuiz(qData);
    setActiveQuizId(quizRecord.id);
    setActiveTeacherName(getTeacherName(quizRecord));
    const lm = quizRecord.live_minutes || 20;
    setLiveMinutes(lm);

    setCurrentIndex(0);
    setAnswers({});
    setQuizSubmitted(false);
    setAutoSubmitted(false);
    setSubmitError("");

    setTimeLeft(lm * 60);
    setShowQuizModal(true);
  };

  // ===== SELECT ANSWER =====
  const handleSelectAnswer = (opt) => {
    if (!activeQuiz || !showQuizModal) return;
    if (timeLeft !== null && timeLeft <= 0) return;
    if (quizSubmitted) return;

    setAnswers((prev) => ({
      ...prev,
      [currentIndex]: opt,
    }));
  };

  // ===== NEXT QUESTION =====
  const handleNextQuestion = () => {
    if (!activeQuiz) return;
    if (currentIndex < activeQuiz.questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  // ===== SUBMIT QUIZ (auto or manual) =====
  const submitQuiz = async (auto = false) => {
    if (!activeQuiz || !activeQuizId) return;
    if (quizSubmitted) return;
    if (!studentId) return;

    const total = activeQuiz.questions.length;
    let correct = 0;

    activeQuiz.questions.forEach((q, i) => {
      if (answers[i] === q.answer) correct++;
    });

    setQuizSubmitted(true);
    setAutoSubmitted(auto);
    setSubmitError("");

    try {
      const createdAttempt = await pb.collection("quiz_attempts").create({
        student_id: studentId,
        student_name: studentName,
        student_email: studentEmail,
        quiz_id: activeQuizId,
        score: correct,
        total: total,
        answers: answers,
        auto_submitted: auto,
      });

      // update state so 3-hour logic works immediately
      setAttempts((prev) => [...prev, createdAttempt]);
      setAttemptedQuizIds((prev) =>
        prev.includes(activeQuizId) ? prev : [...prev, activeQuizId]
      );
    } catch (err) {
      console.error("Failed to save quiz attempt:", err);
      setSubmitError("We could not save your quiz attempt. Please inform your teacher.");
    }
  };

  // ===== CHAT: send message =====
  const handleSendMessage = async () => {
    const trimmed = chatInput.trim();
    if (!trimmed) return;

    const newUserMessage = { sender: "user", text: trimmed };
    setMessages((prev) => [...prev, newUserMessage]);
    setChatInput("");
    setChatLoading(true);

    try {
      // using same endpoint as admin (/admin-chat)
      const res = await fetch("http://localhost:5000/admin-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages,
        }),
      });

      if (!res.ok) {
        console.error("AI request failed with status", res.status);
        setMessages((prev) => [
          ...prev,
          {
            sender: "assistant",
            text:
              "I'm having trouble connecting to the study assistant right now. Please try again later.",
          },
        ]);
        return;
      }

      const data = await res.json();
      const aiText =
        data.reply ||
        "I'm here to help, but something went wrong with the AI response.";

      setMessages((prev) => [...prev, { sender: "assistant", text: aiText }]);
    } catch (err) {
      console.error("AI request error:", err);
      setMessages((prev) => [
        ...prev,
        {
          sender: "assistant",
          text:
            "I couldn't reach the study assistant service. Please try again later.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // ===== CHAT: clear chat =====
  const handleClearChat = () => {
    setMessages([initialAssistantMessage]);
  };

  // ===== FILTER QUIZZES =====
  const searchedQuizzes = quizzes.filter((q) =>
    getTeacherName(q).toLowerCase().includes(searchTerm.toLowerCase())
  );

  // apply 3-hour visibility rule:
  const visibleQuizzes = searchedQuizzes.filter((qz) => {
    const attempted = isAttempted(qz.id);
    if (!attempted) return true; // never attempted → always visible
    // attempted → show only within 3 hours
    return isAttemptWithin3Hours(qz.id);
  });

  const currentQuestion =
    activeQuiz && activeQuiz.questions
      ? activeQuiz.questions[currentIndex]
      : null;

  const isLastQuestion =
    activeQuiz && currentQuestion
      ? currentIndex === activeQuiz.questions.length - 1
      : false;

  return (
    <div className="min-h-screen w-full flex bg-gradient-to-br from-purple-500 via-pink-300 to-indigo-500 text-white">
      {/* ========== LEFT SIDEBAR: QUIZ LIST + SEARCH ========== */}
      <aside className="w-80 bg-white/15 backdrop-blur-xl border-r border-white/20 flex flex-col p-4">
        {/* Student Info */}
        <div className="mb-4">
          <p className="text-xs uppercase tracking-wide text-white/70">
            Student Panel
          </p>
          <h2 className="text-xl font-semibold truncate">{studentName}</h2>
          <p className="text-xs text-white/70 truncate">{studentEmail}</p>
        </div>

        {/* Search */}
        <div className="mb-3">
          <input
            type="text"
            placeholder="Search by teacher name..."
            className="w-full px-3 py-2 rounded-xl bg-white/80 text-gray-900 text-sm placeholder-gray-500 focus:outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Load error (inline) */}
        {loadError && (
          <p className="text-[11px] text-yellow-200 mb-2">{loadError}</p>
        )}

        {/* Quiz List */}
        <div className="flex-1 overflow-y-auto mt-1">
          {quizzesLoading && (
            <p className="text-xs text-white/80">Loading quizzes…</p>
          )}

          {!quizzesLoading && visibleQuizzes.length === 0 && (
            <p className="text-xs text-white/80">
              No quizzes available for this search.
            </p>
          )}

          {!quizzesLoading && visibleQuizzes.length > 0 && (
            <ul className="space-y-2 text-sm">
              {visibleQuizzes.map((qz) => {
                const teacherName = getTeacherName(qz);
                const attempted = isAttempted(qz.id);

                return (
                  <li
                    key={qz.id}
                    className={`rounded-xl px-3 py-2 border border-white/20 transition ${
                      attempted
                        ? "bg-emerald-500/40 cursor-not-allowed"
                        : "bg-white/10 hover:bg-white/20 cursor-pointer"
                    }`}
                    onClick={() => {
                      if (!attempted) handleSelectQuiz(qz);
                    }}
                  >
                    <p className="font-semibold truncate">{qz.title}</p>
                    <p className="text-[11px] text-white/80 truncate">
                      👨‍🏫 {teacherName}
                    </p>
                    <p className="text-[11px] text-white/70">
                      ⏱ {qz.live_minutes || 20} min{" "}
                      {attempted && (
                        <span className="ml-1 text-yellow-300 font-semibold">
                          • Attempted
                        </span>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Logout */}
        <div className="pt-3">
          <button
            className="w-full bg-red-500/80 hover:bg-red-500 rounded-xl px-3 py-2 text-sm font-semibold flex items-center justify-center gap-2"
            onClick={handleLogout}
          >
            Sign Out ↩
          </button>
        </div>
      </aside>

      {/* ========== MAIN: CHATGPT-LIKE STUDY CHAT ========== */}
      <main className="flex-1 flex flex-col p-6">
        <section className="flex-1 bg-white/15 backdrop-blur-xl rounded-3xl shadow-lg border border-white/20 flex flex-col overflow-hidden">
          {/* Chat messages */}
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
            {chatLoading && (
              <p className="text-xs text-white/80">Thinking…</p>
            )}
          </div>

          {/* Chat input + actions */}
          <div className="border-t border-white/20 p-4 space-y-3 bg-white/5">
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Ask for notes, explanations, or help with your study topics..."
                className="flex-1 px-4 py-2.5 rounded-2xl bg-white/80 text-gray-900 text-sm placeholder-gray-500 focus:outline-none"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              />
              <button
                onClick={handleSendMessage}
                disabled={chatLoading}
                className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-sm font-semibold shadow disabled:opacity-60"
              >
                Send →
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <p className="text-white/80">
                Tip: Ask, “Create short revision notes on [topic]”.
              </p>
              <button
                onClick={handleClearChat}
                className="px-3 py-1.5 rounded-2xl bg-red-500/80 hover:bg-red-500 text-xs font-semibold"
              >
                🧹 Clear Chat
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ========== QUIZ MODAL (POPUP, NO CLOSE BUTTON) ========== */}
      {showQuizModal && activeQuiz && currentQuestion && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white text-gray-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 relative">
            {/* Header with title + timer */}
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-xl font-semibold">
                  📝 {activeQuiz.title}
                </h2>
                {activeTeacherName && (
                  <p className="text-xs text-gray-500">
                    Teacher: {activeTeacherName}
                  </p>
                )}
                {liveMinutes && (
                  <p className="text-xs text-gray-500">
                    Time limit: {liveMinutes} min
                  </p>
                )}
              </div>

              {timeLeft !== null && (
                <div className="px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold shadow">
                  ⏱ {formatTime(timeLeft)}
                </div>
              )}
            </div>

            <hr className="mb-4" />

            {/* Question */}
            <div className="mb-3">
              <p className="text-sm font-medium mb-2">
                Question {currentIndex + 1} of {activeQuiz.questions.length}
              </p>
              <p className="mb-3">{currentQuestion.question}</p>

              <div className="space-y-2">
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = answers[currentIndex] === opt;
                  const disabled =
                    quizSubmitted || (timeLeft !== null && timeLeft <= 0);

                  return (
                    <button
                      key={idx}
                      disabled={disabled}
                      onClick={() => handleSelectAnswer(opt)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm border ${
                        isSelected
                          ? "bg-purple-600 text-white border-purple-500"
                          : "bg-gray-100 hover:bg-gray-200 border-gray-300"
                      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-xs text-gray-500 mt-2">
              Any unanswered question will be counted as incorrect.
            </p>

            {/* Footer buttons + status (NO CLOSE BUTTON) */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="text-xs text-gray-500">
                {quizSubmitted && (
                  <span>
                    {autoSubmitted
                      ? "Time ran out. Your quiz has been submitted."
                      : "Your quiz has been submitted."}
                  </span>
                )}
                {!quizSubmitted &&
                  timeLeft !== null &&
                  timeLeft <= 0 && (
                    <span>Submitting your quiz…</span>
                  )}
                {submitError && (
                  <span className="text-red-600 block mt-1">
                    {submitError}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {!isLastQuestion && (
                  <button
                    onClick={handleNextQuestion}
                    disabled={
                      quizSubmitted || (timeLeft !== null && timeLeft <= 0)
                    }
                    className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-sm font-semibold disabled:opacity-60"
                  >
                    Next →
                  </button>
                )}

                {isLastQuestion && !quizSubmitted && (
                  <button
                    onClick={() => submitQuiz(false)}
                    disabled={
                      quizSubmitted || (timeLeft !== null && timeLeft <= 0)
                    }
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    Submit Quiz
                  </button>
                )}

                {/* No Close button on purpose */}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDashboard;
