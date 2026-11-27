import axios from "axios";
import { supabase } from "../supabaseClient";

export function errorHandler(error: any) {
  let errorMsg = `Error: ${error.response?.data?.detail || error.message}`;
  return errorMsg;
}

const DEFAULT_API_URL = import.meta.env.DEV
  ? "http://localhost:8000"
  : "https://level3finalproject.onrender.com";

export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, ""),
});

api.interceptors.request.use(
  async (config) => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

export async function start() {
  try {
    const response = await api.get(`/health`);
    console.log(response.data.message);
  } catch (error) {
    console.log(errorHandler(error));
  }
}
