// Edge Function: send-evidence-whatsapp
// Envía fotos de evidencia por WhatsApp usando Twilio (links en texto)

import 'jsr:@supabase/functions-js/edge-runtime.d.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const TWILIO_ACCOUNT_SID   = Deno.env.get('TWILIO_ACCOUNT_SID')!
const TWILIO_AUTH_TOKEN    = Deno.env.get('TWILIO_AUTH_TOKEN')!
const TWILIO_WHATSAPP_FROM = Deno.env.get('TWILIO_WHATSAPP_NUMBER') || '+14155238886'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { toPhone, taskTitle, senderName, evidenceUrls, message } = await req.json()

    if (!toPhone || !taskTitle || !evidenceUrls?.length) {
      return new Response(JSON.stringify({ error: 'toPhone, taskTitle y evidenceUrls son requeridos' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const phone     = toPhone.startsWith('+') ? toPhone : `+${toPhone}`
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`
    const auth      = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`)

    // Armar un solo mensaje con todas las URLs como links clickeables
    const photoLinks = evidenceUrls.map((url: string, i: number) => `📷 Foto ${i + 1}: ${url}`).join('\n')

    const bodyText = [
      `📋 *Evidencia de tarea completada*`,
      `*${taskTitle}*`,
      senderName ? `Enviado por: ${senderName}` : '',
      message ? `"${message}"` : '',
      '',
      photoLinks,
    ].filter(s => s !== undefined && s !== null).join('\n').trim()

    console.log(`[WhatsApp] Enviando mensaje a ${phone} con ${evidenceUrls.length} foto(s)`)

    const params = new URLSearchParams({
      From: `whatsapp:${TWILIO_WHATSAPP_FROM}`,
      To:   `whatsapp:${phone}`,
      Body: bodyText,
    })

    const res = await fetch(twilioUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    })

    const resData = await res.json()

    if (!res.ok) {
      console.error('[WhatsApp] Twilio error:', JSON.stringify(resData))
      return new Response(JSON.stringify({ ok: false, error: resData.message, code: resData.code }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    console.log(`[WhatsApp] OK. SID: ${resData.sid} status: ${resData.status}`)
    return new Response(JSON.stringify({ ok: true, sid: resData.sid, sent: evidenceUrls.length, total: evidenceUrls.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (err) {
    console.error('[WhatsApp] Error inesperado:', err)
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
