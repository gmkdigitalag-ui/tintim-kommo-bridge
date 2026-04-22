export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).json({ status: 'ok', message: 'Webhook ativo' });
  }

  const KOMMO_SUBDOMAIN = process.env.KOMMO_SUBDOMAIN;
  const KOMMO_TOKEN = process.env.KOMMO_TOKEN;
  const PIPELINE_ID = parseInt(process.env.PIPELINE_ID);
  const STATUS_ID = parseInt(process.env.STATUS_ID);
  const RESP_USER = parseInt(process.env.RESP_USER);

  try {
    const data = req.body;
    const nome = data.name || data.phone || 'Lead Tintim';
    const telefone = data.phone || '';
    const email = data.email || '';

    const customFields = [];
    const campos = {
      utm_source: 3403042,
      utm_medium: 3403038,
      utm_campaign: 3403040,
      utm_content: 3403036,
      utm_term: 3403044,
      utm_referrer: 3403046,
      fbclid: 3403054
    };

    for (const [key, fieldId] of Object.entries(campos)) {
      if (data[key]) {
        customFields.push({
          field_id: fieldId,
          values: [{ value: String(data[key]) }]
        });
      }
    }

    if (data.source && !data.utm_source) {
      customFields.push({
        field_id: 3403042,
        values: [{ value: String(data.source) }]
      });
    }

    const contatoFields = [];
    if (telefone) {
      contatoFields.push({
        field_code: 'PHONE',
        values: [{ value: telefone, enum_code: 'WORK' }]
      });
    }
    if (email) {
      contatoFields.push({
        field_code: 'EMAIL',
        values: [{ value: email, enum_code: 'WORK' }]
      });
    }

    const origemLabel = data.source || data.utm_source || 'Tintim';
    const leadName = nome + ' [' + origemLabel + ']';

    const body = [{
      name: leadName,
      pipeline_id: PIPELINE_ID,
      status_id: STATUS_ID,
      responsible_user_id: RESP_USER,
      custom_fields_values: customFields.length > 0 ? customFields : undefined,
      _embedded: {
        contacts: [{
          first_name: nome,
          custom_fields_values: contatoFields.length > 0 ? contatoFields : undefined
        }]
      }
    }];

    const response = await fetch(
      'https://' + KOMMO_SUBDOMAIN + '.kommo.com/api/v4/leads/complex',
      {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + KOMMO_TOKEN,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      }
    );

    const result = await response.json();
    return res.status(200).json({ ok: true, lead: result });

  } catch (err) {
    console.error('Erro:', err);
    return res.status(500).json({ ok: false, error: err.message });
  }
}
