import { NextResponse } from "next/server";
import { userRegister } from "@/actions/auth";

export async function POST(request: Request) {
  try {
    const { name, email, password, phone, otp } = await request.json();
    if (!name || !email || !password || !phone || !otp) {
      return NextResponse.json({ error: "Please fill in all registration fields." }, { status: 400 });
    }
    const formData = new FormData();
    formData.append("name", name);
    formData.append("email", email);
    formData.append("password", password);
    formData.append("phone", phone);
    formData.append("otp", otp);

    const result = await userRegister(null, formData);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to register user." }, { status: 500 });
  }
}
