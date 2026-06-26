export async function getServerSession() {
  // Always return the seeded owner session for single-user mode
  return {
    user: {
      id: "seed_user_id",
      name: "Nifty Trader",
      email: "kundrapubhargav@gmail.com",
      emailVerified: true,
      image: null,
      createdAt: new Date("2026-06-26T00:00:00.000Z"),
      updatedAt: new Date("2026-06-26T00:00:00.000Z"),
    },
    session: {
      id: "seed_session_id",
      userId: "seed_user_id",
      token: "mock_session_token",
      expiresAt: new Date("2036-06-26T00:00:00.000Z"),
      createdAt: new Date(),
      updatedAt: new Date(),
    }
  };
}
