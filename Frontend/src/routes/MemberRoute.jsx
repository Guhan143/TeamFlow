
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

export default function MemberRoute() {
  const user = useAuthStore((state) => state.user);

  if (user?.role !== "member") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
