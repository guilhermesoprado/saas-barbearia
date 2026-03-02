'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

async function getActiveTenantId() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { supabase, error: 'Usuário não autenticado.' as const }

    const { data: profile, error } = await supabase
        .from('users')
        .select('active_tenant_id')
        .eq('id', user.id)
        .single()

    if (error || !profile?.active_tenant_id) {
        return { supabase, error: 'Barbearia ativa não encontrada.' as const }
    }

    return { supabase, activeTenantId: profile.active_tenant_id as string }
}

export async function saveService(formData: FormData) {
    try {

        const ctx = await getActiveTenantId()
        if ('error' in ctx) return { success: false, error: ctx.error }
        const { supabase, activeTenantId } = ctx

        const id = formData.get('id') as string | null
        const name = formData.get('name') as string
        const duration_minutes = parseInt(formData.get('duration_minutes') as string, 10)
        const price_reais = parseFloat(formData.get('price') as string)

        if (!name || isNaN(duration_minutes) || duration_minutes <= 0 || isNaN(price_reais) || price_reais < 0) {
            return { success: false, error: 'Dados inválidos. Preencha corretamente.' }
        }

        const price_cents = Math.round(price_reais * 100)

        if (id) {
            const { error } = await supabase
                .from('services')
                .update({ name, duration_minutes, price_cents })
                .eq('id', id)
                .eq('tenant_id', activeTenantId)

            if (error) throw error
        } else {
            const { error } = await supabase
                .from('services')
                .insert({
                    tenant_id: activeTenantId,
                    name,
                    duration_minutes,
                    price_cents,
                    active: true
                })

            if (error) throw error
        }

        revalidatePath('/services')
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message || 'Erro ao salvar o serviço.' }
    }
}

export async function toggleServiceStatus(id: string, currentStatus: boolean) {
    try {
        const ctx = await getActiveTenantId()
        if ('error' in ctx) return { success: false, error: ctx.error }
        const { supabase, activeTenantId } = ctx

        const { error } = await supabase
            .from('services')
            .update({ active: !currentStatus })
            .eq('id', id)
            .eq('tenant_id', activeTenantId)

        if (error) throw error
        revalidatePath('/services')
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message || 'Erro ao alternar o status.' }
    }
}

export async function deleteService(id: string) {
    try {
        const ctx = await getActiveTenantId()
        if ('error' in ctx) return { success: false, error: ctx.error }
        const { supabase, activeTenantId } = ctx

        const { error } = await supabase
            .from('services')
            .delete()
            .eq('id', id)
            .eq('tenant_id', activeTenantId)

        if (error) throw error
        revalidatePath('/services')
        return { success: true }
    } catch (error: any) {
        return { success: false, error: error.message || 'Erro ao excluir o serviço.' }
    }
}
