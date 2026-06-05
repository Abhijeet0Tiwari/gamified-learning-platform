import { NextResponse } from 'next/server';

export async function GET() {
  const hasGoogleKeys = 
    process.env.GOOGLE_CLIENT_ID && 
    process.env.GOOGLE_CLIENT_ID.trim() !== "" &&
    process.env.GOOGLE_CLIENT_ID !== "your_google_client_id.apps.googleusercontent.com" &&
    process.env.GOOGLE_CLIENT_SECRET && 
    process.env.GOOGLE_CLIENT_SECRET.trim() !== "" &&
    process.env.GOOGLE_CLIENT_SECRET !== "your_google_client_secret";

  return NextResponse.json({ mockGoogle: !hasGoogleKeys });
}
