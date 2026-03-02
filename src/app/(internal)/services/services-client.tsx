'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'

import { saveService, deleteService, toggleServiceStatus } from './actions'
import { Pencil, Trash2, Power, PowerOff, Plus } from 'lucide-react'
import { toast } from 'sonner'

type Service = {
    id: string
    name: string
    duration_minutes: number
    price_cents: number
    active: boolean
}

export function ServicesClient({ services }: { services: Service[] }) {
    const router = useRouter() // ✅ hook no lugar certo

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingService, setEditingService] = useState<Service | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [isAlertOpen, setIsAlertOpen] = useState(false)
    const [serviceToDelete, setServiceToDelete] = useState<string | null>(null)

    const formatPrice = (cents: number) => {
        return (cents / 100).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        })
    }

    const handleOpenModal = (service?: Service) => {
        setEditingService(service || null)
        setIsModalOpen(true)
    }

    const handleCloseModal = () => {
        setIsModalOpen(false)
        setEditingService(null)
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setIsLoading(true)

        const formData = new FormData(e.currentTarget)
        if (editingService) formData.append('id', editingService.id)

        const result = await saveService(formData)
        setIsLoading(false)

        if (result.success) {
            handleCloseModal()
            toast.success("Serviço salvo com sucesso.")
            router.refresh()
        } else {
            toast.error(result.error)
        }
    }

    const confirmDelete = (id: string) => {
        setServiceToDelete(id)
        setIsAlertOpen(true)
    }

    const handleDelete = async () => {
        if (!serviceToDelete) return
        const id = serviceToDelete
        setIsAlertOpen(false)
        setServiceToDelete(null)

        const result = await deleteService(id)
        if (!result.success) {
            toast.error(result.error)
        } else {
            toast.success("Serviço excluído com sucesso.")
            router.refresh()
        }
    }

    const handleToggleStatus = async (id: string, currentStatus: boolean) => {
        const result = await toggleServiceStatus(id, currentStatus)
        if (!result.success) toast.error(result.error)
        toast.success("Serviço atualizado com sucesso.")
        router.refresh()
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold">Catálogo</h2>

                <Button onClick={() => handleOpenModal()} className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Novo Serviço
                </Button>
            </div>

            <div className="bg-white rounded-md border shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nome e Duração</TableHead>
                            <TableHead>Preço</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>

                    <TableBody>
                        {services.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8 text-gray-400">
                                    Nenhum serviço cadastrado.
                                </TableCell>
                            </TableRow>
                        ) : (
                            services.map((service) => (
                                <TableRow key={service.id}>
                                    <TableCell>
                                        <div className="font-medium text-slate-900">{service.name}</div>
                                        <div className="text-sm text-slate-500">
                                            {service.duration_minutes} min
                                        </div>
                                    </TableCell>

                                    <TableCell className="text-slate-700">
                                        {formatPrice(service.price_cents)}
                                    </TableCell>

                                    <TableCell>
                                        <span
                                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${service.active
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-red-100 text-red-700'
                                                }`}
                                        >
                                            {service.active ? 'Ativo' : 'Inativo'}
                                        </span>
                                    </TableCell>

                                    <TableCell className="text-right space-x-2">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            title={service.active ? 'Desativar' : 'Ativar'}
                                            onClick={() => handleToggleStatus(service.id, service.active)}
                                        >
                                            {service.active ? (
                                                <PowerOff className="w-4 h-4 text-slate-400 hover:text-red-500" />
                                            ) : (
                                                <Power className="w-4 h-4 text-green-600" />
                                            )}
                                        </Button>

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            title="Editar"
                                            onClick={() => handleOpenModal(service)}
                                        >
                                            <Pencil className="w-4 h-4 text-blue-600" />
                                        </Button>

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            title="Excluir"
                                            onClick={() => confirmDelete(service.id)}
                                        >
                                            <Trash2 className="w-4 h-4 text-red-600" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingService ? 'Editar Serviço' : 'Novo Serviço'}</DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Nome do Serviço</Label>
                            <Input
                                id="name"
                                name="name"
                                defaultValue={editingService?.name || ''}
                                required
                                placeholder="Ex: Corte degradê"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="duration_minutes">Duração (minutos)</Label>
                                <Input
                                    id="duration_minutes"
                                    name="duration_minutes"
                                    type="number"
                                    min={1}
                                    defaultValue={editingService?.duration_minutes ?? ''}
                                    required
                                    placeholder="Ex: 45"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="price">Valor (R$)</Label>
                                <Input
                                    id="price"
                                    name="price"
                                    type="number"
                                    step="0.01"
                                    min={0}
                                    defaultValue={editingService ? (editingService.price_cents / 100).toFixed(2) : ''}
                                    required
                                    placeholder="Ex: 50.00"
                                />
                            </div>
                        </div>

                        <DialogFooter className="mt-6 gap-2 sm:gap-0">
                            <Button type="button" variant="outline" onClick={handleCloseModal}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? 'Salvando...' : 'Salvar'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Você tem certeza absoluta?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta ação não pode ser desfeita. Isso excluirá permanentemente este serviço.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setServiceToDelete(null)}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">Excluir</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}