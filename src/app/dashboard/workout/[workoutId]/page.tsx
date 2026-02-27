import { auth } from "@clerk/nextjs/server"
import { redirect, notFound } from "next/navigation"
import { format } from "date-fns"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getWorkoutById } from "@/data/workouts"
import { EditWorkoutForm } from "./EditWorkoutForm"

interface EditWorkoutPageProps {
  params: Promise<{ workoutId: string }>
}

export default async function EditWorkoutPage({ params }: EditWorkoutPageProps) {
  const { workoutId: workoutIdParam } = await params
  const workoutId = parseInt(workoutIdParam, 10)
  if (isNaN(workoutId)) notFound()

  const { userId } = await auth()
  if (!userId) redirect("/sign-in")

  const workout = await getWorkoutById(workoutId, userId)
  if (!workout) notFound()

  const startedAt = workout.startedAt ?? new Date()
  const initialDateStr = format(startedAt, "yyyy-MM-dd")
  const initialTimeStr = format(startedAt, "HH:mm")

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-8">
      <div className="max-w-md mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Edit workout</CardTitle>
          </CardHeader>
          <CardContent>
            <EditWorkoutForm
              workoutId={workout.id}
              initialName={workout.name ?? ""}
              initialDateStr={initialDateStr}
              initialTimeStr={initialTimeStr}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
