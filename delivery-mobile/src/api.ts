// Local development Server URL
export const BASE_URL = "http://192.168.10.69:3000";

export async function apiRequest(endpoint: string, method: "GET" | "POST" | "DELETE" | "PUT" = "GET", body?: any) {
  const url = `${BASE_URL}${endpoint}`;
  try {
    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();
    if (!response.ok) {
      return { error: data.error || "Something went wrong" };
    }
    return { data };
  } catch (err: any) {
    console.error(`API Error [${method} ${endpoint}]:`, err);
    return { error: "Network request failed. Is the server running?" };
  }
}
