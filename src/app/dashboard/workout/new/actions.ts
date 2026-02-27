"use server"

import { z } from "zod"
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { format } from "date-fns"
import { createWorkout } from "@/data/workouts"

const createWorkoutSchema = z.object({
  name: z.string().min(1, "Workout name is required").max(100),
  date: z.coerce.date(),
})

export async function createWorkoutAction(input: { name: string; date: Date }) {
  const { userId } = await auth()
  if (!userId) redirect("/sign-in")

  const { name, date } = createWorkoutSchema.parse(input)

  await createWorkout(userId, name, date)

  return { redirectUrl: `/dashboard?date=${format(date, "yyyy-MM-dd")}` }
}
