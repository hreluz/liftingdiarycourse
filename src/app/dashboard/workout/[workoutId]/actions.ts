"use server"

import { z } from "zod"
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { format } from "date-fns"
import { updateWorkout } from "@/data/workouts"

const updateWorkoutSchema = z.object({
  workoutId: z.number(),
  name: z.string().min(1, "Workout name is required").max(100),
  date: z.coerce.date(),
})

export async function updateWorkoutAction(input: { workoutId: number; name: string; date: Date }) {
  const { userId } = await auth()
  if (!userId) redirect("/sign-in")

  const { workoutId, name, date } = updateWorkoutSchema.parse(input)

  await updateWorkout(workoutId, userId, name, date)

  return { redirectUrl: `/dashboard?date=${format(date, "yyyy-MM-dd")}` }
}
