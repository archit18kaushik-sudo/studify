import React, { useState } from "react";
import { login, registerStudent } from "../authService";
import { useNavigate } from "react-router-dom";

export default function AuthPage({ setRole }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      const role = await login(email, password);

      localStorage.setItem("pb_role", role);
      setRole(role); 

      if (role === "admin") navigate("/admin");
      else navigate("/student");
    } catch (err) {
      alert("Login failed: " + err.message);
    }
  };

  const handleStudentRegister = async () => {
    try {
      await registerStudent({ name, email, password });
      alert("Registered successfully!");
      setMode("login");
    } catch (err) {
      alert("Registration failed: " + err.message);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-[#f2d8ff] via-[#e9cff8] to-[#d8e7ff] px-12">

      <div className="flex w-full max-w-7xl items-start justify-between gap-10">

        {/* LEFT HERO SECTION */}
        <div className="w-[55%]">
          {/* Logo */}
          <div className="flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center text-white text-xl shadow-md">
              ✦
            </div>
            <h1 className="text-2xl font-semibold text-purple-900">Studify</h1>
          </div>

          {/* Introducing */}
          <div className="inline-flex items-center gap-2 bg-white/70 rounded-full px-4 py-1.5 text-sm font-medium text-purple-700 shadow">
            <span className="text-purple-600">✦</span> Introducing Studify
          </div>

          {/* Title */}
          <h1 className="mt-5 text-5xl font-bold leading-tight text-gray-900">
            AI Study Assistant <br />
            with <span className="bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">Smart Learning</span>
          </h1>

          <p className="text-purple-700 font-medium mt-4">
            Your AI Study Companion
          </p>

          <p className="text-gray-700 mt-3 max-w-md leading-relaxed">
            Connect with an AI that adapts to your study needs.
            From summarizing content to creating quizzes,
            Studify helps you learn more effectively.
          </p>

          <div className="flex gap-4 mt-6">
            <button className="px-6 py-2.5 rounded-full text-white font-medium bg-gradient-to-r from-purple-600 to-pink-500 shadow hover:opacity-90 transition">
              Get Started
            </button>

            <button className="px-6 py-2.5 rounded-full text-purple-700 font-medium bg-white/80 shadow hover:bg-white transition">
              Learn More
            </button>
          </div>
        </div>

        {/* RIGHT LOGIN CARD */}
        <div className="bg-white/80 backdrop-blur-2xl rounded-2xl shadow-xl 
                        p-8 w-full max-w-sm h-[600px] flex flex-col border border-white/40 z-20">

          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-pink-500 
                            rounded-xl flex items-center justify-center text-white text-2xl shadow-md">
              ✦
            </div>
          </div>

          <h1 className="text-2xl font-semibold text-center text-purple-900">Studify</h1>
          <p className="text-center text-purple-700 text-sm mb-5">
            Your AI-powered study companion
          </p>

          {/* Switch */}
          <div className="flex mb-5 rounded-lg overflow-hidden border border-white/60 text-sm">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 py-2 font-medium ${
                mode === "login"
                  ? "bg-white text-purple-700"
                  : "bg-transparent text-gray-100"
              }`}
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => setMode("student-register")}
              className={`flex-1 py-2 font-medium ${
                mode === "student-register"
                  ? "bg-white text-purple-700"
                  : "bg-transparent text-gray-100"
              }`}
            >
              Register
            </button>
          </div>

          {mode === "student-register" && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-2.5 rounded-lg mb-3 bg-white/70 placeholder-gray-500 text-gray-900 text-sm"
            />
          )}

          <input
            type="email"
            placeholder="Email"
            className="w-full p-2.5 rounded-lg mb-3 bg-white/70 placeholder-gray-500 text-gray-900 text-sm"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            className="w-full p-2.5 rounded-lg mb-4 bg-white/70 placeholder-gray-500 text-gray-900 text-sm"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            type="button"
            onClick={mode === "login" ? handleLogin : handleStudentRegister}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-500 text-white py-2.5 rounded-lg 
                       font-medium shadow hover:opacity-90 transition text-sm"
          >
            {mode === "login" ? "Sign In →" : "Create Account"}
          </button>

          <div className="flex items-center my-4">
            <div className="flex-1 h-px bg-gray-300" />
            <p className="px-3 text-gray-600 text-xs">or continue with</p>
            <div className="flex-1 h-px bg-gray-300" />
          </div>

          <button
            type="button"
            className="w-full py-2 rounded-lg bg-white text-gray-700 shadow flex items-center justify-center gap-2 text-sm hover:bg-gray-100 transition"
          >
            <img
              src="https://www.svgrepo.com/show/475656/google-color.svg"
              className="w-4 h-4"
            />
            Google
          </button>

          <p className="text-center mt-5 text-purple-700 text-sm">
            {mode === "login" ? (
              <>
                Don't have an account?{" "}
                <span
                  onClick={() => setMode("student-register")}
                  className="font-medium cursor-pointer hover:underline"
                >
                  Sign up
                </span>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <span
                  onClick={() => setMode("login")}
                  className="font-medium cursor-pointer hover:underline"
                >
                  Login
                </span>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
