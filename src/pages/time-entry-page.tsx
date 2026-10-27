import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { Controller, useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"
import type { DateRange } from "react-day-picker"
import { toast } from "sonner"

import { ApiError, apiGapsEnabled } from "@/api/http"
import {
  getPendingSnapshot,
  isPendingEntry,
  listPendingEntries,
  setPendingActive,
  subscribePending,
} from "@/api/pending"
import { listProjects } from "@/api/projects"
import {
  createEntry,
  deleteEntry,
  getActive,
  history,
  start,
  stop,
  updateEntry,
} from "@/api/track"
import type { Project, TimeEntry, User } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSession } from "@/hooks/use-session"
import { intervalSchema, type IntervalValues } from "@/lib/entry-schema"
import {
  combineLocalIso,
  durationFromFields,
  formatClock,
  formatDayHeading,
  formatDuration,
  localDayKey,
  toIsoDate,
} from "@/lib/time"

const HISTORY_LIMIT = 50

function defaultRange(): DateRange {
  const to = new Date()
  const from = new Date()
  from.setDate(to.getDate() - 13)
  return { from, to }
}

function projectName(projects: Project[], id: number): string {
  return projects.find((project) => project.id === id)?.name ?? String(id)
}

function fieldMessage(
  message: string | undefined,
  t: (key: string) => string,
): string | undefined {
  if (!message) return undefined
  if (message === "dateInFuture" || message === "durationTooShort") {
    return t(message)
  }
  return message
}

function IntervalForm({
  projects,
  values,
  submitLabel,
  onSubmit,
  formError,
}: {
  projects: Project[]
  values: IntervalValues
  submitLabel: string
  onSubmit: (values: IntervalValues) => Promise<void>
  formError?: string
}) {
  const { t } = useTranslation("timer")
  const form = useForm<IntervalValues>({
    resolver: zodResolver(intervalSchema),
    defaultValues: values,
  })

  return (
    <form
      className="grid gap-3 md:grid-cols-2"
      onSubmit={form.handleSubmit(async (next) => {
        await onSubmit(next)
        form.reset(values)
      })}
    >
      <div className="space-y-2 md:col-span-2">
        <Label>{t("project")}</Label>
        <Controller
          control={form.control}
          name="project_id"
          render={({ field }) => (
            <Select
              value={String(field.value)}
              onValueChange={(value) => field.onChange(Number(value))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("selectProject")} />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={String(project.id)}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>
      <div className="space-y-2">
        <Label>{t("date")}</Label>
        <Controller
          control={form.control}
          name="date"
          render={({ field }) => (
            <Input
              type="date"
              value={toIsoDate(field.value)}
              max={toIsoDate(new Date())}
              onChange={(event) =>
                field.onChange(new Date(`${event.target.value}T00:00:00`))
              }
            />
          )}
        />
        {form.formState.errors.date ? (
          <p className="text-sm text-destructive">
            {fieldMessage(form.formState.errors.date.message, t)}
          </p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="start_time">{t("startTime")}</Label>
        <Input id="start_time" type="time" {...form.register("start_time")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="hours">{t("hours")}</Label>
        <Input
          id="hours"
          type="number"
          min={0}
          max={24}
          {...form.register("hours", { valueAsNumber: true })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="minutes">{t("minutes")}</Label>
        <Input
          id="minutes"
          type="number"
          min={0}
          max={59}
          {...form.register("minutes", { valueAsNumber: true })}
        />
        {form.formState.errors.minutes ? (
          <p className="text-sm text-destructive">
            {fieldMessage(form.formState.errors.minutes.message, t)}
          </p>
        ) : null}
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="description">{t("description")}</Label>
        <Input id="description" {...form.register("description")} />
      </div>
      {formError ? <p className="text-sm text-destructive md:col-span-2">{formError}</p> : null}
      <div className="md:col-span-2">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

function TimerCard({ projects, user }: { projects: Project[]; user: User }) {
  const { t } = useTranslation("timer")
  const queryClient = useQueryClient()
  const [projectId, setProjectId] = useState<string>("")
  const [description, setDescription] = useState("")
  const [now, setNow] = useState(() => Date.now())
  const activeQuery = useQuery({ queryKey: ["active"], queryFn: getActive })
  const active = activeQuery.data ?? null

  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [active])

  const startMutation = useMutation({
    mutationFn: (id: number) => start(id),
    onSuccess: (result, id) => {
      const entry: TimeEntry = {
        id: result.id,
        start_time: result.start_time,
        end_time: null,
        duration_seconds: null,
        description: null,
        project_id: id,
        user_id: user.id,
      }
      if (!apiGapsEnabled()) {
        setPendingActive(entry)
      }
      queryClient.setQueryData(["active"], entry)
      void queryClient.invalidateQueries({ queryKey: ["history"] })
      void queryClient.invalidateQueries({ queryKey: ["active"] })
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  const stopMutation = useMutation({
    mutationFn: () => {
      if (!active) {
        throw new Error("missing")
      }
      return stop(active.id, description.trim() || undefined)
    },
    onSuccess: async () => {
      if (!apiGapsEnabled()) {
        setPendingActive(null)
      }
      queryClient.setQueryData(["active"], null)
      setDescription("")
      await queryClient.invalidateQueries({ queryKey: ["history"] })
      await queryClient.invalidateQueries({ queryKey: ["active"] })
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) {
        queryClient.setQueryData(["active"], null)
        if (!apiGapsEnabled()) {
          setPendingActive(null)
        }
        await queryClient.invalidateQueries({ queryKey: ["history"] })
        return
      }
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  const elapsed = active
    ? formatDuration((now - new Date(active.start_time).getTime()) / 1000)
    : "00:00:00"

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("timerTitle")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {active ? (
          <>
            <p className="text-lg font-medium">
              {projectName(projects, active.project_id)} · {elapsed}
            </p>
            <div className="space-y-2">
              <Label htmlFor="timer-description">{t("description")}</Label>
              <Input
                id="timer-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
            <Button onClick={() => stopMutation.mutate()} disabled={stopMutation.isPending}>
              {t("stop")}
            </Button>
          </>
        ) : (
          <>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("selectProject")} />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={String(project.id)}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              disabled={!projectId || startMutation.isPending}
              onClick={() => startMutation.mutate(Number(projectId))}
            >
              {t("start")}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function HistorySection({
  projects,
  user,
}: {
  projects: Project[]
  user: User
}) {
  const { t } = useTranslation("timer")
  const queryClient = useQueryClient()
  const [range, setRange] = useState<DateRange>(() => defaultRange())
  const [offset, setOffset] = useState(0)
  const [editing, setEditing] = useState<TimeEntry | null>(null)
  const [deleting, setDeleting] = useState<TimeEntry | null>(null)
  const [formError, setFormError] = useState<string>()
  const pendingVersion = useSyncExternalStore(
    subscribePending,
    getPendingSnapshot,
    () => 0,
  )

  const startDate = range.from ? toIsoDate(range.from) : undefined
  const endDate = range.to ? toIsoDate(range.to) : startDate

  const historyQuery = useQuery({
    queryKey: ["history", { start: startDate, end: endDate, offset }],
    queryFn: () =>
      history({
        limit: HISTORY_LIMIT,
        offset,
        start_date: startDate,
        end_date: endDate,
      }),
    enabled: Boolean(startDate && endDate),
  })

  const pendingRows = useMemo(
    () => listPendingEntries(),
    [pendingVersion],
  )

  const groups = useMemo(() => {
    const items = historyQuery.data?.items ?? []
    const map = new Map<string, TimeEntry[]>()
    for (const item of items) {
      const key = localDayKey(item.start_time)
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
  }, [historyQuery.data])

  function toWrite(values: IntervalValues) {
    return {
      project_id: values.project_id,
      start_time: combineLocalIso(values.date, values.start_time),
      duration_seconds: durationFromFields(values.hours, values.minutes),
      description: values.description.trim() || null,
      user_id: user.id,
    }
  }

  async function handleUpdate(values: IntervalValues) {
    if (!editing) return
    try {
      setFormError(undefined)
      await updateEntry(editing.id, toWrite(values))
      setEditing(null)
      await queryClient.invalidateQueries({ queryKey: ["history"] })
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : t("unexpectedError"))
    }
  }

  async function handleDelete() {
    if (!deleting) return
    await deleteEntry(deleting.id)
    setDeleting(null)
    await queryClient.invalidateQueries({ queryKey: ["history"] })
    await queryClient.invalidateQueries({ queryKey: ["active"] })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle>{t("historyTitle")}</CardTitle>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">
              <CalendarIcon />
              {startDate && endDate
                ? `${startDate} – ${endDate}`
                : t("dateRange")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="range"
              selected={range}
              onSelect={(next) => {
                setRange(next ?? defaultRange())
                setOffset(0)
              }}
              numberOfMonths={2}
            />
          </PopoverContent>
        </Popover>
      </CardHeader>
      <CardContent className="space-y-4">
        {pendingRows.length > 0 ? (
          <ul className="space-y-2">
            {pendingRows.map((entry) => (
              <HistoryRow
                key={entry.id}
                entry={entry}
                projects={projects}
                onEdit={setEditing}
                onDelete={setDeleting}
              />
            ))}
          </ul>
        ) : null}
        {historyQuery.isPending ? <p>{t("loading")}</p> : null}
        {!historyQuery.isPending &&
        (historyQuery.data?.items.length ?? 0) === 0 &&
        pendingRows.length === 0 ? (
          <p className="text-muted-foreground">{t("emptyRange")}</p>
        ) : null}
        {groups.map(([day, rows]) => (
          <section key={day} className="space-y-2">
            <h3 className="text-sm font-medium">{formatDayHeading(rows[0].start_time)}</h3>
            <ul className="space-y-2">
              {rows.map((entry) => (
                <HistoryRow
                  key={entry.id}
                  entry={entry}
                  projects={projects}
                  onEdit={setEditing}
                  onDelete={setDeleting}
                />
              ))}
            </ul>
          </section>
        ))}
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={offset === 0}
            onClick={() => setOffset((value) => Math.max(0, value - HISTORY_LIMIT))}
          >
            {t("previous")}
          </Button>
          <Button
            variant="outline"
            disabled={(historyQuery.data?.items.length ?? 0) !== HISTORY_LIMIT}
            onClick={() => setOffset((value) => value + HISTORY_LIMIT)}
          >
            {t("next")}
          </Button>
        </div>
      </CardContent>
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("edit")}</DialogTitle>
          </DialogHeader>
          {editing ? (
            <IntervalForm
              projects={projects}
              values={{
                project_id: editing.project_id,
                date: new Date(editing.start_time),
                start_time: format(new Date(editing.start_time), "HH:mm"),
                hours: Math.floor((editing.duration_seconds ?? 0) / 3600),
                minutes: Math.floor(((editing.duration_seconds ?? 0) % 3600) / 60),
                description: editing.description ?? "",
              }}
              submitLabel={t("save")}
              onSubmit={handleUpdate}
              formError={formError}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmDelete")}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>
              {t("confirmDeleteAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

function HistoryRow({
  entry,
  projects,
  onEdit,
  onDelete,
}: {
  entry: TimeEntry
  projects: Project[]
  onEdit: (entry: TimeEntry) => void
  onDelete: (entry: TimeEntry) => void
}) {
  const { t } = useTranslation("timer")
  const stopped = entry.end_time !== null
  const duration =
    entry.duration_seconds !== null
      ? formatDuration(entry.duration_seconds)
      : t("running")

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3">
      <div>
        <div className="font-medium">{projectName(projects, entry.project_id)}</div>
        <div className="text-sm text-muted-foreground">
          {formatClock(entry.start_time)}
          {entry.end_time ? ` – ${formatClock(entry.end_time)}` : ""} · {duration}
          {entry.description ? ` · ${entry.description}` : ""}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {isPendingEntry(entry) ? <Badge>{t("notSynced")}</Badge> : null}
        {stopped ? (
          <>
            <Button variant="outline" size="sm" onClick={() => onEdit(entry)}>
              {t("edit")}
            </Button>
            <Button variant="destructive" size="sm" onClick={() => onDelete(entry)}>
              {t("delete")}
            </Button>
          </>
        ) : null}
      </div>
    </li>
  )
}

export function TimeEntryPage() {
  const { t } = useTranslation("timer")
  const session = useSession()
  const user = session.status === "authenticated" ? session.user : null
  const [backfillError, setBackfillError] = useState<string>()
  const queryClient = useQueryClient()
  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: listProjects,
  })

  if (!user) {
    return null
  }

  const currentUser = user
  const projects = projectsQuery.data ?? []

  if (projectsQuery.isPending) {
    return <p>...</p>
  }

  if (projects.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          {currentUser.is_admin ? (
            <p>
              {t("emptyAdmin")}{" "}
              <Link className="underline" to="/admin/projects">
                {t("emptyAdminAction")}
              </Link>
            </p>
          ) : (
            <p>{t("emptyUser")}</p>
          )}
        </CardContent>
      </Card>
    )
  }

  async function handleBackfill(values: IntervalValues) {
    try {
      setBackfillError(undefined)
      await createEntry({
        project_id: values.project_id,
        start_time: combineLocalIso(values.date, values.start_time),
        duration_seconds: durationFromFields(values.hours, values.minutes),
        description: values.description.trim() || null,
        user_id: currentUser.id,
      })
      if (apiGapsEnabled()) {
        await queryClient.invalidateQueries({ queryKey: ["history"] })
      }
    } catch (error) {
      if (error instanceof ApiError && (error.status === 403 || error.status === 422)) {
        setBackfillError(error.message)
        return
      }
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    }
  }

  return (
    <div className="space-y-6">
      <TimerCard projects={projects} user={currentUser} />
      <Card>
        <CardHeader>
          <CardTitle>{t("backfillTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <IntervalForm
            projects={projects}
            values={{
              project_id: projects[0].id,
              date: new Date(),
              start_time: "09:00",
              hours: 1,
              minutes: 0,
              description: "",
            }}
            submitLabel={t("save")}
            onSubmit={handleBackfill}
            formError={backfillError}
          />
        </CardContent>
      </Card>
      <HistorySection projects={projects} user={currentUser} />
    </div>
  )
}
