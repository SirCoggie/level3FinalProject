import React, { useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { errorHandler } from "./api";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import * as ui from "../../ui";

const WRONG_LOGIN_MESSAGE =
  "Wrong email or password. If you just signed up, wait a few seconds and try again.";

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);

  const navigate = useNavigate();

  const handleLogin = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setLoading(true);
    setResponse("");

    try {
      const { error } = await signIn(email, password);
      if (error) {
        const message =
          error.code === "invalid_credentials"
            ? WRONG_LOGIN_MESSAGE
            : errorHandler(error);
        setResponse(message);
        toast.error(message);
      } else {
        toast.success("login complete!");
        navigate("/campaigns");
      }
    } catch (error) {
      setResponse(errorHandler(error));
      toast.error(errorHandler(error));
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <>
      <form className={ui.stack} onSubmit={handleLogin}>
        <label className={ui.label}>
          Email
          <input
            type="email"
            className={ui.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="gm@example.com"
            required
          />
        </label>

        <label className={ui.label}>
          Password
          <input
            type="password"
            className={ui.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </label>

        <button
          type="submit"
          className={ui.button("primary")}
          disabled={loading}
        >
          {loading ? "Opening the gates…" : "Enter"}
        </button>
      </form>

      {response && <p className={ui.message(true)}>{response}</p>}
    </>
  );
}
