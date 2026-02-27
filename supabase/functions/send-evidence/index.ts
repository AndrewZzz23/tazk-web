// Edge Function: send-evidence
// Envía fotos de evidencia de tareas por email usando Brevo

import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const BREVO_API_KEY = Deno.env.get('BREVO_API_KEY')!

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    if (!BREVO_API_KEY) {
      return new Response(JSON.stringify({ error: 'BREVO_API_KEY not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const {
      taskTitle,
      taskId,
      toEmail,
      toName,
      senderName,
      evidenceUrls,   // string[] — URLs firmadas de Supabase Storage
      message,        // mensaje opcional del usuario
    } = await req.json()

    if (!toEmail || !taskTitle || !evidenceUrls?.length) {
      return new Response(JSON.stringify({ error: 'toEmail, taskTitle y evidenceUrls son requeridos' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // Descargar cada imagen y convertirla a base64 para adjuntar
    const attachments = await Promise.all(
      evidenceUrls.map(async (url: string, i: number) => {
        const res = await fetch(url)
        const buffer = await res.arrayBuffer()
        const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)))
        const contentType = res.headers.get('content-type') || 'image/jpeg'
        const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg'
        return {
          name: `evidencia-${i + 1}.${ext}`,
          content: base64,
        }
      })
    )

    // Construir el HTML del email
    const imagesHtml = evidenceUrls.map((url: string, i: number) => `
      <div style="margin-bottom:16px;">
        <img src="${url}" alt="Evidencia ${i + 1}"
          style="max-width:100%;border-radius:8px;border:1px solid #e5e7eb;" />
      </div>
    `).join('')

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head><meta charset="UTF-8" /></head>
        <body style="font-family:Inter,sans-serif;background:#f9fafb;margin:0;padding:32px;">
          <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">

            <!-- Header -->
            <div style="background:#171717;padding:24px 32px;display:flex;align-items:center;gap:12px;">
              <span style="font-size:24px;font-weight:800;color:#facc15;">⚡ Tazk</span>
            </div>

            <!-- Body -->
            <div style="padding:32px;">
              <h2 style="margin:0 0 8px;color:#171717;font-size:20px;">Evidencia de tarea completada</h2>
              <p style="margin:0 0 24px;color:#6b7280;font-size:15px;">
                <strong>${senderName || 'Un miembro del equipo'}</strong> compartió la evidencia de:
              </p>

              <div style="background:#f3f4f6;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
                <p style="margin:0;font-weight:600;color:#171717;font-size:16px;">📋 ${taskTitle}</p>
                ${taskId ? `<p style="margin:6px 0 0;color:#9ca3af;font-size:13px;">ID: ${taskId}</p>` : ''}
              </div>

              ${message ? `
              <div style="background:#fffbeb;border-left:4px solid #facc15;padding:12px 16px;margin-bottom:24px;border-radius:0 8px 8px 0;">
                <p style="margin:0;color:#92400e;font-size:14px;">"${message}"</p>
              </div>` : ''}

              <h3 style="margin:0 0 16px;color:#171717;font-size:16px;">📷 Evidencia (${evidenceUrls.length} ${evidenceUrls.length === 1 ? 'foto' : 'fotos'})</h3>
              ${imagesHtml}
            </div>

            <!-- Footer -->
            <div style="background:#f9fafb;padding:20px 32px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;text-align:center;">
                Enviado desde Tazk · Task Management
              </p>
            </div>
          </div>
        </body>
      </html>
    `

    // Llamar a Brevo API
    const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Tazk', email: 'noreply@tazk.app' },
        to: [{ email: toEmail, name: toName || toEmail }],
        subject: `Evidencia: ${taskTitle}`,
        htmlContent,
        attachment: attachments,
      }),
    })

    if (!brevoRes.ok) {
      const err = await brevoRes.text()
      console.error('[SendEvidence] Brevo error:', err)
      return new Response(JSON.stringify({ error: 'Error enviando email', detail: err }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const brevoData = await brevoRes.json()
    console.log('[SendEvidence] Email enviado. MessageId:', brevoData.messageId)

    return new Response(JSON.stringify({ ok: true, messageId: brevoData.messageId }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (err) {
    console.error('[SendEvidence] Error inesperado:', err)
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
