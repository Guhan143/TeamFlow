
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

export default function ManagerRoute() {
  const user = useAuthStore((state) => state.user);

  if (user?.role !== "team_manager") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
