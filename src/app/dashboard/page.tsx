import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { eq, and, gte, lt } from "drizzle-orm"
import { db } from "@/db"
import { workouts, workoutExercises, exercises, sets } from "@/db/schema"
import { DatePicker } from "@/components/date-picker"

interface PageProps {
  searchParams: Promise<{ date?: string }>
}

function parseDate(dateStr: string | undefined): Date {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split("-").map(Number)
    return new Date(year, month - 1, day)
  }
  const today = new Date()
  return new Date(today.getFullYear(), today.getMonth(), today.getDate())
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const { userId } = await auth()
  if (!userId) redirect("/")

  const { date: dateParam } = await searchParams
  const selectedDate = parseDate(dateParam)

  const dayStart = new Date(selectedDate)
  dayStart.setHours(0, 0, 0, 0)
  const dayEnd = new Date(selectedDate)
  dayEnd.setHours(23, 59, 59, 999)

  const rows = await db
    .select({
      workoutId: workouts.id,
      workoutName: workouts.name,
      workoutStartedAt: workouts.startedAt,
      workoutCompletedAt: workouts.completedAt,
      workoutCreatedAt: workouts.createdAt,
      exerciseName: exercises.name,
      workoutExerciseId: workoutExercises.id,
      workoutExerciseOrder: workoutExercises.order,
      setId: sets.id,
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
        gte(workouts.createdAt, dayStart),
        lt(workouts.createdAt, dayEnd)
      )
    )
    .orderBy(workouts.id, workoutExercises.order, sets.order)

  // Group rows into structured workout objects
  type SetRow = { id: number; setNumber: number; reps: number; weight: string | null; order: number }
  type ExerciseRow = { workoutExerciseId: number; order: number; name: string; sets: SetRow[] }
  type WorkoutRow = {
    id: number
    name: string | null
    startedAt: Date | null
    completedAt: Date | null
    createdAt: Date
    exercises: ExerciseRow[]
  }

  const workoutMap = new Map<number, WorkoutRow>()

  for (const row of rows) {
    if (!workoutMap.has(row.workoutId)) {
      workoutMap.set(row.workoutId, {
        id: row.workoutId,
        name: row.workoutName,
        startedAt: row.workoutStartedAt,
        completedAt: row.workoutCompletedAt,
        createdAt: row.workoutCreatedAt,
        exercises: [],
      })
    }
    const workout = workoutMap.get(row.workoutId)!

    if (row.workoutExerciseId === null || row.exerciseName === null) continue

    let exercise = workout.exercises.find(
      (e) => e.workoutExerciseId === row.workoutExerciseId
    )
    if (!exercise) {
      exercise = {
        workoutExerciseId: row.workoutExerciseId,
        order: row.workoutExerciseOrder!,
        name: row.exerciseName,
        sets: [],
      }
      workout.exercises.push(exercise)
    }

    if (row.setId !== null) {
      exercise.sets.push({
        id: row.setId,
        setNumber: row.setNumber!,
        reps: row.reps!,
        weight: row.weight ?? null,
        order: row.setOrder!,
      })
    }
  }

  const workoutList = Array.from(workoutMap.values())

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Workouts</h1>
        <DatePicker selected={selectedDate} />
      </div>

      {workoutList.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No workouts logged for this day.
        </p>
      ) : (
        <ul className="space-y-4">
          {workoutList.map((workout) => (
            <li
              key={workout.id}
              className="rounded-lg border bg-card text-card-foreground p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-medium">
                  {workout.name ?? `Workout #${workout.id}`}
                </h2>
                <span className="text-xs text-muted-foreground">
                  {workout.completedAt ? "Completed" : "In progress"}
                </span>
              </div>

              {workout.exercises.length === 0 ? (
                <p className="text-sm text-muted-foreground">No exercises.</p>
              ) : (
                <ul className="space-y-3">
                  {workout.exercises.map((ex) => (
                    <li key={ex.workoutExerciseId}>
                      <p className="text-sm font-medium mb-1">{ex.name}</p>
                      {ex.sets.length > 0 && (
                        <table className="w-full text-xs text-muted-foreground">
                          <thead>
                            <tr className="text-left border-b">
                              <th className="pb-1 font-medium">Set</th>
                              <th className="pb-1 font-medium">Reps</th>
                              <th className="pb-1 font-medium">Weight</th>
                            </tr>
                          </thead>
                          <tbody>
                            {ex.sets.map((s) => (
                              <tr key={s.id} className="border-b last:border-0">
                                <td className="py-1">{s.setNumber}</td>
                                <td className="py-1">{s.reps}</td>
                                <td className="py-1">
                                  {s.weight ? `${s.weight} lbs` : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
