import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { z } from "zod"

import {
  archiveClient,
  createClient,
  deleteClient,
  listClients,
  restoreClient,
  updateClient,
} from "@/api/clients"
import { ApiError } from "@/api/http"
import type { Client } from "@/api/types"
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

type ClientFormValues = z.infer<typeof schema>

function ClientForm({
  title,
  values,
  submitLabel,
  open,
  onOpenChange,
  onSubmit,
}: {
  title: string
  values: ClientFormValues
  submitLabel: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ClientFormValues) => Promise<void>
}) {
  const { t } = useTranslation("clients")
  const form = useForm<ClientFormValues>({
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
            <Label htmlFor="client-name">{t("name")}</Label>
            <Input id="client-name" {...form.register("name")} />
            {form.formState.errors.name ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="client-description">{t("description")}</Label>
            <Textarea id="client-description" {...form.register("description")} />
          </div>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {submitLabel}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AdminClientsPage() {
  const { t } = useTranslation("clients")
  const queryClient = useQueryClient()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null)

  const clientsQuery = useQuery({
    queryKey: ["clients", { includeArchived: true }],
    queryFn: () => listClients({ includeArchived: true }),
  })

  const clients = clientsQuery.data ?? []
  const active = clients.filter((client) => client.archived_at === null)
  const archived = clients.filter((client) => client.archived_at !== null)
  const selected = clients.find((client) => client.id === selectedId) ?? null

  async function refresh(next?: Client) {
    await queryClient.invalidateQueries({ queryKey: ["clients"] })
    await queryClient.invalidateQueries({ queryKey: ["projects"] })
    if (next) setSelectedId(next.id)
  }

  const createMutation = useMutation({
    mutationFn: (values: ClientFormValues) =>
      createClient({
        name: values.name,
        description: values.description.trim() || null,
      }),
    onSuccess: (client) => refresh(client),
  })

  const updateMutation = useMutation({
    mutationFn: (values: ClientFormValues) =>
      updateClient(selectedId!, {
        name: values.name,
        description: values.description.trim() || null,
      }),
    onSuccess: () => refresh(),
  })

  const archiveMutation = useMutation({
    mutationFn: () => archiveClient(selectedId!),
    onSuccess: async () => {
      setConfirm(null)
      await refresh()
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  const restoreMutation = useMutation({
    mutationFn: () => restoreClient(selectedId!),
    onSuccess: () => refresh(),
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteClient(selectedId!),
    onSuccess: async () => {
      setConfirm(null)
      setSelectedId(null)
      await refresh()
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    },
  })

  function selectClient(client: Client) {
    setSelectedId(client.id)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-medium">{t("title")}</h1>
        <Button onClick={() => setCreating(true)}>{t("newClient")}</Button>
      </div>
      {clientsQuery.isPending ? <p>{t("loading")}</p> : null}
      {!clientsQuery.isPending && clients.length === 0 ? (
        <Card>
          <CardContent className="py-8">{t("empty")}</CardContent>
        </Card>
      ) : null}
      {clients.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <ClientTable
              title={t("activeTitle")}
              clients={active}
              empty={t("empty")}
              selectedId={selectedId}
              onSelect={selectClient}
            />
            {archived.length > 0 ? (
              <ClientTable
                title={t("archivedTitle")}
                clients={archived}
                empty={t("archivedEmpty")}
                selectedId={selectedId}
                onSelect={selectClient}
              />
            ) : null}
          </div>
          <Card>
            <CardHeader>
              <CardTitle>{selected?.name ?? t("selectClient")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {selected ? (
                <>
                  <p className="text-sm break-words text-muted-foreground [overflow-wrap:anywhere]">
                    {selected.description ?? t("noDescription")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("projects", { count: selected.project_count })}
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
                    {selected.project_count === 0 ? (
                      <Button variant="destructive" onClick={() => setConfirm("delete")}>
                        {t("delete")}
                      </Button>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground">{t("selectClient")}</p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
      <ClientForm
        title={t("newClient")}
        values={{ name: "", description: "" }}
        submitLabel={t("create")}
        open={creating}
        onOpenChange={setCreating}
        onSubmit={async (values) => {
          await createMutation.mutateAsync(values)
        }}
      />
      {selected ? (
        <ClientForm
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

function ClientTable({
  title,
  clients,
  empty,
  selectedId,
  onSelect,
}: {
  title: string
  clients: Client[]
  empty: string
  selectedId: number | null
  onSelect: (client: Client) => void
}) {
  const { t } = useTranslation("clients")

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      {clients.length === 0 ? (
        <CardContent className="pb-6 text-muted-foreground">{empty}</CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("name")}</TableHead>
              <TableHead>{t("description")}</TableHead>
              <TableHead>{t("projectCount")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => (
              <TableRow
                key={client.id}
                className={cn("cursor-pointer", selectedId === client.id && "bg-muted")}
                onClick={() => onSelect(client)}
              >
                <TableCell>{client.name}</TableCell>
                <TableCell className="max-w-xs whitespace-normal break-words [overflow-wrap:anywhere]">
                  {client.description ?? t("noDescription")}
                </TableCell>
                <TableCell>{client.project_count}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
