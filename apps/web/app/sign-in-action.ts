"use server";

import { signIn } from "@project/auth";

export async function signInWithGoogle() {
  await signIn("google", { redirectTo: "/" });
}
