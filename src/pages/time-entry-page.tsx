import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarIcon, Ellipsis, Play, Square } from "lucide-react"
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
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
import { listProjects, projectLabel } from "@/api/projects"
import {
  createEntry,
  deleteEntry,
  getActive,
  history,
  start,
  stop,
  updateDescription,
  updateEntry,
  type EntryWrite,
} from "@/api/track"
import type { Project, TimeEntry, User } from "@/api/types"
import { DatePickerField, TimePickerField } from "@/components/date-time-picker"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Textarea } from "@/components/ui/textarea"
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
  formatClock,
  formatDayHeading,
  formatDuration,
  localDayKey,
  toIsoDate,
} from "@/lib/time"
import { cn } from "@/lib/utils"

const PAGE_SIZES = [10, 25, 50, 100]

type EntryMode = "live" | "manual"

function defaultRange(): DateRange {
  const to = new Date()
  const from = new Date()
  from.setDate(to.getDate() - 13)
  return { from, to }
}

function projectName(projects: Project[], id: number): string {
  const project = projects.find((item) => item.id === id)
  return project ? projectLabel(project) : String(id)
}

function fieldMessage(
  message: string | undefined,
  t: (key: string) => string,
): string | undefined {
  if (!message) return undefined
  if (
    message === "dateInFuture" ||
    message === "durationTooShort" ||
    message === "endBeforeStart"
  ) {
    return t(message)
  }
  return message
}

function toEntryWrite(values: IntervalValues, userId: number): EntryWrite {
  return {
    project_id: values.project_id,
    start_time: combineLocalIso(values.date, values.start_time),
    end_time: combineLocalIso(values.date, values.end_time),
    description: values.description.trim() || null,
    user_id: userId,
  }
}

function endClock(entry: TimeEntry): string {
  if (entry.end_time) return formatClock(entry.end_time)
  const endMs =
    new Date(entry.start_time).getTime() + (entry.duration_seconds ?? 3600) * 1000
  return formatClock(new Date(endMs).toISOString())
}

function ModeSwitch({
  mode,
  tracking,
  onChange,
}: {
  mode: EntryMode
  tracking: boolean
  onChange: (mode: EntryMode) => void
}) {
  const { t } = useTranslation("timer")
  const options = [
    ["live", t("liveMode")],
    ["manual", t("manualMode")],
  ] as const

  return (
    <div
      role="tablist"
      aria-label={t("entryMode")}
      className="inline-flex rounded-lg bg-muted p-1"
    >
      {options.map(([value, label]) => {
        const selected = mode === value
        return (
          <button
            key={value}
            type="button"
            role="tab"
            id={`${value}-tab`}
            aria-selected={selected}
            aria-controls={`${value}-panel`}
            className={cn(
              "inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              selected
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => onChange(value)}
          >
            {label}
            {value === "live" && tracking ? (
              <span className="ml-2 size-2 animate-pulse rounded-full bg-primary" />
            ) : null}
          </button>
        )
      })}
    </div>
  )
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
  onSubmit: (values: IntervalValues) => Promise<boolean>
  formError?: string
}) {
  const { t } = useTranslation("timer")
  const startId = useId()
  const endId = useId()
  const descriptionId = useId()
  const form = useForm<IntervalValues>({
    resolver: zodResolver(intervalSchema),
    defaultValues: values,
  })

  return (
    <form
      className="grid gap-3 md:grid-cols-2"
      onSubmit={form.handleSubmit(async (next) => {
        const saved = await onSubmit(next)
        if (saved) form.reset(values)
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
                    {projectLabel(project)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>
      <div className="@container space-y-3 md:col-span-2">
        <div className="grid gap-3 @min-[36rem]:grid-cols-3">
          <div className="space-y-2">
            <Label>{t("date")}</Label>
            <Controller
              control={form.control}
              name="date"
              render={({ field }) => (
                <DatePickerField value={field.value} onChange={field.onChange} />
              )}
            />
            {form.formState.errors.date ? (
              <p className="text-sm text-destructive">
                {fieldMessage(form.formState.errors.date.message, t)}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-3 @min-[36rem]:col-span-2">
            <div className="min-w-0 space-y-2">
              <Label htmlFor={startId}>{t("startTime")}</Label>
              <Controller
                control={form.control}
                name="start_time"
                render={({ field }) => (
                  <TimePickerField
                    id={startId}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
            <div className="min-w-0 space-y-2">
              <Label htmlFor={endId}>{t("endTime")}</Label>
              <Controller
                control={form.control}
                name="end_time"
                render={({ field }) => (
                  <TimePickerField
                    id={endId}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {form.formState.errors.end_time ? (
                <p className="text-sm text-destructive">
                  {fieldMessage(form.formState.errors.end_time.message, t)}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor={descriptionId}>{t("description")}</Label>
        <Textarea
          id={descriptionId}
          className="max-h-40 resize-none"
          {...form.register("description")}
        />
      </div>
      {formError ? <p className="text-sm text-destructive md:col-span-2">{formError}</p> : null}
      <div className="md:col-span-2">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t("saving") : submitLabel}
        </Button>
      </div>
    </form>
  )
}

function EntryComposer({ projects, user }: { projects: Project[]; user: User }) {
  const { t } = useTranslation("timer")
  const queryClient = useQueryClient()
  const descriptionId = useId()
  const [mode, setMode] = useState<EntryMode>("live")
  const [manualError, setManualError] = useState<string>()
  const [projectId, setProjectId] = useState<string>("")
  const [description, setDescription] = useState("")
  const [descriptionStatus, setDescriptionStatus] = useState<"idle" | "saving">("idle")
  const [now, setNow] = useState(() => Date.now())
  const [trackedId, setTrackedId] = useState<number | null>(null)
  const savedDescription = useRef<string | null>(null)
  const descriptionRef = useRef(description)
  const descriptionSave = useRef<Promise<void>>(Promise.resolve())
  const activeRef = useRef<TimeEntry | null>(null)
  const selectable = projects.filter((project) => project.archived_at === null)
  const [manualDefaults] = useState<IntervalValues>(() => ({
    project_id: selectable[0]?.id ?? 0,
    date: new Date(),
    start_time: "09:00",
    end_time: "10:00",
    description: "",
  }))

  const activeQuery = useQuery({ queryKey: ["active"], queryFn: getActive })
  const active = activeQuery.data ?? null
  const activeId = active?.id
  const activeStart = active?.start_time

  if (active && active.id !== trackedId) {
    setTrackedId(active.id)
    setDescription(active.description ?? "")
  } else if (!active && trackedId !== null) {
    setTrackedId(null)
  }

  useEffect(() => {
    descriptionRef.current = description
  }, [description])

  useEffect(() => {
    activeRef.current = active
    savedDescription.current = active ? (active.description ?? null) : null
  }, [active])

  useEffect(() => {
    if (!activeId || !activeStart) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [activeId, activeStart])

  const elapsed = active
    ? formatDuration((now - new Date(active.start_time).getTime()) / 1000)
    : "00:00:00"

  async function saveDescription(entryId: number, value: string) {
    const next = value.trim() || null
    if (next === savedDescription.current) return
    setDescriptionStatus("saving")
    const run = (async () => {
      try {
        await updateDescription(entryId, next)
        savedDescription.current = next
        queryClient.setQueryData<TimeEntry | null>(["active"], (current) =>
          current && current.id === entryId ? { ...current, description: next } : current,
        )
        await queryClient.invalidateQueries({ queryKey: ["history"] })
      } catch (error) {
        toast.error(
          error instanceof ApiError ? error.message : t("descriptionSaveFailed"),
        )
      } finally {
        setDescriptionStatus("idle")
      }
    })()
    descriptionSave.current = run
    await run
  }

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
      toast.success(t("started"))
      void queryClient.invalidateQueries({ queryKey: ["history"] })
      void queryClient.invalidateQueries({ queryKey: ["active"] })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error(t("alreadyRunning"))
        void queryClient.invalidateQueries({ queryKey: ["active"] })
        return
      }
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  const stopMutation = useMutation({
    mutationFn: async () => {
      if (!active) {
        throw new Error("missing")
      }
      await descriptionSave.current
      return stop(active.id, descriptionRef.current.trim() || null)
    },
    onSuccess: async () => {
      if (!apiGapsEnabled()) {
        setPendingActive(null)
      }
      queryClient.setQueryData(["active"], null)
      setDescription("")
      savedDescription.current = null
      toast.success(t("entrySaved"))
      await queryClient.invalidateQueries({ queryKey: ["history"] })
      await queryClient.invalidateQueries({ queryKey: ["active"] })
    },
    onError: async (error) => {
      const current = activeRef.current
      if (error instanceof ApiError && error.status === 409 && current) {
        const text = descriptionRef.current.trim() || null
        if (text) {
          try {
            await updateDescription(current.id, text)
          } catch {
            toast.error(t("descriptionSaveFailed"))
          }
        }
        queryClient.setQueryData(["active"], null)
        if (!apiGapsEnabled()) {
          setPendingActive(null)
        }
        setDescription("")
        await queryClient.invalidateQueries({ queryKey: ["history"] })
        await queryClient.invalidateQueries({ queryKey: ["active"] })
        return
      }
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  return (
    <Card className={cn(active && "ring-2 ring-primary/50")}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>{mode === "live" ? t("timerTitle") : t("backfillTitle")}</CardTitle>
            <CardDescription>
              {mode === "live" ? t("liveHint") : t("manualHint")}
            </CardDescription>
          </div>
          <ModeSwitch mode={mode} tracking={Boolean(active)} onChange={setMode} />
        </div>
      </CardHeader>
      <CardContent>
        <div
          id="live-panel"
          role="tabpanel"
          aria-labelledby="live-tab"
          hidden={mode !== "live"}
          className={cn("space-y-4", mode !== "live" && "hidden")}
        >
          {activeQuery.isPending ? <p>{t("loading")}</p> : null}
          {activeQuery.isError && !active ? (
            <div className="space-y-3">
              <p className="text-sm text-destructive">{t("activeLoadError")}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void activeQuery.refetch()}
              >
                {t("retry")}
              </Button>
            </div>
          ) : null}
          {!activeQuery.isPending && active ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
                </span>
                <Badge variant="secondary">{t("tracking")}</Badge>
                <span className="text-sm text-muted-foreground">
                  {projectName(projects, active.project_id)}
                </span>
              </div>
              <div>
                <p className="text-4xl font-semibold tabular-nums tracking-tight">{elapsed}</p>
                <p className="text-sm text-muted-foreground">
                  {t("startedAt", { time: formatClock(active.start_time) })}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor={descriptionId}>{t("description")}</Label>
                <Textarea
                  id={descriptionId}
                  className="max-h-40 resize-none"
                  value={description}
                  placeholder={t("descriptionPlaceholder")}
                  onChange={(event) => {
                    descriptionRef.current = event.target.value
                    setDescription(event.target.value)
                  }}
                  onBlur={(event) => {
                    void saveDescription(active.id, event.target.value)
                  }}
                />
                <p className="text-sm text-muted-foreground">
                  {descriptionStatus === "saving" ? t("saving") : t("descriptionHint")}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => stopMutation.mutate()}
                disabled={stopMutation.isPending}
              >
                <Square />
                {stopMutation.isPending ? t("stopping") : t("stop")}
              </Button>
            </div>
          ) : null}
          {!activeQuery.isPending && !activeQuery.isError && !active ? (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label>{t("project")}</Label>
                <Select value={projectId} onValueChange={setProjectId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("selectProject")} />
                  </SelectTrigger>
                  <SelectContent>
                    {selectable.map((project) => (
                      <SelectItem key={project.id} value={String(project.id)}>
                        {projectLabel(project)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                disabled={!projectId || startMutation.isPending || Boolean(active)}
                onClick={() => startMutation.mutate(Number(projectId))}
              >
                <Play />
                {startMutation.isPending ? t("starting") : t("start")}
              </Button>
            </div>
          ) : null}
        </div>
        <div
          id="manual-panel"
          role="tabpanel"
          aria-labelledby="manual-tab"
          hidden={mode !== "manual"}
          className={cn("space-y-4", mode !== "manual" && "hidden")}
        >
          {active ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="size-2 animate-pulse rounded-full bg-primary" />
                <span className="font-medium">{t("timerStillRunning")}</span>
                <span className="text-muted-foreground">
                  {projectName(projects, active.project_id)} · {elapsed}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMode("live")}
              >
                {t("backToTimer")}
              </Button>
            </div>
          ) : null}
          <IntervalForm
            projects={selectable}
            values={manualDefaults}
            submitLabel={t("save")}
            formError={manualError}
            onSubmit={async (values) => {
              try {
                setManualError(undefined)
                await createEntry(toEntryWrite(values, user.id))
                toast.success(t("entrySaved"))
                if (apiGapsEnabled()) {
                  await queryClient.invalidateQueries({ queryKey: ["history"] })
                }
                return true
              } catch (error) {
                const message = error instanceof ApiError ? error.message : t("unexpectedError")
                if (error instanceof ApiError && (error.status === 403 || error.status === 422)) {
                  setManualError(message)
                  return false
                }
                toast.error(message)
                return false
              }
            }}
          />
        </div>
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
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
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
    queryKey: ["history", { start: startDate, end: endDate, page, pageSize }],
    queryFn: () =>
      history({
        page,
        page_size: pageSize,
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

  async function handleUpdate(values: IntervalValues) {
    if (!editing) return false
    try {
      setFormError(undefined)
      await updateEntry(editing.id, toEntryWrite(values, user.id))
      setEditing(null)
      toast.success(t("entrySaved"))
      await queryClient.invalidateQueries({ queryKey: ["history"] })
      return true
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : t("unexpectedError"))
      return false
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
                setPage(1)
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
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            {t("previous")}
          </Button>
          <Button
            variant="outline"
            disabled={(historyQuery.data?.items.length ?? 0) !== pageSize}
            onClick={() => setPage((value) => value + 1)}
          >
            {t("next")}
          </Button>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              setPageSize(Number(value))
              setPage(1)
            }}
          >
            <SelectTrigger className="w-40" aria-label={t("pageSize")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {t("pageSizeOption", { count: size })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("edit")}</DialogTitle>
          </DialogHeader>
          {editing ? (
            <IntervalForm
              projects={projects.filter(
                (project) =>
                  project.archived_at === null || project.id === editing.project_id,
              )}
              values={{
                project_id: editing.project_id,
                date: new Date(editing.start_time),
                start_time: formatClock(editing.start_time),
                end_time: endClock(editing),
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

function useOverflowing(text: string) {
  const ref = useRef<HTMLDivElement>(null)
  const [overflowing, setOverflowing] = useState(false)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    const measure = () => {
      setOverflowing(
        element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1,
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [text])

  return { ref, overflowing }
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
  const [textOpen, setTextOpen] = useState(false)
  const stopped = entry.end_time !== null
  const duration =
    entry.duration_seconds !== null
      ? formatDuration(entry.duration_seconds)
      : t("running")
  const project = projectName(projects, entry.project_id)
  const description = entry.description?.trim() ?? ""
  const detail = `${formatClock(entry.start_time)}${entry.end_time ? ` – ${formatClock(entry.end_time)}` : ""} · ${duration}${description ? ` · ${description}` : ""}`
  const projectLine = useOverflowing(project)
  const detailLine = useOverflowing(detail)
  const showFullText = projectLine.overflowing || detailLine.overflowing
  const hasActions = showFullText || stopped

  return (
    <li className="flex items-center justify-between gap-2 overflow-hidden rounded-md border p-3">
      <div className="min-w-0 flex-1">
        <div ref={projectLine.ref} className="truncate font-medium">
          {project}
        </div>
        <div ref={detailLine.ref} className="truncate text-sm text-muted-foreground">
          {detail}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {isPendingEntry(entry) ? <Badge>{t("notSynced")}</Badge> : null}
        {hasActions ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={t("actions")}>
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {showFullText ? (
                <DropdownMenuItem onSelect={() => setTextOpen(true)}>
                  {t("viewText")}
                </DropdownMenuItem>
              ) : null}
              {stopped ? (
                <>
                  <DropdownMenuItem onSelect={() => onEdit(entry)}>
                    {t("edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => onDelete(entry)}
                  >
                    {t("delete")}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <Dialog open={textOpen} onOpenChange={setTextOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("entryTextTitle")}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-3 overflow-y-auto">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">{t("project")}</p>
              <p className="break-words">{project}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">{t("description")}</p>
              <p className="break-words whitespace-pre-wrap">
                {description || t("noDescription")}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </li>
  )
}

export function TimeEntryPage() {
  const { t } = useTranslation("timer")
  const session = useSession()
  const user = session.status === "authenticated" ? session.user : null
  const projectsQuery = useQuery({
    queryKey: ["projects", { includeArchived: true }],
    queryFn: () => listProjects({ includeArchived: true }),
  })

  if (!user) {
    return null
  }

  const projects = projectsQuery.data ?? []

  if (projectsQuery.isPending) {
    return <p>{t("loading")}</p>
  }

  if (projects.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          {user.is_admin ? (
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

  return (
    <div className="space-y-6">
      <EntryComposer projects={projects} user={user} />
      <HistorySection projects={projects} user={user} />
    </div>
  )
}
