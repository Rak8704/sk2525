"use client";

import { useSession } from "next-auth/react";

const useCurrentUser = () => {
  const session = useSession();

  // Return user data if available
  return session.data?.user;
};

export default useCurrentUser;
