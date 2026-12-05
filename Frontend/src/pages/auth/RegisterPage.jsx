import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Workflow,
  Eye,
  EyeOff,
  ArrowRight,
  UserRound,
} from "lucide-react";
import ThemeToggle from "../../components/common/ThemeToggle";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { authService } from "../../services/authService";


function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");


  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
  });


  const handleChange = (event) => {
    const { name, value } = event.target;


    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));


    setError("");
  };


  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await authService.register({
        name: formData.full_name,
        email: formData.email,
        password: formData.password,
      });

      navigate("/login", {
        replace: true,
        state: {
          message: "Registration successful. Please sign in.",
        },
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--tf-bg)] px-4 py-10 text-[var(--tf-text)]">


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
                Build better teams.
                <br />
                Achieve more together.
              </h1>


              <p className="mt-5 max-w-sm leading-7 text-indigo-100">
                Create your workspace and bring your projects,
                people and tasks together in one place.
              </p>
            </div>
          </div>


          <p className="text-sm text-indigo-200">
            © {new Date().getFullYear()} TeamFlow. All rights reserved.
          </p>
        </div>


        {/* Register form */}
        <div className="flex items-center justify-center p-7 sm:p-12">
          <div className="w-full max-w-md">


            <div className="mb-8 lg:hidden">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[var(--tf-primary)] p-3 text-white">
                  <Workflow size={25} />
                </div>
                <span className="text-2xl font-bold">TeamFlow</span>
              </div>
            </div>


            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-[var(--tf-primary)]">
                Get started
              </p>


              <h2 className="mt-2 text-3xl font-bold">
                Create your account
              </h2>


              <p className="mt-2 text-sm text-[var(--tf-muted)]">
                Enter your details to create your TeamFlow account.
              </p>
            </div>


            <form onSubmit={handleSubmit} className="mt-8 space-y-5">


              <Input
                label="Full name"
                name="full_name"
                type="text"
                placeholder="Enter your full name"
                value={formData.full_name}
                onChange={handleChange}
                required
              />


              <Input
                label="Email address"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />


              <div className="relative">
                <Input
                  label="Password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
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


              <div className="relative">
                <Input
                  label="Confirm password"
                  name="confirm_password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  required
                />


                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-[39px] text-[var(--tf-muted)] hover:text-[var(--tf-text)]"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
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
                Create Account <ArrowRight size={18} />
              </Button>
            </form>


            <div className="mt-8 border-t border-[var(--tf-border)] pt-6 text-center">
              <p className="text-sm text-[var(--tf-muted)]">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-[var(--tf-primary)] hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </div>


          </div>
        </div>
      </div>
    </div>
  );
}


export default RegisterPage;