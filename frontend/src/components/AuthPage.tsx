/** Shared sign-in and sign-up form. */
import { type FormEvent, useState } from "react"
import { Link, useNavigate } from "react-router"
import { ArrowLeft } from "lucide-react"
import { useAuth } from "../auth"
import { HeroBackdrop } from "./HeroBackdrop"
import agentPortrait from "../assets/images/agent-portrait.png"
import logo from "../assets/images/logo.svg"

export type AuthMode = "signin" | "signup"

/** Render the auth form for sign-in or sign-up. */
export function AuthPage({ mode }: { mode: AuthMode }) {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      if (mode === "signup") {
        await register(name, email, password)
      } else {
        await login(email, password)
      }
      navigate("/agents", { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090A0C] text-white lg:grid lg:grid-cols-2">
      <HeroBackdrop />
      <div className="relative z-10 h-[38vh] min-h-[220px] overflow-hidden lg:h-auto lg:min-h-screen">
        <img
          src={agentPortrait}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[center_18%]"
        />
      </div>

      <div className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16 xl:px-24">
        <Link
          to="/"
          className="forge-focus mb-8 inline-flex w-fit items-center gap-1.5 rounded text-[13px] text-[#A2AAB7] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to home
        </Link>
        <img src={logo} alt="AgentForge" className="h-8 w-auto self-start" />
        <h1 className="font-display mt-8 text-[28px] font-bold tracking-[-0.03em] text-white">
          {mode === "signin" ? "Sign in" : "Create account"}
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[#9AA2AF]">
          {mode === "signin"
            ? "Use your email and password to open your workspace."
            : "Name your account, then sign in with email and a password of at least 8 characters."}
        </p>

        <form onSubmit={handleSubmit} className="mt-8 max-w-[420px] space-y-4" noValidate>
          {mode === "signup" && (
            <div>
              <label htmlFor="auth-name" className="mb-1.5 block text-[12px] text-[#A2AAB7]">
                Name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
              />
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-[12px] text-[#A2AAB7]">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-[12px] text-[#A2AAB7]">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
            />
          </div>
          {error && (
            <p role="alert" className="text-[13px] text-rose-400">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="forge-btn-primary forge-focus h-11 w-full cursor-pointer rounded-[8px] text-[14px] font-semibold disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? "Please wait" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-[13px] text-[#929AA7]">
          {mode === "signin" ? "New to AgentForge? " : "Already have an account? "}
          <Link
            to={mode === "signin" ? "/sign-up" : "/sign-in"}
            className="forge-focus rounded font-medium text-white underline-offset-4 hover:underline"
          >
            {mode === "signin" ? "Create account" : "Sign in"}
          </Link>
        </p>
      </div>
    </main>
  )
}
