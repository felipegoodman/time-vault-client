import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { z } from "zod"

import { ApiError } from "@/api/http"
import {
  addMember,
  createProject,
  listMembers,
  listProjects,
  removeMember,
  updateProject,
} from "@/api/projects"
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
import { Button } from "@/components/ui/button"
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
})

type ProjectFormValues = z.infer<typeof schema>

function ProjectForm({
  title,
  values,
  submitLabel,
  open,
  onOpenChange,
  onSubmit,
}: {
  title: string
  values: ProjectFormValues
  submitLabel: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ProjectFormValues) => Promise<void>
}) {
  const { t } = useTranslation("projects")
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(schema),
    values,
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={form.handleSubmit(async (next) => {
            try {
              await onSubmit(next)
              onOpenChange(false)
            } catch (error) {
              if (error instanceof ApiError && error.status === 409) {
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
            <Label htmlFor="name">{t("name")}</Label>
            <Input id="name" {...form.register("name")} />
            {form.formState.errors.name ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">{t("description")}</Label>
            <Textarea id="description" {...form.register("description")} />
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
  const [addUserId, setAddUserId] = useState<string>("")

  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: listProjects,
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
  const selected = projects.find((project) => project.id === selectedId) ?? null
  const members = membersQuery.data ?? []
  const users = usersQuery.data ?? []
  const memberIds = new Set(members.map((member) => member.id))
  const candidates = users.filter((user) => !memberIds.has(user.id))

  const createMutation = useMutation({
    mutationFn: (values: ProjectFormValues) =>
      createProject({
        name: values.name,
        description: values.description.trim() || null,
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
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })

  const addMutation = useMutation({
    mutationFn: (userId: number) => addMember(selectedId!, userId),
    onSuccess: async () => {
      setAddUserId("")
      await queryClient.invalidateQueries({
        queryKey: ["projects", selectedId, "members"],
      })
      await queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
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
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("name")}</TableHead>
                  <TableHead>{t("description")}</TableHead>
                  <TableHead>{t("members")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow
                    key={project.id}
                    className={cn(
                      "cursor-pointer",
                      selectedId === project.id && "bg-muted",
                    )}
                    onClick={() => setSelectedId(project.id)}
                  >
                    <TableCell>{project.name}</TableCell>
                    <TableCell>
                      {project.description ?? t("noDescription")}
                    </TableCell>
                    <TableCell>
                      {selectedId === project.id && membersQuery.isSuccess
                        ? members.length
                        : t("noDescription")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{selected?.name ?? t("selectProject")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {selected ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    {selected.description ?? t("noDescription")}
                  </p>
                  <Button variant="outline" onClick={() => setEditing(true)}>
                    {t("edit")}
                  </Button>
                  <div className="space-y-2">
                    <h2 className="text-sm font-medium">{t("members")}</h2>
                    <ul className="space-y-2">
                      {members.map((member) => (
                        <li
                          key={member.id}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <span>
                            {member.first_name} {member.last_name}
                            <span className="block text-muted-foreground">
                              {member.email}
                            </span>
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRemoveUserId(member.id)}
                          >
                            {t("remove")}
                          </Button>
                        </li>
                      ))}
                    </ul>
                    {candidates.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{t("allUsersAdded")}</p>
                    ) : (
                      <div className="flex gap-2">
                        <Select value={addUserId} onValueChange={setAddUserId}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder={t("selectUser")} />
                          </SelectTrigger>
                          <SelectContent>
                            {candidates.map((user) => (
                              <SelectItem key={user.id} value={String(user.id)}>
                                {user.first_name} {user.last_name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          disabled={!addUserId || addMutation.isPending}
                          onClick={() => addMutation.mutate(Number(addUserId))}
                        >
                          {t("addMember")}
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
        title={t("newProject")}
        values={{ name: "", description: "" }}
        submitLabel={t("create")}
        open={creating}
        onOpenChange={setCreating}
        onSubmit={async (values) => {
          await createMutation.mutateAsync(values)
        }}
      />
      {selected ? (
        <ProjectForm
          title={t("edit")}
          values={{
            name: selected.name,
            description: selected.description ?? "",
          }}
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
    </div>
  )
}
