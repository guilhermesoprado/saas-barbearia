export default function InternalLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="bg-slate-50 min-h-screen">
            {/* Aqui entraria a Sidebar e Header globais do sistema interno futuramente */}
            {children}
        </div>
    )
}
