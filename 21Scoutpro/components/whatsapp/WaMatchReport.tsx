import React, { useEffect, useState } from 'react';
import { matchesApi } from '../../services/api';
import type { MatchRecord } from '../../types';
import { isMatchFinalizedForScout } from '../../utils/matchStatus';
import { matchAnalysisPath } from '../../utils/matchAnalysisRoute';

export function WaMatchReport({hint,onBack}:{hint:string;onBack:()=>void}) {
  const [games,setGames]=useState<MatchRecord[]>();
  const [failed,setFailed]=useState(false);
  const [selected,setSelected]=useState('');
  const [all,setAll]=useState(!hint);
  const [error,setError]=useState(false);
  useEffect(()=>{
    let active=true;
    matchesApi.getAll().then(rows=>{
      if(active) setGames(rows.filter(m=>m.id && isMatchFinalizedForScout(m))
        .sort((a,b)=>b.date.localeCompare(a.date)));
    }).catch(()=>{if(active)setFailed(true)});
    return ()=>{active=false};
  },[]);
  const list=(games??[]).filter(g=>all||g.waVideoRef===hint);
  const m=list.find(g=>g.id===selected)??list[0];
  const btn='rounded-xl border border-zinc-700 px-4 py-3 text-sm font-semibold';
  return <main className="min-h-screen bg-black px-5 py-10 text-white">
    <section className="mx-auto max-w-2xl space-y-6">
      <button onClick={onBack} className="text-sm text-zinc-300">← Voltar ao Scout21</button>
      <p className="font-bold tracking-widest text-cyan-300">SCOUT21 / PÓS-JOGO</p>
      <h1 className="text-3xl font-black">Relatório da sua equipe</h1>
      <p className="text-zinc-300">Este relatório usa a coleta das partidas finalizadas na sua conta. Nenhum vídeo novo foi analisado. O PDF é gerado neste dispositivo.</p>
      {failed ? <p role="alert">Falha ao consultar as partidas. Confira sua sessão e recarregue.</p> :
       !games ? <p role="status">Consultando partidas…</p> :
       !m ? <p role="status">{all?'Nenhuma partida finalizada disponível.':'Nenhuma partida finalizada está vinculada a esse vídeo nesta conta. Confira a equipe ou escolha outro jogo.'}</p> :
       <div className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
        <label className="block">Partida
          <select className="mt-2 w-full rounded-lg bg-zinc-900 p-3" value={m.id} onChange={e=>setSelected(e.target.value)}>
            {list.map(g=><option key={g.id} value={g.id}>{g.date} · {g.opponent} · {g.goalsFor} × {g.goalsAgainst}</option>)}
          </select>
        </label>
        <p className="break-words text-xl font-bold">Nossa equipe <span className="text-cyan-300">{m.goalsFor} × {m.goalsAgainst}</span> {m.opponent}</p>
        <p>{m.waHasTeamStats ? 'Chutes no gol · '+m.teamStats.shotsOnTarget+'   /   Para fora · '+m.teamStats.shotsOffTarget : 'Estatísticas coletivas indisponíveis.'}</p>
        <div className="flex flex-wrap gap-3">
          <button className={btn+' bg-cyan-300 text-black'} onClick={async()=>{
            setError(false);
            try{const {recordedPdf}=await import('../../utils/waReport');recordedPdf(m).save('Scout21-'+m.date+'.pdf')}
            catch{setError(true)}
          }}>Baixar PDF</button>
          <a className={btn} href={matchAnalysisPath(m.id)}>Abrir pós-jogo</a>
        </div>
        {error&&<p role="alert">Não foi possível gerar o PDF. Tente novamente.</p>}
       </div>}
      {!all&&games&&<button className={btn} onClick={()=>{setSelected('');setAll(true)}}>Ver minhas partidas finalizadas</button>}
    </section>
  </main>;
}
