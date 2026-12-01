/* Each transition is a visitor decision. The scene only illustrates; its clock cannot write to this case file. */
(()=>{
'use strict';

const en=document.documentElement.lang==='en', t=(es,eng)=>en?eng:es, $=s=>document.querySelector(s);
const cash=t('480,00 €','€480.00'),total=t('576,00 €','€576.00'),open=t('Abierta','Open'),paid=t('Conciliada','Reconciled');
const codes={payment:'CB–04',stock:'AX–12',delivery:'RT–24',sales:'VT–07',review:'RV–17',report:'CT–09'};
const names={payment:t('El cobro sin referencia','The payment with no reference'),stock:t('¿Hay 12 piezas AX-12?','Are 12 AX-12 parts in stock?'),delivery:t('Una entrega sin hueco','A delivery with no slot'),sales:t('Una consulta, dos vendedores','One request, two sales reps'),review:t('Una reseña por un retraso','A review about a late delivery'),report:t('¿Cuánto se ha conciliado?','How much has been reconciled?')};

const qs=new URLSearchParams(location.search);
let id=Object.hasOwn(names,qs.get('case'))?qs.get('case'):'payment',stage='start',outcome='',reference='',opener=null;

const safe=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const row=(key,v,note='',attrs='')=>'<div '+attrs+'><dt>'+safe(key)+(note?'<small>'+safe(note)+'</small>':'')+'</dt><dd>'+safe(v)+'</dd></div>';
const btn=(a,label,cls='')=>'<button type="button" class="'+cls+'" data-act="'+a+'">'+safe(label)+'</button>';
const pair=(label,text)=>'<details class="details" id="evidence"><summary>'+safe(label)+'</summary><p>'+safe(text)+'</p></details>';
const rows=list=>'<dl class="papers">'+list.join('')+'</dl>';
const msg=(txt,ok=false)=>'<p class="pending'+(ok?' ok':'')+'">'+safe(txt)+'</p>';
const resetBtn=()=>btn('reset',t('Volver a empezar','Start again'),'minor');
const inspectBtn=(label='')=>btn('inspect',label||t('Abrir el resultado','Inspect the result'),'primary');
const acts=(...items)=>'<div class="actions">'+items.join('')+'</div>';
const noSend=t('Ejemplo simulado. No se envían mensajes ni se mueve dinero.','Fictional example. No messages are sent and no money moves.');
function payment(){
 const yes=stage==='resolved',end=yes||stage==='unmatched';
 const invoices=rows(['FV-104','FV-118'].map(k=>{const done=yes&&k==='FV-118';return row(k,cash,done?paid:open,'data-invoice="'+k+'" data-status="'+(done?'matched':'open')+'"')}));
 const slip=pair(t('Ver el justificante','View the payment slip'),t('Recibo P-480 · abono de 480,00 €. El concepto está vacío: no identifica una factura.','Slip P-480 · payment of €480.00. The reference field is blank: it does not identify an invoice.'));
 const note=pair(t('Consultar la nota del cliente','Read the customer’s note'),t('«El ingreso corresponde a la factura FV-118.» — Nota ficticia asociada al justificante P-480.','“The payment is for invoice FV-118.” — Fictional customer note attached to slip P-480.'));
 if(stage==='start')return [t('Un ingreso de 480 €','A €480 payment'),t('Pulse recibe un justificante sin número de factura. ¿A qué factura corresponde el dinero?','Pulse receives a payment slip with no invoice number. Which invoice is the money for?'),rows([row(t('Justificante','Payment slip'),cash,'P-480'),row(t('Referencia','Reference'),t('No consta','Missing'))])+slip+acts(btn('next',t('Pasar a Ledger','Pass to Ledger'),'primary'))];
 if(stage==='compare')return [t('El importe no basta','The amount is not enough'),t('Ledger abre dos facturas. Ambas tienen el mismo importe que el justificante: ninguna es todavía una coincidencia.','Ledger opens two invoices. Both are for the amount on the slip: neither is a match yet.'),invoices+msg(t('Dos candidatas · sin asignación','Two candidates · unassigned'))+acts(btn('next',t('Pedir la revisión de Prime','Ask Prime to review'),'primary'))];
 if(stage==='blocked')return [t('Falta una referencia','One reference is missing'),t('Prime bloquea la asignación. Consulta la nota del cliente y aporta la referencia que respalda el cobro.','Prime blocks the allocation. Read the customer’s note and enter the reference that supports the payment.'),invoices+msg(t('Cobro pendiente de revisión','Payment held for review'))+note+'<form id="decision" novalidate><label for="ref">'+t('Referencia indicada en la nota','Reference in the note')+'</label><div class="inputrow"><input id="ref" maxlength="24" placeholder="FV-…" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="primary" data-act="submit" type="submit">'+t('Comprobar referencia','Check reference')+'</button></div></form>'+acts(btn('unknown',t('Seguir sin referencia','Continue without a reference'),'minor'))];
 if(end)return [yes?t('Un cobro. Una factura.','One payment. One invoice.'):t('No se asigna el cobro','Payment remains unassigned'),yes?t('La nota y la referencia aportada coinciden. Solo FV-118 cambia de estado.','The note and the reference you supplied match. Only FV-118 changes state.'):outcome==='missing'?t('Sin referencia verificable no se toca ninguna de las dos facturas.','Without a verifiable reference, neither invoice is changed.'):t('La referencia no coincide con la nota del cliente. El importe, por sí solo, no autoriza la asignación.','The reference does not match the customer’s note. The amount alone does not authorise allocation.'),invoices+msg(yes?t('FV-104 sigue disponible para otro cobro','FV-104 remains open for another payment'):t('Dos facturas abiertas · pendiente de revisión','Two invoices open · awaiting review'),yes)+acts(inspectBtn(),yes?'':btn('retry',t('Volver a la nota','Return to the note')),resetBtn())];
}
function stock(){
 const yes=stage==='resolved',end=yes||stage==='unmatched',pending=t('Sin confirmar','Unconfirmed');
 const card=rows([row(t('Pieza AX-12','AX-12 part'),total,t('12 × 48 €','12 × €48')),row(t('Stock','Stock'),yes?t('12 confirmadas','12 confirmed'):pending),row(t('Entrega','Delivery'),pending)]);
 if(stage==='start')return [t('¿Llegarán las piezas?','Will the parts arrive?'),t('Pulse recibe una consulta por doce AX-12. El cliente quiere saber si están disponibles y cuándo llegarían.','Pulse receives a request for twelve AX-12 parts. The customer needs to know whether they are in stock and when they would arrive.'),rows([row(t('Consulta','Request'),'AX-12'),row(t('Cantidad','Quantity'),t('12 unidades','12 units'))])+acts(btn('next',t('Consultar la ficha','Look up the part'),'primary'))];
 if(stage==='compare')return [t('Precio no es disponibilidad','A price is not proof of stock'),t('Forge localiza la ficha comercial. Ledger contrasta el cálculo; la ficha no contiene una respuesta del proveedor.','Forge retrieves the sales sheet. Ledger checks the arithmetic; the sheet includes no supplier response.'),card+acts(btn('next',t('Preparar el borrador','Prepare the draft'),'primary'))];
 if(stage==='proposed')return [t('Un borrador, no una promesa','A draft, not a promise'),t('Prime prepara la respuesta sin asegurar existencias ni fecha. Decide qué noticia llega del proveedor en esta simulación.','Prime prepares a reply without promising stock or a date. Choose which supplier update arrives in this simulation.'),card+pair(t('Leer el borrador inicial','Read the original draft'),t('«Las doce AX-12 suman 576,00 €. Podemos confirmarle el stock y el plazo cuando responda el proveedor.»','“The twelve AX-12 units total €576.00. We can confirm stock and timing once the supplier replies.”'))+acts(btn('next',t('Proveedor: hay 12 unidades','Supplier: 12 units in stock'),'primary'),btn('unknown',t('Aún no responde','No reply yet')))];
 if(end)return [yes?t('Cambia el stock, no la fecha','Stock changes, the date does not'):t('Sin respuesta del proveedor','No supplier reply'),yes?t('El proveedor confirma doce unidades. Prime revisa el borrador: el total no cambia y la fecha continúa abierta.','The supplier confirms twelve units. Prime updates the draft: the total is unchanged and delivery is still unconfirmed.'):t('La ficha da un precio, no unas existencias verificadas. Se conserva el borrador inicial.','The sheet gives a price, not verified stock. The initial draft is retained.'),card+msg(t('Ningún correo enviado','No email sent'),yes)+acts(inspectBtn(t('Abrir el borrador','Inspect the draft')),yes?'':btn('retry',t('Revisar el aviso','Review supplier update')),resetBtn())];
}
function delivery(){
 const yes=stage==='resolved',end=yes||['unmatched','declined'].includes(stage),unc=outcome==='slot_taken';
 const availability=rows([row(t('Viernes','Friday'),t('Ocupado','Occupied')),row(t('Lunes','Monday'),yes?t('Reservado','Booked'):unc?t('Ya ocupado','Now occupied'):t('Sin reservar','Not booked'))]);
 if(stage==='start')return [t('Una petición para el viernes','A request for Friday'),t('Pulse recibe una petición de cambio de entrega para la orden RT-24. La petición no modifica la agenda.','Pulse receives a delivery change request for order RT-24. A request does not change the schedule.'),rows([row(t('Orden','Order'),'RT-24'),row(t('Día solicitado','Requested day'),t('Viernes','Friday'))])+acts(btn('next',t('Contrastar con la agenda','Check the dock calendar'),'primary'))];
 if(stage==='compare')return [t('El viernes está ocupado','Friday is taken'),t('Chronos revisa la agenda ficticia del muelle 02. La franja del viernes ya corresponde a otra entrega.','Chronos checks the fictional calendar for dock 02. The Friday slot already belongs to another delivery.'),availability+acts(btn('next',t('Proponer el lunes','Propose Monday'),'primary'))];
 if(stage==='proposed')return [t('Propuesto no es reservado','Proposed is not booked'),t('Chronos encuentra una alternativa el lunes. La orden no cambia hasta que haya aceptación y el hueco siga libre.','Chronos finds a Monday alternative. The order cannot change unless it is accepted and the slot is still free.'),availability+msg(t('Esperando decisión · sin reserva','Awaiting decision · not booked'))+acts(btn('next',t('Aceptar y comprobar hueco','Accept and recheck slot'),'primary'),btn('reject',t('Rechazar el lunes','Decline Monday')),btn('unknown',t('Simular hueco ya ocupado','Simulate slot no longer free'),'minor'))];
 if(end)return [yes?t('El lunes queda reservado','Monday is booked'):unc?t('El hueco ya no está libre','The slot is no longer free'):t('El lunes no se reserva','Monday is not booked'),yes?t('Tras la aceptación, Chronos comprueba de nuevo el hueco libre y registra la reserva simulada.','After acceptance, Chronos rechecks availability and records the simulated booking.'):unc?t('En la segunda comprobación, el muelle ya está ocupado. No se registra ningún cambio para RT-24.','On rechecking, the dock is occupied. No new booking is recorded for RT-24.'):t('Se rechaza la alternativa. La propuesta no modifica la agenda de entregas.','The alternative is declined. The proposal does not change the delivery schedule.'),availability+msg(yes?t('Reserva simulada para RT-24 · muelle 02','Simulated booking for RT-24 · dock 02'):t('Sin nueva reserva para RT-24','No new booking for RT-24'),yes)+acts(inspectBtn(t('Abrir parte de agenda','Inspect the schedule record')),yes?'':btn('retry',t('Probar otra decisión','Try another decision')),resetBtn())];
}
function sales(){
 const same=stage==='resolved',different=stage==='independent',end=same||different||stage==='unmatched';
 const second=different?'AC-91':same?'AC-74':t('Por verificar','Not verified');
 const history=rows([row('Ana · 09:12','AC-74',t('Primer correo','First email')),row('Leo · 09:31',second,t('Segundo correo','Second email'))]);
 if(stage==='start')return [t('Una consulta por dos vías','Two ways in'),t('Ana y Leo reciben mensajes de Taller Norte. Antes de abrir otra oportunidad, Forge contrasta qué solicita realmente cada mensaje.','Ana and Leo receive messages from Taller Norte. Before creating another opportunity, Forge checks what each message is actually requesting.'),rows([row(t('Cliente','Customer'),'Taller Norte'),row(t('Vendedores','Sales reps'),'Ana / Leo')])+acts(btn('next',t('Comparar los dos correos','Compare the emails'),'primary'))];
 if(stage==='compare')return [t('Mismo cliente, ¿misma solicitud?','Same customer, same request?'),t('Forge entrega los dos correos a Synapse. El de Ana ya figura en O-31; compartir cliente no basta para unir el de Leo.','Forge hands both emails to Synapse. Ana’s is already in O-31; the customer name alone is not enough to link Leo’s.'),history+acts(btn('next',t('Comprobar la referencia','Check the reference'),'primary'))];
 if(stage==='blocked')return [t('La referencia decide','The reference decides'),t('Elige qué figura en el segundo correo ficticio. No se fusiona nada basándose solo en el nombre del cliente.','Choose what appears in the second fictional email. Nothing is merged on the customer name alone.'),history+acts(btn('next',t('Misma referencia: AC-74','Same reference: AC-74'),'primary'),btn('different',t('Otra referencia: AC-91','Different reference: AC-91')),btn('unknown',t('Referencia ausente','Reference missing'),'minor'))];
 if(end)return [same?t('Un expediente, dos autores','One record, two authors'):different?t('Dos encargos distintos','Two separate requests'):t('Pendiente de identificar','Identification needed'),same?t('Synapse vincula el segundo correo a O-31. Los mensajes conservan autor, orden y procedencia.','Synapse links the second message to O-31. Both messages retain their author, order and source.'):different?t('Synapse abre O-32 para la nueva referencia. No se mezclan los historiales de las dos solicitudes.','Synapse opens O-32 for the new reference. The two request histories remain separate.'):t('No hay base para fusionar ni crear una oportunidad nueva automáticamente. Ambos correos se conservan para revisión.','There is no basis to merge or automatically create an opportunity. Both emails are retained for review.'),history+msg(same?'O-31 · Ana + Leo':different?'O-31 · Ana / O-32 · Leo':t('Sin fusión automática','No automatic merge'),same||different)+acts(inspectBtn(t('Inspeccionar el historial','Inspect the history')),btn('retry',t('Probar otra referencia','Try another reference')),resetBtn())];
}
const reviewSource=t('«La entrega llegó tarde y nadie me avisó».','“The delivery was late and nobody let me know.”');
const reviewDraft=t('«Sentimos que tu entrega llegara tarde y que no recibieras aviso. Revisaremos cómo se gestionó la comunicación».','“We’re sorry your delivery was late and you weren’t notified. We’ll review how the communication was handled.”');
const reviewPending=t('Sin publicar','Not published');
function reputation(){
 const held=stage==='unmatched';
 if(stage==='start')return [t('Una reseña de dos estrellas','A two-star review'),t('Pulse recibe una queja. Para responder con hechos necesita algo más que la puntuación.','Pulse receives a complaint. A star rating alone is not enough to write a factual reply.'),'<blockquote class="quote">'+safe(reviewSource)+'</blockquote>'+rows([row(t('Reseña','Review'),'RV-17',t('2 de 5 estrellas','2 out of 5 stars'))])+acts(btn('next',t('Pasar la reseña a Aura','Hand the review to Aura'),'primary'))];
 if(stage==='compare')return [t('Separar el hecho de la causa','Separate the event from its cause'),t('Aura recibe de Pulse la reseña y busca el parte de entrega. La clienta describe un retraso, pero no dice qué lo causó.','Aura receives the review from Pulse and looks for the delivery record. The customer describes a delay but does not say what caused it.'),rows([row('RV-17',t('Retraso y falta de aviso','Delay and no notification')),row(t('Causa','Cause'),t('Sin verificar','Unverified'))])+acts(btn('next',t('Preparar la revisión','Prepare the review'),'primary'))];
 if(stage==='proposed')return [t('¿Hay parte de entrega?','Is there a delivery record?'),t('Aura prepara una respuesta sin atribuir culpas. Decide qué documentación encuentra el equipo en este ejemplo.','Aura prepares a reply without assigning blame. Choose which evidence the team finds in this example.'),pair(t('Leer el texto de la reseña','Read the original review'),reviewSource)+acts(btn('next',t('El parte confirma el retraso','The record confirms the delay'),'primary'),btn('unknown',t('No consta ningún parte','No record is available')))];
 return [held?t('Hace falta contexto','More context is needed'):t('Un borrador para revisar','A draft for human review'),held?t('Aura devuelve el caso a Pulse con una pregunta para el equipo: ¿podemos comprobar la hora de entrega? No redacta una explicación sin respaldo.','Aura returns the case to Pulse with a question for the team: can we check the delivery time? No unsupported explanation is drafted.'):t('El parte E-61 confirma 45 minutos de retraso, no la causa. Aura entrega un borrador al responsable; solo una persona decidiría si responder.','Record E-61 confirms a 45-minute delay, not its cause. Aura hands a draft to the reviewer; only a person would decide whether to reply.'),rows([row(t('Destino','Destination'),held?'Pulse':t('Revisión humana','Human review')),row(t('Respuesta','Reply'),reviewPending)])+acts(inspectBtn(held?t('Ver la petición de contexto','Inspect the context request'):t('Leer el borrador','Read the draft')),btn('retry',t('Probar otro desenlace','Try another outcome')),resetBtn())];
}
const reportKnown=t('Conciliados','Reconciled'),reportOpen=t('Pendientes de referencia','Awaiting a reference'),amount240=t('240,00 €','€240.00');
const ledgerRows=()=>rows([row('P-480',cash,'FV-118 · '+reportKnown),row('P-216',amount240,reportOpen)]);
function indicators(){
 if(stage==='start')return [t('Dos abonos en el cierre','Two payments at close'),t('Ledger recibe el corte CT-09. El extracto registra dos abonos, pero eso no significa que ambos estén conciliados.','Ledger receives closing snapshot CT-09. The statement records two payments, but that does not mean both have been reconciled.'),rows([row(t('Movimiento','Payment')+' P-480',cash),row(t('Movimiento','Payment')+' P-216',amount240)])+acts(btn('next',t('Pasar el corte a Oracle','Hand the snapshot to Oracle'),'primary'))];
 if(stage==='compare')return [t('Un abono no es una conciliación','Payment is not reconciliation'),t('Ledger entrega los movimientos a Oracle. En P-480 consta la factura FV-118. P-216 carece de referencia.','Ledger hands the entries to Oracle. P-480 identifies invoice FV-118; P-216 has no invoice reference.'),ledgerRows()+acts(btn('next',t('Preparar los indicadores','Prepare the figures'),'primary'))];
 if(stage==='blocked')return [t('¿Qué cifra podemos respaldar?','Which figure can we support?'),t('Oracle puede documentar 480 € conciliados. Los otros 240 € deben quedar visibles como incidencia, no sumarse como conciliados.','Oracle can document €480 as reconciled. The other €240 must remain visible as an exception, not be counted as reconciled.'),ledgerRows()+acts(btn('next',t('Emitir informe parcial','Prepare a partial report'),'primary'),btn('unknown',t('Esperar a la referencia','Wait for the reference')))];
 const held=stage==='unmatched';
 return [held?t('Informe retenido','Report on hold'):t('Un informe con una salvedad','A report with one exception'),held?t('Oracle conserva el corte y devuelve P-216 a Ledger para comprobar la referencia. No se emite el informe.','Oracle keeps the snapshot and returns P-216 to Ledger for a reference check. No report is issued.'):t('Oracle deja el informe parcial en la bandeja de revisión. Muestra ambas partidas por separado y permite rastrearlas hasta el extracto.','Oracle puts the partial report in the review tray. Both entries are shown separately and can be traced to the statement.'),rows([row(reportKnown,cash,'FV-118'),row(reportOpen,amount240,'P-216')])+acts(inspectBtn(held?t('Inspeccionar la incidencia','Inspect the exception'):t('Inspeccionar el informe','Inspect the report')),btn('retry',t('Probar otro desenlace','Try another outcome')),resetBtn())];
}
const producers={payment,stock,delivery,sales,review:reputation,report:indicators},last=s=>['resolved','unmatched','declined','independent'].includes(s);
function report(){const yes=stage==='resolved', no=t('Sin confirmar','Unconfirmed');
 if(id==='payment')return [t('Comprobante de conciliación','Reconciliation record'),[
 [t('Origen','Source'),t('P-480 · justificante de 480,00 €','P-480 · payment slip for €480.00')],
 [t('Antes','Before'),t('FV-104 y FV-118 abiertas','FV-104 and FV-118 open')],
 [t('Nota del cliente','Customer note'),'FV-118'],[t('Referencia aportada','Submitted reference'),reference||t('No aportada','Not supplied')],
 ['FV-104',open],['FV-118',yes?paid:open],
 [t('Decisión','Decision'),yes?t('Un único asiento simulado','One simulated allocation'):t('Sin asignar · revisión humana','Unassigned · human review')]],noSend];
 if(id==='stock')return [t('Borrador de respuesta','Draft reply'),[
 [t('Fuente inicial','Original source'),t('Ficha comercial AX-12','AX-12 sales sheet')],[t('Importe · sin cambios','Amount · unchanged'),t('12 × 48 € = 576 €','12 × €48 = €576')],
 [t('Stock antes','Stock before'),no],[t('Stock después','Stock after'),yes?t('12 unidades · aviso del proveedor','12 units · supplier notice'):no],
 [t('Fecha · sin cambios','Delivery date · unchanged'),no]],
 yes?t('«Tenemos confirmación del proveedor de que hay doce piezas. El total es 576 €. Aún no tenemos una fecha de entrega confirmada.» Borrador, no enviado.','“The supplier has confirmed twelve units in stock. The total is €576. We do not yet have a confirmed delivery date.” Draft, not sent.'):t('«Las doce AX-12 suman 576 €. Tanto el stock como la fecha de entrega están pendientes.» Borrador, no enviado.','“The twelve AX-12 units total €576. Stock and delivery date are still unconfirmed.” Draft, not sent.')];
 if(id==='delivery')return [t('Parte de agenda','Schedule record'),[
 [t('Fuente','Source'),t('Orden RT-24 · muelle 02','Order RT-24 · dock 02')],
 [t('Viernes · sin cambios','Friday · unchanged'),t('Ocupado por otra entrega','Occupied by another delivery')],
 [t('Lunes antes','Monday before'),t('Propuesto, sin reserva','Proposed, not booked')],
 [t('Decisión','Decision'),yes?t('Aceptado · hueco libre comprobado','Accepted · slot rechecked and free'):outcome==='slot_taken'?t('Sin hueco al comprobar de nuevo','No slot available on recheck'):t('Propuesta rechazada','Proposal declined')],
 [t('Reserva para RT-24','Booking for RT-24'),yes?t('Lunes · muelle 02','Monday · dock 02'):t('Ninguna nueva','No new booking')]],t('Agenda ficticia. No se modifica ningún calendario real.','Fictional schedule. No real calendar is changed.')];
 if(id==='review')return [yes?t('Borrador RV-17','Draft RV-17'):t('Contexto pendiente · RV-17','Context request · RV-17'),[
 [t('Reseña original','Original review'),reviewSource],[t('Parte de entrega','Delivery record'),yes?t('E-61 · 45 minutos de retraso','E-61 · 45-minute delay'):t('No disponible','Not available')],[t('Causa verificada','Verified cause'),t('No consta','Not established')],[t('Destino','Destination'),yes?t('Responsable de reseñas','Human reviewer'):'Pulse'],[t('Estado público','Publication status'),reviewPending]],yes?reviewDraft:t('Pulse debe obtener el parte antes de elaborar una respuesta. No se ha contactado con nadie.','Pulse needs the delivery record before preparing a reply. Nobody has been contacted.')];
 if(id==='report')return [yes?t('Informe parcial CT-09','Partial report CT-09'):t('Incidencia del cierre CT-09','Closing exception CT-09'),[
 [t('Origen','Source'),t('Corte CT-09 · extracto simulado','CT-09 · simulated closing statement')],['P-480 / FV-118',cash+' · '+reportKnown],['P-216',amount240+' · '+reportOpen],[t('Destino','Destination'),yes?t('Bandeja de revisión','Review tray'):'Ledger'],[t('Estado del informe','Report status'),yes?t('Parcial, para revisión','Partial, for review'):t('Retenido','On hold')]],t('Las cifras describen el extracto, no modifican las dos partidas ni mueven dinero.','These figures describe the statement. Neither entry changes and no money moves.')];
 const diff=stage==='independent';return [t('Historial de oportunidades','Opportunity history'),[
 [t('Cliente','Customer'),'Taller Norte'],['Ana · 09:12','AC-74 → O-31'],['Leo · 09:31',yes?'AC-74 → O-31':diff?'AC-91 → O-32':t('Referencia ausente · sin vincular','Reference missing · not linked')],
 [t('Decisión','Decision'),yes?t('Misma referencia: unir historial en O-31','Same reference: link history in O-31'):diff?t('Otra referencia: abrir O-32','Different reference: open O-32'):t('Pendiente de revisión humana','Awaiting human review')]],t('Los dos correos conservan su autor y hora de entrada. No se borra ni se sobrescribe ningún mensaje.','Both emails retain their author and arrival time. Neither message is deleted or overwritten.')];
}
function inspect(trigger){const [title,list,note]=report();$('#doc-id').textContent=t('Documento simulado · ','Simulated record · ')+codes[id];$('#inspection-title').textContent=title;$('#record').innerHTML='<dl class="resultrows">'+list.map(([k,v])=>row(k,v)).join('')+'</dl><p>'+safe(note)+'</p>';opener=trigger;$('#inspection').showModal();$('#inspection [data-act="close"]').focus({preventScroll:true});}
const dlg=$('#inspection');
function say(txt){$('#announcement').textContent=txt}
const cast={payment:['Pulse','Ledger','Prime'],stock:['Pulse','Forge','Ledger','Prime'],delivery:['Pulse','Chronos'],sales:['Forge','Synapse'],review:['Pulse','Aura'],report:['Ledger','Oracle']};
function teamLine(){const list=$('#team-line');list.replaceChildren(...cast[id].map(name=>{const el=document.createElement('li');el.textContent=name;return el}));}
function rerender(focus=true,scroll=false){
 const [head,summary,body]=producers[id]();document.body.dataset.case=id;document.body.dataset.stage=stage;document.body.dataset.outcome=outcome;
 $('#caseName').textContent=names[id];$('#heading').textContent=head;$('#explain').textContent=summary;$('#body').innerHTML=body;
 const finished=last(stage),n=stage==='start'?1:stage==='compare'?2:finished?4:3;
 $('#step').textContent='0'+n+' / 04 · '+[t('Entrada','Intake'),t('Contraste','Cross-check'),t('Decisión','Decision'),t('Resultado','Result')][n-1];
 $('#folio').textContent=t('Expediente ficticio','Fictional case file')+' / '+codes[id];
 document.querySelectorAll('[data-case-select]').forEach(b=>{if(b.dataset.caseSelect===id)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
 document.title=names[id]+' · NOVAIX Ops Hub';teamLine();
 document.dispatchEvent(new CustomEvent('office:decision',{detail:{id,stage,reference,outcome}}));
 if(focus){const h=$('#heading');h.focus({preventScroll:true});if(scroll)$('#heading').scrollIntoView({block:'nearest'});else if(h.getBoundingClientRect().top<4||h.getBoundingClientRect().bottom>innerHeight)h.scrollIntoView({block:'nearest'});say(names[id]+' · '+$('#step').textContent+'. '+head)}
}
function transition(a){if(a==='reset'){stage='start';outcome=reference='';rerender();return;}
 if(a==='retry'&&last(stage)){stage=['payment','sales','report'].includes(id)?'blocked':'proposed';outcome=reference='';rerender();return;}
 if(a==='next'){if(stage==='start')stage='compare';else if(stage==='compare')stage=['payment','sales','report'].includes(id)?'blocked':'proposed';
 else if(stage==='proposed'&&(id==='stock'||id==='delivery')){stage='resolved';outcome=id==='stock'?'supplier_confirmed':'accepted'}
 else if(stage==='proposed'&&id==='review'){stage='resolved';outcome='draft_for_review'}
 else if(stage==='blocked'&&id==='report'){stage='resolved';outcome='partial_report'}
 else if(stage==='blocked'&&id==='sales'){stage='resolved';outcome='same'}else return;
 }else if(a==='reject'&&id==='delivery'&&stage==='proposed'){stage='declined';outcome='refused'}
 else if(a==='different'&&id==='sales'&&stage==='blocked'){stage='independent';outcome='different'}
 else if(a==='unknown'&&['blocked','proposed'].includes(stage)){stage='unmatched';outcome=id==='delivery'?'slot_taken':id==='stock'?'no_reply':id==='review'?'needs_context':id==='report'?'report_held':'missing'}
 else return;rerender();}
document.addEventListener('submit',e=>{if(e.target.id!=='decision')return;e.preventDefault();if(id!=='payment'||stage!=='blocked')return;
 // Deliberately do not retain, log or echo arbitrary visitor-entered text. Record only the known synthetic reference.
 const input=$('#ref').value.trim().toUpperCase(),matched=input==='FV-118';reference=matched?'FV-118':input==='FV-104'?'FV-104':input?t('Otra referencia','Another reference'):'';
 stage=matched?'resolved':'unmatched';outcome=matched?'matched':input?'mismatch':'missing';rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 const a=b.dataset.act;if(!a||a==='submit')return;
 if(a==='inspect'){inspect(b);return;}if(a==='close'){dlg.close();return;}
 if(a==='mode3d'||a==='mode2d')return;
 transition(a);
});
dlg.addEventListener('close',()=>{if(!dlg.open&&opener?.isConnected&&(document.activeElement===document.body||dlg.contains(document.activeElement)))opener.focus({preventScroll:true});if(!dlg.open)opener=null});
document.addEventListener('office:dossier',e=>{
 if(!e.detail?.id){document.querySelectorAll('[data-case-select]').forEach(b=>b.removeAttribute('aria-current'));return;}
 id=e.detail.id;const snap=e.detail.state;
 stage=snap?.stage || 'start';reference=snap?.reference || '';outcome=snap?.outcome || '';
 rerender(e.detail.focus,e.detail.focus);
});
if(document.body.classList.contains('has-case'))rerender(false);
else document.querySelectorAll('[data-case-select]').forEach(b=>b.removeAttribute('aria-current'));
})();
