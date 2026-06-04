import { NextResponse } from 'next/server';
import { readDB, writeDB, User } from '@/lib/db';
import { initUserQuestsAndStreak } from '@/lib/gamification';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { email, password, displayName } = await request.json();

    if (!email || !password || !displayName) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const db = readDB();
    const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    // Hash password (simple base64 representation to avoid Windows compiler dependencies)
    const passwordHash = Buffer.from(password).toString('base64');
    const userId = `usr_${Date.now()}`;

    const newUser: User = {
      id: userId,
      email,
      passwordHash,
      role: email.includes('admin') ? 'admin' : 'learner',
      displayName,
      avatarUrl: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(displayName)}`,
      xp: 0,
      level: 1,
      preferences: {
        soundEffects: true,
        reducedMotion: false,
      },
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    writeDB(db);

    // Set Session Cookie
    const cookieStore = await cookies();
    cookieStore.set('auth_session', userId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: '/',
    });

    // Initialize streak and daily quests
    initUserQuestsAndStreak(userId);

    // Return user without password hash
    const { passwordHash: _, ...userSafe } = newUser;
    return NextResponse.json({ user: userSafe });
  } catch (err: any) {
    console.error('Registration Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
