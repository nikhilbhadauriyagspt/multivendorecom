// Centralized API Handler for Mobile Application

// IMPORTANT: Replace this IP with your computer's local IP (e.g. 192.168.1.5)
// if you are testing the app on a physical Android/iOS phone over Wi-Fi.
// 'http://10.0.2.2:3000' is the standard loopback IP pointing to the host machine from the Android Emulator.
export const BASE_URL = "http://192.168.10.95:3000";

export async function apiRequest(endpoint: string, method: "GET" | "POST" | "DELETE" | "PUT" = "GET", body?: any) {
  const url = `${BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const options: RequestInit = {
    method,
    headers,
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Request failed");
    }
    return data;
  } catch (error: any) {
    console.error(`API Error [${method} ${endpoint}]:`, error);
    throw error;
  }
}
