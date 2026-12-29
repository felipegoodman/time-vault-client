import { useQuery } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import { enUS, es } from "date-fns/locale"
import { useTranslation } from "react-i18next"
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts"

import { analytics, chartColor } from "@/api/analytics"
import { listProjects, projectLabel } from "@/api/projects"
import { listUsers } from "@/api/users"
import { DateRangeFields } from "@/components/date-range-fields"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  normalizeLocalDateRange,
  type LocalDateRange,
} from "@/lib/date-range"
import {
  addAppDays,
  appDateFromDayKey,
  startOfAppToday,
  toAppDateString,
} from "@/lib/time"

function last30Days(): LocalDateRange {
  const to = startOfAppToday()
  const from = addAppDays(to, -29)
  return normalizeLocalDateRange(from, to)
}

function MultiSelect({
  label,
  options,
  selected,
  onChange,
}: {
  label: string
  options: { id: number; label: string }[]
  selected: number[]
  onChange: (ids: number[]) => void
}) {
  const { t } = useTranslation("analytics")
  const allSelected = options.length > 0 && selected.length === options.length

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          {label}: {allSelected || selected.length === 0 ? t("all") : selected.length}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 space-y-2" align="start">
        {options.map((option) => {
          const checked = selected.includes(option.id)
          return (
            <label key={option.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={checked}
                onCheckedChange={(value) => {
                  if (value === true) {
                    onChange([...selected, option.id])
                  } else {
                    onChange(selected.filter((id) => id !== option.id))
                  }
                }}
              />
              {option.label}
            </label>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}

function normalizeIds(selected: number[], allIds: number[]): number[] | null {
  if (allIds.length === 0) {
    return []
  }
  if (selected.length === 0) {
    return null
  }
  if (selected.length === allIds.length) {
    return []
  }
  return [...selected].sort((a, b) => a - b)
}

export function AdminAnalyticsPage() {
  const { t, i18n } = useTranslation("analytics")
  const { t: tc } = useTranslation("common")
  const dateLocale = i18n.language.startsWith("es") ? es : enUS
  const [range, setRange] = useState<LocalDateRange>(() => last30Days())
  const [selectedUsers, setSelectedUsers] = useState<number[] | null>(null)
  const [selectedProjects, setSelectedProjects] = useState<number[] | null>(null)

  const usersQuery = useQuery({
    queryKey: ["users", { limit: 100, offset: 0 }],
    queryFn: () => listUsers(100, 0),
  })
  const projectsQuery = useQuery({
    queryKey: ["projects", { includeArchived: true }],
    queryFn: () => listProjects({ includeArchived: true }),
  })

  const users = usersQuery.data ?? []
  const projects = projectsQuery.data ?? []
  const userIds = users.map((user) => user.id)
  const projectIds = projects.map((project) => project.id)
  const userSelection = selectedUsers ?? userIds
  const projectSelection = selectedProjects ?? projectIds
  const normalizedUsers = normalizeIds(userSelection, userIds)
  const normalizedProjects = normalizeIds(projectSelection, projectIds)
  const start = toAppDateString(range.from)
  const end = toAppDateString(range.to)
  const canQuery =
    Boolean(start && end) &&
    normalizedUsers !== null &&
    normalizedProjects !== null

  const analyticsQuery = useQuery({
    queryKey: [
      "analytics",
      {
        start,
        end,
        userIds: normalizedUsers ?? [],
        projectIds: normalizedProjects ?? [],
      },
    ],
    queryFn: () =>
      analytics({
        start: start!,
        end: end!,
        userIds: normalizedUsers ?? [],
        projectIds: normalizedProjects ?? [],
      }),
    enabled: canQuery,
  })

  const rows = analyticsQuery.data ?? []
  const empty =
    !canQuery ||
    rows.length === 0 ||
    rows.every((row) => row.total_seconds === 0)

  const projectOrder = useMemo(
    () => [...new Set(rows.map((row) => row.project_id))].sort((a, b) => a - b),
    [rows],
  )
  const userOrder = useMemo(
    () => [...new Set(rows.map((row) => row.user_id))].sort((a, b) => a - b),
    [rows],
  )

  const seriesConfig = useMemo(() => {
    const config: ChartConfig = {}
    for (const [index, id] of projectOrder.entries()) {
      const project = projects.find((item) => item.id === id)
      const archived = project?.archived_at ? ` (${t("archived")})` : ""
      config[`p${id}`] = {
        label: project ? `${projectLabel(project)}${archived}` : `Project #${id}`,
        color: chartColor(index),
      }
    }
    return config
  }, [projectOrder, projects, t])

  const userConfig = useMemo(() => {
    const config: ChartConfig = {}
    for (const [index, id] of userOrder.entries()) {
      const user = users.find((item) => item.id === id)
      config[`u${id}`] = {
        label: user ? `${user.first_name} ${user.last_name}` : `User #${id}`,
        color: chartColor(index),
      }
    }
    return config
  }, [userOrder, users])

  const timeline = useMemo(() => {
    if (!start || !end) return []
    const days: string[] = []
    let cursor = appDateFromDayKey(start)
    while (toAppDateString(cursor) <= end) {
      days.push(toAppDateString(cursor))
      cursor = addAppDays(cursor, 1)
    }
    return days.map((key) => {
      const point: Record<string, string | number> = { day: key }
      for (const projectId of projectOrder) {
        point[`p${projectId}`] =
          rows
            .filter((row) => row.day === key && row.project_id === projectId)
            .reduce((sum, row) => sum + row.total_seconds, 0) / 3600
      }
      return point
    })
  }, [end, projectOrder, rows, start])

  const projectSlices = projectOrder.map((id) => ({
    key: `p${id}`,
    name: String(seriesConfig[`p${id}`]?.label ?? id),
    value:
      rows
        .filter((row) => row.project_id === id)
        .reduce((sum, row) => sum + row.total_seconds, 0) / 3600,
    fill: `var(--color-p${id})`,
  }))

  const userSlices = userOrder.map((id) => ({
    key: `u${id}`,
    name: String(userConfig[`u${id}`]?.label ?? id),
    value:
      rows
        .filter((row) => row.user_id === id)
        .reduce((sum, row) => sum + row.total_seconds, 0) / 3600,
    fill: `var(--color-u${id})`,
  }))

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-medium">{t("title")}</h1>
      <div className="flex flex-wrap gap-2">
        <MultiSelect
          label={t("users")}
          options={users.map((user) => ({
            id: user.id,
            label: `${user.first_name} ${user.last_name}`,
          }))}
          selected={userSelection}
          onChange={setSelectedUsers}
        />
        <MultiSelect
          label={t("projects")}
          options={projects.map((project) => ({
            id: project.id,
            label: project.archived_at
              ? `${projectLabel(project)} (${t("archived")})`
              : projectLabel(project),
          }))}
          selected={projectSelection}
          onChange={setSelectedProjects}
        />
        <DateRangeFields
          value={range}
          onChange={setRange}
          locale={dateLocale}
          i18nLanguage={i18n.language}
          startLabel={tc("startDate")}
          endLabel={tc("endDate")}
          startAriaLabel={tc("startDate")}
          endAriaLabel={tc("endDate")}
          align="start"
        />
      </div>
      {analyticsQuery.isPending && canQuery ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : null}
      {analyticsQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-8">
            <p>
              {analyticsQuery.error instanceof Error
                ? analyticsQuery.error.message
                : t("empty")}
            </p>
            <Button onClick={() => void analyticsQuery.refetch()}>{t("retry")}</Button>
          </CardContent>
        </Card>
      ) : null}
      {!analyticsQuery.isPending && !analyticsQuery.isError && empty ? (
        <p className="text-muted-foreground">{t("empty")}</p>
      ) : null}
      {!analyticsQuery.isPending && !analyticsQuery.isError && !empty ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t("hoursOverTime")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={seriesConfig} className="h-72 w-full">
                <BarChart data={timeline}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  {projectOrder.map((id) => (
                    <Bar
                      key={id}
                      dataKey={`p${id}`}
                      fill={`var(--color-p${id})`}
                      radius={4}
                    />
                  ))}
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t("byProject")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={seriesConfig} className="h-72 w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Pie data={projectSlices} dataKey="value" nameKey="name" innerRadius={50}>
                    {projectSlices.map((slice) => (
                      <Cell key={slice.key} fill={slice.fill} />
                    ))}
                  </Pie>
                  <ChartLegend content={<ChartLegendContent />} />
                </PieChart>
              </ChartContainer>
            </CardContent>
          </Card>
          {userOrder.length > 1 ? (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{t("byUser")}</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer config={userConfig} className="h-72 w-full">
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Pie data={userSlices} dataKey="value" nameKey="name" innerRadius={50}>
                      {userSlices.map((slice) => (
                        <Cell key={slice.key} fill={slice.fill} />
                      ))}
                    </Pie>
                    <ChartLegend content={<ChartLegendContent />} />
                  </PieChart>
                </ChartContainer>
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
