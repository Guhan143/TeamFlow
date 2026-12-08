
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

export default function TeamLeaderRoute() {
  const user = useAuthStore((state) => state.user);

  if (user?.role !== "team_leader") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
