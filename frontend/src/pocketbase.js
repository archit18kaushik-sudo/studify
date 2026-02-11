import PocketBase from "pocketbase";

export const pb = new PocketBase("http://127.0.0.1:8090");


const saved = localStorage.getItem("pb_auth_cookie");

if (saved) {
  try {
    pb.authStore.loadFromCookie(saved);
  } catch (err) {
    console.warn("Failed to load auth cookie:", err);
  }
}


pb.authStore.onChange(() => {
  const cookie = pb.authStore.exportToCookie();
  localStorage.setItem("pb_auth_cookie", cookie);
});
