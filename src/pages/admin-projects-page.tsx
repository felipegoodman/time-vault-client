import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { X } from "lucide-react"
import { useLayoutEffect, useMemo, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { z } from "zod"

import { listClients } from "@/api/clients"
import { ApiError } from "@/api/http"
import {
  addMember,
  archiveProject,
  createProject,
  deleteProject,
  listMembers,
  listProjects,
  removeMember,
  restoreProject,
  updateProject,
} from "@/api/projects"
import type { Client, Project } from "@/api/types"
import { listUsers } from "@/api/users"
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
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const schema = z.object({
  name: z.string().min(1).max(200),
  description: z.string(),
  client_id: z.number().int().positive(),
})

type ProjectFormValues = z.infer<typeof schema>

function ProjectForm({
  title,
  values,
  clients,
  submitLabel,
  open,
  onOpenChange,
  onSubmit,
}: {
  title: string
  values: ProjectFormValues
  clients: Client[]
  submitLabel: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ProjectFormValues) => Promise<void>
}) {
  const { t } = useTranslation("projects")
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(schema),
    defaultValues: values,
  })

  useLayoutEffect(() => {
    if (!open) return
    form.reset(values)
  }, [open, values, form])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          autoComplete="off"
          onSubmit={form.handleSubmit(async (next) => {
            try {
              await onSubmit(next)
              onOpenChange(false)
            } catch (error) {
              if (
                error instanceof ApiError &&
                error.status === 409 &&
                error.message.toLowerCase().includes("name")
              ) {
                form.setError("name", { message: error.message })
                return
              }
              toast.error(
                error instanceof ApiError ? error.message : t("unexpectedError"),
              )
            }
          })}
        >
          <div className="space-y-2">
            <Label>{t("client")}</Label>
            <Controller
              control={form.control}
              name="client_id"
              render={({ field }) => (
                <Select
                  value={field.value ? String(field.value) : ""}
                  onValueChange={(value) => field.onChange(Number(value))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("selectClient")} />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={String(client.id)}>
                        {client.archived_at
                          ? `${client.name} (${t("archivedTitle")})`
                          : client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.client_id ? (
              <p className="text-sm text-destructive">{t("selectClient")}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">{t("name")}</Label>
            <Input id="name" autoComplete="off" {...form.register("name")} />
            {form.formState.errors.name ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">{t("description")}</Label>
            <Textarea id="description" autoComplete="off" {...form.register("description")} />
          </div>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {submitLabel}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AdminProjectsPage() {
  const { t } = useTranslation("projects")
  const queryClient = useQueryClient()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(false)
  const [removeUserId, setRemoveUserId] = useState<number | null>(null)
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([])
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null)

  const projectsQuery = useQuery({
    queryKey: ["projects", { includeArchived: true }],
    queryFn: () => listProjects({ includeArchived: true }),
  })
  const clientsQuery = useQuery({
    queryKey: ["clients", { includeArchived: true }],
    queryFn: () => listClients({ includeArchived: true }),
  })
  const usersQuery = useQuery({
    queryKey: ["users", { limit: 100, offset: 0 }],
    queryFn: () => listUsers(100, 0),
  })
  const membersQuery = useQuery({
    queryKey: ["projects", selectedId, "members"],
    queryFn: () => listMembers(selectedId!),
    enabled: selectedId !== null,
  })

  const projects = projectsQuery.data ?? []
  const activeProjects = projects.filter((project) => project.archived_at === null)
  const archivedProjects = projects.filter((project) => project.archived_at !== null)
  const clients = clientsQuery.data ?? []
  const activeClients = clients.filter((client) => client.archived_at === null)
  const selected = projects.find((project) => project.id === selectedId) ?? null
  const defaultClientId = activeClients[0]?.id ?? 0
  const createValues = useMemo(
    () => ({ name: "", description: "", client_id: defaultClientId }),
    [defaultClientId],
  )
  const editValues = useMemo(
    () =>
      selected
        ? {
            name: selected.name,
            description: selected.description ?? "",
            client_id: selected.client_id,
          }
        : null,
    [selected],
  )
  const formClients = clients.filter(
    (client) =>
      client.archived_at === null ||
      (selected !== null && client.id === selected.client_id),
  )
  const members = membersQuery.data ?? []
  const users = usersQuery.data ?? []
  const memberIds = new Set(members.map((member) => member.id))
  const candidates = users.filter((user) => !memberIds.has(user.id))

  const createMutation = useMutation({
    mutationFn: (values: ProjectFormValues) =>
      createProject({
        name: values.name,
        description: values.description.trim() || null,
        client_id: values.client_id,
      }),
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] })
      setSelectedId(project.id)
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: ProjectFormValues) =>
      updateProject(selectedId!, {
        name: values.name,
        description: values.description.trim() || null,
        client_id: values.client_id,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })

  const addMutation = useMutation({
    mutationFn: async (userIds: number[]) => {
      const failed: number[] = []
      for (const userId of userIds) {
        try {
          await addMember(selectedId!, userId)
        } catch {
          failed.push(userId)
        }
      }
      return failed
    },
    onSuccess: async (failed) => {
      setSelectedUserIds(failed)
      if (failed.length > 0) {
        toast.error(t("someMembersFailed"))
      }
      await queryClient.invalidateQueries({
        queryKey: ["projects", selectedId, "members"],
      })
      await queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })

  const removeMutation = useMutation({
    mutationFn: (userId: number) => removeMember(selectedId!, userId),
    onSuccess: async () => {
      setRemoveUserId(null)
      await queryClient.invalidateQueries({
        queryKey: ["projects", selectedId, "members"],
      })
      await queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  const archiveMutation = useMutation({
    mutationFn: () => archiveProject(selectedId!),
    onSuccess: async () => {
      setConfirm(null)
      await queryClient.invalidateQueries({ queryKey: ["projects"] })
      await queryClient.invalidateQueries({ queryKey: ["clients"] })
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  const restoreMutation = useMutation({
    mutationFn: () => restoreProject(selectedId!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] })
      await queryClient.invalidateQueries({ queryKey: ["clients"] })
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteProject(selectedId!),
    onSuccess: async () => {
      const removedId = selectedId
      setConfirm(null)
      setSelectedId(null)
      if (removedId !== null) {
        queryClient.removeQueries({
          queryKey: ["projects", removedId, "members"],
        })
      }
      await queryClient.invalidateQueries({
        queryKey: ["projects", { includeArchived: true }],
        exact: true,
      })
      await queryClient.invalidateQueries({ queryKey: ["clients"] })
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-medium">{t("title")}</h1>
        <Button onClick={() => setCreating(true)}>{t("newProject")}</Button>
      </div>
      {projects.length === 0 ? (
        <Card>
          <CardContent className="py-8">{t("empty")}</CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <ProjectTable
              title={t("activeTitle")}
              projects={activeProjects}
              empty={t("empty")}
              selectedId={selectedId}
              memberCount={
                selected && selected.archived_at === null && membersQuery.isSuccess
                  ? members.length
                  : null
              }
              onSelect={(projectId) => {
                setSelectedId(projectId)
                setSelectedUserIds([])
              }}
            />
            {archivedProjects.length > 0 ? (
              <ProjectTable
                title={t("archivedTitle")}
                projects={archivedProjects}
                empty={t("empty")}
                selectedId={selectedId}
                memberCount={
                  selected && selected.archived_at !== null && membersQuery.isSuccess
                    ? members.length
                    : null
                }
                onSelect={(projectId) => {
                  setSelectedId(projectId)
                  setSelectedUserIds([])
                }}
              />
            ) : null}
          </div>
          <Card>
            <CardHeader>
              <CardTitle>{selected?.name ?? t("selectProject")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {selected ? (
                <>
                  <p className="text-sm text-muted-foreground">{selected.client_name}</p>
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {selected.description ?? t("noDescription")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => setEditing(true)}>
                      {t("edit")}
                    </Button>
                    {selected.archived_at ? (
                      <Button
                        variant="outline"
                        disabled={restoreMutation.isPending}
                        onClick={() => restoreMutation.mutate()}
                      >
                        {t("restore")}
                      </Button>
                    ) : (
                      <Button variant="outline" onClick={() => setConfirm("archive")}>
                        {t("archive")}
                      </Button>
                    )}
                    {!selected.has_time_entries ? (
                      <Button variant="destructive" onClick={() => setConfirm("delete")}>
                        {t("delete")}
                      </Button>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-sm font-medium">{t("members")}</h2>
                    {members.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {members.map((member) => (
                          <Badge
                            key={member.id}
                            variant="secondary"
                            className="h-auto max-w-full py-1 pr-1"
                          >
                            <span className="truncate">
                              {member.first_name} {member.last_name}
                            </span>
                            <button
                              type="button"
                              className="rounded-sm hover:bg-background"
                              aria-label={t("remove")}
                              onClick={() => setRemoveUserId(member.id)}
                            >
                              <X />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">{t("noMembers")}</p>
                    )}
                    {candidates.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{t("allUsersAdded")}</p>
                    ) : (
                      <div className="space-y-2">
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              className="h-auto min-h-8 w-full justify-start font-normal whitespace-normal"
                            >
                              {selectedUserIds.length === 0 ? (
                                <span className="text-muted-foreground">{t("selectUsers")}</span>
                              ) : (
                                <span className="flex flex-wrap gap-1">
                                  {candidates
                                    .filter((user) => selectedUserIds.includes(user.id))
                                    .map((user) => (
                                      <Badge key={user.id} variant="outline">
                                        {user.first_name} {user.last_name}
                                      </Badge>
                                    ))}
                                </span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-72 p-2" align="start">
                            <div className="max-h-60 space-y-1 overflow-y-auto">
                              {candidates.map((user) => {
                                const checked = selectedUserIds.includes(user.id)
                                return (
                                  <label
                                    key={user.id}
                                    className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 hover:bg-muted"
                                  >
                                    <Checkbox
                                      checked={checked}
                                      onCheckedChange={(next) => {
                                        setSelectedUserIds((current) =>
                                          next === true
                                            ? [...current, user.id]
                                            : current.filter((id) => id !== user.id),
                                        )
                                      }}
                                    />
                                    <span className="min-w-0">
                                      <span className="block">
                                        {user.first_name} {user.last_name}
                                      </span>
                                      <span className="block truncate text-muted-foreground">
                                        {user.email}
                                      </span>
                                    </span>
                                  </label>
                                )
                              })}
                            </div>
                          </PopoverContent>
                        </Popover>
                        <Button
                          type="button"
                          disabled={selectedUserIds.length === 0 || addMutation.isPending}
                          onClick={() => addMutation.mutate(selectedUserIds)}
                        >
                          {t("addMembers")}
                        </Button>
                      </div>
                    )}
                    {users.length === 100 ? (
                      <p className="text-xs text-muted-foreground">{t("usersFirstPage")}</p>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground">{t("selectProject")}</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
      <ProjectForm
        key="create-project"
        title={t("newProject")}
        values={createValues}
        clients={activeClients}
        submitLabel={t("create")}
        open={creating}
        onOpenChange={setCreating}
        onSubmit={async (values) => {
          await createMutation.mutateAsync(values)
        }}
      />
      {selected && editValues ? (
        <ProjectForm
          key={`edit-project-${selected.id}`}
          title={t("edit")}
          values={editValues}
          clients={formClients}
          submitLabel={t("save")}
          open={editing}
          onOpenChange={setEditing}
          onSubmit={async (values) => {
            await updateMutation.mutateAsync(values)
          }}
        />
      ) : null}
      <AlertDialog
        open={removeUserId !== null}
        onOpenChange={(open) => !open && setRemoveUserId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmRemove")}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => removeUserId !== null && removeMutation.mutate(removeUserId)}
            >
              {t("remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "delete" ? t("confirmDelete") : t("confirmArchive")}
            </AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirm === "delete") deleteMutation.mutate()
                if (confirm === "archive") archiveMutation.mutate()
              }}
            >
              {confirm === "delete" ? t("delete") : t("archive")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function ProjectTable({
  title,
  projects,
  empty,
  selectedId,
  memberCount,
  onSelect,
}: {
  title: string
  projects: Project[]
  empty: string
  selectedId: number | null
  memberCount: number | null
  onSelect: (projectId: number) => void
}) {
  const { t } = useTranslation("projects")

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      {projects.length === 0 ? (
        <CardContent className="pb-6 text-muted-foreground">{empty}</CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("name")}</TableHead>
              <TableHead>{t("client")}</TableHead>
              <TableHead className="w-full">{t("description")}</TableHead>
              <TableHead className="w-0">{t("members")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow
                key={project.id}
                className={cn("cursor-pointer", selectedId === project.id && "bg-muted")}
                onClick={() => onSelect(project.id)}
              >
                <TableCell className="max-w-0">
                  <div className="truncate">{project.name}</div>
                </TableCell>
                <TableCell className="max-w-0">
                  <div className="truncate">{project.client_name}</div>
                </TableCell>
                <TableCell className="max-w-0">
                  <div className="truncate">
                    {project.description ?? t("noDescription")}
                  </div>
                </TableCell>
                <TableCell>
                  {selectedId === project.id && memberCount !== null
                    ? memberCount
                    : t("noDescription")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
