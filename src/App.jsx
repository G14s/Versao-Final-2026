import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  
  const [abaAtiva, setAbaAtiva] = useState('chaveamento')
  const [times, setTimes] = useState({})
  const [placares, setPlacares] = useState({})
  const [logs, setLogs] = useState([])

  const EMAIL_ADMIN = 'giovanni.ffsilva@gmail.com' // Altere para o seu e-mail real

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { setSession(session) })
    supabase.auth.onAuthStateChange((_event, session) => { setSession(session) })
  }, [])

  // Busca os logs sempre que a aba Admin for clicada
  useEffect(() => {
    if (abaAtiva === 'admin' && session?.user?.email === EMAIL_ADMIN) {
      const buscarLogs = async () => {
        const { data, error } = await supabase.from('palpites').select('*').order('created_at', { ascending: false })
        if (!error) setLogs(data)
      }
      buscarLogs()
    }
  }, [abaAtiva, session])

  // Lógica de Avanço Automático (Vencedor sobe de fase)
  useEffect(() => {
    const novosTimes = { ...times };
    let mudou = false;

    const promover = (jogo, proximo, pos) => {
      const pA = parseInt(placares[`${jogo}_A`] || 0);
      const pB = parseInt(placares[`${jogo}_B`] || 0);
      const vencedor = pA > pB ? times[`${jogo}_A`] : (pB > pA ? times[`${jogo}_B`] : "");
      if (vencedor && novosTimes[`${proximo}_${pos}`] !== vencedor) {
        novosTimes[`${proximo}_${pos}`] = vencedor;
        mudou = true;
      }
    };

    promover('o1', 'q1', 'A'); promover('o2', 'q1', 'B');
    promover('o3', 'q2', 'A'); promover('o4', 'q2', 'B');
    promover('o5', 'q3', 'A'); promover('o6', 'q3', 'B');
    promover('o7', 'q4', 'A'); promover('o8', 'q4', 'B');
    promover('q1', 's1', 'A'); promover('q2', 's1', 'B');
    promover('q3', 's2', 'A'); promover('q4', 's2', 'B');
    
    // Campeão Final
    const pS1A = parseInt(placares['s1_A'] || 0); const pS1B = parseInt(placares['s1_B'] || 0);
    const campeao = pS1A > pS1B ? times['s1_A'] : (pS1B > pS1A ? times['s1_B'] : "");
    if (campeao && novosTimes['campeao_final'] !== campeao) { novosTimes['campeao_final'] = campeao; mudou = true; }

    if (mudou) setTimes(novosTimes);
  }, [placares, times]);

  const handleAuth = async (tipo) => {
    setLoading(true)
    const { error } = tipo === 'login' ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password })
    if (error) alert(error.message)
    setLoading(false)
  }

  const salvarGrade = async () => {
    const { error } = await supabase.from('palpites').insert([{ nome_usuario: session.user.email, grade_completa: { times, placares }, user_id: session.user.id }])
    if (error) alert("Erro ao salvar!")
    else alert("Sua grade foi salva com sucesso! 🏆")
  }

  const renderCard = (id, cor, label) => (
    <div key={id} className={`w-48 p-3 rounded-xl border bg-slate-800/90 shadow-lg ${cor === 'azul' ? 'border-blue-500/40' : 'border-green-500/40'}`}>
      <p className="text-[9px] text-slate-500 uppercase font-black mb-2">{label}</p>
      <div className="space-y-2">
        {['A', 'B'].map(p => (
          <div key={p} className="flex gap-1">
            <input type="text" placeholder="Time" value={times[`${id}_${p}`] || ''} onChange={(e) => setTimes(prev => ({ ...prev, [`${id}_${p}`]: e.target.value }))} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs w-full outline-none focus:border-blue-500" />
            <input type="number" value={placares[`${id}_${p}`] || ''} onChange={(e) => setPlacares(prev => ({ ...prev, [`${id}_${p}`]: e.target.value }))} className="bg-slate-700 w-8 rounded text-center text-xs font-bold text-green-400" />
          </div>
        ))}
      </div>
    </div>
  )

  if (!session) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center p-6 text-white">
        <div className="bg-slate-800/50 p-10 rounded-[40px] border border-slate-700 w-full max-w-md shadow-2xl">
          <h1 className="text-3xl font-black text-green-500 text-center mb-8 uppercase italic">Bolão 2026 🏆</h1>
          <div className="space-y-4">
            <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-4 bg-slate-900 border border-slate-700 rounded-2xl outline-none" />
            <input type="password" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-4 bg-slate-900 border border-slate-700 rounded-2xl outline-none" />
            <div className="flex gap-4 pt-4">
              <button onClick={() => handleAuth('login')} disabled={loading} className="flex-1 py-4 bg-green-600 font-bold rounded-2xl">Entrar</button>
              <button onClick={() => handleAuth('cadastro')} disabled={loading} className="flex-1 py-4 bg-slate-700 font-bold rounded-2xl">Criar Conta</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-white font-sans">
      <nav className="flex justify-between items-center px-10 py-6 bg-slate-900/80 border-b border-slate-800 sticky top-0 z-50 backdrop-blur-md">
        <div className="flex gap-4">
          <button onClick={() => setAbaAtiva('chaveamento')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${abaAtiva === 'chaveamento' ? 'bg-blue-600' : 'bg-slate-800 text-slate-400'}`}>🏆 Chaveamento</button>
          {session.user.email === EMAIL_ADMIN && (
            <button onClick={() => setAbaAtiva('admin')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${abaAtiva === 'admin' ? 'bg-purple-600' : 'bg-slate-800 text-slate-400'}`}>⚙️ Admin</button>
          )}
        </div>
        <button onClick={() => supabase.auth.signOut()} className="text-red-500 text-xs font-bold">Sair</button>
      </nav>

      <main className="p-10 overflow-x-auto flex flex-col items-center">
        {abaAtiva === 'chaveamento' && (
          <div className="min-w-[1300px]">
            <div className="flex justify-center mb-10"><button onClick={salvarGrade} className="px-12 py-4 bg-blue-600 hover:bg-blue-500 font-black rounded-2xl shadow-lg">SALVAR MINHA GRADE</button></div>
            <div className="flex flex-row items-center justify-center gap-8">
              <div className="flex flex-col gap-4">{renderCard("o1", "azul", "Oitavas 1")}{renderCard("o2", "azul", "Oitavas 2")}{renderCard("o3", "azul", "Oitavas 3")}{renderCard("o4", "azul", "Oitavas 4")}</div>
              <div className="flex flex-col gap-32">{renderCard("q1", "azul", "Quartas 1")}{renderCard("q2", "azul", "Quartas 2")}</div>
              <div className="flex flex-col">{renderCard("s1", "azul", "Semifinal 1")}</div>
              <div className="mx-10 flex flex-col items-center">
                <div className="w-64 h-52 bg-gradient-to-b from-yellow-500/20 to-slate-900 border-2 border-yellow-500 rounded-[40px] flex flex-col items-center justify-center shadow-2xl p-4">
                  <span className="text-5xl mb-2">🏆</span>
                  <div className="text-xl font-black uppercase text-center text-yellow-500">{times['campeao_final'] || "???"}</div>
                </div>
              </div>
              <div className="flex flex-col">{renderCard("s2", "green", "Semifinal 2")}</div>
              <div className="flex flex-col gap-32">{renderCard("q3", "green", "Quartas 3")}{renderCard("q4", "green", "Quartas 4")}</div>
              <div className="flex flex-col gap-4">{renderCard("o5", "green", "Oitavas 5")}{renderCard("o6", "green", "Oitavas 6")}{renderCard("o7", "green", "Oitavas 7")}{renderCard("o8", "green", "Oitavas 8")}</div>
            </div>
          </div>
        )}

        {abaAtiva === 'admin' && session.user.email === EMAIL_ADMIN && (
          <div className="max-w-4xl w-full space-y-4">
            <h2 className="text-2xl font-black text-purple-400 uppercase italic mb-6">Logs de Auditoria</h2>
            {logs.map((log) => (
              <div key={log.id} className="bg-slate-800/50 border border-slate-700 p-6 rounded-3xl">
                <div className="flex justify-between items-center mb-4 text-xs font-mono">
                  <span className="text-blue-400 font-bold">{log.nome_usuario}</span>
                  <span className="text-slate-500">{new Date(log.created_at).toLocaleString()}</span>
                </div>
                <pre className="text-[10px] text-green-300 bg-black/40 p-4 rounded-xl overflow-x-auto font-mono">
                  {JSON.stringify(log.grade_completa, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default App