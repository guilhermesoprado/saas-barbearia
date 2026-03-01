import { logout } from '@/app/login/actions'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function InternalDashboard() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    return (
        <div className="p-8">
            <header className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold">Dashboard Interno</h1>
                    <p className="text-gray-600 mt-1">Bem-vindo, {user.email}</p>
                </div>
                <form action={logout}>
                    <button type="submit" className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">
                        Sair
                    </button>
                </form>
            </header>

            <main>
                <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h2 className="text-xl font-semibold mb-2">Visão Geral</h2>
                    <p className="text-gray-600">
                        Módulos S1..S7 serão implementados aqui: tenant management, catálogo, agenda, financeiro.
                    </p>
                </div>
            </main>
        </div>
    )
}
