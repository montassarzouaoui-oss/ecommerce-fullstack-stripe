// The look of the order e-mail. Mail programs ignore most of CSS: the layout is made of
// tables with styles written on each element, and there is no picture to be blocked.

const SHOP = 'Boutique informatique';
const NOTICE = 'Boutique de démonstration : ces codes ne sont pas valables.';

const INK = '#131921';
const MUTED = '#5f6b7a';
const LINE = '#e6e9ee';
const AMBER = '#ffa41c';
const FONT = "'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "Consolas, 'Courier New', monospace";

const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

const money = (amount, currency) => {
  const euros = currency === 'eur';
  const [units, decimals] = (amount / (euros ? 100 : 1000)).toFixed(euros ? 2 : 3).split('.');
  // "1849,000 DT" reads better as "1 849,000 DT".
  const grouped = units.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${grouped},${decimals} ${euros ? '€' : 'DT'}`;
};

const table = (content, style = '') =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;${style}">${content}</table>`;

const row = (content, style) =>
  `<tr><td style="font-family:${FONT};color:${INK};${style}">${content}</td></tr>`;

function itemRows(order) {
  return order.items
    .map(
      (item) => `<tr>
<td style="padding:12px 0;border-bottom:1px solid ${LINE};font-family:${FONT};font-size:14px;color:${INK}">${escape(item.name)}<div style="color:${MUTED};font-size:12px">Quantité : ${item.quantity}</div></td>
<td align="right" style="padding:12px 0;border-bottom:1px solid ${LINE};font-family:${FONT};font-size:14px;color:${INK};white-space:nowrap">${money(item.price * item.quantity, order.currency)}</td>
</tr>`,
    )
    .join('');
}

function codeBlock(codes) {
  if (codes.length === 0) return '';
  const cards = codes
    .map(({ name, code }) =>
      table(
        row(
          `<div style="font-size:13px;color:#c8d1dc">${escape(name)}</div>
<div style="margin-top:6px;font-family:${MONO};font-size:20px;font-weight:bold;letter-spacing:2px;color:#ffd75e">${escape(code)}</div>`,
          `padding:14px 18px;background:${INK};border-radius:10px`,
        ),
        'margin-bottom:8px',
      ),
    )
    .join('');
  return row(
    `<h2 style="margin:0 0 12px;font-size:17px">Vos codes</h2>${cards}
<div style="font-size:12px;color:${MUTED}">${NOTICE}</div>`,
    'padding:8px 32px 20px',
  );
}

/** Subject, plain text and HTML of the confirmation of a paid order. */
function renderOrderEmail(order, shopUrl) {
  const firstName = String(order.customer?.fullName ?? '').split(' ')[0];
  const hello = firstName ? `Merci, ${firstName} !` : 'Merci !';
  const total = money(order.totalAmount, order.currency);
  const codes = order.codes ?? [];
  const trackUrl = `${shopUrl}/orders`;
  const cash = order.paymentMethod === 'cod';
  const state = cash
    ? `Votre commande est enregistrée : ${total} à payer en espèces à la livraison.`
    : 'Votre paiement est confirmé.';

  const text = [
    hello,
    state,
    `Numéro de commande : ${order.number}`,
    '',
    ...order.items.map(
      (item) =>
        `${item.quantity} × ${item.name} : ${money(item.price * item.quantity, order.currency)}`,
    ),
    `Total : ${total}`,
    ...(codes.length
      ? ['', 'Vos codes :', ...codes.map(({ name, code }) => `${name} : ${code}`), NOTICE]
      : []),
    '',
    `Suivre la commande : ${trackUrl}`,
  ].join('\n');

  const header = row(
    `<span style="font-size:18px;font-weight:bold;color:#ffffff">${SHOP}</span>`,
    `padding:20px 32px;background:${INK};border-bottom:4px solid ${AMBER};border-radius:14px 14px 0 0`,
  );
  const welcome = row(
    `<div style="display:inline-block;width:52px;height:52px;line-height:52px;border-radius:26px;background:#107c10;color:#ffffff;font-size:28px">&#10003;</div>
<h1 style="margin:14px 0 6px;font-size:24px">${escape(hello)}</h1>
<div style="font-size:14px;color:${MUTED}">${escape(state)}</div>`,
    'padding:28px 32px 18px;text-align:center',
  );
  const number = row(
    table(
      row(
        `<div style="font-size:12px;color:${MUTED}">Numéro de commande</div>
<div style="margin-top:4px;font-family:${MONO};font-size:24px;font-weight:bold;letter-spacing:3px">${escape(order.number)}</div>`,
        `padding:16px;text-align:center;border:2px dashed ${AMBER};border-radius:12px;background:#fff8ea`,
      ),
    ),
    'padding:0 32px 20px',
  );
  const summary = row(
    table(`${itemRows(order)}<tr>
<td style="padding:14px 0 0;font-family:${FONT};font-size:16px;font-weight:bold;color:${INK}">Total</td>
<td align="right" style="padding:14px 0 0;font-family:${FONT};font-size:18px;font-weight:bold;color:${INK};white-space:nowrap">${total}</td>
</tr>`),
    'padding:0 32px 24px',
  );
  const button = row(
    `<a href="${escape(trackUrl)}" style="display:inline-block;padding:13px 30px;border-radius:30px;background:#ffd814;color:${INK};font-size:15px;font-weight:bold;text-decoration:none">Suivre ma commande</a>
<div style="margin-top:10px;font-size:12px;color:${MUTED}">Avec le numéro ci-dessus, aucun compte n’est nécessaire.</div>`,
    'padding:4px 32px 28px;text-align:center',
  );
  const footer = row(
    'Projet universitaire · boutique de démonstration, aucune somme n’est débitée.',
    `padding:16px 32px;background:#f6f7f9;border-top:1px solid ${LINE};border-radius:0 0 14px 14px;font-size:12px;color:${MUTED};text-align:center`,
  );

  const card = table(
    header + welcome + number + summary + codeBlock(codes) + button + footer,
    'max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px',
  );
  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(order.number)}</title></head>
<body style="margin:0;padding:24px 12px;background:#eaeded">
<div style="display:none;max-height:0;overflow:hidden">Commande ${escape(order.number)} confirmée · ${total}</div>
${card}
</body></html>`;

  return {
    subject: `Commande ${order.number} confirmée`,
    textContent: text,
    htmlContent: html,
  };
}

module.exports = { renderOrderEmail };
