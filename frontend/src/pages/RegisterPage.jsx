import { useState } from "react";
import { registerStudent } from "../authService";
import { useNavigate } from "react-router-dom";

export default function RegisterPage() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleRegister = async () => {
    try {
      await registerStudent({ name, email, password });
      alert("Student Registered!");
      nav("/");
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="reg-wrapper">
      <h1>Create Student Account</h1>

      <input placeholder="Full Name"
        value={name} onChange={(e) => setName(e.target.value)} />

      <input placeholder="Email"
        value={email} onChange={(e) => setEmail(e.target.value)} />

      <input placeholder="Password" type="password"
        value={password} onChange={(e) => setPassword(e.target.value)} />

      <button onClick={handleRegister}>Register</button>
    </div>
  );
}
