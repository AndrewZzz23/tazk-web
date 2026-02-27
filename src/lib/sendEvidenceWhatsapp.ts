import { supabase } from '../supabaseClient'

export interface SendEvidenceWhatsappParams {
  taskId: string
  taskTitle: string
  toPhone: string
  senderName?: string
  currentUserId: string
  teamId: string | null
  evidenceFiles: File[]
  message?: string
}

export interface SendEvidenceWhatsappResult {
  saved: boolean       // fotos guardadas en la tarea
  whatsappOk: boolean  // WhatsApp enviado correctamente
  whatsappError?: string
}

/**
 * 1. Sube las fotos al bucket task-attachments (ya público)
 * 2. Las guarda como comentarios en la tarea (aparecen como adjuntos)
 * 3. Intenta enviar por WhatsApp — si falla, retorna whatsappOk: false (no lanza)
 */
export async function sendEvidenceWhatsapp(params: SendEvidenceWhatsappParams): Promise<SendEvidenceWhatsappResult> {
  const { taskId, taskTitle, toPhone, senderName, currentUserId, evidenceFiles, message } = params

  if (!evidenceFiles.length) throw new Error('Debes adjuntar al menos una foto')

  const publicUrls: string[] = []
  const noteText = message ? `📷 Evidencia enviada por WhatsApp: "${message}"` : '📷 Evidencia enviada por WhatsApp'

  for (const file of evidenceFiles) {
    const ext = file.name.split('.').pop() || 'jpg'
    const filePath = `${currentUserId}/${taskId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    // 1. Subir al bucket task-attachments
    const { error: uploadError } = await supabase.storage
      .from('task-attachments')
      .upload(filePath, file, { contentType: file.type, upsert: false })

    if (uploadError) throw new Error(`Error subiendo archivo: ${uploadError.message}`)

    // 2. Obtener URL pública
    const { data: urlData } = supabase.storage.from('task-attachments').getPublicUrl(filePath)
    publicUrls.push(urlData.publicUrl)

    // 3. Guardar en task_comments para que aparezca como adjunto en la tarea
    await supabase.from('task_comments').insert({
      task_id: taskId,
      user_id: currentUserId,
      content: noteText,
      file_name: file.name,
      file_path: filePath,
      file_type: file.type,
      file_size: file.size,
    })
  }

  // 4. Intentar enviar por WhatsApp — error no bloquea el guardado
  try {
    const { data, error } = await supabase.functions.invoke('send-evidence-whatsapp', {
      body: { taskTitle, toPhone, senderName, evidenceUrls: publicUrls, message },
    })

    if (error || !data?.ok) {
      return { saved: true, whatsappOk: false, whatsappError: error?.message || data?.error || 'Error WhatsApp' }
    }

    return { saved: true, whatsappOk: true }
  } catch (err: any) {
    return { saved: true, whatsappOk: false, whatsappError: err.message }
  }
}
