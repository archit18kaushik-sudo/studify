
import { pb } from "./pocketbase";

// LOGIN
export async function login(email, password) {
  try {
    const authData = await pb
      .collection("users")
      .authWithPassword(email, password);

    let role = authData.record.role;

  
    if (Array.isArray(role)) {
      role = role[0];        
    }
    if (typeof role === "string") {
      role = role.trim().toLowerCase(); 
    }

    console.log("Normalized role:", role);

    localStorage.setItem("pb_role", role);
    return role;
  } catch (err) {
    console.error("Login error:", err);
    throw err;
  }
}

// LOGOUT
export function logout() {
  pb.authStore.clear();
  localStorage.removeItem("pb_role");
}

// REGISTER STUDENT
export async function registerStudent({ name, email, password }) {
  try {
    return await pb.collection("users").create({
      name,
      email,
      password,
      passwordConfirm: password,
      role: "student",
    });
  } catch (err) {
    console.error("Register student error:", err);
    throw err;
  }
}

// REGISTER ADMIN
export async function registerAdmin({ name, email, password }) {
  try {
    return await pb.collection("users").create({
      name,
      email,
      password,
      passwordConfirm: password,
      role: "admin",
    });
  } catch (err) {
    console.error("Register admin error:", err);
    throw err;
  }
}
