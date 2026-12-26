"use client";
import { useState } from "react";
import type { Status } from "@/lib/types";
import { useDemo } from "@/lib/store";
import { Loading, Problem, day } from "./ui";
import { Pick } from "./Workspace";

const prep = { en: ["Your clinic is preparing the request to your health plan.", "You do not need to do anything now. The clinic will call if a paper is missing."], es: ["Su clínica está preparando la solicitud para su plan de salud.", "No tiene que hacer nada por ahora. La clínica le llamará si falta un documento."] };
const M: Record<Status, { en: string[]; es: string[] }> = {
  Draft: prep, Checked: prep, "Needs correction": prep,
  "Clinician review": { en: ["Your clinician is reading the request before it goes to your health plan.", "You do not need to do anything now."], es: ["Su médico está leyendo la solicitud antes de enviarla a su plan de salud.", "No tiene que hacer nada por ahora."] },
  "Ready to submit": { en: ["The request is ready to go to your health plan.", "The clinic will send it and tell you the date."], es: ["La solicitud está lista para enviarse a su plan de salud.", "La clínica la enviará y le dirá la fecha."] },
  Submitted: { en: ["Your health plan has the request and has not answered yet.", "Wait for a call from the clinic. Please do not schedule the scan yet."], es: ["Su plan de salud tiene la solicitud y todavía no ha respondido.", "Espere la llamada de la clínica. Por favor, no programe el estudio todavía."] },
  "More information requested": { en: ["Your health plan asked the clinic for more information. This is not a denial.", "The clinic is answering. You do not need to do anything now."], es: ["Su plan de salud pidió más información a la clínica. Esto no es una negación.", "La clínica está respondiendo. No tiene que hacer nada por ahora."] },
  Approved: { en: ["Your health plan approved the request.", "Call the clinic to choose a date for the scan."], es: ["Su plan de salud aprobó la solicitud.", "Llame a la clínica para elegir la fecha del estudio."] },
  Denied: { en: ["Your health plan said no to the request.", "The clinic is reading the reason and will tell you about the next step. You can ask for a copy of the letter."], es: ["Su plan de salud no aceptó la solicitud.", "La clínica está leyendo la razón y le dirá cuál es el siguiente paso. Puede pedir una copia de la carta."] },
  Appeal: { en: ["The clinic asked your health plan to look at its decision again.", "Wait for a call from the clinic."], es: ["La clínica pidió a su plan de salud que revise su decisión.", "Espere la llamada de la clínica."] },
};
export function PatientView() {
  const { state, error } = useDemo("staff"), [id, setId] = useState("DEMO-1003"), [es, setEs] = useState(false), [low, setLow] = useState(false);
  if (!state) return error ? <div className="wrap"><Problem text={error} /></div> : <Loading />;
  const q = state.requests.find((r) => r.id === id) ?? state.requests[0], [now, next] = M[q.status][es ? "es" : "en"];
  const L = es ? { t: "Estado de su solicitud", w: "Qué está pasando", n: "Qué sigue", d: "Fecha en que esperamos respuesta", h: "Este mensaje no da consejos médicos. Si tiene preguntas sobre su salud, llame a su clínica. Si es una emergencia, llame al 911.", ref: "Número" } : { t: "Your request status", w: "What is happening", n: "What comes next", d: "Date we expect an answer", h: "This message gives no medical advice. For questions about your health, call your clinic. In an emergency, call 911.", ref: "Number" };
  const due = q.status === "Submitted" && q.dueAt ? day(q.dueAt, es) : null, plain = [`${L.t}. ${L.ref}: ${q.id}`, "", `${L.w}: ${now}`, `${L.n}: ${next}`, ...(due ? [`${L.d}: ${due}`] : []), "", L.h].join("\n");
  return (
    <div className="wrap grid gap-8 lg:grid-cols-[1fr_1.5fr]" id="start">
      <section className="space-y-5"><Pick state={state} value={q.id} onChange={setId} />
        <div><span className="lab">Language</span><div className="flex gap-2"><button className={`btn ${!es ? "btn-main" : ""}`} aria-pressed={!es} onClick={() => setEs(false)}>English</button><button lang="es" className={`btn ${es ? "btn-main" : ""}`} aria-pressed={es} onClick={() => setEs(true)}>Español</button></div></div>
        <div><span className="lab">View</span><button className="btn" aria-pressed={low} onClick={() => setLow(!low)}>{low ? "Show page view" : "Show low-data text view"}</button></div>
        <p className="text-muted">Fixed wording written for patients, not AI. A Spanish-speaking staff member should review it before real use.</p></section>
      <section lang={es ? "es" : "en"} data-testid="patient" aria-live="polite">{low ? <pre className="border border-ink p-4 font-sans text-[1.05rem] whitespace-pre-wrap">{plain}</pre> :
        <article className="border-t-4 border-petrol pt-5"><p className="text-muted">{L.ref}: {q.id}</p><h2 className="text-[1.6rem]">{L.t}</h2><h3 className="mt-5 text-petrol">{L.w}</h3><p className="text-[1.25rem]">{now}</p><h3 className="mt-5 text-petrol">{L.n}</h3><p className="text-[1.25rem]">{next}</p>{due && <><h3 className="mt-5 text-petrol">{L.d}</h3><p className="text-[1.25rem]">{due}</p></>}<p className="mt-6 border-t border-line pt-3">{L.h}</p></article>}</section>
    </div>
  );
}
