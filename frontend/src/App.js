import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState } from "react";

import AuthPage from "./pages/AuthPage";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import StudentDashboard from "./pages/StudentDashboard";

function App() {
  const [role, setRole] = useState(localStorage.getItem("pb_role"));

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AuthPage setRole={setRole} />} />
        <Route path="/login" element={<LoginPage setRole={setRole} />} />

        <Route
          path="/admin"
          element={role === "admin" ? <AdminDashboard /> : <Navigate to="/" />}
        />

        <Route
          path="/student"
          element={role === "student" ? <StudentDashboard /> : <Navigate to="/" />}
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
