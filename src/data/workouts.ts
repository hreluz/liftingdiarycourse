import { db } from "@/db"
import { workouts, workoutExercises, exercises, sets } from "@/db/schema"
import { eq, and, gte, lt } from "drizzle-orm"

export async function createWorkout(userId: string, name: string, date: Date) {
  const [workout] = await db
    .insert(workouts)
    .values({ userId, name, startedAt: date })
    .returning()

  return workout
}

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
    .leftJoin(workoutExercises, eq(workoutExercises.workoutId, workouts.id))
    .leftJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .leftJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        eq(workouts.userId, userId),
        gte(workouts.startedAt, startOfDay),
        lt(workouts.startedAt, endOfDay)
      )
    )
}

export type WorkoutRow = Awaited<ReturnType<typeof getWorkoutsForUserByDate>>[number]

export async function getWorkoutById(workoutId: number, userId: string) {
  const [workout] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
    .limit(1)

  return workout
}

export async function updateWorkout(workoutId: number, userId: string, name: string, date: Date) {
  await db
    .update(workouts)
    .set({ name, startedAt: date, updatedAt: new Date() })
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
}
