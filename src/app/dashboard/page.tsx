import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { format } from "date-fns"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getWorkoutsForUserByDate, WorkoutRow } from "@/data/workouts"
import { DatePicker } from "./DatePicker"

interface PageProps {
  searchParams: Promise<{ date?: string }>
}

function groupByWorkoutAndExercise(rows: WorkoutRow[]) {
  const workoutMap = new Map<
    number,
    {
      workoutId: number
      workoutName: string | null
      exercises: Map<
        number,
        { name: string; order: number; sets: { setNumber: number; reps: number; weight: string | null }[] }
      >
    }
  >()

  for (const row of rows) {
    if (!workoutMap.has(row.workoutId)) {
      workoutMap.set(row.workoutId, {
        workoutId: row.workoutId,
        workoutName: row.workoutName,
        exercises: new Map(),
      })
    }

    const workout = workoutMap.get(row.workoutId)!

    if (row.workoutExerciseId === null) continue

    if (!workout.exercises.has(row.workoutExerciseId)) {
      workout.exercises.set(row.workoutExerciseId, {
        name: row.exerciseName,
        order: row.exerciseOrder,
        sets: [],
      })
    }

    workout.exercises.get(row.workoutExerciseId)!.sets.push({
      setNumber: row.setNumber,
      reps: row.reps,
      weight: row.weight,
    })
  }

  return Array.from(workoutMap.values()).map((w) => ({
    ...w,
    exercises: Array.from(w.exercises.values()).sort((a, b) => a.order - b.order),
  }))
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const { userId } = await auth()
  if (!userId) redirect("/")

  const { date: dateParam } = await searchParams
  const dateString = dateParam ?? format(new Date(), "yyyy-MM-dd")
  const selectedDate = (() => {
    const [year, month, day] = dateString.split("-").map(Number)
    return new Date(year, month - 1, day)
  })()

  const rows = await getWorkoutsForUserByDate(userId, dateString)
  const workouts = groupByWorkoutAndExercise(rows)

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Workout Diary
        </h1>

        <DatePicker selected={selectedDate} />

        <div className="space-y-3">
          <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Logged workouts
          </h2>

          {workouts.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-zinc-400">
                No workouts logged for this date.
              </CardContent>
            </Card>
          ) : (
            workouts.map((workout) => (
              <Card key={workout.workoutId}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    {workout.workoutName ?? "Workout"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {workout.exercises.map((exercise) => (
                    <div key={exercise.name}>
                      <p className="text-sm font-medium">{exercise.name}</p>
                      <ul className="mt-1 space-y-0.5">
                        {exercise.sets.map((set) => (
                          <li
                            key={set.setNumber}
                            className="text-sm text-zinc-500 dark:text-zinc-400"
                          >
                            Set {set.setNumber}: {set.reps} reps
                            {set.weight ? ` — ${set.weight}kg` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
