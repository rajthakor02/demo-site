import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
export const CART_COOKIE = "safety_demo_cart";
export async function getCartId() {
  const jar = await cookies();
  let id = jar.get(CART_COOKIE)?.value;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    id = randomUUID();
    jar.set(CART_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  }
  return id;
}
