import { supabase } from '../supabaseClient'

export interface SendEvidenceParams {
  taskId: string
  taskTitle: string
  toEmail: string
  toName?: string
  senderName?: string
  evidenceFiles: File[]
  message?: string
}

/**
 * Sube las fotos a Supabase Storage y llama a la Edge Function send-evidence.
 * Retorna { ok: true } o lanza un error.
 */
export async function sendEvidence(params: SendEvidenceParams): Promise<{ ok: boolean }> {
  const { taskId, taskTitle, toEmail, toName, senderName, evidenceFiles, message } = params

  if (!evidenceFiles.length) throw new Error('Debes adjuntar al menos una foto')

  // 1. Subir archivos a Supabase Storage
  const evidenceUrls: string[] = []

  for (const file of evidenceFiles) {
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `${taskId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('task-evidence')
      .upload(path, file, { contentType: file.type, upsert: false })

    if (uploadError) throw new Error(`Error subiendo archivo: ${uploadError.message}`)

    // URL firmada válida por 1 hora (suficiente para que Brevo la descargue)
    const { data: signedData, error: signedError } = await supabase.storage
      .from('task-evidence')
      .createSignedUrl(path, 3600)

    if (signedError || !signedData?.signedUrl) {
      throw new Error(`Error generando URL firmada: ${signedError?.message}`)
    }

    evidenceUrls.push(signedData.signedUrl)
  }

  // 2. Llamar Edge Function
  const { data, error } = await supabase.functions.invoke('send-evidence', {
    body: { taskId, taskTitle, toEmail, toName, senderName, evidenceUrls, message },
  })

  if (error) throw new Error(error.message)
  if (!data?.ok) throw new Error(data?.error || 'Error desconocido')

  return { ok: true }
}
