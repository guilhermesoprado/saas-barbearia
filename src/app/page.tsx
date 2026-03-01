import { redirect } from 'next/navigation'

export default function Home() {
  // Redireciona a raiz para o dashboard internamente ou agendamento de cliente
  redirect('/dashboard')
}
