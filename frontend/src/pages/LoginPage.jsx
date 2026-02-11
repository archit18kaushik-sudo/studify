import { useState } from "react";
import { login } from "../authService";
import { useNavigate } from "react-router-dom";

export default function LoginPage({ setRole }) {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    try {
      const role = await login(email, password);

      localStorage.setItem("pb_role", role);
      setRole(role); // 🔥 required

      if (role === "admin") nav("/admin");
      else nav("/student");
    } catch (e) {
      alert("Login failed: " + e.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-end bg-gradient-to-br from-purple-400 via-pink-300 to-blue-300 px-8">

      <div className="bg-white/30 backdrop-blur-xl p-10 w-full max-w-sm rounded-3xl shadow-2xl border border-white/40 h-[650px] flex flex-col justify-start">

        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-500 rounded-2xl flex items-center justify-center text-white text-3xl shadow-md">
            ✦
          </div>
          <h1 className="mt-3 text-3xl font-bold text-purple-900">Studify</h1>
          <p className="text-purple-800 text-sm">Your AI-powered study companion</p>
        </div>

        <div className="bg-white/60 p-4 rounded-xl shadow-inner text-sm mb-6">
          <p className="text-purple-700 font-semibold flex items-center gap-1">
            <span className="text-pink-600 text-lg">📘</span> 
            Smart learning starts here
          </p>
          <p className="text-gray-700 mt-1">
            Sign in to access personalized study assistance and AI-powered tools.
          </p>
        </div>

        <input
          type="email"
          placeholder="Email"
          className="w-full p-3 rounded-lg mb-3 bg-white/80 placeholder-gray-700 text-gray-900"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full p-3 rounded-lg mb-5 bg-white/80 placeholder-gray-700 text-gray-900"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={handleLogin}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-500 text-white py-3 rounded-xl font-semibold shadow-md hover:opacity-90 transition flex items-center justify-center gap-2"
        >
          Sign In →
        </button>

        <div className="flex items-center mt-4 mb-4">
          <div className="flex-1 h-px bg-white/50" />
          <p className="px-2 text-sm text-white/90">OR CONTINUE WITH</p>
          <div className="flex-1 h-px bg-white/50" />
        </div>

        <button className="w-full bg-white/80 text-gray-800 py-3 rounded-xl shadow hover:bg-white transition flex items-center justify-center gap-3">
          <img
            src="https://www.svgrepo.com/show/475656/google-color.svg"
            className="w-5 h-5"
            alt="google"
          />
          Google
        </button>

        <p className="mt-5 text-center text-purple-900 text-sm">
          Don’t have an account?{" "}
          <span
            onClick={() => nav("/register")}
            className="font-semibold cursor-pointer hover:underline"
          >
            Sign up
          </span>
        </p>

      </div>
    </div>
  );
}
