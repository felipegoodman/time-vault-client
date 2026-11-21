import { useQuery, useQueryClient } from "@tanstack/react-query"
import { differenceInCalendarDays, format } from "date-fns"
import { enUS, es } from "date-fns/locale"
import { CalendarIcon, Download } from "lucide-react"
import { useId, useMemo, useState } from "react"
import type { DateRange } from "react-day-picker"
import { useTranslation } from "react-i18next"

import { listClients } from "@/api/clients"
import { listProjects } from "@/api/projects"
import { fetchTimeReport, type TimeReportQuery } from "@/api/reports"
import type { Client, Project, ReportEntry } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { downloadCsv, reportToCsv } from "@/lib/report-csv"
import {
  formatDecimalHours,
  formatReportDuration,
  summarizeReport,
} from "@/lib/report"
import { formatClock, localDayKey } from "@/lib/time"
import { cn } from "@/lib/utils"

const MAX_RANGE_DAYS = 366

function currentMonth(): DateRange {
  const to = new Date()
  const from = new Date(to.getFullYear(), to.getMonth(), 1)
  return { from, to }
}

function spanOf(range: DateRange): { from: Date; to: Date } | null {
  if (!range.from) return null
  return { from: range.from, to: range.to ?? range.from }
}

function boundsOf(span: { from: Date; to: Date }): Pick<TimeReportQuery, "start" | "end"> {
  const start = new Date(
    span.from.getFullYear(),
    span.from.getMonth(),
    span.from.getDate(),
    0,
    0,
    0,
    0,
  )
  const end = new Date(
    span.to.getFullYear(),
    span.to.getMonth(),
    span.to.getDate(),
    23,
    59,
    59,
    999,
  )
  return { start: start.toISOString(), end: end.toISOString() }
}

function sameQuery(left: TimeReportQuery, right: TimeReportQuery): boolean {
  return (
    left.start === right.start &&
    left.end === right.end &&
    left.clientId === right.clientId &&
    left.projectId === right.projectId
  )
}

function optionLabel(name: string, archivedAt: string | null, archived: string): string {
  return archivedAt ? `${name} (${archived})` : name
}

function MetricCard({
  label,
  value,
  detail,
  emphasized = false,
}: {
  label: string
  value: string
  detail: string
  emphasized?: boolean
}) {
  return (
    <div
      className={cn(
        "rounded-xl px-4 py-3",
        emphasized
          ? "bg-primary text-primary-foreground"
          : "bg-card ring-1 ring-foreground/10",
      )}
    >
      <p
        className={cn(
          "text-xs font-medium",
          emphasized ? "text-primary-foreground/80" : "text-muted-foreground",
        )}
      >
        {label}
      </p>
      <p className="mt-1 text-2xl leading-none font-medium tabular-nums tracking-tight">
        {value}
      </p>
      <p
        className={cn(
          "mt-2 text-xs tabular-nums",
          emphasized ? "text-primary-foreground/80" : "text-muted-foreground",
        )}
      >
        {detail}
      </p>
    </div>
  )
}

export function AdminReportsPage() {
  const { t, i18n } = useTranslation("reports")
  const queryClient = useQueryClient()
  const dateLocale = i18n.language.startsWith("es") ? es : enUS
  const dateId = useId()
  const clientIdField = useId()
  const projectIdField = useId()

  const [range, setRange] = useState<DateRange>(currentMonth)
  const [clientId, setClientId] = useState<number | null>(null)
  const [projectId, setProjectId] = useState<number | null>(null)
  const [showDescription, setShowDescription] = useState(true)
  const [applied, setApplied] = useState<TimeReportQuery | null>(null)

  const clientsQuery = useQuery({
    queryKey: ["clients", { includeArchived: true }],
    queryFn: () => listClients({ includeArchived: true }),
  })
  const projectsQuery = useQuery({
    queryKey: ["projects", { includeArchived: true }],
    queryFn: () => listProjects({ includeArchived: true }),
  })

  const clients = useMemo(
    () =>
      [...(clientsQuery.data ?? [])].sort((a, b) =>
        a.name.localeCompare(b.name, i18n.language),
      ),
    [clientsQuery.data, i18n.language],
  )
  const projects = useMemo(
    () =>
      [...(projectsQuery.data ?? [])].sort((a, b) =>
        a.name.localeCompare(b.name, i18n.language),
      ),
    [i18n.language, projectsQuery.data],
  )

  const validClientId =
    clientsQuery.isSuccess && !clients.some((client) => client.id === clientId)
      ? null
      : clientId
  const projectOptions = useMemo(
    () =>
      projects.filter(
        (project) => validClientId === null || project.client_id === validClientId,
      ),
    [projects, validClientId],
  )
  const validProjectId = projectsQuery.isSuccess
    ? projectOptions.some((project) => project.id === projectId)
      ? projectId
      : null
    : projectId

  const span = spanOf(range)
  const rangeTooLong = span
    ? differenceInCalendarDays(span.to, span.from) > MAX_RANGE_DAYS
    : false
  const draft: TimeReportQuery | null = span
    ? {
        ...boundsOf(span),
        clientId: validClientId,
        projectId: validProjectId,
      }
    : null
  const filtersChanged = applied !== null && draft !== null && !sameQuery(applied, draft)

  const reportQuery = useQuery({
    queryKey: ["reports", applied],
    queryFn: () => fetchTimeReport(applied!),
    enabled: applied !== null,
  })

  const entries = reportQuery.data
  const summary = useMemo(
    () => (entries ? summarizeReport(entries) : null),
    [entries],
  )

  function formatDay(date: Date): string {
    return format(date, "MMM d, yyyy", { locale: dateLocale })
  }

  function rangeLabel(): string {
    if (!span) return t("selectDates")
    const startLabel = formatDay(span.from)
    const endLabel = formatDay(span.to)
    return startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`
  }

  function scopeLabel(): string {
    if (!applied) return ""
    const startLabel = format(new Date(applied.start), "MMM d, yyyy", { locale: dateLocale })
    const endLabel = format(new Date(applied.end), "MMM d, yyyy", { locale: dateLocale })
    const dates = startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`
    const client = clients.find((item) => item.id === applied.clientId)
    const project = projects.find((item) => item.id === applied.projectId)
    return [dates, client?.name, project?.name].filter(Boolean).join(" · ")
  }

  function timeRangeLabel(entry: ReportEntry): string {
    const clocks = `${formatClock(entry.start_time)} – ${formatClock(entry.end_time)}`
    if (localDayKey(entry.start_time) === localDayKey(entry.end_time)) return clocks
    const endDay = format(new Date(entry.end_time), "MMM d", { locale: dateLocale })
    return `${clocks} (${endDay})`
  }

  function run() {
    if (!draft || rangeTooLong) return
    setApplied(draft)
    void queryClient.invalidateQueries({ queryKey: ["reports", draft] })
  }

  const columnCount = showDescription ? 5 : 4

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-medium">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={dateId}>{t("dateRange")}</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id={dateId}
                  type="button"
                  variant="outline"
                  className="h-11 w-full justify-start px-3 text-base font-normal"
                >
                  <CalendarIcon />
                  {rangeLabel()}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={range}
                  onSelect={(next) => {
                    if (!next?.from) return
                    if (next.to && next.to < next.from) return
                    setRange(next)
                  }}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
            <p className="text-sm text-muted-foreground">{t("dateRangeHint")}</p>
            {rangeTooLong ? (
              <p className="text-sm text-destructive">{t("rangeTooLong")}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={clientIdField}>{t("clients")}</Label>
              <Select
                value={validClientId === null ? "all" : String(validClientId)}
                onValueChange={(value) => {
                  setClientId(value === "all" ? null : Number(value))
                }}
                disabled={clientsQuery.isPending}
              >
                <SelectTrigger id={clientIdField} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allClients")}</SelectItem>
                  {clients.map((client: Client) => (
                    <SelectItem key={client.id} value={String(client.id)}>
                      {optionLabel(client.name, client.archived_at, t("archived"))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor={projectIdField}>{t("projects")}</Label>
              <Select
                value={validProjectId === null ? "all" : String(validProjectId)}
                onValueChange={(value) => {
                  setProjectId(value === "all" ? null : Number(value))
                }}
                disabled={projectsQuery.isPending}
              >
                <SelectTrigger id={projectIdField} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allProjects")}</SelectItem>
                  {projectOptions.map((project: Project) => (
                    <SelectItem key={project.id} value={String(project.id)}>
                      {optionLabel(project.name, project.archived_at, t("archived"))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {clientsQuery.isError || projectsQuery.isError ? (
            <p className="text-sm text-destructive">{t("listsFailed")}</p>
          ) : null}

          <div className="flex justify-end border-t pt-4">
            <Button
              type="button"
              size="lg"
              className="w-full sm:w-auto sm:min-w-28"
              onClick={run}
              disabled={!draft || rangeTooLong || reportQuery.isFetching}
            >
              {t("run")}
            </Button>
          </div>
          {filtersChanged ? (
            <p className="text-sm text-muted-foreground">{t("filtersChanged")}</p>
          ) : null}
        </CardContent>
      </Card>

      {applied === null ? (
        <p className="text-sm text-muted-foreground">{t("emptyPrompt")}</p>
      ) : null}

      {applied !== null && reportQuery.isLoading ? (
        <div className="space-y-4" aria-busy="true">
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        </div>
      ) : null}

      {applied !== null && reportQuery.isError ? (
        <Card>
          <CardContent className="space-y-3">
            <p>
              {reportQuery.error instanceof Error
                ? reportQuery.error.message
                : t("listsFailed")}
            </p>
            <Button type="button" onClick={() => void reportQuery.refetch()}>
              {t("retry")}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {applied !== null && entries && summary ? (
        <section className="space-y-4" aria-live="polite">
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-muted-foreground">{t("summary")}</h2>
            <p className="text-sm">{scopeLabel()}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              emphasized
              label={t("totalHours")}
              value={`${formatDecimalHours(summary.totalSeconds)} ${t("hoursUnit")}`}
              detail={formatReportDuration(summary.totalSeconds)}
            />
            <MetricCard
              label={t("averageDaily")}
              value={`${formatDecimalHours(summary.averageDailySeconds)} ${t("hoursUnit")}`}
              detail={formatReportDuration(summary.averageDailySeconds)}
            />
            <MetricCard
              label={t("entries")}
              value={String(summary.entryCount)}
              detail={t("entriesHint")}
            />
            <MetricCard
              label={t("activeDays")}
              value={String(summary.activeDayCount)}
              detail={t("daysHint")}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-medium">{t("results")}</h2>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3">
                <Switch
                  id="show-description"
                  checked={showDescription}
                  onCheckedChange={setShowDescription}
                />
                <Label htmlFor="show-description">{t("showDescription")}</Label>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={entries.length === 0}
                onClick={() => {
                  const csv = reportToCsv(
                    entries,
                    {
                      description: t("description"),
                      project: t("project"),
                      date: t("date"),
                      start: t("start"),
                      end: t("end"),
                      duration: t("duration"),
                    },
                    { includeDescription: showDescription },
                  )
                  const filename = `time-report-${localDayKey(applied.start)}-to-${localDayKey(applied.end)}.csv`
                  downloadCsv(filename, csv)
                }}
              >
                <Download />
                {t("exportCsv")}
              </Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  {showDescription ? (
                    <TableHead className="w-full">{t("description")}</TableHead>
                  ) : null}
                  <TableHead>{t("project")}</TableHead>
                  <TableHead>{t("date")}</TableHead>
                  <TableHead>{t("timeRange")}</TableHead>
                  <TableHead className="text-right">{t("duration")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={columnCount}
                      className="py-8 text-center whitespace-normal text-muted-foreground"
                    >
                      {t("empty")}
                    </TableCell>
                  </TableRow>
                ) : (
                  entries.map((entry) => (
                    <TableRow key={entry.id}>
                      {showDescription ? (
                        <TableCell className="max-w-0">
                          {entry.description?.trim() ? (
                            <div className="truncate">{entry.description}</div>
                          ) : (
                            <span className="text-muted-foreground">{t("noDescription")}</span>
                          )}
                        </TableCell>
                      ) : null}
                      <TableCell>
                        <div className="font-medium">{entry.project_name}</div>
                        <div className="text-xs text-muted-foreground">{entry.client_name}</div>
                      </TableCell>
                      <TableCell>
                        {format(new Date(entry.start_time), "MMM d, yyyy", {
                          locale: dateLocale,
                        })}
                      </TableCell>
                      <TableCell className="tabular-nums">{timeRangeLabel(entry)}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatReportDuration(entry.duration_seconds)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
              <TableCaption className="text-left text-xs">{t("localTime")}</TableCaption>
            </Table>
          </div>
        </section>
      ) : null}
    </div>
  )
}
