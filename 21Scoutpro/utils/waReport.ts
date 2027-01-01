import { jsPDF } from 'jspdf';
import type { MatchRecord } from '../types';

type Item = [string, number | undefined, number | undefined];
type Block = [string, string];
export function waReport(title: string, source: string, a: number, b: number, rows: Item[], blocks: Block[]) {
  const pdf = new jsPDF({unit:'pt',format:'a4',compress:true});
  const aqua='#00eee5', white='#f7fafa', gray='#b8bec7';
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{pdf.setFillColor(color);pdf.rect(x,y,w,h,'F')};
  function label(t:string,x:number,y:number,size:number,color=white,bold=false,max=516) {
    pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(color);
    const lines=pdf.splitTextToSize(t,max) as string[];
    pdf.text(lines,x,y,{lineHeightFactor:1.35});
    return y+lines.length*size*1.35;
  }
  function page(tag:string) {
    rect(0,0,596,843,'#090b0f');rect(40,32,26,4,aqua);
    label('SCOUT21',40,62,20,white,true);label(tag,350,59,10,aqua,true);
    rect(40,790,515,1,'#344049');label('SCOUT21     /     FUTSAL                                      RELATÓRIO DA COMISSÃO',40,813,9,gray,true);
    label(String(pdf.getNumberOfPages()).padStart(2,'0'),532,813,10,aqua,true);
  }
  page('PÓS-JOGO     /     RELATÓRIO');
  label(title.replace(/[\r\n\t]/g,' ').slice(0,66),40,109,19,white,true);
  label(a+' × '+b,40,210,59,aqua,true);
  label(source,40,248,11,gray,false);
  let y=300;
  for (const [name,x,z] of rows) {
    label(name,40,y,12,white,true);
    const bar=(v:number|undefined,offset:number,color:string)=>{
      if (v!=null && v>0) rect(215,y+offset,265*v/Math.max(1,x||0,z||0),7,color);
      label(v==null?'n/d':String(v),500,y+offset+7,10,color,true);
    };
    bar(x,-12,aqua);bar(z,1,gray);y+=46;
  }
  for(const [head,body] of blocks) {
    pdf.setFont('helvetica','normal');pdf.setFontSize(12);
    const height=pdf.splitTextToSize(body,500).length*16.2+62;
    if(y+height>780){pdf.addPage();page('PÓS-JOGO     /     QUADRA');y=110}
    rect(40,y-10,3,12,aqua);label(head,51,y,12,aqua,true);
    y=label(body,51,y+22,12,white,false,500)+27;
  }
  return pdf;
}
export function recordedPdf(m:MatchRecord) {
  const t=m.waHasTeamStats?m.teamStats:null;
  return waReport('Nossa equipe × '+m.opponent, m.date+'     /     Scout registrado no aplicativo. Ciano indica nossa equipe. n/d indica dado indisponível.',
    m.goalsFor,m.goalsAgainst,[
      ['Gols',m.goalsFor,m.goalsAgainst],['Chutes no gol',t?.shotsOnTarget,undefined],
      ['Chutes para fora',t?.shotsOffTarget,undefined],['Passes certos',t?.passesCorrect,undefined],
      ['Passes errados',t?.passesWrong,undefined],['Faltas',t?.fouls,undefined]
    ],[['Leitura da partida', t && t.passesCorrect+t.passesWrong>0?
    'A equipe acertou '+Math.round(100*t.passesCorrect/(t.passesCorrect+t.passesWrong))+'% dos passes registrados. Revise os erros no pós-jogo para separar decisões sob pressão de falhas de execução.':
    'Os registros não permitem calcular a precisão dos passes. Confira a coleta antes de avaliar a saída de pressão.'],
    ['Origem','Dados salvos pela comissão. Este resumo não inclui uma nova leitura do vídeo.']]);
}
