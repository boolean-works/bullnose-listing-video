import { connection } from "next/server"
import { json } from "@/lib/guard"
import { switches } from "@/lib/switches"

/** Which adapters are on. Names and booleans only: never a key. */
export async function GET() {
  await connection()
  return json(switches())
}
