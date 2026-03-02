import { createClient } from '@/lib/supabase/server'
import { ServicesClient } from './services-client'
import { redirect } from 'next/navigation'

export const metadata = {
    title: 'Serviços - Barber OS',
}

export default async function ServicesPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        redirect('/login')
    }

    // O RLS garante nativamente que a listagem traga APENAS os serviços do active_tenant_id do usuário,
    // pois o usuário logado tem seu token JWT resolvido e as RLS enxergam a função auth.uid() e validam!
    const { data: services, error } = await supabase
        .from('services')
        .select('*')
        .order('name', { ascending: true })

    if (error) {
        return (
            <div className="p-8 max-w-5xl mx-auto w-full">
                <h1 className="text-3xl font-bold text-slate-900">Serviços</h1>
                <p className="mt-4 text-sm text-red-600">Erro ao carregar serviços.</p>
            </div>
        )
    }

    return (
        <div className="p-8 max-w-5xl mx-auto w-full">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-slate-900">Serviços</h1>
                <p className="text-slate-500 mt-1">Gerencie os serviços oferecidos e seus valores referências.</p>
            </div>

            <ServicesClient services={services || []} />
        </div>
    )
}
