import { db } from "@/db"
import { workouts, workoutExercises, exercises, sets } from "@/db/schema"
import { eq, and, gte, lt } from "drizzle-orm"

export async function getWorkoutsForUserByDate(userId: string, dateString: string) {
  const startOfDay = new Date(`${dateString}T00:00:00.000Z`)
  const endOfDay = new Date(`${dateString}T23:59:59.999Z`)

  return db
    .select({
      workoutId: workouts.id,
      workoutName: workouts.name,
      startedAt: workouts.startedAt,
      completedAt: workouts.completedAt,
      exerciseName: exercises.name,
      exerciseOrder: workoutExercises.order,
      workoutExerciseId: workoutExercises.id,
      setNumber: sets.setNumber,
      reps: sets.reps,
      weight: sets.weight,
      setOrder: sets.order,
    })
    .from(workouts)
    .innerJoin(workoutExercises, eq(workoutExercises.workoutId, workouts.id))
    .innerJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .innerJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        eq(workouts.userId, userId),
        gte(workouts.createdAt, startOfDay),
        lt(workouts.createdAt, endOfDay)
      )
    )
}

export type WorkoutRow = Awaited<ReturnType<typeof getWorkoutsForUserByDate>>[number]
