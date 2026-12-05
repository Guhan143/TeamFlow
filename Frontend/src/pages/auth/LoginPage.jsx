import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Workflow,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { authService } from "../../services/authService";
import { useAuthStore } from "../../stores/authStore";
import ThemeToggle from "../../components/common/ThemeToggle";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";

function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await authService.login({
        email: formData.email,
        password: formData.password,
      });

      setAuth(response);

      navigate("/dashboard", { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      {/* Theme Toggle */}
      <div className="fixed right-6 top-6 z-50">
        <ThemeToggle />
      </div>

      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-xl lg:grid-cols-2">
        {/* Left panel */}
        <div className="hidden flex-col justify-between bg-indigo-600 p-12 text-white lg:flex">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/15 p-3">
                <Workflow size={28} />
              </div>
              <span className="text-2xl font-bold">TeamFlow</span>
            </div>

            <div className="mt-24">
              <h1 className="text-4xl font-bold leading-tight">
                Manage your team.
                <br />
                Deliver better work.
              </h1>
              <p className="mt-5 max-w-sm leading-7 text-indigo-100">
                Bring your people, projects, tasks and progress together in one
                organized workspace.
              </p>
            </div>
          </div>

          <p className="text-sm text-indigo-200">
            © {new Date().getFullYear()} TeamFlow. All rights reserved.
          </p>
        </div>

        {/* Login form */}
        <div className="flex items-center justify-center p-7 sm:p-12">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[var(--tf-primary)] p-3 text-white">
                  <Workflow size={25} />
                </div>
                <span className="text-2xl font-bold">TeamFlow</span>
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-[var(--tf-primary)]">
                Welcome back
              </p>
              <h2 className="mt-2 text-3xl font-bold">
                Sign in to your account
              </h2>
              <p className="mt-2 text-sm text-[var(--tf-muted)]">
                Enter your credentials to access your workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <Input
                  label="Email address"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="relative">
                <Input
                  label="Password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-[39px] text-[var(--tf-muted)] hover:text-[var(--tf-text)]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  className="text-sm font-medium text-[var(--tf-primary)] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                className="w-full"
                loading={loading}
                disabled={loading}
              >
                Sign In <ArrowRight size={18} />
              </Button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-sm text-[var(--tf-muted)]">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-[var(--tf-primary)] hover:underline"
                >
                  Create account
                </Link>
              </p>
            </div>

            <div className="mt-8 border-t border-[var(--tf-border)] pt-6 text-center">
              <p className="text-xs text-[var(--tf-muted)]">
                Secure team workspace · Role-based access
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;