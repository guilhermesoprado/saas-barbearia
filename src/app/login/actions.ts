'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export async function login(formData: FormData) {
    const supabase = await createClient()

    const data = {
        email: formData.get('email') as string,
        password: formData.get('password') as string,
    }

    const { error } = await supabase.auth.signInWithPassword(data)

    if (error) {
        redirect('/login?error=Could not authenticate user')
    }

    revalidatePath('/', 'layout')
    redirect('/')
}

export async function signup(formData: FormData) {
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const fullName = formData.get('full_name') as string
    const tenantName = formData.get('tenant_name') as string

    const data = {
        email,
        password,
        options: {
            data: {
                full_name: fullName,
            }
        }
    }

    const { data: authData, error } = await supabase.auth.signUp(data)

    if (error || !authData.user) {
        redirect('/register?error=Could not authenticate user')
    }

    const userId = authData.user.id

    // Create service role client to bypass RLS for tenant creation
    const adminSupabase = createAdminClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Generate a URL-friendly slug and append a random suffix to avoid collisions
    const baseSlug = tenantName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')

    const slug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`

    // 1. Create tenant
    const { data: tenant, error: tenantError } = await adminSupabase
        .from('tenants')
        .insert({ name: tenantName, slug })
        .select('id')
        .single()

    if (tenantError || !tenant) {
        redirect('/register?error=Erro ao criar barbearia. Tente novamente.')
    }

    // 2. Link user to tenant as 'admin'
    const { error: linkError } = await adminSupabase
        .from('user_tenants')
        .insert({ user_id: userId, tenant_id: tenant.id, role: 'admin' })

    if (linkError) {
        redirect('/register?error=Erro ao vincular usuário à barbearia. Tente novamente.')
    }

    // 3. Update user's active_tenant_id
    const { error: updateError } = await adminSupabase
        .from('users')
        .update({ active_tenant_id: tenant.id })
        .eq('id', userId)

    if (updateError) {
        redirect('/register?error=Erro ao ativar barbearia. Tente novamente.')
    }

    revalidatePath('/', 'layout')
    redirect('/')
}

export async function logout() {
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect('/login')
}
