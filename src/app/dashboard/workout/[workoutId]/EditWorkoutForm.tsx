"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { updateWorkoutAction } from "./actions"

interface EditWorkoutFormProps {
  workoutId: number
  initialName: string
  initialDateStr: string
  initialTimeStr: string
}

export function EditWorkoutForm({ workoutId, initialName, initialDateStr, initialTimeStr }: EditWorkoutFormProps) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [date, setDate] = useState<Date>(() => {
    const [year, month, day] = initialDateStr.split("-").map(Number)
    return new Date(year, month - 1, day)
  })
  const [time, setTime] = useState(initialTimeStr)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!name.trim()) {
      setError("Workout name is required.")
      return
    }

    startTransition(async () => {
      try {
        const [hours, minutes] = time.split(":").map(Number)
        const combined = new Date(date)
        combined.setHours(hours, minutes, 0, 0)
        const { redirectUrl } = await updateWorkoutAction({ workoutId, name: name.trim(), date: combined })
        router.push(redirectUrl)
      } catch {
        setError("Something went wrong. Please try again.")
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Workout name</Label>
        <Input
          id="name"
          placeholder="e.g. Push day, Leg day…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={isPending}
        />
      </div>

      <div className="space-y-2">
        <Label>Date</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full justify-start gap-2" disabled={isPending}>
              <CalendarIcon className="h-4 w-4" />
              {format(date, "do MMM yyyy")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(d) => d && setDate(d)}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-2">
        <Label htmlFor="time">Time</Label>
        <Input
          id="time"
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          disabled={isPending}
        />
      </div>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save changes"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => router.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
